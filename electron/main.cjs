/**
 * FreedomResearchTools: Electron main process.
 *
 * It gives the web app a window, a stable app:// origin, a macOS menu bar and
 * a narrow door to the file system: files the user picked in a dialog, opened
 * from Explorer or Finder, or reopened from the recent list. Nothing else.
 */
const { app, BrowserWindow, Menu, clipboard, dialog, ipcMain, nativeImage, net, protocol, shell } = require('electron')
const path = require('node:path')
const fs = require('node:fs/promises')
const { pathToFileURL } = require('node:url')

const DEV = process.argv.includes('--dev')
const IS_MAC = process.platform === 'darwin'
const DEV_URL = 'http://localhost:5174'
const DIST = path.join(__dirname, '..', 'dist')
const EXT = '.frt'
const MAX_RECENT = 10

let mainWindow = null
let dirty = false
let closing = false

/** Paths the renderer may read or write: only ones the user chose. */
const allowed = new Set()
const allow = (p) => {
  const n = path.resolve(p)
  allowed.add(n)
  return n
}
const isAllowed = (p) => allowed.has(path.resolve(p))

/** A document named on the command line: how a double-click in Explorer arrives. */
function fileFromArgv(argv) {
  const f = argv.slice(1).find((a) => !a.startsWith('-') && a.toLowerCase().endsWith(EXT))
  return f ? path.resolve(f) : null
}
let startupFile = fileFromArgv(process.argv)
if (startupFile) allow(startupFile)

// macOS hands over files by event, and at launch before the window exists.
app.on('open-file', (event, file) => {
  event.preventDefault()
  allow(file)
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('doc:openRequest', file)
    mainWindow.focus()
  } else {
    startupFile = file
  }
})

// One copy of the application: a second launch hands its file to the first.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', (_event, argv) => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
    const f = fileFromArgv(argv)
    if (f) {
      allow(f)
      mainWindow.webContents.send('doc:openRequest', f)
    }
  })
}

// The build is served over app://local/ rather than file://, which gives the page
// a real origin for its preferences and keeps the file system out of reach.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
])

function serveDist() {
  protocol.handle('app', async (request) => {
    const { pathname } = new URL(request.url)
    const rel = decodeURIComponent(pathname === '/' ? '/index.html' : pathname)
    const file = path.normalize(path.join(DIST, rel))
    if (file !== DIST && !file.startsWith(DIST + path.sep)) return new Response('Forbidden', { status: 403 })
    const res = await net.fetch(pathToFileURL(file).toString())
    if (res.ok) return res
    return net.fetch(pathToFileURL(path.join(DIST, 'index.html')).toString())
  })
}

// -- recent documents -----------------------------------------------------------

const recentFile = () => path.join(app.getPath('userData'), 'recent.json')

async function readRecent() {
  try {
    const list = JSON.parse(await fs.readFile(recentFile(), 'utf8'))
    return Array.isArray(list) ? list.filter((p) => typeof p === 'string') : []
  } catch {
    return []
  }
}

async function addRecent(p) {
  const n = path.resolve(p)
  const list = [n, ...(await readRecent()).filter((x) => x !== n)].slice(0, MAX_RECENT)
  await fs.mkdir(path.dirname(recentFile()), { recursive: true })
  await fs.writeFile(recentFile(), JSON.stringify(list))
  if (!IS_MAC) app.addRecentDocument(n)
}

// -- the window -----------------------------------------------------------------

function send(channel, value) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send(channel, value)
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    title: 'FreedomResearchTools',
    backgroundColor: '#f1f5f9',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    autoHideMenuBar: !IS_MAC,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
      additionalArguments: [`--frt-version=${app.getVersion()}`],
    },
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow.maximize()
    mainWindow.show()
  })

  // Links open in the user's browser; the app itself never navigates away.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const stay = DEV ? url.startsWith(DEV_URL) : url.startsWith('app://')
    if (!stay) {
      event.preventDefault()
      if (/^https?:\/\//.test(url)) shell.openExternal(url)
    }
  })

  // Unsaved work: ask before closing.
  mainWindow.on('close', (event) => {
    if (!dirty || closing) return
    event.preventDefault()
    const choice = dialog.showMessageBoxSync(mainWindow, {
      type: 'warning',
      buttons: ['Save', "Don't Save", 'Cancel'],
      defaultId: 0,
      cancelId: 2,
      noLink: true,
      title: 'FreedomResearchTools',
      message: 'Do you want to save your changes?',
      detail: 'Your changes will be lost if you do not save them.',
    })
    if (choice === 1) {
      closing = true
      mainWindow.close()
    } else if (choice === 0) {
      send('doc:closeRequest')
    }
  })
  mainWindow.on('closed', () => (mainWindow = null))

  if (DEV) {
    mainWindow.loadURL(DEV_URL)
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadURL('app://local/index.html')
  }
}

// -- menus ----------------------------------------------------------------------

