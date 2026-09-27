/**
 * Smoke test for a packaged build, run by the release workflow and by hand.
 *
 *   SMOKE_EXE=<path to the packaged executable> node scripts/smoke.mjs
 *
 * It writes a small PRISMA document, launches the application on it the way a
 * double-click does, and checks that the document opens, that a design and a
 * theme picked in the galleries are applied, that Save writes back to the same
 * file, that a 4K picture is produced, and that the Gantt wizard makes a chart.
 * Screenshots go to scripts/.smoke/. Exits non-zero on any failure.
 */
import { execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const exe = process.env.SMOKE_EXE
if (!exe || !fs.existsSync(exe)) {
  console.error(`SMOKE_EXE not found: ${exe}`)
  process.exit(1)
}

const here = path.dirname(fileURLToPath(import.meta.url))
const shots = path.join(here, '.smoke', `${process.platform}-${process.arch}`)
fs.mkdirSync(shots, { recursive: true })
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'frt-smoke-'))
const file = path.join(work, 'Smoke Test.frt')
const PORT = 9341
const isMac = process.platform === 'darwin'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// -- the document -------------------------------------------------------------

const doc = {
  kind: 'prisma',
  design: 'official',
  theme: 'prisma',
  options: { showTitle: true, showHeaders: true, showPhases: true },
  data: {
    template: 'p2020-db',
    title: 'Smoke test review',
    auto: true,
    databases: [{ name: 'PubMed', n: 300 }, { name: 'Scopus', n: 200 }],
    registers: 10,
    removedDuplicates: 110,
    excludedScreening: 300,
    notRetrieved: 5,
    excludedReasons: [{ name: 'Wrong population', n: 40 }],
  },
}
fs.writeFileSync(file, JSON.stringify({ format: 'FreedomResearchTools', version: 1, doc }, null, 2))
const onDisk = () => JSON.parse(fs.readFileSync(file, 'utf8')).doc

// -- the application ----------------------------------------------------------

const app = spawn(exe, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(work, 'profile')}`, file], {
  stdio: ['ignore', 'pipe', 'pipe'],
})
app.stdout.on('data', (d) => process.stdout.write(`[app] ${d}`))
app.stderr.on('data', (d) => process.stdout.write(`[app] ${d}`))

/** Windows: the window has to appear by itself, before any debugger connects. */
async function windowAppears(ms = 20000) {
  if (process.platform !== 'win32') return null
  for (let t = 0; t < ms; t += 500) {
    const out = execFileSync('powershell', ['-NoProfile', '-Command', `(Get-Process -Id ${app.pid}).MainWindowHandle`], { encoding: 'utf8' }).trim()
    if (out && out !== '0') return t
    await sleep(500)
  }
  return false
}
const windowShown = await windowAppears()

async function connect() {
  for (let i = 0; i < 120; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()
      const page = list.find((t) => t.type === 'page' && t.url.startsWith('app://'))
      if (page) return page.webSocketDebuggerUrl
    } catch {}
    await sleep(500)
  }
  throw new Error('the application window never appeared')
}

const ws = new WebSocket(await connect())
await new Promise((r) => (ws.onopen = r))
let nextId = 0
const waiting = new Map()
const errors = []
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data)
  if (msg.id && waiting.has(msg.id)) {
    const { resolve, reject } = waiting.get(msg.id)
    waiting.delete(msg.id)
    msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result)
  } else if (msg.method === 'Runtime.exceptionThrown') {
    errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text)
  }
}
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++nextId
    waiting.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params }))
  })
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
  return r.result.value
}
const shot = async (name) => {
  const r = await send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(path.join(shots, `${name}.png`), Buffer.from(r.data, 'base64'))
}
/** Ctrl on Windows, Cmd on a Mac, with a letter key. */
const shortcut = async (letter) => {
  const base = { modifiers: isMac ? 4 : 2, key: letter, code: `Key${letter.toUpperCase()}`, windowsVirtualKeyCode: letter.toUpperCase().charCodeAt(0) }
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base })
}
const until = async (what, test, ms = 30000) => {
  for (let t = 0; t < ms; t += 250) {
    if (await test().catch(() => false)) return
    await sleep(250)
  }
  throw new Error(`timed out waiting for ${what}`)
}
const state = 'window.__frt.store.getState()'

const results = {}
const check = (name, ok, detail) => {
  results[name] = { ok: !!ok, detail }
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail === undefined ? '' : `  ${JSON.stringify(detail)}`}`)
}

