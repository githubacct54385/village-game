# Chapter One: decisions, playtest notes and open questions

Written after the first full build of Chapter One (stages 1 to 8). Review this when you have time. Items marked **Q** need your call.

## What was built
Every stage is playable start to finish with New Game, and each stage is also reachable from the `?test` menu. Finishing a stage saves your progress and moves on. After stage 8 the chapter is complete, Chapter Select opens, and the Collectibles page fills in as you find things.

| Stage | What you do | Dad | Son |
|---|---|---|---|
| 1. Fishmonger's Bridge | Talk to the Fishmonger, solve the gate puzzle, carry planks and fix the bridge | Pushes the rock, carries the planks | Squeezes into the nook for the sock |
| 2. Net Fishing | Scoop 3 floating crates with the net, then build a bridge | Either player scoops | Either player scoops |
| 3. The Baker's Flour | Pull a lever, run through the door before it closes, bring flour back | Either player pulls the lever | Squeezes into the nook for the rolling pin |
| 4. Digging | Dig up the sparkly mound (and two joke mounds) | Cannot dig (the game explains why) | Digs, finds the lantern and a duck |
| 5. The Cave (dark) | Son squeezes through the gap and steps on a plate; Dad pushes a rock onto the second plate | Pushes the rock | Gap, plate, potato rock |
| 6. The Hidden Tunnel (dark) | One of you on each of two far apart plates at the same time | Either | Either |
| 7. Raft Run | The raft run, with difficulty settings | Both | Both |
| 8. The Village Gate | Both press ACTION within 1.5 seconds to pull the gate open | Both | Both |

