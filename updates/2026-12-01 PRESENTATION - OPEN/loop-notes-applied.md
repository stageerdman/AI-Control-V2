# Office loop: Steve's notes, applied

New cut: `media/office-loop/office-loop_1080p.mp4` (22.2 s), plus `office-loop_4k.mp4` and `office-loop_preview.webm`.
Re-recorded as one take in the Studio Simulator; I checked contact sheets of the whole loop, the done frame and the seam.

| Note | What changed |
|---|---|
| 1. Make the payoff visible | When the goal finishes, the whiteboard ring fills **67% → 100%**, both task cards tick ✓, the finishing robot hops, and a "✓ Order form shipped" toast shows at the bottom. The done state holds for about 3 s. |
| 2. Ask for something that needs a team | The ask is now **"Build the order form"**. The sim's fake director links it to the seed feature "Order form" and splits it across both team captains. |
| 3. Wake the office up | Both desk clusters work: Front Counter builds while Back Office reviews and writes it up. Only **one** robot sleeps on the couch. |
| 4. Cut the dead air | The loop is **22 s**: 2.5 s idle lead-in, 15 s of work, about 3 s holding on done, then a 0.6 s crossfade into the start. |
| 5. Keep the frame clean | The story now reads from the office alone (the ring, ticks, hop and toast). The chat panel is just extra. No popups, cursor or personal data. |

## Tradeoffs to know
- **The ring resets under the crossfade.** It goes 100% → 67% during the 0.6 s dissolve at the seam. It reads as "next goal",
  not as a glitch, but if you watch the seam closely you'll see it.
- **The report badge doesn't show up.** The Reports cabinet has no count badge in the office, so there's no visible "+1".
  The Back Office write-up happens, but it finishes after the done moment. Showing it would add about 10 s, so I left it out.
- The whiteboard task cards are small at 960 px wide. The 100% ring is what reads.

Sim change behind it (commit 722a037): the fake director now splits a build goal across every team and links the feature the goal names.
