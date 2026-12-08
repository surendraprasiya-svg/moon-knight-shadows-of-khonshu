// Phaser 3 helper for the Shadows of Khonshu sprite sheets.
// Sheet: 192x192, frames 32x48, rows 0 down / 1 left / 2 right / 3 up, cols 0-1 idle, 2-5 walk.
export const CHARACTERS = ["moon_knight", "mr_knight", "fist_of_khonshu"];
export const DIRECTIONS = ["down", "left", "right", "up"];
export const FRAME = { frameWidth: 32, frameHeight: 48 };

// Call in preload(). basePath is the folder holding the PNGs.
export function loadCharacterSheets(scene, basePath = "sprites/") {
  CHARACTERS.forEach((c) => scene.load.spritesheet(c, `${basePath}${c}.png`, FRAME));
}

// Call in create(). Creates keys like "moon_knight_walk_left".
export function createCharacterAnimations(scene) {
  CHARACTERS.forEach((c) => {
    DIRECTIONS.forEach((d, row) => {
      scene.anims.create({ key: `${c}_idle_${d}`, frames: scene.anims.generateFrameNumbers(c, { start: row * 6, end: row * 6 + 1 }), frameRate: 3, repeat: -1 });
      scene.anims.create({ key: `${c}_walk_${d}`, frames: scene.anims.generateFrameNumbers(c, { start: row * 6 + 2, end: row * 6 + 5 }), frameRate: 8, repeat: -1 });
    });
  });
}
// Alternative: scene.load.json("khonshuAnims", "sprites/phaser_animations.json") then scene.anims.fromJSON(scene.cache.json.get("khonshuAnims")).
