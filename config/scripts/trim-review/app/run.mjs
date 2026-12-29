// LAB ONLY. One round of RULE.md: node run.mjs <round> <control|upgrade|reverse ...>. Copied from lab/up of nwparker/scratch-real-upgrade.
import * as fs from 'node:fs'
import { join } from 'node:path'
import * as L from './lib.mjs'
import { dump } from './inside.mjs'
const { say, sleep, j, need, until, alive, WIN, Orca } = L,
  { OLD, NEW, OUT } = process.env
const [round, ...kinds] = process.argv.slice(2)
const text = (f) => {
  try {
    return fs.readFileSync(f, 'utf8').trim()
  } catch {
    return ''
  }
}
/** Numbered lines of one kind: which are absent, repeated or out of order between the first and the last kept one. */
const lines = (all, tag) => {
  const n = all
    .map((l) => new RegExp(`^${tag}(\\d+)# abcdefghijklmnopqrstuvwxyz$`).exec(l)?.[1])
    .filter(Boolean)
    .map(Number)
  const other = all.filter(
    (l) => l.trim() && !new RegExp(`^${tag}\\d+# [a-z]+$`).test(l) && !l.startsWith(`${tag}-END`)
  ).length
  const seen = new Set(n),
    first = Math.min(...n),
    last = Math.max(...n)
  let missing = 0
  for (let i = first; i <= last; i++) {
    if (!seen.has(i)) {
      missing++
    }
  }
  return {
    first,
    last,
    kept: n.length,
    missing,
    repeated: n.length - seen.size,
    backward: n.filter((v, i) => i && v < n[i - 1]).length,
    other,
    end: +(all.map((l) => new RegExp(`^${tag}-END-(\\d+)#`).exec(l)?.[1]).find(Boolean) ?? 0)
  }
}
{
  // The checker must see one lost and one doubled line.
  const g = Array.from({ length: 50 }, (_, i) => `P${i + 1}# abcdefghijklmnopqrstuvwxyz`)
  need(
    lines(g, 'P').missing === 0 &&
      lines(g.toSpliced(20, 1), 'P').missing === 1 &&
      lines(g.toSpliced(20, 0, g[20]), 'P').repeated === 1,
    'line checker is blind'
  )
}
/** A count another process is rewriting; an empty read is tried again. */
const count = (f) => {
  for (const end = Date.now() + 1500; Date.now() < end;) {
    const v = +text(f)
    if (v) {
      return v
    }
  }
  return 0
}
// The hosted Intel Mac can't start the app in time beside a terminal that prints without pause.
const LIGHT = process.platform === 'darwin' && process.arch === 'x64'
const node = process.execPath,
  gen = join(L.HERE, 'gen.cjs')
const cmd = (...a) => (WIN ? '& ' : '') + a.map((x) => `"${x}"`).join(' ')
const pick = async (o, tabId) => {
  const t = o.page.locator(`[data-testid="sortable-tab"][data-tab-id="${tabId}"]`).first()
  await t.click({ timeout: LIGHT ? 90000 : 10000 })
  await o.page
    .locator(`.terminal-pane-root[data-terminal-tab-id="${tabId}"] .xterm`)
    .first()
    .waitFor()
  await sleep(900)
}
const clear = async (o) => {
  for (
    let i = 0;
    i < 4 && (await o.page.locator('[role=dialog]:visible, [role=alertdialog]:visible').count());
    i++
  ) {
    await o.page.keyboard.press('Escape')
    await sleep(300)
  }
}
const contents = async (o, tabId) => {
  await clear(o)
  await pick(o, tabId)
  return until(
    'a readable terminal',
    async () => {
      const d = await dump(o.page)
      return d.lines.length && d
    },
    20000,
    500
  )
}
const terms = async (o) => (await o.rpc('terminal.list', {})).terminals
const handle = async (o, T) =>
  (
    await until(
      `terminal ${T.name}`,
      async () => (await terms(o)).find((x) => x.tabId === T.tabId),
      30000
    )
  ).handle
const send = async (o, T, t) =>
  o.rpc('terminal.send', { terminal: await handle(o, T), text: t, enter: true })
