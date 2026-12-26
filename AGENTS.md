# Instructions for AI agents

Together Tales is a two-player browser game for a parent and their 6-year-old, played on one keyboard. Read `docs/SPEC.md`, `docs/PLAN.md`, `docs/CHAPTER_TWO.md`, `docs/CHAPTER_THREE.md`, `docs/CHAPTER_FOUR.md` and `docs/REPLAY.md` (the newer plans; they win where they differ) before changing gameplay. Keep the game friendly to a first-time gamer.

## How we work
- **Use pull requests.** Never push to `main`. Make a branch, open a pull request, and describe what changed and how you tested it.
- Run `npm test` before opening or updating a pull request. Add or update tests when you change saving, export or import.
- Keep pull requests small and focused on one change.

## Design rule: nobody gets stuck, nobody has to reset
Resetting a room is bad game design. Every puzzle must give the players a way, inside the game world, to get back and try again. Do not rely on a reset key, reloading the page or starting the stage over.
- Anything a player crosses one way must be crossable back (a tied rope, a second lever).
- Anything that can be moved into a bad spot needs a way home (the brass bell puts rocks and blocks back).
- A gate or door never closes on a player or an object.
- Think through each player going first, going alone and going back, then test those orders.
- The `R` key only works in `?test` runs, for developers. Do not show or mention it to players.

## Coins and the Silly Shop (`src/shop.js`)
- Everything sold is for looks only. Never sell anything that changes how the game plays.
- Every room gets coins by itself, and every slime and boss pays. A new chapter needs only a stall in its first room: `{ t: 'shop', col, row }`.
- New shop things go in `Wallet.ITEMS` and in `SLOTS` in `src/save.js`, and are drawn in `src/art.js`.

## Treasure chests (`src/chests.js`)
- Optional treasure in old chapters that needs tools earned later. The story must never need a chest.
- A new chest goes in `Chests.LIST` and in `CHESTS` in `src/save.js`, on open ground that blocks no path. `test/chests.test.js` plays each one.

## Tech rules
- Plain HTML, CSS and JavaScript. No build step, no framework, no runtime dependencies. The game must work when `index.html` is opened directly and when served by GitHub Pages.
- Game code is in `src/` as classic scripts (not modules) so it also works from `file://`. Art is drawn in code: characters and shared shapes in `src/art.js`, the painted ground and weather in `src/scenery.js`, the menu picture in `src/backdrop.js`. Keep sprite functions separate so art can be swapped later. The game works in a 320x180 world and is painted 4 times larger (`hiRes`), so draw with world numbers and fractions are fine. Looks only: nothing in drawing code may change what is solid or how a puzzle works.
- The game runs on a fixed 60 steps per second, independent of screen refresh rate. Do not tie speed to frames drawn.
- Warnings give at least 2 seconds of notice before any threat. Every new mechanic gets a first-time on-screen hint.

## Saves and security (required)
- Saves live in the browser (`localStorage`) and can be exported and imported as JSON. See `src/save.js`.
- Treat imported files as untrusted. Parse as JSON only. Never `eval`, `new Function`, or insert file contents with `innerHTML`. Accept only known fields, types, ranges and item names; keep the size cap, version tag and checksum.
- Saves hold game progress only: no names, accounts or anything from the computer.
- The page has a strict Content Security Policy in `index.html` (own files only, no network connections, no inline scripts or styles). Do not loosen it, and do not add third-party scripts, fonts or trackers. No `unsafe-inline` or `unsafe-eval`.
- Never store personal details (full names, emails, accounts) in saves, code or docs. Use "Dad" and "Son".
- If you add a save field, update `src/save.js` validation, bump the version if old saves would break, and add tests in `test/`.

## Repository settings (done by the owner, not by agents)
`main` should be protected: pull requests required, the `test` check must pass, no force pushes. Two-factor sign-in and secret scanning should be on for the account and repo.

## Controls
Dad: arrow keys to move, Right Shift or `/` to swipe. Son: W A S D to move, E to swipe. Esc or P pauses. In Chapter Two, Dad switches the hammer between fire and ice with Enter (Q when sides are swapped). The family can swap which side each uses (menu setting), so never write a key name into a hint: take it from `Options.controls()`. Keep the two sides of the keyboard separate and don't add shared keys.

## Names
The game's title is "Together Tales". The repository is named `village-game` and its URL stays that way.
