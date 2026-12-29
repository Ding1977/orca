import net from 'node:net'
const [, , path, rate, scenario] = process.argv
const s = net.connect(path); let buf = '', marked = false, stopped = false
const lat = { live: [], echo: [] }, last = {}, gap = { live: 0, echo: 0 }, seqs = {}, bad = []; let bytes = 0
s.on('data', (d) => {
  bytes += d.length; buf += d.toString('latin1')
  const lines = buf.split('\n'); buf = lines.pop()
  for (const l of lines) { if (!l) continue; const e = JSON.parse(l); const id = e.sessionId
    if (e.event === 'data' && (id === 'live' || id === 'echo')) { const now = Date.now()
      for (const m of e.payload.data.matchAll(/<\d+:(\d+)>/g)) if (marked) lat[id].push(now - +m[1])
      if (marked && last[id]) gap[id] = Math.max(gap[id], now - last[id]); last[id] = now }
    if (e.event === 'relayData') { const n = JSON.parse(e.payload.line).params.n; const want = (seqs[id] ?? +(process.argv[5] ?? 0)) + 1; if (n !== want || e.payload.seq !== want) bad.push([id, want, n]); seqs[id] = n } }
  // a client that reads at a given speed
  if (stopped) s.pause(); else { s.pause(); setTimeout(() => stopped || s.resume(), (d.length / (+rate * 1048576)) * 1000) }
})
s.on('error', () => {})
process.stdin.on('data', (d) => { const t = String(d); if (t.includes('mark')) marked = true; if (t.includes('stop')) { stopped = true; s.pause() }
  if (t.includes('report')) { const q = (a, p) => a.sort((x, y) => x - y)[Math.floor((a.length - 1) * p)]
    process.stdout.write(JSON.stringify({ MB: +(bytes / 1048576).toFixed(0), liveP50: q(lat.live, .5), liveMax: q(lat.live, 1), liveGap: gap.live, echoP50: q(lat.echo, .5), echoMax: q(lat.echo, 1), echoGap: gap.echo, chats: Object.keys(seqs).length, lastSeqMin: Math.min(...Object.values(seqs)), lastSeqMax: Math.max(...Object.values(seqs)), wrong: bad.length })) } })
