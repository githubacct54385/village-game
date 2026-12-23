# Together Tales

A co-op, two-player browser game for a parent and their 6-year-old. Two people share one keyboard and help a cut-off village rebuild its bridges.

## ▶ [Play the game](https://githubacct54385.github.io/village-game/)

![Main menu](docs/screenshots/menu.png)

This is a **first draft of Chapter One**. New Game starts at the beginning of Stage 1 and plays straight through what's built so far:

1. **Meet the Stinky Fishmonger.** Walk up to him and press your action key. He gives you your quest.
2. **Walk to the old bridge** (both players go to the right edge).
3. **Solve the first puzzle.** A gate blocks the bridge. Dad is strong enough to push the heavy rock onto the pressure plate to open it. The son is too small to push it. (Standing on the plate also opens the gate.)

![Meet the Fishmonger](docs/screenshots/stage1-fishmonger.png)

![The old bridge puzzle](docs/screenshots/stage1-bridge-puzzle.png)

The Raft Run (stage 7) is also playable from the Test menu. The other stages are still to come. See [the plan](docs/PLAN.md).

![Raft Run](docs/screenshots/raft-play.png)

## Controls

| | Dad | Son |
|---|---|---|
| Move | Arrow keys | W A S D |
| Action / attack | Right Shift or `/` | E |

Esc or P pauses. On the old bridge, R resets the puzzle. Red arrows warn you a fish is coming from that side, at least two seconds ahead. Attack it before it reaches the raft! Halfway down the river there is a checkpoint, so a loss doesn't send you back to the start.

## Difficulty

Options → Easy, Normal or Hard. **Easy is the default**: slower fish, longer warnings and a wider swipe, so a 6-year-old and a parent can play together without getting frustrated. The choice is remembered in the browser and is not part of the save file.

## Testing a stage (for Dad)

Add `?test` to the game's address (`.../village-game/?test`) to get a **Test menu** on the main menu. It lists every stage so you can jump straight to one, and the raft run can start from its halfway checkpoint. Test runs never read or change the family save. Without `?test` the menu is not shown.

## Saving

- Progress is saved in your browser automatically at checkpoints.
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
