// RULE.md: node judge.mjs <dir with mem-*.json and checks.txt>
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const OVER = 226,
  Z = 1.96,
  SIZE_LIMIT = 8,
  FEW = 20
export const RUNNERS = 6,
  PER_RUNNER = 320
const sum = (a) => a.reduce((x, y) => x + y, 0)
const mean = (a) => sum(a) / a.length
const p95 = (a) => a.toSorted((x, y) => x - y)[Math.ceil(a.length * 0.95) - 1]
const wilson = (k, n) => {
  const p = k / n,
    d = 1 + Z ** 2 / n,
    c = p + Z ** 2 / (2 * n),
    h = Z * Math.sqrt((p * (1 - p)) / n + Z ** 2 / (4 * n * n))
  return [(c - h) / d, (c + h) / d]
}
/** Upper end of Newcombe's two-sided 95 % interval for fix minus main. */
const rateBound = (kf, nf, km, nm) => {
  const f = kf / nf,
    m = km / nm
  return f - m + Math.sqrt((wilson(kf, nf)[1] - f) ** 2 + (m - wilson(km, nm)[0]) ** 2)
}
/** A fixed seed, so the same records always give the same verdict. */
const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
/** runners: [{ main: [KB], fix: [KB] }] */
export function judge(runners, resamples = 10000) {
  const all = (v) => runners.flatMap((r) => r[v])
  const peaks = (v) => runners.map((r) => r[v].filter((x) => x > OVER))
  const [m, f, pm, pf] = [all('main'), all('fix'), peaks('main'), peaks('fix')]
  const [km, kf] = [pm.flat().length, pf.flat().length]
  const checks = []
  const limit = km / m.length < 0.08 ? 3 : 5
  const bound = 100 * rateBound(kf, f.length, km, m.length)
  checks.push({
    ok: bound <= limit,
    what: `over ${OVER} KB: main ${km} of ${m.length}, fix ${kf} of ${f.length}; upper bound of the difference ${bound.toFixed(2)} points, limit ${limit}`
  })
  if (kf > 0) {
    const [top, base] = [Math.max(...f), km ? Math.max(...m) : OVER]
    checks.push({
      ok: top <= base + SIZE_LIMIT,
      what: `largest: main ${Math.max(...m)}, fix ${top} KB, limit ${base + SIZE_LIMIT}`
    })
  }
  if (km >= FEW && kf >= FEW) {
    const rnd = random(1)
    const again = (groups) => groups.flatMap((g) => g.map(() => g[Math.floor(rnd() * g.length)]))
    const d = { mean: [], p95: [] }
    for (let i = 0; i < resamples; i++) {
      const [a, b] = [again(pf), again(pm)]
      d.mean.push(mean(a) - mean(b))
      d.p95.push(p95(a) - p95(b))
    }
    for (const [name, fn] of [
      ['mean', mean],
      ['p95', p95]
    ]) {
      const upper = d[name].sort((x, y) => x - y)[Math.ceil(resamples * 0.975) - 1]
      checks.push({
        ok: upper <= SIZE_LIMIT,
        what: `${name} of the peaks over ${OVER} KB: main ${fn(pm.flat()).toFixed(1)}, fix ${fn(pf.flat()).toFixed(1)} KB; upper bound of the difference ${upper.toFixed(2)}, limit ${SIZE_LIMIT}`
      })
    }
  }
  return checks
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = readdirSync(process.argv[2], { recursive: true }).map((f) =>
    join(process.argv[2], String(f))
  )
  const got = files
    .filter((f) => /mem-\d+\.json$/.test(f))
    .map((f) => JSON.parse(readFileSync(f, 'utf8')))
  const checks = []
  const whole = got.filter((r) => r.main.length + r.fix.length + r.bad.length === 2 * PER_RUNNER)
  checks.push({
    ok: whole.length >= 4,
    what: `complete runners ${whole.length} of ${RUNNERS}, at least 4`
  })
  for (const r of got) {
    console.log(
      `runner ${r.id} (${r.cpu}): over ${OVER} KB main ${r.main.filter((x) => x > OVER).length} of ${r.main.length}, fix ${r.fix.filter((x) => x > OVER).length} of ${r.fix.length}; largest ${Math.max(...r.main)} and ${Math.max(...r.fix)}`
    )
    checks.push({
      ok: r.bad.length === 0,
      what: `runner ${r.id}: runs without a number, not attached or with wrong lines: ${r.bad.length} ${JSON.stringify(r.bad.slice(0, 2))}`
    })
  }
  if (whole.length) {
    checks.push(...judge(whole))
  }
  const old = files
    .filter((f) => f.endsWith('checks.txt'))
    .flatMap((f) => readFileSync(f, 'utf8').split('\n'))
    .filter((l) => /^(PASS|FAIL) /.test(l) && !/^(PASS|FAIL) normal 1 5 5 socket KB/.test(l))
  checks.push({
    ok: old.length === 12 && old.every((l) => l.startsWith('PASS')),
    what: `the other checks: ${old.filter((l) => l.startsWith('PASS')).length} of 12 passed`
  })
  for (const l of old) {
    console.log(`  ${l}`)
  }
  for (const c of checks) {
    console.log(c.ok ? 'PASS' : 'FAIL', c.what)
  }
  const ok = checks.every((c) => c.ok)
  console.log(`VERDICT Linux x64 Node: ${ok ? 'PASS' : 'NOT PASSED'}`)
  process.exit(ok ? 0 : 1)
}
