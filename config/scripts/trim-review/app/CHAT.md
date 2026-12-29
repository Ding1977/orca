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
