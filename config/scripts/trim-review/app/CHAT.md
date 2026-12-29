# A chat that keeps showing "working"

Build: main 9528d2d28a6 plus log lines (f0546a5141b4700d6b37a828058c07765625f49f), no fix in it. arm64 Mac.

A session: two terminals print numbered lines (20 and 1000 a second) and one prints without pause; one chat has answered, a second one's
agent is at work. The app quits and the same version is opened again. The chat is watched for up to 6 minutes from then. "calm" is the same
without the terminal that prints without pause. If the chat is still "working" after 6 minutes, that terminal is stopped, the chat is
watched one minute more, then it gets a message.

Stuck: all steps of the agent are done and the chat still says "working" 180 s after the app opened. "On main" is answered by how many
sessions get stuck.

What the log can prove, for each stuck chat, decided before any run:

- no answer: every retry's question to the terminal service ended "unknown" or took 3 s or more, and no reattach was tried;
- gave up: the reattach was tried 5 times, each failed, and the wait was then released with no later try;
- anything else is reported as it is, without a cause.

Rounds 51 to 58 flood, 51 to 54 calm. Round 0 tries the script. Nothing is left out.

Read: rounds 51 to 54 (52585019792). No chat got stuck: flood 0 of 4, calm 0 of 4. In 2 of 4 flood sessions the first reattach timed out
after 10 s and the first retry worked. In rounds 53 and 54 calm the script waited on, because it expected 297 steps and the agent made
296; both chats were done at 50 and 52 s. It now waits until no step is added for 10 s.

Rounds 55 to 58 run flood as planned, and also "storm": the same with three terminals that print without pause, because the stuck
sessions of the app test had more running than these. Storm says how the retries end when they keep failing, not how often users see it.

Read: rounds 55 to 58 (52590415641). Stuck: flood 0 of 4, storm 0 of 4. The first reattach timed out in 4 of 8; every first retry worked.

So the lighter script doesn't show it. Rounds 61 to 69 run the app test's own session (run.mjs, kind chatlog: this build closed and opened
again, as in the v1.4.326 control that got stuck). There the chat is watched for 180 s. The definitions above stay. If none of the nine
gets stuck, the answer is "not seen on today's main in 21 busy sessions", not "fixed".
