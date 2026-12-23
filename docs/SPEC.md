# The Village Game: Spec v0.1

A co-op, two-player browser game for a parent (age 40s) and their 6-year-old son. They share one keyboard. The game is built for a first-time gamer who needs lots of help, and for an adult who wants to play along.

## 1. Goals
- Two people play on one keyboard, at the same time, on one screen.
- Easy to learn, with on-screen help that teaches the controls as you go.
- Puzzle-driven story: help a cut-off village rebuild its bridges.
- Progression: new tools unlock old areas, and the world grows as you play.
- Looks good enough to hold an adult's interest, not just a kid's.

## 2. Platform and stack
- Target: a single web page (HTML, CSS, JavaScript) that runs in Chrome or Safari on a MacBook Pro.
- No build step required for v1. Plain JS modules are fine.
- Save data stored in localStorage, plus JSON export and import (see section 8).
- Use a Git repository from the start. Suggested layout:
  - `index.html`: entry point, start menu
  - `src/`: game code (engine, scenes, input, save)
  - `assets/`: pixel-art sprites and tiles (generated in code for v1, see section 6)
  - `prototypes/`: reference prototypes from design work (see section 11)
  - `docs/`: this spec and any notes

## 3. Controls (two players, one keyboard)
| Action | Dad (Player 1) | Son (Player 2) |
|---|---|---|
| Move | Arrow keys | W A S D |
| Action / swipe / use tool | Right Shift or `/` | E |
| Switch tool | Q (or `,`) | Tab |

- No key rebinding in v1. Show a controls page that displays who uses which keys.
- The on-screen hints show each player's keys above their character. The action key lights up when it's relevant (for example, when a fish is close).
- Keep both players' keys on separate sides of the keyboard, with no shared keys.
- Space is not used, so it stays free.

## 4. Game flow
- **Start menu:** Continue, New Game, Options, Controls, Export Save, Import Save, Credits.
- **In game:** pause (Esc or P). Pause also opens the map, inventory, and collectibles. The game pauses whenever any of these screens is open.
- **Map:** shows the village, markers for places you can revisit, and places you can't open yet.
- **Inventory:** shows the tools you own and what each one does (exploring use and fighting use).
- **Collectibles page:** shows every found item with its silly description.
- **Chapter select:** unlocked after a chapter is finished, so either player can replay favorite levels.
- **Credits:** ends with "Made by Dad and [son's name]."

## 5. Story and characters
- A storm washed out the bridges. The village is cut off.
- Each villager you help gives you a tool as thanks.
- Villagers talk to each other, and they hint at places to return to, without telling you outright. Example: after getting the shovel, the baker says "Wasn't there a dirt mound by the old bridge?" The mound sparkles only after you own the shovel.
- Characters:
  - **Stinky Fishmonger:** first villager. Dramatic, always has a cart of fish. Gives the fishing net.
  - **Baker:** her flour is across the river. Gives the shovel.
  - **Goat:** a lost goat (optional, for later chapters).
- The village name is still open. Let the son pick it later.

## 6. Art direction
- Style: shaded, outlined pixel art. Sprites use a light/mid/dark palette and an outline color. Light comes from the top left.
- Current reference: the "pixel art round two" test and the raft run prototype. Both use the same helper functions (`sphere`, `rect`, `shadow`).
- Characters:
  - **Dad:** brown hair and a short beard, blue shirt, brown pants, boots.
  - **Son:** dark hair, green hoodie with a hood, navy pants, boots. Drawn a bit shorter than Dad.
  - **Fishmonger:** straw hat, grey beard, brown coat, white apron, fish cart.
- Environment: grass with flowers and tufts, layered trees, shaded rocks, a river with moving ripples and foam, dirt mounds (buried and sparkling).
- Enemies: **mean fish** are green-black with spiky backs, red eyes, angry brows, and teeth. Do not use the orange fish from the first art test.
- Keep sprites at a logical resolution (320x180 scene), scaled up with pixelated rendering.
- v1 art is drawn in code. Later, art can be replaced with image files. Keep sprite functions separate so art can be swapped.

## 7. Gameplay systems

### 7.1 Puzzles
Tricks used in the first chapter:
- Heavy rock pushed onto a pressure plate to open a gate.
- Plate and gate: one player holds the plate while the other runs through, then they swap.
- Boosting: one player helps the other reach a high ledge.
- Timed door: a lever opens a door for a few seconds.
- Hidden path: something is found only when both players are near it.
- Hand-offs: items only one player can carry.

### 7.2 Tools (each has an exploring use and a fighting use)
| Tool | Exploring | Fighting |
|---|---|---|
| Fishing net | Scoops floating crates | Snags a small fish, tangles a big one for a moment |
| Shovel | Digs up buried spots and treasure | Bonks a crab, flips a rock |
| Grappling hook | Climbs ledges, pulls far-off levers | Yanks a monster toward you, or fires forward to stun |
| Sword | (none) | Swipes fish and monsters away |
| Lantern | Lights dark caves | Scares off shy creatures, no fighting needed |

