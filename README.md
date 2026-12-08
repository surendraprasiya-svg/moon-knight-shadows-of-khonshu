# Moon Knight: Shadows of Khonshu

A lightweight, browser-playable top-down pixel-art action adventure made with HTML Canvas and plain JavaScript. The 480×320 game view uses crisp nearest-neighbour scaling and works with keyboard, touch, and standard browser gamepads.

## Five-level campaign

1. **Moonlit Dunes** — clear the dune route and face the Jackal Sentinel’s lunging attack.
2. **Obelisk Way** — follow the whispering obelisks and challenge the Archivist’s shadow-bolt fan.
3. **Jackal Courtyard** — take on the Bronze Spear Warden and its three-spear volley.
4. **Tomb of the Forgotten** — uncover a forgotten name and fight the Wraith’s four-bolt burst.
5. **Eclipse Sanctum** — defeat the Eclipse Herald’s crescent volley and end the lunar mystery.

Each compact arena has a clear open route, a different arrangement of sand, ruins, and landmarks, a group of demons, and a boss that appears after the group is defeated. The boss drops the level key. Mr. Knight must use it at the exit tunnel to continue; Moon Knight can collect the key. Using the final key completes the campaign.

## Personas and powers

- **Mr. Knight** has 3 vitality, weaker baton attacks, and exclusive investigation/key use.
- **Moon Knight** has 9 vitality, stronger attacks, and yellow crescent discs.
- **Khonshu’s Rebuke** lasts 2.5 seconds, damages and knocks back nearby enemies, and has a 12-second cooldown.
- **Khonshu’s Blessing** channels for 2.5 seconds, restores full health once per level, and is interrupted by a hit.
- At zero vitality, the Fist of Khonshu takes control briefly before the level restarts.

## Run locally

Open `index.html` in a modern browser. If the browser restricts local files, run `python3 -m http.server 8000` in this folder and visit `http://localhost:8000`.

## Controls

- **Keyboard:** WASD or arrows move; Shift runs; Space or J attacks; F or K throws a crescent as Moon Knight; R activates Rebuke; H activates Blessing; E or Enter investigates, collects keys, and uses the exit; 1 / 2 switches personas.
- **Touch:** use the on-screen direction pad and action buttons.
- **Gamepad:** left stick or D-pad moves; A attacks; B throws a crescent; X interacts; Y switches persona; LB runs; RB activates Rebuke; LT activates Blessing. On the persona screen, A chooses Moon Knight and B chooses Mr. Knight. Gamepad behavior still needs a real tablet test.

## Project files

- `index.html` — game view and touch controls.
- `style.css` — responsive game frame and interface.
- `game.js` — campaign stages, maps, movement, combat, bosses, keys, and transitions.
- `sprites/` — hero and demon pixel art.

## Current limits

The five campaign levels, bosses, ending, and transitions are implemented. There is no save system, inventory, music, NPC quest system, or persistent level unlock state yet. Refreshing the page starts a new run at level 1.