const pidCmd = (f) => (WIN ? `$PID | Out-File -Encoding ascii "${f}"` : `echo $$ > "${f}"`)
const askPid = async (o, T) => {
  const f = join(o.x, `${T.name}.pid`)
  fs.rmSync(f, { force: true })
  await send(o, T, pidCmd(f))
  return until(`${T.name} answers`, () => +text(f), 30000)
}
const make = async (o, name) => {
  const { terminal } = await o.rpc(
    'terminal.create',
    {
      worktree: `id:${o.wt}`,
      title: name,
      focus: true,
      presentation: 'focused',
      ...(WIN ? { shell: 'powershell.exe' } : {})
    },
    60000
  )
  const T = { name }
  T.tabId =
    terminal.tabId ??
    (await until(
      'its tab',
      async () => (await terms(o)).find((x) => x.handle === terminal.handle)?.tabId
    ))
  await sleep(WIN ? 4000 : 1500)
  T.pid = await askPid(o, T)
  return T
}
const vault = async (o) => {
  const status = await until(
    'search index is ready',
    async () => {
      const s = await o.rpc('aiVault.searchStatus', {})
      o.lastStatus = s
      return /current|ready|idle/.test(j(s)) && !/"(indexing|building)":true/.test(j(s)) && s
    },
    120000,
    1500
  ).catch((e) => ({ error: e.message, last: o.lastStatus }))
  const r = await o.rpc('aiVault.listSessions', { unlimited: true, force: true }, 120000),
    all = r.sessions ?? r.result?.sessions ?? []
  const row = (s) => [
    s.agent,
    s.sessionId,
    s.title,
    s.messageCount,
    s.totalTokens,
    s.cwd,
    s.branch,
    s.model
  ]
  const list = all
    .filter((s) => !/hello from round|count-up for|after the switch/.test(j(s)))
    .map(row)
    .sort((a, b) => (j(a) < j(b) ? -1 : 1))
  const search = {}
  for (const q of ['daemon', '検索', 'useAppStore', 'spool replay', 'café']) {
    const x = await o.rpc(
      'aiVault.searchSessions',
      { query: q, scope: 'all', freshness: 'wait-until-current', limit: 50 },
      120000
    )
    search[q] = (x.results ?? x.sessions ?? x.hits ?? []).map((h) => [
      h.agent ?? h.session?.agent,
      h.sessionId ?? h.session?.sessionId,
      h.title ?? h.session?.title,
      h.score
    ])
  }
  return { status, list, search, chats: all.length - list.length }
}
const chatText = async (o, id) => j(await o.rpc('agent.read', { id, limit: 50 }), 1e6)
const say1 = async (o, C, t) => {
  await o.rpc('agent.send', { id: C.id, text: t }, 60000)
  await until(
    `the chat answers ${t}`,
    async () => {
      const s = await chatText(o, C.id)
      return s.includes(t) && s.split('Stub reply.').length - 1 > C.replies
    },
    90000,
    700
  )
  C.replies = (await chatText(o, C.id)).split('Stub reply.').length - 1
}

const stubPids = (o) =>
  [...new Set(text(join(o.x, 'stub.jsonl')).split('\n').filter(Boolean).map((l) => JSON.parse(l).pid))]
/** Live stand-in agents by session, from the system's own process list. */
const agents = (o, all = L.procs()) => {
  const known = new Set(stubPids(o)),
    by = {}
  for (const p of all.filter((x) => known.has(x.pid) && /claude-stub/.test(x.cmd ?? ''))) {
    const s = /--(?:session-id|resume)[= ]"?([0-9a-f-]{36})/.exec(p.cmd)?.[1]
    if (s) {
      ;(by[s] ??= []).push(p.pid)
    }
  }
  return by
}
const chatRow = async (o, id) =>
  ((await o.rpc('agent.list', {})).agents ?? []).find((a) => a.orcaSessionId === id)
