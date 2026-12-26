# Chapter Four: The Pharaoh's Mystery

The river at home has run dry. Pharaoh Zahur's old spell is drinking it until somebody cleverer than him wakes him.
It is the most puzzle-heavy chapter. The pharaoh is beaten by outsmarting him, and the tomb is silly, not scary.

**Spoilers:** the answers are below.

| Stage | Name | What to do | Answer |
|---|---|---|---|
| 20 | Palm Hollow | Turn three cat statues to open the chest with the **Sun Mirror** (the son's tool). Side quest: Mews's three golden bells. | Cats look right, down, left. |
| 21 | The Lost Dunes | Five turns. A wrong one goes back to the first screen. | Left (cactus), right (camel), straight on (comb), left (the stone's shadow), then show the real pyramid with the mirror and go right. |
| 22 | The Ring Door | Find three pieces of the pattern, then turn three rings. Dad turns the outer, the son the inner, and the middle turns while both stand on plates. | Sun, cat, fish. |
| 23 | Hall of Sunbeams | Aim sunbeams with mirrors. A hidden room holds a tiny pyramid. | Flip mirrors; push the mirror block level with the far mirror; melt the ice pillar. |
| 24 | The Scale Room | Carry numbered stones to the scale. | 3, then 5, then 7. |
| 25 | The Hidden Path | Safe tiles glow only while a partner stands still on a lamp. | |
| 26 | The Water Steps | Turn stone channels to lead water to three wheels. Fix a sandy, a weedy and a cracked stone. | |
| 27 | The Pharaoh's Court | Three riddles and a dare, then a short tantrum. | A jar, a towel, the pharaoh with a shadow, a beam to the gem. |
| 28 | The Great Boulder Escape | Run from the boulder, using tools from every chapter. It only bumps. | |

The puzzle pieces live in `src/puzzles.js` and the rooms in `src/chapter4.js`. `test/chapter4.test.js` plays the whole
chapter with the real engine.

## Golden suns in Chapters One to Three

Six golden suns (`src/scarabs.js`), two in each earlier chapter, wake when the son aims the Sun Mirror at them.
Each gives a golden scarab, and all six give the golden pharaoh outfit, which the shop does not sell.
All are optional. They are in stages 4, 6, 10, 13, 14 and 16. The map and Chapter Select mark them once the
family has the mirror.
