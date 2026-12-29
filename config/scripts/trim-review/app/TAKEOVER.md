# Service takeover on Mac

Question: when the app is updated while plain terminals run, does the new app take over the terminal service (or keep it for a stated
reason) without harm, and do #89158 and #89457 change that? No chat and no plugin is opened.

Builds: OLD is published v1.4.326. NEW is 262074f8a28 (main da8e8100f878 plus the two PRs), run 52529196583. MAIN is da8e8100f878 without
them. NEW and MAIN are signed with a throwaway certificate, not notarized.

Sessions, each with a fresh profile, rounds 21 to 23 on macos-15 (arm64) and macos-15-intel: control OLD -> OLD, upgrade OLD -> NEW,
reverse NEW -> OLD, main OLD -> MAIN, mainrev MAIN -> OLD. The order rotates.

Four terminals: one with 300 fixed lines, one idle, one printing 20 numbered lines a second, one printing 100. The second version is
opened up to three times until it takes over, then once more. A control is opened twice. "Kept" is decided by the app's own log line.

PASS for a chip needs all of these in every upgrade and reverse session:

- After each open exactly one service runs. Either the log says the takeover completed, the service has a new PID and the second
  version, and the old process is gone; or the PID and version are unchanged and the log states why.
- Every shell answers with its old PID and still has a variable set in it earlier; both printing programs still run.
- No number is missing between the first and the last kept line of both printing terminals, at each open and at the end. For the slow
  one the kept lines must reach back to before the app was closed.
- The 300 earlier lines are there, a new terminal works, closing the terminals ends their shells, and the app quits by itself.
- 30 s after the last quit there is at most one service, the replaced one is gone, and no kind or number of Orca processes is left
  beyond what a control session leaves.

A chip where upgrade or reverse took over in fewer than 2 of 3 sessions is NOT PROVEN, not passed.

A failure stays a failure if main or control has it too; that only says where it comes from. Repeated lines and "preparation timed
out" (reason=deadline) are counted for each build and not judged. Round 0 tries the script and counts for nothing. Only a named fault
of the script or the runner allows a round to be run once more.

Written after rounds 21 to 23 (52551779556) had been read:

- arm64: PASS. Intel: NOT PROVEN by this rule, and that verdict stays. No step failed, but no build took over, not even after four
  opens: the preparation ran out of its time in every one, in NEW, MAIN and v1.4.326 alike.
- So the takeover itself is still untested on Intel. Rounds 31 to 33 test only that, on macos-15-intel: control, upgrade and reverse as
  above, except that the script prepares the second version's service copy with the app's own steps (hash, copy, signature check) while
  the app is closed, so the app finds it ready. How long each step takes is noted, not judged.
- The checks and the "2 of 3" floor don't change. A PASS here says that the takeover does no harm on Intel when the preparation is done
  in time. It does not say that an Intel Mac gets that far by itself. If a step fails, main and mainrev are run the same way.

Rounds 41 to 43, published and notarized builds only, written down before they ran: does v1.4.326 take over from v1.4.324 as a user's
update does? pub: the same session as upgrade above, on both chips. pubbusy: the same beside a terminal that prints without pause, arm64
only (the hosted Intel Mac can't start the app in time beside it). Nothing is prepared beforehand. The checks are the ones above: PASS
if no step fails and it took over in at least 2 of 3 sessions of a kind, NOT PROVEN if it took over in fewer. The number of timed out
preparations is the result asked for. After each session the preparation's steps are timed once with no app running, not judged.

Read: rounds 41 to 43 (52574916032) are NOT PROVEN on both chips by this rule. pub took over 3 of 3 on arm64 and 0 of 3 on Intel,
pubbusy 0 of 3. No step failed.

Round 44, Intel, control and pub once each: only to see how long the user waits for the terminals' contents while the preparation runs
out of time. It is an observation, not a verdict.

Round 44 read only the first open: the reader then looked at the wrong terminal. Rounds 45 and 46 repeat it with that repaired.
