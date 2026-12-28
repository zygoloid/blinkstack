# BLINKSTACK - design notes

**Pitch.** Climb an impossibly tall round tower with a kid in pyjamas. *You* are not the kid. You are **The Thumb**, the
legendary finger from the sky. The blocks blink. The floors have oddly anatomical names. Do not think about it too hard.

## Options considered
| Idea | Verdict |
|---|---|
| Landscape, virtual d-pad + 4 buttons, Minecraft-in-2D | Rejected: thumbs cover the world, no reason to be a phone game |
| Turn-based map game with cards for mining | Rejected: loses the platforming |
| **Portrait. World is a cylinder. Thumb is a character. Creatures are blocks. Battles are block-linking.** | Chosen |

## Genre conflicts, and how each is bent
| Conflict | Bend |
|---|---|
| Towers are tall, phones in landscape are not | Portrait; world wraps sideways 64 blocks, 9 floors x 48 blocks up |
| Precise mining vs fat fingers | You touch the block itself, target snaps to nearest solid; tools are *thimbles* |
| Mining under a moving finger covers the kid | All movement lives on a quilt below the world |
| Mob combat needs aim | Mobs are ink; you **flick them away** with a finger |
| Turn based battles break platform flow | 40-second "tussles": draw lines through elemental blocks |
| Catching = throwing an object at an animal | Calm it, then **pet it** by rubbing the screen |
| 3x3 crafting grid is fiddly | Two-slot mixing bowl: tap one thing, tap another |
| HM moves / tools | Your lead Blink has a field power on one button |
| Touch latency vs. precision platforming | Coyote time, jump buffer, auto-hop, one-tile-high hero |
| Fingers block the view | Dream rooms make that the mechanic: finger = torch, bridge, wind, pause |
| Phone put away | Blinks at home keep digging while you are gone |
| Final boss | Is not a boss |

## After the ending
Nod stands up and can see other hills. From any bed, Nod walks to six more sleeping giants, in order, then to new ones without end.
- Each is three floors, three people, three dreams and two guardians, with one odd rule: hiccups, moon feet, gold dust, bouncy ground, always night. Dot, the last, has a different one on each floor.
- Kite and wings stop working on a sleeping giant until its statues are found, so climbing matters again. Everything else comes along.
- Floors are made by the same generator as Nod's, from towers known to be climbable, then turned so the holes line up. Nod's own tower is never touched: it is packed away in the save and comes back as it was.
- Awake giants stand on the horizon at the top of Nod, and join the walk.
