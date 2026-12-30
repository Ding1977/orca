// Sizing only: how often the judge passes a copy of main, and a worse one. Peaks are drawn from main's 40 local runs.
import { judge, PER_RUNNER, RUNNERS } from './judge.mjs'
const LOCAL = [
  187,
  192,
  ...Array(26).fill(194),
  202,
  235,
  235,
  235,
  ...Array(5).fill(239),
  243,
  247,
  247
]
const low = LOCAL.filter((x) => x <= 226),
  high = LOCAL.filter((x) => x > 226)
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const TRIES = +(process.argv[2] ?? 400)
const passes = (p, q = p, bigger = 0) => {
  let n = 0
  for (let t = 0; t < TRIES; t++) {
    const draw = (rate, add) =>
      Array.from({ length: PER_RUNNER }, () =>
        Math.random() < rate ? pick(high) + add : pick(low)
      )
    n += judge(
      Array.from({ length: RUNNERS }, () => ({ main: draw(p, 0), fix: draw(q, bigger) })),
      400
    ).every((c) => c.ok)
  }
  return `${((100 * n) / TRIES).toFixed(1)} %`
}
for (const p of [0.275, 0.005, 0.01, 0.033, 0.07, 0.09, 0.15, 0.5]) {
  console.log(`copy of main, ${100 * p} % over: passes ${passes(p)}`)
}
for (const [p, q, b] of [
  [0.275, 0.325, 0],
  [0.275, 0.375, 0],
  [0.033, 0.063, 0],
  [0.033, 0.083, 0],
  [0.275, 0.275, 12],
  [0.033, 0.033, 12]
]) {
  console.log(`worse: ${100 * p} -> ${100 * q} %, peaks +${b} KB: passes ${passes(p, q, b)}`)
}