Later tools: spring boots (chasms), raft, hammer (cracked rocks), magnet.

Switching tools: the player cycles through owned tools during a fight. The current tool shows on screen.

### 7.3 Raft run (Chapter One, stage 7)
Prototype: `prototypes/raft-run.html`.

- Two players on one raft, each protecting their side.
- Fish come from both sides toward the raft center.
- A blinking red arrow on the edge warns which side a fish is coming from. Each fish gets about two seconds of notice before it arrives.
- Swipe (action key) knocks back any fish near you. Each knocked fish scores a point.
- A fish that reaches the raft costs one raft health point.
- Raft health bar in the top left. The raft shows holes, then cracks, then water seeping through as it's damaged.
- Rapids run every 15 seconds: fish speed up. Some ideas for later:
  - **Steering:** during rapids, one player must steer while the other fights. (Not built yet.)
- Game over when raft health reaches zero. Press action to try again.
- Difficulty (Options): easy slows fish and gives longer warnings. Normal and hard are the default and faster settings.
- Checkpoint: the raft run should have a checkpoint halfway down the river, so a loss doesn't feel like starting over. (Not built yet.)

### 7.4 Notice and hints (important for a 6-year-old)
- Every new mechanic gets an on-screen hint the first time it appears.
- Warnings give at least two seconds of notice before any threat.
- Hints can be turned off in Options, but are on by default.

## 8. Saves, checkpoints, and export/import

### 8.1 Checkpoints (no manual saving mid-puzzle)
- The game saves automatically at natural checkpoints: after finishing a stage, after crossing the bridge, and halfway down the raft run.
- If you quit mid-puzzle, you restart from the last checkpoint. Puzzles are short, so this is fine.
- The save includes: current chapter and stage, tools owned, villagers helped, collectibles found, and map markers.

### 8.2 Export and import
- Export: builds a JSON file of the save and downloads it.
- Import: user picks a file, the game shows a preview (chapter, tools, collectibles), then the user confirms before it loads.
- Security rules (required):
  - Parse the file as JSON only. Never run it, eval it, or insert it as HTML.
  - Strict schema validation: accept only known fields, known types, and value ranges. Inventory items come from a fixed list.
  - Size cap: reject files over about 100 KB.
  - Include a version tag and a checksum. Refuse saves from unknown versions.
  - Save files contain game progress only. No names, account info, or anything from the computer.
  - Never auto-open or auto-load a file. Import requires a button press and a preview.
- Limitation to tell the user: a checksum stops accidental damage, not deliberate tampering. This is acceptable for saves shared between the family's own browsers. Warn users not to import saves from strangers.

## 9. Menus and options
- **Options:** music volume, sound effects volume, full screen toggle, hints on or off, difficulty (easy, normal, hard).
- **Controls page:** shows each player's keys.
- No text size option. No key rebinding in v1.

## 10. Collectibles
- Buried by the shovel across the map. Found items show up on the collectibles page with a silly description.
- Mostly funny, some story:
  - A lonely sock, a rubber duck with a tiny crown, a rock that looks like a potato.
  - An old fishing hat that belonged to the fishmonger's grandfather, a baker's lost rolling pin.
- Decision: the son invents collectibles for Chapter Two. Chapter One ships with a small starter list of collectibles, so there's something to find.

## 11. Prototypes and reference
- `prototypes/raft-run.html`: playable raft run, with warnings, mean fish, raft damage, hints, and the intro screen. Use this as the starting point for the raft stage.
- Pixel art round two (the art test): shaded dad, son, fishmonger, trees, rocks, river, and dirt mounds. Use this as the reference for sprite style. It was an artifact, so its code is not in this repo yet. Its sprite functions are the same as the ones in the raft run prototype, except the fishmonger.

## 12. Build order (suggested)
1. Scaffold the repo: `index.html`, start menu, controls page.
2. Core engine: scene loop, input mapping for both players, pause.
3. Stage 1 (Fishmonger's Bridge): movement, pressure plate and gate, rock push, bridge build, checkpoint.
4. Save system: checkpoints, export, and import with the security rules.
5. Stages 2 to 6: net fishing, baker's flour, shovel and cave, hidden tunnel.
6. Tools with exploring and fighting uses.
7. Stage 7: raft run, using the prototype as the starting point. Add steering and a halfway checkpoint.
8. Stage 8: village gate and the chapter finish.
9. Map, inventory, collectibles, options, credits, chapter select.
10. Playtest with the son, then tune difficulty and hints.

## 13. Open questions
- Village name (to be picked by the son).
- Son's name for the credits.
- Whether the raft run should be its own chapter or stay as stage 7 of Chapter One.
- Whether to add a goat character in Chapter One or wait for Chapter Two.

## 14. Testing
- Test with both players at once on a real keyboard, not a single user switching.
- Playtest with a 6-year-old. Watch where they get stuck, and adjust hints and timing.
- Test save import with malformed files: wrong types, huge files, unknown versions, and random text.
