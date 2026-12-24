# Chapter Three: the Frozen Tundra

Snowdrop is a village of snowmen, and their faces are going missing. A yeti is taking noses and eyes to build an enormous Snow Giant, which would freeze the northern lights forever.

## Tools
Everything from Chapters One and Two comes along. New:

| Tool | Who | What it does |
|---|---|---|
| Snowball launcher | Son | Stand by a drift and press ACTION to scoop five snowballs. ACTION elsewhere throws one. It aims itself at the nearest bell or slime. |

## Stages
| Stage | What happens |
|---|---|
| 14. Snowdrop Village | Meet the snowmen, get scarves from Mitten, melt into the snow shed and dig up the launcher. Ring the far bells to cross the pond. Side quest: Pim's beret, nose and eyes. |
| 15. The Whispering Pines | Three harness pieces (lantern, tiny gap, grappling hook), hook up Jingle the reindeer, wake Old Moss with iced cocoa for the map. |
| 16. The Frozen Lake | Freeze a path, net a fish for Captain Frosty's toll, slide blocks across the ice. |
| 17. The Cliff Ride | Dad steers the sled, the son throws snowballs at wolves and ice rocks. |
| 18. The Snow Giant | Dad drives to the glowing circle, the son shoots that piece off. Six pieces, then the rope trips the giant. The yeti only wanted a friend. |
| 19. Faces for Everyone | Pick up a piece and try it on a snowman. The wrong one gets a funny complaint. |

Stages 17 and 18 are in `src/sled.js`; the rest are rooms in `src/chapter3.js`.

## Nobody gets stuck
- Nobody can lose the sled stages. Going over the edge puts the sled back a short way; being hit only bumps it.
- The brass bell puts the sliding blocks back.
- Snow drifts never run out.
- A face piece in the wrong hands can always be swapped for another.

## Choices made while building (easy to change)
- The reindeer is called **Jingle**.
- The yeti is big, round and fluffy, more silly than scary.
- The extra villagers are Dot (a bow and one purple eye to find) and Little Tuck (a tiny nose).
- The plan's "giant's cave" battle and face game are two stages, so each can be replayed on its own.
- A save made after finishing Chapter Two moves on to Chapter Three when you press Continue.

## Testing
`npm test` plays all six stages with the real game engine (`test/chapter3.test.js`).