try {
  await send('Emulation.setFocusEmulationEnabled', { enabled: true })
  await send('Runtime.enable')
  if (windowShown !== null) {
    check('window appears by itself', windowShown !== false, windowShown === false ? 'no window within 20 s' : `within ${windowShown} ms`)
  }

  // 1. The file on the command line is the document on screen.
  await until('the document to open', () => evaluate(`${state}.name === 'Smoke Test'`))
  const opened = await evaluate(`${state}.path`)
  check('opens the file it was launched on', opened === file, opened)
  check('document is a PRISMA diagram', (await evaluate(`${state}.doc.kind`)) === 'prisma')
  const groups = await evaluate(`[...document.querySelectorAll('[data-ribbon] > div > div:last-child')].map(d => d.textContent.trim())`)
  check('ribbon groups', ['Create', 'File', 'Data', 'Style', 'View', 'Export'].every((g) => groups.includes(g)), groups)
  if (!isMac) {
    const menus = await evaluate(`[...document.querySelectorAll('button')].map(b => b.textContent.trim()).filter(t => ['File','Tools','Help'].includes(t))`)
    check('menus File, Tools and Help', ['File', 'Tools', 'Help'].every((m) => menus.includes(m)), menus)
  }
  await sleep(600)
  await shot('01-opened')

  // 2. A design and a theme picked in the galleries are applied at once.
  await evaluate(`document.querySelector('[data-gallery-item="gradient"]').click()`)
  check('design gallery applies a design', (await evaluate(`${state}.doc.design`)) === 'gradient')
  await evaluate(`[...document.querySelectorAll('[role=tab]')].find(t => t.textContent.trim() === 'Themes').click()`)
  await sleep(300)
  await evaluate(`document.querySelector('[data-gallery-item="midnight"]').click()`)
  check('theme gallery applies a theme', (await evaluate(`${state}.doc.theme`)) === 'midnight')
  await sleep(500)
  await shot('02-styled')

  // 3. Save writes back to the very same file.
  await shortcut('s')
  await until('the save', () => evaluate(`${state}.dirty === false`), 15000)
  const saved = onDisk()
  check('Save writes back to the same file', saved.design === 'gradient' && saved.theme === 'midnight', { design: saved.design, theme: saved.theme })

  // 4. A 4K picture.
  const pic = await evaluate(`(async () => {
    const { renderDoc, rasterise, store } = window.__frt
    const r = await rasterise(renderDoc(store.getState().doc), '4k-long', 'png')
    return { width: r.width, height: r.height, bytes: r.blob.size }
  })()`)
  check('4K export is 3840 pixels on its long side', Math.max(pic.width, pic.height) === 3840 && pic.bytes > 50000, pic)

  // 5. The Gantt wizard makes a chart.
  await evaluate(`window.__frt.run('new-gantt')`)
  await until('the Gantt wizard', () => evaluate(`!!document.querySelector('[data-wizard-finish]')`), 10000)
  await sleep(500)
  await shot('03-gantt-wizard')
  await evaluate(`document.querySelector('[data-wizard-finish]').click()`)
  await until('the Gantt chart', () => evaluate(`${state}.doc?.kind === 'gantt'`), 10000)
  check('Gantt wizard makes a chart', (await evaluate(`${state}.doc.data.tasks.length`)) > 5)
  await sleep(600)
  await shot('04-gantt')

  check('no page errors', errors.length === 0, errors)
} catch (err) {
  check('smoke test ran to the end', false, String(err?.message ?? err))
  await shot('99-failure').catch(() => {})
} finally {
  ws.close()
  // The Gantt chart is unsaved, so end the process rather than close the window.
  app.kill()
  await sleep(1500)
  fs.rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 })
}

const failed = Object.entries(results).filter(([, r]) => !r.ok)
fs.writeFileSync(path.join(shots, 'results.json'), JSON.stringify(results, null, 2))
console.log(failed.length ? `\n${failed.length} check(s) failed` : '\nAll checks passed')
process.exit(failed.length ? 1 : 0)
