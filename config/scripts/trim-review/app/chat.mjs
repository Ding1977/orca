// LAB ONLY. CHAT.md: node chat.mjs <round> <flood|calm ...>
import * as fs from 'node:fs'
import { join } from 'node:path'
import * as L from './lib.mjs'
const { say, sleep, j, need, until, Orca } = L,
  { CHATLOG, OUT } = process.env
const [round, ...kinds] = process.argv.slice(2)
const text = (f) => {
  try {
    return fs.readFileSync(f, 'utf8').trim()
  } catch {
    return ''
  }
}
const gen = join(L.HERE, 'gen.cjs')
async function session(kind) {
  const id = `${round}-c-${kind}`,
    r = { id, kind, states: [] },
    o = new Orca(L.newProfile(id))
  const steps = () => text(join(o.x, 'stub.jsonl.count')).split('\n').filter(Boolean).length
  const run = async (name, dir = o.x) => {
    fs.mkdirSync(dir, { recursive: true })
    const { terminal } = await o.rpc('terminal.create', { worktree: `id:${o.wt}`, title: name, focus: true, presentation: 'focused' }, 60000)
    await sleep(1500)
    await o.rpc('terminal.send', { terminal: terminal.handle, text: `"${process.execPath}" "${gen}" ${name} "${dir}"`, enter: true })
    await until(`${name} writes`, () => +text(join(dir, `${name}.at`)) > 40, 60000)
  }
  const chat = async (prompt) => {
    const known = new Set(((await o.rpc('agent.list', {})).agents ?? []).map((a) => a.orcaSessionId))
    await o.rpc(
      'agent.launch',
      { agent: 'claude', target: { kind: 'existing', worktree: `id:${o.wt}` }, surface: 'chat', prompt: { text: prompt, delivery: 'submit' } },
      90000
    )
    return (
      await until(
        'its chat is listed',
        async () => ((await o.rpc('agent.list', {})).agents ?? []).find((a) => a.kind === 'chat' && a.orcaSessionId && !known.has(a.orcaSessionId)),
        60000,
        500
      )
    ).orcaSessionId
  }
  const read = (c) => o.rpc('agent.read', { id: c, limit: 50 })
  try {
    L.install(CHATLOG)
    await o.open()
    need(o.version === CHATLOG, o.version)
    await sleep(3000)
    r.first = await chat(`hello from ${id}`)
    await until('its first answer', async () => j(await read(r.first), 1e6).includes('Stub reply.'), 90000, 700)
    for (const k of ['paced', ...(kind === 'calm' ? [] : ['flood']), 'heavy']) {
      await run(k)
    }
    if (kind === 'storm') {
      await run('flood', join(o.x, 'two'))
      await run('flood', join(o.x, 'three'))
    }
    await sleep(4000)
    r.second = await chat(`count-up for ${id}`)
    await until('it streams', () => steps() > 10, 60000)
    r.service = o.daemons()
    const q = await o.quit()
    need(!q.forced, j(q))
    await sleep(3000)
    const mark = o.log.length
    await o.open()
    r.openedAt = o.openedAt
    r.ready = o.readyMs
    const at = () => Math.round((Date.now() - o.openedAt) / 1000)
    let last = 0,
      since = 0
    const watch = async (end, tag = '') => {
      while (at() < end) {
        const s = [(await read(r.second)).state ?? '-', ((await o.rpc('agent.list', {})).agents ?? []).find((a) => a.orcaSessionId === r.second)?.state ?? '-', (await read(r.first)).state ?? '-', steps()]
        if (j(r.states.at(-1)?.slice(1)) !== j(s)) {
          r.states.push([at(), ...s])
        }
        // The number of steps differs by a few, so the turn is over once none was added for 10 s.
        if (s[3] !== last) {
          last = s[3]
          since = at()
        }
        r.stepsEnd = since
        if (s[0] !== 'working' && s[1] !== 'working' && at() - since >= 10) {
          r[`${tag}doneAt`] = r.states.findLast((x, i) => i === 0 || r.states[i - 1][1] === 'working' || r.states[i - 1][2] === 'working')[0]
          return true
        }
        await sleep(2000)
      }
      return false
    }
    if (!(await watch(360))) {
      for (const d of ['.', 'two', 'three']) {
        fs.mkdirSync(join(o.x, d), { recursive: true })
        fs.writeFileSync(join(o.x, d, 'flood.stop'), '')
      }
      r.floodStoppedAt = at()
      if (!(await watch(at() + 60, 'afterFlood'))) {
        await o.rpc('agent.send', { id: r.second, text: 'after the switch' }, 60000).catch((e) => (r.sendError = e.message))
        r.sentAt = at()
        await watch(at() + 60, 'afterSend')
      }
    }
    await sleep(5000)
    r.trace = [...o.log.slice(mark).matchAll(/\[kept-retry\] (\{.*\})/g)].map((m) => JSON.parse(m[1])).map((t) => ({ ...t, at: Math.round((t.at - o.openedAt) / 100) / 10 }))
    await o.quit()
  } catch (e) {
    r.stopped = String(e.message ?? e).slice(0, 600)
  } finally {
    fs.writeFileSync(join(OUT, `${id}-app.log`), o.log.slice(-3e6))
    r.serviceLog = []
    for (const f of fs.readdirSync(o.ud, { recursive: true }).filter((x) => /daemon.*\.log$/i.test(x))) {
      const all = text(join(o.ud, f)).split('\n')
      r.serviceLog.push(...all.filter((l) => /relay-attach/.test(l)).slice(-200))
    }
    fs.writeFileSync(join(OUT, `${id}.json`), JSON.stringify(r, null, 1))
    o.destroy()
    await sleep(2000)
  }
  const mine = (r.trace ?? []).filter((t) => t.id === r.second)
  say('SESSION', id, 'done at', r.doneAt ?? 'NEVER', 'states', j(r.states, 700), r.stopped ?? '')
  for (const t of mine) {
    say('  second', j(t, 300))
  }
  for (const t of (r.trace ?? []).filter((x) => x.id === r.first)) {
    say('  first ', j(t, 300))
  }
  for (const l of r.serviceLog.slice(-40)) {
    say('  service', l.slice(0, 260))
  }
}
for (const k of kinds) {
  await session(k)
}
process.exit(0)
