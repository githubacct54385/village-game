# Together Tales

A co-op, two-player browser game for a parent and their 6-year-old. Two people share one keyboard and help a cut-off village rebuild its bridges.

## ▶ [Play the game](https://githubacct54385.github.io/village-game/)

![Main menu](docs/screenshots/menu.png)

This is a **first draft of Chapters One, Two and Three**. New Game starts at the beginning and plays straight through eight stages, saving as you go:

1. **Fishmonger's Bridge:** meet the Stinky Fishmonger, dodge (or swing at) slimes, solve a gate puzzle, and fix the bridge.
2. **Net Fishing:** scoop floating crates for planks.
3. **The Baker's Flour:** beat the timed door.
4. **Digging:** the son digs up buried treasure and a **key** for a locked shed. A loose stone hides a secret switch.
5. **The Cave:** a dark cave where Dad's strength and the son's small size are both needed. A chest holds the **grappling hook** (the son's tool; the rope then stays tied, so you can both cross it either way), which zips you across a chasm. Then a hall of **push and pull blocks**.
6. **The Hidden Tunnel:** two heroes, two plates, a hall of colour runes to press in the right order, and the **Slime King** mini-boss.
7. **Raft Run:** fend off the mean fish.
8. **The Village Gate:** a **Giant Crab** mini-boss on the road, then pull the gate open together. Bring the villagers their lost things for the side quest.

**Chapter Two, Cinder Mountain** (stages 9 to 13) starts when Chapter One is finished: the mountain folk, a **Fire and Ice Hammer** for Dad (fire melts ice, burns wood and lights torches; ice freezes lava; both smash cracked rocks; Enter switches), the lantern, the **lava boots**, and **Big Ember**, the lava monster. See [the Chapter Two plan](docs/CHAPTER_TWO.md).

**Chapter Three, the Frozen Tundra** (stages 14 to 19) starts when Chapter Two is finished: Snowdrop, a village of snowmen whose faces are going missing, a **snowball launcher** for the son, Jingle the reindeer, a **sled ride** along the cliffs, a battle with the **Snow Giant**, and giving every snowman the right face back. See [the Chapter Three notes](docs/CHAPTER_THREE.md).

**Chapter Four, the Pharaoh's Mystery** (stages 20 to 28) starts when Chapter Three is finished: a desert village, the **Sun Mirror** for the son, the Lost Dunes where a wrong turn blows you back, a pyramid full of puzzles, a pharaoh to outsmart and a boulder to outrun. The mirror also wakes six golden suns hidden in the earlier chapters. See [the Chapter Four notes](docs/CHAPTER_FOUR.md) (spoilers).

Dad is strong (he pushes rocks and carries planks) and the son is small (he squeezes through narrow gaps and digs). Every puzzle needs both of you. See [the plan](docs/PLAN.md), and [decisions and open questions](docs/OPEN_QUESTIONS.md) from the first full build.

![Meet the Fishmonger](docs/screenshots/stage1-fishmonger.png)

![The old bridge puzzle](docs/screenshots/stage1-bridge-puzzle.png)

![Net fishing](docs/screenshots/stage2-net-fishing.png)

![The Baker](docs/screenshots/stage3-baker.png)

![The dark cave](docs/screenshots/stage5-cave.png)

![Slimes: Dad swings his sword](docs/screenshots/stage1-slimes.png)

![The chasm and the grappling hook](docs/screenshots/stage5-chasm.png)

![The rune hall](docs/screenshots/stage6-runes.png)

![A locked door and a key](docs/screenshots/stage4-locked-door.png)

![Push and pull blocks](docs/screenshots/stage5-blocks.png)

![The Slime King is dizzy](docs/screenshots/stage6-boss.png)

![A red circle warns of the slam](docs/screenshots/stage6-boss-slam.png)

![The map](docs/screenshots/map.png)

![The village gate](docs/screenshots/stage8-gate.png)

![Raft Run](docs/screenshots/raft-play.png)

## Controls

| | Dad | Son |
|---|---|---|
| Move | Arrow keys | W A S D |
| Action / attack / swing | Right Shift or `/` (sword) | E (stick) |

**Swapping sides:** if your child would rather play on the right, choose *Swap keyboard sides* (in Options, or *Sound and keys* in the pause menu). The on-screen hints follow. **Music and sound effects** can each be switched off in the same places. **Secret rooms:** some stages hide one. Look for a twinkling crack at the edge of a room and swipe at it.

Esc or P opens the **pause menu**: keep playing, map, inventory, collectibles, sound and keys, or main menu (choose with up and down, pick with your action key). **M jumps straight to the map** (also on the main menu). If a rock or block ends up in the wrong spot, ring the **brass bell** in that room and it goes back. **Blocks:** stand next to one, **hold your action key** to grab it (yellow corners show you can), then walk to push or pull. Let go to drop it. **Mini-bosses:** the son bonks to make them dizzy, then Dad swings his sword. A red circle warns of a slam almost three seconds ahead. Big Ember also sends a fire wave: Dad raises an ice wall with the ICE hammer and both shelter inside. Messages and key hints appear in a strip under the room, so they never cover where you walk. Red arrows warn you a fish is coming from that side, at least two seconds ahead. Attack it before it reaches the raft! Halfway down the river there is a checkpoint, so a loss doesn't send you back to the start.

## Difficulty

Options → Easy, Normal or Hard. **Easy is the default**: slower fish, longer warnings and a wider swipe, so a 6-year-old and a parent can play together without getting frustrated. The choice is remembered in the browser and is not part of the save file.

## Testing a stage (for Dad)

Add `?test` to the game's address (`.../village-game/?test`) to get a **Test menu** on the main menu. It lists every stage so you can jump straight to one, and the raft run can start from its halfway checkpoint. Test runs never read or change the family save. Without `?test` the menu is not shown.

## Saving

- Progress is saved in your browser automatically at checkpoints, and when you finish a side quest.
- **Export Save** downloads a small JSON file. **Import Save** loads one in another browser, after showing a preview and asking you to confirm.
- Imported files are checked strictly (known fields only, size limit, version and checksum). The checksum only catches accidental damage, so only import saves from people you trust.

## Docs

- [Game spec](docs/SPEC.md)
- [Original raft run prototype](prototypes/raft-run.html)

## Running it locally

Plain HTML, CSS and JavaScript with no build step. Open `index.html` in Chrome or Safari.

## Tests

`npm test` runs the tests with Node 20 or newer (nothing to install). They check that saves export and import safely (bad types, extra fields, huge files, tampering, wrong versions, script text) and that the game code never runs or inserts text it didn't write. They also run on every push and pull request with GitHub Actions.

Changes go through pull requests.

## Hosting

The game is served by GitHub Pages from the `main` branch (repo Settings → Pages → Deploy from a branch → `main` / root). GitHub Pages needs the repository to be public on a free account.
