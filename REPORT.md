# Blinkstack: a review of my own first draft

## What I found weak, and what I did about it

| Weakness | What changed |
|---|---|
| The first tool needs wood, and some towers had no logs on floor 1 (crowded trees were dropped). | Log piles are placed last on floor 1. Every shipped tower has at least 8 logs. |
| Statues and Dream Doors are close to camp, so perfect play is fast. | Three favours for each of the nine characters: fetch, flick, befriend. The third earns a golden Blink. |
| A badly matched team could lose to the same guardian six times. | A guardian or rival gets 9% sleepier after each loss (up to 45%), and the game names the element that beats it. |
| Building had no purpose beyond climbing. | A bed with walls, a roof and a light counts as a house. Sleeping in one gives two extra hearts. |
| Hints came all at once or never. | One hint at a time, when the thing is in front of you. |
| Touching Pip did nothing. | Pip and the following Blink react to a poke. |
| A cleared browser lost the game. | A private second copy is kept with the player's account. The game asks before replacing a different tower. |
| A chest beside a character stole the Talk button. | People and doors now come first. |
| Digging stuttered on slow phones. | Only the changed patch is redrawn. Slowest 5% of digging frames at 6x slowdown went from 29 ms to 13 ms. |
| Petting often did not register; the first pixel font was unreadable. | Petting is measured in real time. The font was replaced. |

## How long is it?

Not timed with a person. A near-perfect robot needs 183 to 602 tussle turns and 15 to 27 minutes of animation and
tussles, with walking, digging, gathering, dreams and reading left out. At four seconds of thought per turn, plus my
estimates for the rest, the story is about 85 minutes if rushed and two hours or more at a normal pace. Favours,
41 Blinks, golden Blinks and the endless Long Dream come on top.

## Still weak

- Nobody has played it. Tuning comes from simulated players.
- It has not run on a real phone. Speed was measured in a slowed-down desktop browser with no graphics chip.
- On the smallest phones (iPhone SE) the first tussle hint covers the guardian's "Hits in 2 turns" badge for a moment.
- Only 17 towers ship, because only those passed the climbing check. Better placement would allow more.
- The nine dreams are the same in every tower.
- Fetch favours can already be met when they are asked, if you carry a lot.
- After the first release, changes to `src/world.js` would shift blocks in saved towers.

## Extensions I would do next

1. Visit a friend's tower using a save code.
2. Dreams that change with the Blink leading your team.
3. Blinks that move into houses you build.
4. A second giant, lying down this time: a sideways world.
5. A photo mode for houses and golden Blinks.
