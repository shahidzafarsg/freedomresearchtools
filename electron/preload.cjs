/**
 * The renderer's only door into the operating system: dialogs, the files
 * those dialogs return, the clipboard, and the window. Nothing general.
 */
const { contextBridge, ipcRenderer } = require('electron')

function listen(channel, fn) {
  const handler = (_event, value) => fn(value)
  ipcRenderer.on(channel, handler)
  return () => ipcRenderer.removeListener(channel, handler)
}

const version = (process.argv.find((a) => a.startsWith('--frt-version=')) || '').split('=')[1] || '1.0.0'

contextBridge.exposeInMainWorld('frt', {
  platform: process.platform,
  version,

  pickOpen: (filters) => ipcRenderer.invoke('doc:pickOpen', { filters }),
  readFile: (path) => ipcRenderer.invoke('doc:read', { path }),
  pickSave: (defaultName, filters) => ipcRenderer.invoke('doc:pickSave', { defaultName, filters }),
  writeFile: (path, data) => ipcRenderer.invoke('doc:write', { path, data }),
  copyImage: (png) => ipcRenderer.invoke('clipboard:image', png),
  reveal: (path) => ipcRenderer.invoke('shell:reveal', path),
  openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),

  recent: () => ipcRenderer.invoke('doc:recent'),
  addRecent: (path) => ipcRenderer.invoke('doc:addRecent', path),
  clearRecent: () => ipcRenderer.invoke('doc:clearRecent'),
  startupFile: () => ipcRenderer.invoke('doc:startupFile'),
  onOpenRequest: (fn) => listen('doc:openRequest', fn),

  onMenuCommand: (fn) => listen('menu:command', fn),
  setTitle: (title) => ipcRenderer.send('doc:title', String(title)),
  setDirty: (on) => ipcRenderer.send('doc:dirty', !!on),
  onCloseRequest: (fn) => listen('doc:closeRequest', fn),
  answerClose: (proceed) => ipcRenderer.send('doc:closeAnswer', !!proceed),
})
