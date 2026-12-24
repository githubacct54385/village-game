# Together Tales: Chapter One plan

This plan builds on `SPEC.md`. Where the two differ, this plan is newer (see "Changes since the spec").

## The feel
A story-driven adventure for Dad and his 6-year-old, in the spirit of Zelda: clear objectives, a village to help, and items that open the world. Like Metroid and Castlevania, new items let you go back to places you couldn't finish before. Villagers hint at where to return, without telling you outright.

## Story and objectives
A storm washed out the village bridges. Each stage gives a clear objective that is always shown on the pause screen.

| Stage | Objective | You get | Backtracking set up |
|---|---|---|---|
| 1. Fishmonger's Bridge | Help the Fishmonger get his cart across (plate and gate, rock push, rebuild the bridge) | Fishing net | A dirt mound by the old bridge that you can't dig yet, and crates floating past that you can't scoop yet |
| 2. Net Fishing | Scoop up floating crates and fish for the bridge planks | Net use, first fish fights | |
| 3. The Baker's Flour | Cross the river to fetch the Baker's flour | Shovel | The baker says "Wasn't there a dirt mound by the old bridge?" |
| 4. Digging | Return to stage 1's mound and dig it up | A key part for the hidden tunnel, first collectibles | |
| 5. The Cave | Light your way through the cave, find the chest, then cross the chasm with the grappling hook | Grappling hook | The hook can also reach places in old rooms later |
| 6. The Hidden Tunnel | Find the tunnel that leads to the river, then solve the colour rune hall | A raft | |
| 7. Raft Run | Ride the raft down the river past the mean fish (built) | | |
| 8. The Village Gate | Open the village gate and finish the chapter | Chapter finished, Chapter Select opens | |

Stages 4 to 6 are my best guess at how the spec's "shovel and cave, hidden tunnel" fit together, and can change.

## Two players, shared tools
The goal: both players always feel they have something fun to do, and nobody ever gets stuck wishing for the other's tool.

- **One shared inventory.** The family owns every tool together. Each player holds one tool at a time.
- **Swap, one button.** The switch-tool key (Dad: Q or `,`; Son: Tab) swaps your tool with the one your partner is holding, or picks up any tool nobody is holding. Nobody can be refused, so a child who wants the grappling hook can always get it. A short sound and a hint tell the other player.
- **Signature abilities, no tool needed:**
  - **Dad is strong.** He pushes heavy rocks, can boost the son up to high ledges, and holds big plates.
  - **Son is small.** He crawls under low gaps, squeezes through narrow cracks, and can reach spots Dad can't.
- **Round three (Alexander):** locked doors and keys, push/pull blocks, mini-bosses that need both of you, a map and one side quest. Built in Chapter One: a key to dig up (stage 4), blocks (stage 5), the Slime King (stage 6), a Giant Crab (stage 8), the map (M key and menu), and the side quest "The Lost Things" (stage 8).
- **Next tool goes to Dad (Alexander, playtest 2).** The son holds the grappling hook. Dad's next tool is still to pick; suggested: the spec's hammer for cracked rocks. Not built yet.
- **Son gets the fun jobs.** He starts out holding the shovel (and later the grappling hook), so digging up buried treasure is his. Dad starts with the sword for fights. Either can swap.
- Every puzzle needs both players, and each gets a turn being the hero. When a puzzle needs Dad's strength, the hint shows Dad; when it needs a small gap, the hint shows the son.

## Two ways to play
- **Together (default):** New Game starts at stage 1, finishing a stage saves a checkpoint and moves to the next, and Continue picks up where you stopped. After Chapter One, Chapter Select opens.
- **Testing (Dad only):** add `?test` to the address for a Test menu that jumps to any stage, with the tools and helped villagers you'd normally have by then. Test runs never touch the family save.

## Difficulty
Options has Easy, Normal and Hard, with Easy as the default. Every level keeps at least 2 seconds of warning before a threat, and the first appearance of each mechanic gets an on-screen hint.

## Build order (each step is a pull request)
1. Stage list, `?test` menu and difficulty. (done)
2. The walking world and stage 1: two-player movement, collision, hints, plate and gate, rock push, bridge, checkpoint. (done)
3. Stages 2 and 3 and signature abilities. (done; the shared inventory with the swap button is not built, see `OPEN_QUESTIONS.md`)
4. Stages 4 to 6. (done; backtracking to stage 1's own rooms is not built)
5. Stage 8, Chapter Select, collectibles page and Credits. (done; map and inventory pages are not built)
6. Playtest with the son; tune difficulty and hints.

## Changes since the spec
- Tools are shared with a swap button, instead of each player cycling through their own list.
- Dad and the son each have a signature ability.
- The default difficulty is Easy, and the hard setting uses the original prototype's numbers.
- The game's name is Together Tales.
- The grappling hook moved into Chapter One. Chapter One also gained slimes (Dad's sword pops them, the son's bonk puts them to sleep), hidden switches found by swiping at glinting stones, and a colour rune puzzle.

## Open questions
- Village name, and the son's name for the credits (picked by the son, later).
- Decided (after Alexander's playtest): the grappling hook is in Chapter One, found in stage 5, and used to cross chasms and climb to ledges. Do later chapters use it to climb walls and cliffs too?
- Should the goat be in Chapter One?
