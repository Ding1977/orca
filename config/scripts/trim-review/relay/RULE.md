# The chat replay on a shared stream, main against the fix, on Linux and Windows

`bench.ts` runs the real relay and the real terminal batcher over a socket (a named pipe on Windows), beside a terminal that prints
without pause, with a client that reads at a given speed. `main.mjs` and `fix.mjs` are the same script with the two versions of
`provider-relay-attachment.ts` (main 3c39d509904, fix a594b2759c4). 5 runs each, in turn, Node 24. Written before the first run:

PASS, on each system:

- every chat attaches; `wrong` is 0 (no line missing, repeated or out of order), also in `cut`: the client goes away in the middle of
  a replay and a second one goes on from the last line the first got;
- median over the runs of the longest gap in another terminal's output (`liveGap`) and of a typed key's longest wait (`echoMax`): at
  most 25 % or 20 ms over main, whichever is more;
- largest amount waiting in the socket (`peakSocketKB`): at most main plus 32 KB per chat, also with a client that stopped reading.

Read: run 52631108252, first run: PASS on Linux x64, Linux arm64, Windows x64 and Windows arm64.

Final code (4dead467816, main de4e48f060c): no empty write any more; the wait ends when the socket has passed on the relay's own last piece. Same
rule, once on each system, on Node 24 and on Bun 1.5.0, each judged alone. Written before the run.

Read: run 52642123515. NOT A TEST OF THE FINAL CODE: the bundle still held the third version (a594b2759c4), by a mistake in the build step. Read
as the third version: Node PASS on all four systems, Bun PASS on Linux arm64. Bun on Linux x64 NOT PASSED: 247 KB waited in the socket in one run
of five, 226 were allowed. Bun on Windows can't be judged: main fails there too, because Bun reports an empty send buffer for a named pipe.

Again with the right bundle, checked at the start of the run. Written before it. The rule above stays, with these additions:

- the chat's own data waiting in the socket is measured too, with the same limit: at most main plus 32 KB per chat;
- the single chat runs 15 times, not 5: locally main's own total varied from 191 to 235 KB, so a maximum of five says little;
- no Bun on Windows.

Read: run 52648615599, right bundle. Bun: PASS on Linux x64 and arm64. Node: PASS on Linux arm64, Windows x64 and Windows arm64, NOT PASSED on
Linux x64: with one chat, 251 KB waited in the socket in 1 of 15 runs of the fix; main's largest was 194, so 226 were allowed. Everything else
passed there. The verdict stays.

Where the 251 KB came from, a local diagnosis and not a new verdict (Node 24, same bundles, 40 runs each in turn, busy machine): main went over 226
in 11 of 40 runs, the fix in 10 of 40; largest 247 and 251. At each of these peaks the queue was the same in both: about 64 KB of the chat, 128 KB
of the terminal, then 45 to 57 KB of the chat. So main does this too, and the largest of 15 runs depends on whether one of them happens to catch it.
It wasn't seen in main's 15 runs on that CI system, so for that system this is likely, not proven.
