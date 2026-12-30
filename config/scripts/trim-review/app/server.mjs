// LAB ONLY. CHAT.md, "Server": node server.mjs <out> <rounds> <name=first,second ...>; first/second name entries of SERVERS (json: name -> argv)
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import * as fs from 'node:fs'
import { createConnection } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const HERE = import.meta.dirname
const [OUT, ROUNDS, ...KINDS] = process.argv.slice(2)
const SERVERS = JSON.parse(process.env.SERVERS)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const need = (c, m) => {
  if (!c) {
    throw new Error(m)
  }
}
const until = async (n, f, ms = 60000) => {
  let last
  for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) {
    try {
      const v = await f()
      if (v) {
        return v
      }
    } catch (e) {
      last = e
    }
  }
  throw new Error(`timeout: ${n} ${last?.message ?? ''}`)
}
const text = (f) => {
  try {
    return fs.readFileSync(f, 'utf8')
  } catch {
    return ''
  }
}
const alive = (pid) => {
  try {
    return process.kill(pid, 0)
  } catch {
    return false
  }
}
/** Processes of this session only: their environment names its own folder. */
const ours = (ud) =>
  fs
    .readdirSync('/proc')
    .filter((p) => /^\d+$/.test(p) && +p !== process.pid && text(`/proc/${p}/environ`).includes(ud))
    .map(Number)
