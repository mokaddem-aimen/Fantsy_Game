Arcane Mage — Free Pixel Art Character  —  version 1.1
by NightCat Works

A free dark fantasy hero: the Arcane Mage with 9 animations (idle, run, jump, 3 attacks, drinking a potion, hit, death), transparent PNG. Character #1 of Dark Fantasy Heroes Vol. 1.

ANIMATIONS
  arcane_mage      idle        6 frames    8 fps
  arcane_mage      run         7 frames   12 fps
  arcane_mage      jump        6 frames   10 fps
  arcane_mage      attack1     4 frames   12 fps
  arcane_mage      attack2     4 frames   14 fps
  arcane_mage      attack3     4 frames   10 fps
  arcane_mage      drink       6 frames    8 fps
  arcane_mage      hit         4 frames   10 fps
  arcane_mage      death       7 frames   10 fps

  Every frame: 210 × 180 px, transparent PNG. Anchor (feet, bottom centre) at x 105, y 166 in every frame —
  place the frame so this point is the character's position and nothing jumps between animations.
  The character faces RIGHT; flip horizontally for left.

FOLDERS (per character: characters/<id>/)
  frames/<animation>/<animation>_NN.png   every frame as its own PNG
  strips/<animation>.png                  one horizontal strip per animation (210 px per frame)
  strips_x2/<animation>.png               the same strips at 2× (nearest neighbour, pixel-perfect)
  <id>_sheet.png + <id>_sheet.json        all animations in one sheet; JSON in TexturePacker hash format with an
                                          extra "animations" list and fps per animation
  gifs/<animation>.gif                    previews
  previews/                               cover, overview and an animated preview
  MANIFEST.csv                            one row per frame: animation, index, file, size, anchor, fps, sheet position

ENGINES
  Phaser 3:  this.load.atlas('arcane_mage', 'arcane_mage_sheet.png', 'arcane_mage_sheet.json');
             anims.create({ key: 'idle', frames: this.anims.generateFrameNames('arcane_mage', { prefix: 'idle_', suffix: '.png', start: 0, end: 5, zeroPad: 2 }), frameRate: 8, repeat: -1 })
  Godot 4:   AnimatedSprite2D → SpriteFrames → "Add frames from sprite sheet" → a strip, Horizontal = frame count,
             Vertical = 1; set the FPS from the table. Offset the sprite so the anchor (105, 166) is the origin.
  Unity:     import a strip as Sprite (Multiple), Sprite Editor → Slice → Grid By Cell Size 210 × 180,
             pivot Custom (0.5, 0.078); drag the slices into an Animation clip at the fps from the table.

AI-generated, curated and corrected with our own pipeline — details in AI_DISCLOSURE.txt.

VERSIONS
  1.1 (2026-11)
    - new animations: jump, drinking a healing potion
    - animated preview at real game speed, one animation after another, plus one GIF per animation
  1.0 (2026-11)
    - first release: Arcane Mage, 7 animations
  File and animation names never change between versions.

LICENSE
  See LICENSE.txt. In short: use it in any number of your games and projects, commercial or not;
  do not resell or share the assets themselves.

Questions: support@cutrun.app  ·  NightCat Works OÜ, Tartu, Estonia
