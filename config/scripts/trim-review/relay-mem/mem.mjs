// RULE.md: node mem.mjs <runner id> <runs per version> <out.json>; main and fix in turn, the order swapped every time
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
const [id, runs, out] = process.argv.slice(2)
const D = join(import.meta.dirname, '../relay'),
  B = mkdtempSync(join(process.env.TMPDIR, 'mem-'))
for (const v of ['main', 'fix']) {
  writeFileSync(join(B, `${v}.mjs`), gunzipSync(readFileSync(join(D, `${v}.bundle.gz`))))
}
const has = (v) => readFileSync(join(B, `${v}.mjs`), 'utf8').includes('unsentPieces')
if (has('main') || !has('fix')) {
  throw new Error('wrong bundle')
}
const r = { id, cpu: cpus()[0].model, node: process.version, main: [], fix: [], bad: [], rows: [] }
for (let i = 0; i < +runs; i++) {
  for (const v of i % 2 ? ['fix', 'main'] : ['main', 'fix']) {
    try {
      const o = execFileSync(
        process.execPath,
        ['--expose-gc', join(B, `${v}.mjs`), 'normal', '1', '5', '5', join(D, 'client.mjs')],
        { timeout: 90000, stdio: ['ignore', 'pipe', 'ignore'] }
      )
      const d = JSON.parse(o.toString().trim().split('\n').at(-1)),
        c = JSON.parse(d.client)
      if (d.attached !== 1 || c.wrong !== 0 || c.chats !== 1 || !(d.peakSocketKB > 0)) {
        throw new Error(JSON.stringify(d))
      }
      r[v].push(d.peakSocketKB)
      r.rows.push([v, d.peakSocketKB, d.peakOwnKB, c.liveGap, c.echoMax])
    } catch (e) {
      r.bad.push(`${v} ${i}: ${String(e.message).slice(0, 300)}`)
    }
  }
  writeFileSync(out, JSON.stringify(r))
}
console.log(`runner ${id}: main ${r.main.length}, fix ${r.fix.length}, bad ${r.bad.length}`)
