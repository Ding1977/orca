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
