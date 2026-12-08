# Moon Knight: Shadows of Khonshu

A lightweight, browser-playable top-down pixel-art action adventure. It uses HTML Canvas and plain JavaScript, with a 480×320 internal drawing buffer and crisp nearest-neighbour scaling. No build tools or downloads are required.

## Current playable slice

- Choose Mr. Knight (3 vitality, weaker baton attacks, and exclusive tunnel key use) or Moon Knight (9 vitality, stronger attacks, and yellow crescent discs).
- Battle across an open dark-blue and sandstone arena. Each stage has a short exit tunnel; there is no maze. Arenas now use textured night-stone and sand tiles, softer terrain edges, flickering torch pools, and scattered Egyptian ruins.
- Defeat all demons. The last one drops the level key, which either persona can collect. Switch to Mr. Knight and interact at the tunnel to enter the next stage.
- Fight Jackal Guardians (melee), Shadow Stalkers (melee and shadow bolts), and Ancient Hunters (melee and thrown spears). Larger, sharper sprites use high-detail crops of the supplied demon artwork, with breathing/scurrying motion, hit sparks, visible melee slashes, ranged windups, and clearer enemy-specific health bars.
- Both Khonshu powers are available from the first level. Rebuke pulses for 2.5 seconds, damaging and knocking back nearby demons once each, with a 12-second cooldown.
- Khonshu’s Blessing channels for 2.5 seconds, restores full health once per level, and is interrupted by a hit.
- At zero vitality, the Fist of Khonshu takes control for a short automatic defeat scene, then the level must be restarted.
- Keyboard and touchscreen controls are supported.

## Project files

- `index.html` — game screen and touch controls.
- `style.css` — responsive game frame and interface.
- `game.js` — arena generation, movement, collision, combat, enemy behavior, keys, and level changes.
- `sprites/` — player and demon sprites, plus the supplied reference sheets.

## Run on a computer

Open `index.html` in a modern browser. For a local web address, run `python3 -m http.server 8000` in this folder and open `http://localhost:8000`.

## Try it on the Android tablet

The tablet needs to reach the computer serving the game on the same Wi-Fi network. Start the local server on your computer, then open `http://COMPUTER-ADDRESS:8000` in Chrome on the tablet. Touch controls are shown beneath the game and adapt to narrow screens. Static hosting can also provide a bookmarkable public link. The project has no install package or offline service worker.

## Controls

- Keyboard: WASD or arrows to move; hold Shift to run; Space or J to attack; F or K throws a yellow disc as Moon Knight; R activates Khonshu’s Rebuke; H activates Khonshu’s Blessing; E or Enter interacts at the exit; 1 / 2 switches personas.
- Touch: choose a persona, then use the directional pad, Attack, Crescent, Key Gate, Switch Hero, and Run buttons.
- Standard Bluetooth gamepad: left stick or D-pad moves; A attacks; B throws a crescent; X interacts; Y switches persona; LB runs; RB activates Rebuke; LT activates Blessing. On the opening screen, A selects Moon Knight and B selects Mr. Knight. Use the EvoFox One S Android HID mode for browser controls. Amkette’s guide says to hold A + Home to pair in Android mode; if the browser does not read the buttons, try D-Input (Start + Select), then pair with A + Home. The game shows a connected status when the browser detects the pad. Controller mapping still needs a real tablet test.

## Progress

- Complete: pixel-art characters, higher-resolution crisp canvas rendering, open battle arena, four-direction movement, running, camera, collisions, touch, keyboard, and standard gamepad input, character-specific combat, Khonshu’s Rebuke and Blessing with cooldowns and pixel effects, three demon types with melee and ranged attacks, arena-bounded Fist takeover, health, last-demon key drop, Mr. Knight gate use, and repeatable level transitions.
- Current limits: the arena layout rotates between three visual arrangements; levels increase enemy health gradually. No save system, inventory, sound, or full investigation/mission system yet.
- Next: tune difficulty and touch controls on the Galaxy Tab, then add story and optional arena discoveries.