## Decisions I made on my own (change any of these)
- **Tools work automatically.** If you own the net and stand by a crate, ACTION scoops it. The shared inventory with a swap button from the plan is **not built**. **Q:** do you still want it, now that tools are used on the spot? It would matter most when the grappling hook and sword arrive.
- **Signature abilities:** Dad pushes rocks and carries planks; only the son fits the narrow gaps and digs. A player who tries the wrong job gets a friendly hint explaining who should do it.
- **Stages 4 to 6** are my guess at how the spec's "shovel and cave, hidden tunnel" fit together. The lantern is dug up in stage 4 and lights the cave in stage 5.
- **Backtracking is only partly there.** The mound is in a new meadow room, not in the exact rooms of stage 1. **Q:** do you want true backtracking later (returning to stage 1's rooms with new tools)?
- **Plates in the cave stay pressed** once triggered, to avoid a puzzle where one player is stuck holding a plate. In stage 1 the plate only works while something is on it.
- **Difficulty only changes the raft run** so far. Easy is the default.
- **Checkpoints:** stage 1 (entering the old bridge area) and the raft run (halfway). The other stages are short, so a restart is cheap.
- **No reset needed** (your rule, now in `AGENTS.md`): a brass bell in each room with a rock or block puts them back, ropes stay tied, and gates never close on anyone.
- **Slimes** are in stages 1, 5 and 6. They are slow and bounce you away without hurting (no lives, no damage). Dad's sword pops them; the son's bonk puts them to sleep for 6 seconds. **Q:** should some fights need both of you, or is a mini-boss wanted at the end?
- **The grappling hook** is in Chapter One (chest in stage 5, from your playtest feedback). Either of you can use it. Alexander said the son holds it (so only the son throws it; the rope then stays tied, and either of you can cross it in both directions). Dad's next tool is still to be picked: my suggestion is the spec's hammer for cracked rocks, to be built when you ask.
- **Hidden switches:** a loose stone glints now and then. Swipe at it to find what it hides (stages 4 and 5). Each hides a new collectible, so there are now 7.
- **Colour rune puzzle** in stage 6: the wall picture shows the order; a wrong press resets the runes.
- **No goat** in Chapter One.

## Playtest notes (by script and screenshots, not by hand)
I drove every stage with scripted key presses and checked it can be finished, that Dad cannot pass narrow gaps, that the son cannot push the rock, that one player on a twin plate is not enough, and that progress is saved at each step and loads after a stage finishes. Bugs found and fixed along the way:
- Net-fishing crates were just out of reach from the river bank. The reach is wider now.
- A quick stop and start could leave two game loops running, which would double the game's speed after finishing a stage. Fixed.
- The "press ACTION to go on" prompt counted drawn frames instead of game steps. Fixed.
- The cave was too dark to see the plates and gates. Made lighter.
- Goal banners could run off the screen. They are now checked by a test.

Things I could **not** check without hands on a keyboard: how the controls feel, whether the puzzles are too hard or easy for a 6-year-old, whether the text is read fast enough, and how it looks on your screen.

## Polish added
Fade between rooms, walking dust, sparkles on things you can use, bobbing villagers, floating crates and collectibles, a lantern glow in caves, a "!" over villagers who have something to say, dialogue boxes, and key hints that appear over each head.

## Ideas I did not build (your call)
- **Q:** Music and sound effects (the spec has volume options, which are not in Options yet).
- **Q:** Map, inventory and pause-menu pages from the spec. Only the Collectibles page exists.
- A short reminder of the goal on the pause screen exists. A fuller story recap could be added.
- Dad and son name labels, a "Wait, partner needs help" nudge when someone is stuck for a long time, and a "skip this puzzle" option for frustrating moments.
- Better character art (animated walking, faces turning left and right). The characters currently face forward.
- Making the lever door time and the rock puzzles depend on the difficulty setting.

## Second round: your playtest feedback
You played Chapter One in 5 to 7 minutes and asked for more and harder puzzles, a sword swing, the grappling hook, enemies, climbing, hidden switches and more polish. Done by script, not by hand:
- Swing animation: an arc with a visible sword (Dad) or stick (Son), also on the raft.
- Slimes in the first section (stage 1, three of them), plus the cave rooms.
- Grappling hook found in stage 5, with a new chasm room (island, plate, two hooks across). The hook also covers the "climbing" request; the posts could just as well be on cliffs in a later chapter.
- Hidden switches in stages 4 and 5 and the stage 6 rune hall.
- Two new collectibles (7 in all).
**Q:** what else do games like this have that you want? Ideas: keys and locked doors, push-and-pull blocks, a mini-boss that needs both players, a map, side quests from villagers, ice or conveyor floors, and secret rooms.

## Third round: keys, blocks, mini-bosses, map, side quest
All built from your list. Checked by script, not by hand.
- **Locked door and key** (stage 4, new room "The Locked Shed"): the son digs up a key, then ACTION at the door. A compass behind it is a new collectible.
- **Push and pull blocks** (stage 5, "The Block Hall"): hold ACTION next to a block to grab it (yellow corners and a hint show which blocks), walk to push or pull, let go to drop. The stone block is Dad's; the wooden box is stuck in a corner and must be pulled out. Ring the brass bell if a block gets stuck.
- **Mini-bosses** (Slime King in stage 6, Giant Crab on the road in stage 8): the son's bonk makes them dizzy for 5 seconds, then Dad's sword hits (3 hits). Every few seconds they warn with a red circle (almost 3 seconds) and slam; being hit only bounces you away. **Q:** easier or harder? The numbers (3 hits, 5 seconds dizzy, warning length) are easy to change.
- **Map:** press M in the game, or Map on the main menu. Green stages are done, gold is where you are, "?" marks the side quest.
- **Side quest, "The Lost Things"** (stage 8): bring the Fishmonger's grandfather's hat (stage 2) and the Baker's rolling pin (stage 3) back, in the same visit to the village, to earn the Village Medal. A **finished** side quest is now saved (save version 2, old version 1 files still import). A half-finished quest is still not remembered, since the items are kept anyway. You can turn in both things at different visits only within one visit to the village.
- Collectibles are now 10 (compass, medal, crown are new).

## Names still open
- Village name (you said your son should pick). **Q:** any shortlist?
- Son's name for the credits (it says "[son's name]" for now).
