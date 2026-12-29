import net from 'node:net'
import { spawn } from 'node:child_process'
import { PassThrough } from 'node:stream'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { ProviderRelay } from 'W/src/main/daemon/provider-relay/provider-relay'
import { DaemonStreamDataBatcher } from 'W/src/main/daemon/transport/stream/daemon-stream-data-batcher'
const [, , scenario, chatsArg, mbArg, rateArg, clientJs] = process.argv
const chats = +chatsArg, mb = +mbArg, rate = +rateArg
const dir = mkdtempSync(join(process.env.TMPDIR!, 'rb-'))
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const pipe = (n: string) => (process.platform === 'win32' ? '\\\\.\\pipe\\' + n + process.pid : join(dir, n))
const sockPath = pipe('s')
let sock!: net.Socket
const got = Promise.withResolvers<void>()
const server = net.createServer((s) => { sock = s; s.on('error', () => {}); got.resolve() })
await new Promise<void>((r) => server.listen(sockPath, r))
const out: string[] = []
const client = spawn(process.execPath, [clientJs, sockPath, String(rate), scenario], { stdio: ['pipe', 'pipe', 'inherit'] })
client.stdout.on('data', (d) => out.push(String(d)))
await got.promise
const paused = new Set<string>()
const b = new DaemonStreamDataBatcher(() => ({ streamSocket: sock, streamFraming: undefined }) as never, {
  onProducerBackpressureChanged: (id, p) => { p ? paused.add(id) : paused.delete(id); return true }
})
const mk = (i: number) => {
  const stdout = new PassThrough()
  const managed = { child: { stdout, stdin: new PassThrough(), pid: 4242 }, onExit: () => {}, stderrTail: () => '', close: async () => ({ root: 'exited', tree: null }) }
  return { stdout, relay: new ProviderRelay({ relayId: 'r-' + i, chatKey: 'c' + i, managed: managed as never, spoolPath: join(dir, i + '.nd'), onSettled: () => {}, onDetached: () => {} }) }
}
const lineBytes = 4096
const relays = Array.from({ length: chats }, (_, i) => mk(i))
const per = Math.round((mb * 1048576) / lineBytes)
for (const r of relays) {
  for (let n = 1; n <= per; n++) {
    if (!r.stdout.write(JSON.stringify({ method: 'n', params: { n, x: 'x'.repeat(lineBytes - 45) } }) + '\n')) await new Promise((k) => r.stdout.once('drain', k))
  }
}
await sleep(500)
globalThis.gc?.()
let peakSock = 0, peakRss = 0
const base = process.memoryUsage().rss
const mon = setInterval(() => { peakRss = Math.max(peakRss, process.memoryUsage().rss) }, 5)
const w = sock.write.bind(sock)
sock.write = ((...a: unknown[]) => { const r = (w as Function)(...a); peakSock = Math.max(peakSock, sock.writableLength); return r }) as never
let go = true
// the terminal that prints without pause
const chunk = 'y'.repeat(16384)
const flood = setInterval(() => { for (let k = 0; k < 16 && !paused.has('flood'); k++) b.enqueue('app', 'flood', chunk) }, 1)
let tn = 0
// a second terminal's live output and echoes of typing
const live = setInterval(() => b.enqueue('app', 'live', `<${++tn}:${Date.now()}>`), 10)
const echo = setInterval(() => b.enqueue('app', 'echo', `<${++tn}:${Date.now()}>`, { flushImmediately: true, flushMaxChars: 1024 }), 50)
const terms = chats > 1 ? setInterval(() => { for (let i = 0; i < chats; i++) b.enqueue('app', 't' + i, 'z'.repeat(200)) }, 50) : null
await sleep(1500)
client.stdin.write('mark\n')
const t0 = performance.now()
const done: number[] = []
if (scenario === 'stopped') { client.stdin.write('stop\n'); await sleep(200) }
const att = relays.map((r) => r.relay.attach('app', { socket: sock as never }, 0).then(() => done.push(Math.round(performance.now() - t0)), (e) => done.push(-1)))
if (scenario === 'cut') {
  const r = relays[0]
  let n = per
  const say = () => r.stdout.write(JSON.stringify({ method: 'n', params: { n: ++n } }) + '\n')
  const talk = setInterval(say, 3)
  await sleep(400)
  client.stdin.write('report\n'); await sleep(150)
  const first = JSON.parse(out.join(''))
  let res = []
  let from = first.lastSeqMax
  sock.destroy(); await att[0]
  await sleep(200)
  // attached again, taken over in the middle, then left to finish
  const p2 = pipe('s2'); const got2 = Promise.withResolvers<net.Socket>()
  const srv2 = net.createServer((s) => { s.on('error', () => {}); got2.resolve(s) }); await new Promise<void>((r) => srv2.listen(p2, r))
  const o2: string[] = []
  const c2 = spawn(process.execPath, [clientJs, p2, String(rate), 'x', String(from)], { stdio: ['pipe', 'pipe', 'inherit'] }); c2.stdout.on('data', (d) => o2.push(String(d)))
  sock = await got2.promise
  const reply = await r.relay.attach('app', { socket: sock as never }, from)
  await sleep(300); clearInterval(talk); await sleep(500)
  c2.stdin.write('report\n'); await sleep(300)
  const second = JSON.parse(o2.join(''))
  console.log(JSON.stringify({ rt: process.versions.bun ? 'bun' : 'node', cutAttach: done, firstReached: from, firstWrong: first.wrong, printed: n, replayThrough: reply.replayThroughSeq, secondReached: second.lastSeqMax, secondWrong: second.wrong }))
  c2.kill('SIGKILL'); rmSync(dir, { recursive: true, force: true }); process.exit(0)
}
// output while the replay runs
for (let k = 1; k <= 20; k++) { for (const r of relays) r.stdout.write(JSON.stringify({ method: 'n', params: { n: per + k } }) + '\n'); await sleep(2) }
await Promise.race([Promise.all(att), sleep(scenario === 'stopped' ? 3000 : 20000)])
const elapsed = Math.round(performance.now() - t0)
const peakAt = peakSock
await sleep(300)
client.stdin.write('report\n')
if (scenario === 'stopped') { client.kill('SIGKILL') } else await sleep(1500)
go = false
clearInterval(flood); clearInterval(live); clearInterval(echo); clearInterval(mon); terms && clearInterval(terms)
done.sort((x, y) => x - y)
console.log(JSON.stringify({ rt: process.versions.bun ? 'bun' : 'node', scenario, chats, mb, attached: done.filter((d) => d >= 0).length, firstMs: done[0], lastMs: done.at(-1), elapsed, peakSocketKB: Math.round(peakAt / 1024), rssGrowthMB: Math.round((peakRss - base) / 1048576), client: out.join('').trim() }))
client.kill('SIGKILL'); sock.destroy(); server.close(); rmSync(dir, { recursive: true, force: true }); process.exit(0)
