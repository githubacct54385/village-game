# Together Tales

A co-op, two-player browser game for a parent and their 6-year-old. Two people share one keyboard and help a cut-off village rebuild its bridges.

## ▶ [Play the game](https://githubacct54385.github.io/village-game/)

![Main menu](docs/screenshots/menu.png)

This is a **first draft of Chapter One**. The playable part is the Raft Run (stage 7). The other stages are still to come.

![Raft Run](docs/screenshots/raft-play.png)

## Controls

| | Dad | Son |
|---|---|---|
| Move | Arrow keys | W A S D |
| Swipe | Right Shift or `/` | E |

Esc or P pauses. Red arrows warn you a fish is coming from that side, at least two seconds ahead. Swipe it away before it reaches the raft! Halfway down the river there is a checkpoint, so a loss doesn't send you back to the start.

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