const readChat = (o, id) => o.rpc('agent.read', { id, limit: 50 })
const steps = (o) => text(join(o.x, 'stub.jsonl.count')).split('\n').filter(Boolean).length
/** Sends the approval the first answer asks for, as `orca plugin dev --approve` does. */
const loadPlugin = async (o) => {
  const path = join(o.ud, 'plug')
  if (!fs.existsSync(path)) {
    fs.mkdirSync(path)
    fs.cpSync(join(L.HERE, 'plugin'), path, { recursive: true })
  }
  try {
    return await o.rpc('plugins.devLoad', { path }, 60000)
  } catch (e) {
    const f = /"approvalFingerprint":"([^"]+)"/.exec(e.full ?? '')?.[1]
    need(f, e.full ?? e.message)
    return o.rpc('plugins.devLoad', { path, approvalFingerprint: f }, 60000)
  }
}
/** Runs the plugin's worker inside the app; the answer holds one line for each API it tried. */
const usePlugin = async (o) => {
  const v = await o.rpc('plugins.invokeCommand', { pluginKey: o.plugin, commandId: 'all' }, 120000)
  const x = v?.apis ? v : (v?.result ?? v?.value)
  need(x?.apis, j(v, 600))
  return x
}
const dbErrors = (o) =>
  [
    ...new Set(
      `${o.log}\n${
        fs.existsSync(join(o.ud, 'logs'))
          ? fs
              .readdirSync(join(o.ud, 'logs'), { recursive: true })
              .filter((f) => f.endsWith('.log'))
              .map((f) => text(join(o.ud, 'logs', f)).slice(-2e6))
              .join('\n')
          : ''
      }`
        .split('\n')
        .filter((l) =>
          /SQLITE_|malformed|quarantin|newer version of Orca|database disk image|schema.{0,30}(newer|unsupported)|unhandled|uncaught/i.test(
            l
          )
        )
        .map((l) => l.replace(/^[\d:.TZ\s[\]-]+/, '').slice(0, 260))
    )
  ].slice(0, 20)