async function session(round, kind) {
  const [name, pair] = kind.split('=')
  const [first, second] = pair.split(',')
  const id = `${round}-s-${name}`
  const ud = fs.mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), `s${round}-`))
  const x = join(ud, 'x')
  for (const d of ['home', 'proj', 'x', 'bin', 'run']) {
    fs.mkdirSync(join(ud, d), { mode: 0o700 })
  }
  fs.writeFileSync(join(ud, 'proj/README.md'), 'made up\n')
  fs.writeFileSync(
    join(ud, 'bin/claude'),
    `#!/bin/sh\nexec "${process.execPath}" "${join(HERE, 'claude-stub.cjs')}" "${join(x, 'stub.jsonl')}" "$@"\n`,
    { mode: 0o755 }
  )
  for (const f of ['.bashrc', '.bash_profile']) {
    fs.writeFileSync(join(ud, 'home', f), `PS1='$ '\nexport PATH="${join(ud, 'bin')}:$PATH"\n`)
  }
  const env = {
    PATH: `${join(ud, 'bin')}:/usr/local/bin:/usr/bin:/bin`,
    HOME: join(ud, 'home'),
    ORCA_USER_DATA: join(ud, 'data'),
    SHELL: '/bin/bash',
    LANG: 'C.UTF-8',
    TMPDIR: join(ud, 'run'),
    XDG_RUNTIME_DIR: join(ud, 'run'),
    ORCA_TELEMETRY_DISABLED: '1',
    DO_NOT_TRACK: '1'
  }
  const r = { id, first, second }
  let log = '',
    child
  const start = async (v) => {
    const [cmd, ...args] = SERVERS[v]
    const port = 20000 + Math.floor(Math.random() * 20000)
    child = spawn(cmd, [...args, '--port', String(port), '--json'], {
      env,
      cwd: join(ud, 'home'),
      stdio: ['ignore', 'pipe', 'pipe']
    })
    const from = log.length
    for (const s of ['stdout', 'stderr']) {
      child[s].on('data', (d) => (log += d))
    }
    await until(
      'server ready',
      () => {
        need(child.exitCode === null, 'server exited')
        return log.slice(from).includes('orca_server_ready')
      },
      120000
    )
    return Date.now()
  }
  const stop = async () => {
    const c = child
    c.kill('SIGTERM')
    await until('server exit', () => c.exitCode !== null || c.signalCode !== null, 45000)
  }
  const meta = () => JSON.parse(text(join(ud, 'data/orca-runtime.json')))
  const rpc = (method, params = {}, ms = 60000) =>
    new Promise((ok, no) => {
      const m = meta()
      const s = createConnection(m.transports.find((t) => t.kind === 'unix').endpoint)
      let b = ''
      const t = setTimeout(() => (s.destroy(), no(new Error(`timeout ${method}`))), ms)
      const end = (e, v) => (clearTimeout(t), s.destroy(), e ? no(e) : ok(v))
      s.setEncoding('utf8')
      s.on('connect', () =>
        s.write(
          `${JSON.stringify({ id: randomUUID(), authToken: m.authToken, method, params, ...(method === 'agent.send' ? { orchestrationContractVersion: 1, orchestrationRequestId: randomUUID() } : {}) })}\n`
        )
      )
      s.on('error', end)
      s.on('close', () => end(new Error(`closed ${method}`)))
      s.on('data', (d) => {
        const l = (b + d).split('\n')
        b = l.pop()
        const v = l.map((q) => JSON.parse(q)).find((q) => !q._keepalive)
        if (v) {
          end(
            v.ok ? null : new Error(`${method} ${JSON.stringify(v.error).slice(0, 400)}`),
            v.result
          )
        }
      })
    })
  const service = () =>
    fs
      .readdirSync(join(ud, 'data/daemon'))
      .filter((f) => /^daemon-v\d+\.pid$/.test(f))
      .map((f) => JSON.parse(text(join(ud, 'data/daemon', f))))
      .filter((d) => alive(d.pid))
      .map((d) => d.pid)
  const steps = () => text(join(x, 'stub.jsonl.count')).split('\n').filter(Boolean).length
  const agents = async () => (await rpc('agent.list')).agents ?? []
  try {
    await start(first)
    await rpc('repo.add', { path: join(ud, 'proj'), kind: 'folder' })
    const wt = await until(
      'workspace',
      async () =>
        (await rpc('worktree.list')).worktrees.find((w) => JSON.stringify(w).includes('proj'))?.id
    )
    const chat = async (prompt) => {
      const known = new Set((await agents()).map((a) => a.orcaSessionId))
      await rpc(
        'agent.launch',
        {
          agent: 'claude',
          target: { kind: 'existing', worktree: `id:${wt}` },
          surface: 'chat',
          prompt: { text: prompt, delivery: 'submit' }
        },
        90000
      )
      return (
        await until('its chat', async () =>
          (await agents()).find(
            (a) => a.kind === 'chat' && a.orcaSessionId && !known.has(a.orcaSessionId)
          )
        )
      ).orcaSessionId
    }
    const read = (c) => rpc('agent.read', { id: c, limit: 50 })
    const one = await chat('hello')
    await until(
      'its answer',
      async () => JSON.stringify(await read(one)).includes('Stub reply.'),
      90000
    )
    const t = []
    for (const k of ['a', 'b', 'c']) {
      fs.mkdirSync(join(x, k))
      const { terminal } = await rpc('terminal.create', { worktree: `id:${wt}`, title: k })
      t.push(terminal.handle)
      await sleep(1000)
      await rpc('terminal.send', {
        terminal: terminal.handle,
        text: `"${process.execPath}" "${join(HERE, 'gen.cjs')}" flood "${join(x, k)}"`,
        enter: true
      })
      await until(`flood ${k}`, () => +text(join(x, k, 'flood.at')) > 1000)
    }
    const two = await chat('count-up for this one')
    await until('it streams', () => steps() > 10)
    r.serviceBefore = service()
    await stop()
    const atStop = steps()
    await sleep(3000)
    const mark = log.length
    const at = await start(second)
    r.floods = ['a', 'b', 'c'].map((k) => +text(join(x, k, 'flood.at')))
    r.states = []
    for (let since = Date.now(), last = 0; Date.now() - at < 180000; await sleep(1000)) {
      const n = steps()
      if (n !== last) {
        last = n
        since = Date.now()
      }
      const s = [
        (await read(two)).state ?? '-',
        (await agents()).find((a) => a.orcaSessionId === two)?.state ?? '-'
      ]
      if (JSON.stringify(r.states.at(-1)?.slice(1)) !== JSON.stringify(s)) {
        r.states.push([Math.round((Date.now() - at) / 1000), ...s])
      }
      if (!s.includes('working') && Date.now() - since > 10000) {
        r.doneAt = Math.round((Date.now() - at) / 1000)
        break
      }
    }
    r.floodsRan = ['a', 'b', 'c'].map((k, i) => +text(join(x, k, 'flood.at')) - r.floods[i])
    const all = JSON.stringify(await rpc('agent.read', { id: two, limit: 100 }))
    const got = new Set([...all.matchAll(/Step (\d+): checking/g)].map((m) => +m[1]))
    const want = Array.from({ length: steps() }, (_, i) => i + 1).filter((i) => i % 25)
    r.steps = {
      atStop,
      all: steps(),
      missing: want.filter((i) => !got.has(i)).length,
      shown: got.size
    }
    r.serviceAfter = service()
    const l = log.slice(mark)
    r.timedOut = (l.match(/relayAttach timed out/g) ?? []).length
    r.reattachFailed = (l.match(/reattaching a kept chat agent failed/g) ?? []).length
    await rpc('agent.send', { id: two, text: 'after the restart' }).catch(
      (e) => (r.sendError = e.message)
    )
    await until(
      'an answer after the restart',
      async () => JSON.stringify(await read(two)).includes('Stub reply.'),
      60000
    )
      .then(() => (r.answered = true))
      .catch((e) => (r.answered = e.message))
    await stop()
  } catch (e) {
    r.stopped = String(e.stack ?? e).slice(0, 600)
  } finally {
    fs.mkdirSync(OUT, { recursive: true })
    fs.writeFileSync(join(OUT, `${id}.log`), log)
    for (let i = 0; i < 5 && ours(ud).length; i++) {
      for (const p of ours(ud)) {
        try {
          process.kill(p, 'SIGKILL')
        } catch {}
      }
      await sleep(300)
    }
    fs.rmSync(ud, { recursive: true, force: true })
  }
  r.pass =
    !r.stopped &&
    r.doneAt !== undefined &&
    r.timedOut === 0 &&
    r.steps.missing === 0 &&
    r.answered === true &&
    r.serviceBefore.join() === r.serviceAfter.join() &&
    r.floodsRan.every((n) => n > 0)
  console.log(r.pass ? 'PASS' : 'FAIL', JSON.stringify(r))
  fs.writeFileSync(join(OUT, `${id}.json`), JSON.stringify(r))
}
for (const round of ROUNDS.split(' ')) {
  for (const k of KINDS) {
    await session(round, k)
  }
}
process.exit(0)
