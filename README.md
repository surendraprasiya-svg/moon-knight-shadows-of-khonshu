# Moon Knight: Shadows of Khonshu

A lightweight, browser-playable top-down pixel-art action adventure made with HTML Canvas and plain JavaScript. The 480×320 game view uses crisp nearest-neighbour scaling and works with keyboard, touch, and standard browser gamepads.

## Opening prologue

The game now opens at a desert archaeological dig before Marc reaches Khonshu’s temple. A short jeep arrival scene leads into a rifle tutorial and a fight against five bodyguards. Marc uses the supplied 32×48 mercenary sheets for idle, walk, run, shoot, reload, fall, and crawl animations. Soldiers use the supplied running, firing, reloading, death, and last-stand sheets. Mercenary and soldier bullets each use their own spawn, flight, and impact sheets, with the shared bullet strip for muzzle flashes. Defeated guards stay down with closed eyes after their death animation. The final wounded guard uses the last-stand animation and fires one scripted shot. A fade reveals the aftermath and temple gate. Marc can crawl to the gate and use **ENTER THE GATE** to enter a fixed inner-sanctum scene. Khonshu speaks from his statue and offers a deal. Khonshu’s supplied reference image appears as a four-frame pixel sprite during the acceptance sequence. Every spoken line waits for the player to tap CONTINUE or press Enter; YES and NO appear only after the offer is spoken. Accepting starts a bandage-and-armor transformation before the campaign persona choice. Refusing once prompts a final offer; refusing twice ends the game and offers a full prologue restart.

During the tutorial, use **A / arrow keys** to move, **Space** to fire, and **Shift** to sprint. The rifle automatically reloads after 30 rounds using the supplied reload animation. Touch controls and a gamepad are supported as well.

## Five-level campaign

1. **Moonlit Dunes** — clear the dune route and face the Jackal Sentinel’s lunging attack.
2. **Obelisk Way** — follow the whispering obelisks and challenge the Archivist’s shadow-bolt fan.
3. **Jackal Courtyard** — take on the Bronze Spear Warden and its three-spear volley.
4. **Tomb of the Forgotten** — uncover a forgotten name and fight the Wraith’s four-bolt burst.
5. **Eclipse Sanctum** — defeat the Eclipse Herald’s crescent volley and end the lunar mystery.

Each compact, single-screen arena has a clear open route, a different arrangement of sand, ruins, and landmarks, a group of demons, and a boss that appears after the group is defeated. Cursed mummy archers use the supplied 64×64 directional sprite frames for idle, bow attacks, and hit flashes. Their projectiles use the supplied 16-direction arrow strip, and arrow hits play the six-frame impact strip. The boss drops the level key. Mr. Knight must use it at the exit tunnel to continue; Moon Knight can collect the key. Using the final key completes the campaign.

Boss weapons are shown during their attack poses: the Jackal Sentinel uses crescent claws, the Whispering Archivist channels a spirit scroll, the Bronze Spear Warden thrusts a long spear, the Wraith swings a haunted khopesh, and the Eclipse Herald wields an eclipse glaive.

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
- `sprites/` — hero and demon pixel art, including mercenary, soldier, bullet, mummy, arrow, and impact animation sheets.

## Current limits

The five campaign levels, bosses, ending, and transitions are implemented. There is no save system, inventory, music, NPC quest system, or persistent level unlock state yet. Refreshing the page starts a new run at level 1.