function buildMenu() {
  if (!IS_MAC) {
    // The window draws File, Tools and Help itself, beside the ribbon.
    Menu.setApplicationMenu(DEV ? Menu.buildFromTemplate([{ label: 'Developer', submenu: [{ role: 'toggleDevTools' }, { role: 'forceReload' }] }]) : null)
    return
  }
  const cmd = (id) => () => send('menu:command', id)
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: 'FreedomResearchTools',
        submenu: [
          { label: 'About FreedomResearchTools', click: cmd('about') },
          { type: 'separator' },
          { role: 'services' },
          { type: 'separator' },
          { role: 'hide' },
          { role: 'hideOthers' },
          { role: 'unhide' },
          { type: 'separator' },
          { role: 'quit' },
        ],
      },
      {
        label: 'File',
        submenu: [
          { label: 'New PRISMA Flow Diagram…', accelerator: 'Cmd+N', click: cmd('new-prisma') },
          { label: 'New Gantt Chart…', accelerator: 'Cmd+Shift+N', click: cmd('new-gantt') },
          { label: 'Open…', accelerator: 'Cmd+O', click: cmd('open') },
          { type: 'separator' },
          { label: 'Save', accelerator: 'Cmd+S', click: cmd('save') },
          { label: 'Save As…', accelerator: 'Cmd+Shift+S', click: cmd('save-as') },
          { type: 'separator' },
          { label: 'Export 4K Image…', accelerator: 'Cmd+E', click: cmd('export') },
          { label: 'Copy as Picture', accelerator: 'Cmd+Shift+C', click: cmd('copy') },
          { type: 'separator' },
          { label: 'Close', accelerator: 'Cmd+W', click: cmd('close') },
        ],
      },
      {
        label: 'Edit',
        submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }],
      },
      {
        label: 'Tools',
        submenu: [
          { label: 'PRISMA Flow Diagram Wizard…', click: cmd('new-prisma') },
          { label: 'Gantt Chart Wizard…', click: cmd('new-gantt') },
          { label: 'Edit Data in Wizard…', accelerator: 'F2', click: cmd('edit-data') },
          { type: 'separator' },
          { label: 'Designs', click: cmd('panel-designs') },
          { label: 'Themes', click: cmd('panel-themes') },
          { label: 'Diagram Options', click: cmd('panel-options') },
          { type: 'separator' },
          { label: 'Zoom In', accelerator: 'Cmd+=', click: cmd('zoom-in') },
          { label: 'Zoom Out', accelerator: 'Cmd+-', click: cmd('zoom-out') },
          { label: 'Fit to Window', accelerator: 'Cmd+0', click: cmd('zoom-fit') },
          { label: 'Actual Size', accelerator: 'Cmd+1', click: cmd('zoom-100') },
        ],
      },
      { role: 'windowMenu' },
      {
        role: 'help',
        submenu: [
          { label: 'Getting Started', accelerator: 'F1', click: cmd('guide') },
          { label: 'FreedomResearchTools Website', click: cmd('website') },
          { type: 'separator' },
          { label: 'About FreedomResearchTools', click: cmd('about') },
        ],
      },
    ]),
  )
}

// -- IPC ------------------------------------------------------------------------

function wireIpc() {
  const readDoc = async (p) => {
    const n = path.resolve(p)
    const text = await fs.readFile(n, 'utf8')
    return { path: n, name: path.basename(n), text }
  }

  ipcMain.handle('doc:pickOpen', async (_e, { filters }) => {
    const r = await dialog.showOpenDialog(mainWindow, { properties: ['openFile'], filters })
    if (r.canceled || !r.filePaths[0]) return null
    return readDoc(allow(r.filePaths[0]))
  })

  ipcMain.handle('doc:read', async (_e, { path: p }) => {
    if (!isAllowed(p)) throw new Error('That file was not chosen by the user.')
    return readDoc(p)
  })

  ipcMain.handle('doc:pickSave', async (_e, { defaultName, filters }) => {
    const r = await dialog.showSaveDialog(mainWindow, {
      defaultPath: path.join(app.getPath('documents'), String(defaultName).replace(/[\\/:*?"<>|]/g, '-')),
      filters,
    })
    return r.canceled || !r.filePath ? null : allow(r.filePath)
  })

  ipcMain.handle('doc:write', async (_e, { path: p, data }) => {
    if (!isAllowed(p)) throw new Error('That file was not chosen by the user.')
    const n = path.resolve(p)
    // Write beside the file, then swap it in, so a failure never leaves half a file.
    const tmp = `${n}.${process.pid}.tmp`
    await fs.writeFile(tmp, typeof data === 'string' ? data : Buffer.from(data))
    await fs.rename(tmp, n)
  })

  ipcMain.handle('clipboard:image', (_e, png) => {
    clipboard.writeImage(nativeImage.createFromBuffer(Buffer.from(png)))
  })

  ipcMain.handle('shell:reveal', (_e, p) => {
    if (isAllowed(p)) shell.showItemInFolder(path.resolve(p))
  })

  ipcMain.handle('shell:openExternal', (_e, url) => {
    if (/^https?:\/\//.test(String(url))) return shell.openExternal(String(url))
  })

  ipcMain.handle('doc:recent', async () => {
    const list = await readRecent()
    const out = []
    for (const p of list) {
      try {
        await fs.access(p)
        allow(p)
        out.push({ path: p, name: path.basename(p) })
      } catch {
        /* moved or deleted: left off the list */
      }
    }
    return out
  })
  ipcMain.handle('doc:addRecent', (_e, p) => (isAllowed(p) ? addRecent(p) : undefined))
  ipcMain.handle('doc:clearRecent', async () => {
    await fs.rm(recentFile(), { force: true })
    if (!IS_MAC) app.clearRecentDocuments()
  })

  ipcMain.handle('doc:startupFile', () => {
    const f = startupFile
    startupFile = null
    return f
  })

  ipcMain.on('doc:title', (_e, title) => mainWindow?.setTitle(String(title)))
  ipcMain.on('doc:dirty', (_e, on) => {
    dirty = !!on
    if (IS_MAC) mainWindow?.setDocumentEdited(dirty)
  })
  ipcMain.on('doc:closeAnswer', (_e, proceed) => {
    if (!proceed || !mainWindow) return
    closing = true
    mainWindow.close()
  })
}

app.whenReady().then(() => {
  if (!DEV) serveDist()
  buildMenu()
  wireIpc()
  createWindow()
  app.on('activate', () => {
    if (!mainWindow) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (!IS_MAC) app.quit()
})
