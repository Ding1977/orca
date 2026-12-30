// node judge-takeover.mjs <dir...>: applies TAKEOVER.md
import * as fs from 'node:fs'
import { join } from 'node:path'
const all = process.argv.slice(2).flatMap((d) =>
  fs
    .readdirSync(d, { recursive: true })
    .filter((f) => /(^|[\\/])[1-9]\d*-t-\w+\.json$/.test(f))
    .map((f) => JSON.parse(fs.readFileSync(join(d, f), 'utf8')))
)
const KINDS = [
  'control',
  'upgrade',
  'reverse',
  'main',
  'mainrev',
  'pub',
  'pubbusy',
  'controlbusy',
  'fixup',
  'fixupbusy',
  'fixself',
  'fixselfbusy'
]
const tally = (a) => a.reduce((m, x) => ((m[x] = (m[x] ?? 0) + 1), m), {})
for (const os of [...new Set(all.map((r) => r.os))].sort()) {
  const of = (k) => all.filter((r) => r.os === os && r.kind === k).sort((a, b) => a.round - b.round)
  const block = [],
    unproven = [],
    also = [],
    failedAt = {},
    hashes = {}
  const hasFix = all.some((r) => r.os === os && r.kind.startsWith('fix')),
    today = []
  // A process kind, or a number of them, that no control session leaves.
  const most = {}
  for (const r of [...of('control'), ...of('controlbusy')]) {
    for (const [k, v] of Object.entries(tally(r.notes.left ?? []))) {
      most[k] = Math.max(most[k] ?? 0, v)
    }
  }
  console.log(`\n== ${os}; left after control ${JSON.stringify(most)}`)
  for (const k of KINDS) {
    const s = of(k)
    if (!s.length && (/^(main|pub|fix|controlbusy)/.test(k) || of('pub').length || hasFix)) {
      continue
    }
    const took = s.filter((r) => r.notes.took).length
    console.log(
      `${k}: ${s.length} sessions, steps ${s.flatMap((r) => r.steps).filter((x) => x.ok).length} of ${s.flatMap((r) => r.steps).length}, took over in ${took}`
    )
    const found = []
    for (const r of s) {
      const n = r.notes
      for (const i of [n.install1, ...n.opens.map((e) => e.install)].filter(Boolean)) {
        ;(hashes[i.v] ??= new Set()).add(i.runtime)
      }
      for (const x of r.steps.filter((y) => !y.ok)) {
        found.push(`round ${r.round} ${x.name}: ${x.error.slice(0, 400)}`)
      }
      const more = Object.entries(tally(n.left ?? [])).filter(([p, v]) => v > (most[p] ?? 0))
      if (more.length && !k.startsWith('control')) {
        found.push(`round ${r.round} leaves ${JSON.stringify(more)}`)
      }
      for (const e of n.opens) {
        console.log(
          `  round ${r.round} open ${e.i}: ${e.before?.app} ${e.before?.pid} -> ${e.after?.map((d) => `${d.app} ${d.pid}`)}; ${e.said?.took ?? `kept: ${e.said?.kept.join(' | ') || '-'}`}; fallback ${e.said?.fallback.join() || '-'}; ready ${e.ready} ms, lines on screen ${e.drawn} ms; missing/repeated ${Object.entries(
            e.lines ?? {}
          )
            .map(
              ([w, l]) =>
                `${w} ${l.missing}/${l.repeated}${l.covers ? '' : ' (not back to the quit)'}`
            )
            .join(', ')}`
        )
      }
      if (n.alone) {
        console.log(`    preparation alone, ms ${JSON.stringify(n.alone)}`)
      }
      if (n.opens[0]?.seed) {
        console.log(`    prepared beforehand, ms ${JSON.stringify(n.opens[0].seed)}`)
      }
      console.log(
        `    first start: fallback ${n.first?.fallback?.join() || '-'}; service ${n.service1?.map((x) => x.cmd.slice(0, 110))}`
      )
    }
    found.forEach((f) => console.log(`  FAIL ${f}`))
    failedAt[k] = found
    if (s.length !== 3) {
      block.push(`${k} has ${s.length} of 3 rounds`)
    }
    if (/^(upgrade|reverse|pub)/.test(k) && !hasFix) {
      block.push(...found.map((f) => `${k} ${f}`))
      if (took < 2) {
        unproven.push(`${k} took over in ${took} of ${s.length}`)
      }
    } else if (k.startsWith('fix')) {
      block.push(...found.map((f) => `${k} ${f}`))
      for (const r of s) {
        if (!(r.notes.tookAt <= 2 && r.notes.tookAt)) {
          block.push(`${k} round ${r.round} took over at open ${r.notes.tookAt}`)
        }
      }
      const now = of(k.endsWith('busy') ? 'pubbusy' : 'pub')
      const longest = (a, i) =>
        Math.max(
          ...a
            .filter((r) => r.notes.opens[i])
            .map((r) =>
              typeof r.notes.opens[i].drawn === 'number' ? r.notes.opens[i].drawn : Infinity
            )
        )
      for (
        let i = 0;
        i < 4 && s.some((r) => r.notes.opens[i]) && now.some((r) => r.notes.opens[i]);
        i++
      ) {
        const [x, y] = [longest(s, i), longest(now, i)]
        today.push([x <= y, `${k} open ${i + 1}: longest ${x} against ${y} ms today`])
      }
      if (!now.length) {
        today.push([false, `${k}: nothing to compare with`])
      }
      const waits = s.flatMap((r) => r.notes.opens.flatMap((e) => e.said?.waits ?? []))
      const limit = os.endsWith('arm64') ? 5100 : 1000
      today.push([
        waits.length > 0 && Math.max(...waits) <= limit,
        `${k} waits for the copy ${waits} ms, limit ${limit}`
      ])
      // The first open after an update against an open with nothing to take over, same load.
      const base = of(k.endsWith('busy') ? 'controlbusy' : 'control')
      const mid = (a) => a.toSorted((x, y) => x - y)[Math.floor(a.length / 2)]
      const drawn = (a) =>
        a.map((r) => r.notes.opens[0]?.drawn).map((x) => (typeof x === 'number' ? x : Infinity))
      const [mine, plain] = [drawn(s), drawn(base)]
      console.log(
        `  first open, lines on screen ms: ${mine} against ${plain} with nothing to take over; copy ready by ${s.map((r) => r.notes.opens[0]?.copyReadyBy ?? '-')}`
      )
      if (!(mid(mine) <= mid(plain) + 2000)) {
        block.push(`${k} first open is slower: median ${mid(mine)} against ${mid(plain)} ms`)
      }
    } else if (found.length) {
      also.push(`${k}: ${found.length}`)
    }
  }
  const h = Object.values(hashes).map((x) => [...x])
  // TAKE and TAKE2 are one commit; there each open proved its version instead.
  if (
    (!hasFix && h.some((x) => x.length !== 1)) ||
    (!hasFix && new Set(h.flat()).size !== h.length)
  ) {
    block.push(`the runtime hashes do not prove which build ran ${JSON.stringify(h)}`)
  }
  // Counted apart: starts of each build that had to prepare a new copy, and how many ran out of time.
  const late = {}
  for (const r of all.filter((x) => x.os === os)) {
    for (const e of [
      { said: r.notes.first, v: r.notes.first && r.notes.daemons1?.[0]?.app },
      ...r.notes.opens.map((x) => ({ ...x, v: r.notes.second }))
    ]) {
      const c = (late[`${e.v} ${e.i ? `open ${e.i}` : 'first start'}`] ??= [0, 0])
      c[1]++
      c[0] +=
        e.said?.fallback?.includes('deadline') || e.said?.kept?.some((x) => /deadline/.test(x))
          ? 1
          : 0
    }
  }
  console.log(`preparation timed out, of starts: ${JSON.stringify(late)}`)
  if (also.length) {
    console.log(`failures without the PRs: ${also.join('; ')}`)
  }
  for (const [met, what] of today) {
    console.log(`  ${met ? 'met' : 'NOT MET'} ${what}`)
  }
  if (hasFix) {
    console.log(
      `NOT LONGER THAN TODAY ${os}: ${today.length && today.every(([met]) => met) ? 'MET' : 'NOT MET'}`
    )
  }
  console.log(
    `VERDICT ${os}: ${block.length ? `NOT PASSED\n  ${block.join('\n  ')}` : unproven.length ? `NOT PROVEN\n  ${unproven.join('\n  ')}` : 'PASS'}`
  )
}