async function session(spec) {
  // q-<kind>: the same up to the check of the fast terminal, and each start is equally cold.
  const quick = spec.startsWith('q-'),
    kind = spec.replace('q-', '')
  const id = `${round}-${spec}`,
    r = {
      id,
      kind,
      round: +round,
      os: `${process.platform}-${process.arch}`,
      steps: [],
      notes: {}
    },
    n = r.notes
  const step = async (name, f, fatal) => {
    const t = Date.now()
    try {
      let late
      const v = await Promise.race([
        f(),
        new Promise((_, no) => {
          late = setTimeout(
            () => {
              if (process.platform === 'darwin') {
                L.sh('/usr/sbin/screencapture', ['-x', join(OUT, `${id}-screen.png`)])
              }
              no(new Error(`no end after 8 minutes; ${o.log.slice(-500)}`))
            },
            LIGHT ? 1200000 : 480000
          )
        })
      ]).finally(() => clearTimeout(late))
      r.steps.push({ name, ok: true, ms: Date.now() - t })
      say('PASS', id, name, j(v ?? '', 700))
      return v
    } catch (e) {
      r.steps.push({ name, ok: false, error: String(e.message ?? e).slice(0, 900) })
      say('FAIL', id, name, String(e.stack ?? e).slice(0, 1500))
      await o.shot(`${id}-${name.replace(/\W+/g, '-').slice(0, 40)}`)
      if (fatal) {
        throw e
      }
    }
  }
  const [first, second] = {
    control: [OLD, OLD],
    upgrade: [OLD, NEW],
    reverse: [NEW, OLD],
    newnew: [NEW, NEW],
    chatlog: [process.env.CHATLOG, process.env.CHATLOG],
    chatfix: [process.env.CHATFIX, process.env.CHATFIX],
    chatmix: [process.env.CHATLOG, process.env.CHATFIX],
    chatold: [process.env.CHATFIX, process.env.CHATLOG],
    prev: [process.env.PREV, OLD]
  }[kind]
  const o = new Orca(L.newProfile(id)),
    T = {},
    C = { replies: 0 }
  let before, plug
  const base = new Set(L.procs().map((p) => p.pid))
  const ours = () => L.procs().filter((p) => !base.has(p.pid))
  L.sh(process.execPath, [join(L.HERE, 'sessions.mjs'), join(o.ud, 'home'), '7', '1'])
  try {
    await step(
      `${first} set up`,
      async () => {
        n.install1 = L.install(first)
        await o.open()
        need(o.version === first, `version ${o.version}`)
        await sleep(3000)
        await clear(o)
        for (const k of ['a', 'b', 'p', 'f', 'h']) {
          T[k] = await make(o, k)
        }
        await send(o, T.a, `clear; ${cmd(node, gen, 'fixed', o.x)}`)
        return {
          ready: o.readyMs,
          wt: o.wt,
          terminals: (await terms(o)).map((t) => j(t, 260)).slice(0, 1)
        }
      },
      true
    )
    await step('a chat answers', async () => {
      const l = await o.rpc(
        'agent.launch',
        {
          agent: 'claude',
          target: { kind: 'existing', worktree: `id:${o.wt}` },
          surface: 'chat',
          prompt: { text: `hello from round ${id}`, delivery: 'submit' }
        },
        90000
      )
      C.launch = j(l, 900)
      const a = await until(
        'the chat is listed',
        async () => {
          const x = await o.rpc('agent.list', {})
          const all = x.agents ?? x.items ?? x.conversations ?? []
          C.raw = j(x, 600)
          return all.find((y) => /chat|structured/.test(j(y))) ?? all[0]
        },
        60000,
        700
      )
      C.id = a.orcaSessionId
      await until(
        'its first answer',
        async () => (await chatText(o, C.id)).includes('Stub reply.'),
        90000,
        700
      ).catch(async (e) => {
        throw new Error(
          `${e.message} ${C.launch} ${C.raw} ${(await chatText(o, C.id).catch(String)).slice(0, 500)}`
        )
      })
      C.replies = 1
      await say1(o, C, 'second message')
      return { id: C.id }
    })
    await step('messages between terminals', async () => {
      const [a, b] = [await handle(o, T.a), await handle(o, T.b)]
      await o.rpc('orchestration.send', {
        to: b,
        from: a,
        subject: `mail ${id}`,
        body: 'before the switch'
      })
      const c = j(await o.rpc('orchestration.check', { terminal: b, all: true }), 1e5)
      need(c.includes(`mail ${id}`), c.slice(0, 500))
    })
    plug = await step('a plugin runs', async () => {
      o.plugin = (await loadPlugin(o)).pluginKey
      need(o.plugin, 'the plugin has no key')
      const x = await usePlugin(o)
      fs.writeFileSync(join(OUT, `${id}-plugin-1.json`), JSON.stringify(x, null, 1))
      n.plugin1 = x
      need(Object.keys(x.apis).length > 40, j(x))
      return x
    })
    before = await step('session list and search', async () => {
      const v = await vault(o)
      need(
        v.list.length > 50 && v.search.daemon.length > 5,
        j([v.list.length, Object.entries(v.search).map(([k, x]) => [k, x.length]), v.status])
      )
      n.before = { sessions: v.list.length, hits: Object.values(v.search).map((x) => x.length) }
      fs.writeFileSync(join(OUT, `${id}-vault-1.json`), j(v, 1e7))
      return n.before.sessions && v
    })
    await step(
      'heavy and steady output are running',
      async () => {
        await send(o, T.p, cmd(node, gen, 'paced', o.x))
        if (!LIGHT) {
          await send(o, T.f, cmd(node, gen, 'flood', o.x))
        }
        await until(
          'both write',
          () => count(join(o.x, 'paced.at')) > 60 && (LIGHT || count(join(o.x, 'flood.at')) > 1000),
          30000
        )
        await pick(o, T.f.tabId)
        await sleep(4000)
        await send(o, T.h, cmd(node, gen, 'heavy', o.x))
        await pick(o, T.h.tabId)
        await sleep(4000)
      },
      true
    )
    const A = {}
    await step(
      'an agent is at work',
      async () => {
        const known = new Set(((await o.rpc('agent.list', {})).agents ?? []).map((a) => a.orcaSessionId))
        await o.rpc(
          'agent.launch',
          {
            agent: 'claude',
            target: { kind: 'existing', worktree: `id:${o.wt}` },
            surface: 'chat',
            prompt: { text: `count-up for ${id}`, delivery: 'submit' }
          },
          90000
        )
        A.id = (
          await until(
            'its chat is listed',
            async () =>
              ((await o.rpc('agent.list', {})).agents ?? []).find(
                (a) => a.kind === 'chat' && a.orcaSessionId && !known.has(a.orcaSessionId)
              ),
            60000,
            500
          )
        ).orcaSessionId
        await until('it streams', () => steps(o) > 10, 60000)
        A.live = agents(o)
        need(Object.keys(A.live).length, `no agent process ${text(join(o.x, 'stub.jsonl')).slice(-900)}`)
        return { id: A.id, live: A.live, state: (await readChat(o, A.id)).state }
      },
      true
    )
    n.daemons1 = o.daemons()
    n.bun1 = [...new Set(ours().filter((p) => /orca-runtime/.test(p.cmd ?? '')).map((p) => L.kindOf(p, o.ud)))]
    A.stepsAtQuit = steps(o)
    n.atQuit = { paced: count(join(o.x, 'paced.at')), flood: count(join(o.x, 'flood.at')) }
    const reopen = async (v, swap) => {
      const q = await o.quit(),
        at = count(join(o.x, 'paced.at'))
      need(!q.forced, `the app did not quit ${j(q)}`)
      const i = swap ? L.install(v) : null
      if (quick && process.platform === 'linux') {
        L.sh('sudo', ['rsync', '-a', '--delete', '--ignore-times', `/pkg/${v}/`, '/opt/Orca/'])
        L.sh('sudo', ['sh', '-c', 'sync; echo 3 > /proc/sys/vm/drop_caches'])
      } else if (quick && +round < 800) {
        L.sh('sudo', ['/usr/sbin/purge'])
      }
      await sleep(1500)
      const steady = count(join(o.x, 'paced.at')) - at
      const heavyAtOpen = swap ? count(join(o.x, 'heavy.at')) : 0
      await o.open()
      need(o.version === v, `version ${o.version}`)
      if (swap) {
        // The fast terminal is on screen; it stops soon after it is drawn, so its last 5,000 rows hold the moment of the switch.
        await until(
          'the fast terminal is drawn',
          async () =>
            /H\d+#/.test(
              await o.page
                .locator(`.terminal-pane-root[data-terminal-tab-id="${T.h.tabId}"] .xterm-rows`)
                .first()
                .innerText({ timeout: 2000 })
            ),
          30000,
          50
        ).catch((e) => (n.heavyNotDrawn = e.message))
        n.heavyDrawn = count(join(o.x, 'heavy.at'))
        await sleep(700)
        fs.writeFileSync(join(o.x, 'heavy.stop'), '')
        n.atQuit.heavy = heavyAtOpen
      }
      await sleep(8000)
      await clear(o)
      return {
        q,
        i,
        steadyWhileClosed: steady,
        ready: o.readyMs,
        daemons: o.daemons(),
        bun: [...new Set(ours().filter((p) => /orca-runtime/.test(p.cmd ?? '')).map((p) => L.kindOf(p, o.ud)))]
      }
    }
    await step(
      `closed, ${second} put in place, opened`,
      async () => (n.switch = await reopen(second, true)),
      true
    )
    const shells = async () => {
      for (const k of ['a', 'b']) {
        need(alive(T[k].pid), `shell ${k} ${T[k].pid} is gone`)
        const p = await askPid(o, T[k])
        need(p === T[k].pid, `shell ${k} was ${T[k].pid}, answers ${p}`)
      }
    }
    await step('the running agent ends or is cleaned up', async () => {
      const seen = { states: [], most: {} }
      n.agent = seen
      const end = Date.now() + 180000
      seen.stepsAtQuit = A.stepsAtQuit
      seen.stepsAtOpen = steps(o)
      let last
      while (Date.now() < end) {
        for (const [s, pids] of Object.entries(agents(o))) {
          seen.most[s] = Math.max(seen.most[s] ?? 0, pids.length)
        }
        last = await readChat(o, A.id)
        const row = await chatRow(o, A.id),
          at = `${last.state ?? '-'}/${row?.state ?? '-'}`
        if (seen.states.at(-1) !== at) {
          seen.states.push(at)
        }
        if (last.state !== 'working' && row?.state !== 'working') {
          break
        }
        await sleep(2000)
      }
      seen.steps = steps(o)
      seen.runs = text(join(o.x, 'stub.jsonl')).split('\n').filter((l) => /count-up|--resume|--session-id/.test(l)).length
      seen.outcome = j(last, 1e6).includes('Step ') ? 'text kept' : 'text gone'
      seen.tail = j(last.entries?.slice(-2), 500)
      need(!/working/.test(seen.states.at(-1)), `still working ${j(seen)}`)
      need(Object.values(seen.most).every((x) => x === 1), `two agents in one chat ${j(seen)}`)
      await o.rpc('agent.send', { id: A.id, text: 'after the switch' }, 60000)
      await until(
        'the agent answers again',
        async () => j(await readChat(o, A.id), 1e6).includes('Stub reply.'),
        90000,
        700
      )
      return seen
    })
    await step('the same shells answer', shells)
    await step('no line lost or repeated', async () => {
      await sleep(4000)
      n.lines = {}
      for (const [k, name, tag] of [
        ['h', 'heavy', 'H'],
        ['p', 'paced', 'P'],
        ['f', 'flood', 'F']
      ].slice(0, quick ? 1 : LIGHT ? 2 : 3)) {
        need(name === 'heavy' || alive(+text(join(o.x, `${name}.pid`))), `${name} was ended`)
        fs.writeFileSync(join(o.x, `${name}.stop`), '')
        const last = await until(
          `${name} ends`,
          () => text(join(o.x, `${name}.last`)) && JSON.parse(text(join(o.x, `${name}.last`))),
          60000
        )
        await sleep(3000)
        const d = await contents(o, T[k].tabId)
        fs.writeFileSync(join(OUT, `${id}-${name}.txt`), d.lines.map((l) => l[0]).join('\n'))
        const w = lines(
          d.lines.map((l) => l[0]),
          tag
        )
        n.lines[name] = {
          ...w,
          written: last.n,
          atQuit: n.atQuit[name],
          coversSwitch: w.first <= (name === 'heavy' ? n.heavyDrawn : n.atQuit[name])
        }
      }
      const bad = Object.values(n.lines).some(
        (w) => w.missing || w.last !== w.written || w.end !== w.written
      )
      need(!bad && (quick || n.lines.paced.coversSwitch) && n.lines.heavy.coversSwitch, j(n.lines))
      return n.lines
    })
    if (quick) {
      return
    }
    await step('the old contents are there', async () => {
      const d = await contents(o, T.a.tabId),
        f = d.lines
          .map((l) => /^fixed (\d+) 日本 café$/.exec(l[0])?.[1])
          .filter(Boolean)
          .map(Number)
      n.fixed = f.length
      need(
        f.length === 300 && f.every((v, i) => v === i + 1),
        `${f.length} of 300, ${j(d.lines.slice(-5).map((l) => l[0]))}`
      )
    })
    const data = async (w) => {
      await step(`${w}: chat history and a new answer`, async () => {
        const s = await until(
          'history',
          async () => {
            const x = await chatText(o, C.id)
            return x.includes('second message') && x
          },
          60000,
          700
        )
        need(
          s.includes(`hello from round ${id}`) && s.split('Stub reply.').length - 1 === C.replies,
          `replies ${s.split('Stub reply.').length - 1} of ${C.replies}`
        )
        await say1(o, C, `message ${w}`)
      })
      await step(`${w}: the plugin runs`, async () => {
        const x = await usePlugin(o)
        fs.writeFileSync(join(OUT, `${id}-plugin-${w}.json`), JSON.stringify(x, null, 1))
        n[`plugin-${w}`] = x
        need(plug, 'nothing to compare')
        need(Object.keys(x.apis).length === Object.keys(plug.apis).length, j(x))
        need(x.bun, `the worker is not on Bun: ${x.exe}`)
        return x.exe
      })
      await step(`${w}: old message kept, new one arrives`, async () => {
        const [a, b] = [await handle(o, T.a), await handle(o, T.b)]
        const c = j(await o.rpc('orchestration.check', { terminal: b, all: true }), 1e6)
        need(c.includes(`mail ${id}`), `old mail is gone: ${c.slice(0, 400)}`)
        await o.rpc('orchestration.send', { to: b, from: a, subject: `mail2 ${w} ${id}` })
        need(
          j(await o.rpc('orchestration.check', { terminal: b, all: true }), 1e6).includes(
            `mail2 ${w} ${id}`
          ),
          'new mail did not arrive'
        )
      })
      await step(`${w}: same session list and search`, async () => {
        const v = await vault(o)
        fs.writeFileSync(join(OUT, `${id}-vault-${w}.json`), j(v, 1e7))
        need(before, 'nothing to compare')
        const a = before.list.map((x) => j(x)),
          b = v.list.map((x) => j(x))
        const gone = a.filter((x) => !b.includes(x)),
          extra = b.filter((x) => !a.includes(x))
        const s = Object.keys(before.search).filter(
          (q) =>
            j(before.search[q].map((h) => j(h.slice(0, 3))).sort(), 1e6) !==
            j(v.search[q].map((h) => j(h.slice(0, 3))).sort(), 1e6)
        )
        need(
          !gone.length && !extra.length && !s.length && v.chats >= before.chats,
          j({
            gone: gone.slice(0, 2),
            extra: extra.slice(0, 2),
            goneCount: gone.length,
            extraCount: extra.length,
            search: s,
            chats: [before.chats, v.chats]
          })
        )
        return { sessions: b.length, chats: v.chats }
      })
    }
    await data('after')
    await step('a new terminal', async () => {
      T.n = await make(o, 'n')
      return { pid: T.n.pid }
    })
    if (kind !== 'control') {
      await step('quit and open again', async () => {
        n.again = await reopen(second, false)
        await shells()
        need((await askPid(o, T.n)) === T.n.pid, 'the new terminal has another shell')
        const d = await contents(o, T.a.tabId)
        need(d.lines.filter((l) => /^fixed \d+ /.test(l[0])).length === 300, 'contents')
        return n.again
      })
    }
    if (kind !== 'control') {
      await data('again')
    }
    n.errors = dbErrors(o)
    if (n.errors.length) {
      say('log lines', j(n.errors, 3000))
    }
    await step('closing the chats ends their agents', async () => {
      for (const c of [C.id, A.id]) {
        await o.rpc('agentSession.close', { sessionId: c }, 60000)
      }
      await until('the agents end', () => !Object.keys(agents(o)).length, 60000, 1000).catch((e) => {
        throw new Error(`${e.message} ${j(agents(o))}`)
      })
    })
    await step('the app quits', async () => {
      const q = await o.quit()
      need(!q.forced, j(q))
      return q
    })
    await step('no process is left over', async () => {
      await sleep(30000)
      const all = ours()
      n.leftFull = all.map((p) => L.kindOf(p, o.ud)).sort()
      n.left = [...new Set(all.filter((p) => L.isOurs(p, o.ud)).map(L.nameOf))].sort()
      n.agentsLeft = agents(o, all)
      need(!Object.keys(n.agentsLeft).length, `agents left ${j(n.agentsLeft)} ${j(n.left, 3000)}`)
      need(o.daemons().length === 1, `terminal services ${j(o.daemons())}`)
      return n.left
    })
  } catch (e) {
    r.stopped = String(e.message ?? e).slice(0, 400)
    n.errors ??= dbErrors(o)
  } finally {
    try {
      fs.writeFileSync(join(OUT, `${id}-app.log`), o.log.slice(-3e6))
    } catch {}
    if (/^chat/.test(kind)) {
      const logs = fs.readdirSync(o.ud, { recursive: true }).filter((x) => /daemon.*\.log$/i.test(x))
      const all = logs.flatMap((f) => text(join(o.ud, f)).split('\n')).filter((l) => /relay-attach/.test(l))
      fs.writeFileSync(join(OUT, `${id}-service.txt`), all.join('\n'))
      for (const m of o.log.matchAll(/\[kept-retry\] (\{.*\})/g)) {
        say('TRACE', id, m[1])
      }
    }
    try {
      o.destroy()
    } catch (e) {
      say('destroy', e.message)
    }
    fs.writeFileSync(join(OUT, `${id}.json`), JSON.stringify(r, null, 1))
    await sleep(2000)
  }
  say('SESSION', id, r.steps.filter((s) => s.ok).length, 'of', r.steps.length, r.stopped ?? '')
}
for (const k of kinds) {
  await session(k)
}
process.exit(0)
