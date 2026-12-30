import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
const D = import.meta.dirname,
  rows = []
// Bundles of bench.ts with each version of the relay.
const B = mkdtempSync(join(process.env.TMPDIR, 'relay-'))
for (const v of ['main', 'fix']) {
  writeFileSync(join(B, `${v}.mjs`), gunzipSync(readFileSync(join(D, `${v}.bundle.gz`))))
}
// A run of the wrong bundle proves nothing.
const has = (v) => readFileSync(join(B, `${v}.mjs`), 'utf8').includes('unsentPieces')
if (has('main') || !has('fix')) {
  throw new Error('wrong bundle')
}
const run = (v, ...a) => {
  let o = ''
  try {
    o = execFileSync(
      process.execPath,
      [
        ...(process.versions.bun ? [] : ['--expose-gc']),
        join(B, `${v}.mjs`),
        ...a,
        join(D, 'client.mjs')
      ],
      { timeout: 90000, stdio: ['ignore', 'pipe', 'ignore'] }
    )
      .toString()
      .trim()
  } catch (e) {
    o = JSON.stringify({ failed: String(e.message).slice(0, 200) })
  }
  const r = JSON.parse(o.split('\n').at(-1))
  if (r.client) {
    r.client = JSON.parse(r.client)
  }
  console.log(v, a.join(' '), JSON.stringify(r))
  rows.push({ v, k: a.join(' '), ...r })
}
for (let i = 0; i < 10; i++) {
  for (const v of ['main', 'fix']) {
    run(v, 'normal', '1', '5', '5')
  }
}
for (let i = 0; i < 5; i++) {
  for (const v of i % 2 ? ['fix', 'main'] : ['main', 'fix']) {
    run(v, 'normal', '1', '5', '5')
    run(v, 'normal', '50', '1', '20')
    run(v, 'cut', '1', '5', '5')
    run(v, 'stopped', '50', '1', '20')
  }
}
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1]
let ok = true
const check = (n, c, d) => {
  ok &&= c
  console.log(c ? 'PASS' : 'FAIL', n, d)
}
for (const r of rows) {
  if (r.failed) {
    check(`${r.v} ${r.k}`, false, r.failed)
  }
}
for (const k of ['normal 1 5 5', 'normal 50 1 20', 'stopped 50 1 20']) {
  const of = (v) => rows.filter((r) => r.v === v && r.k === k && !r.failed),
    chats = +k.split(' ')[1]
  const p = (v) => Math.max(...of(v).map((r) => r.peakSocketKB))
  const own = (v) => Math.max(...of(v).map((r) => r.peakOwnKB))
  check(`${k} own KB`, own('fix') <= own('main') + 32 * chats, [own('main'), own('fix')])
  check(`${k} socket KB`, p('fix') <= p('main') + 32 * chats, [p('main'), p('fix')])
  if (k.startsWith('normal')) {
    check(
      `${k} fix attached, lines right`,
      of('fix').every(
        (r) => r.attached === chats && r.client.wrong === 0 && r.client.chats === chats
      ),
      of('fix').length
    )
    for (const f of ['liveGap', 'echoMax']) {
      const m = med(of('main').map((r) => r.client[f])),
        x = med(of('fix').map((r) => r.client[f]))
      check(`${k} ${f}`, x <= Math.max(m * 1.25, m + 20), [m, x])
    }
  }
}
const cut = rows.filter((r) => r.v === 'fix' && r.k.startsWith('cut'))
check(
  'cut',
  cut.length === 5 &&
    cut.every(
      (r) =>
        r.firstWrong === 0 &&
        r.secondWrong === 0 &&
        r.secondReached === r.printed &&
        r.cutAttach?.[0] === -1
    ),
  cut.length
)
console.log(process.versions.bun ? 'bun' : 'node', ok ? 'ALL PASS' : 'NOT PASSED')
process.exit(ok ? 0 : 1)
