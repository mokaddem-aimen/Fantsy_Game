import Phaser from "phaser";
import snowAreaUrl from "../../assets/SnowFightArea.jpeg";
import blueElfUrl from "../../assets/Elfe.png";

import idleSheetUrl from "../../assets/Idle.png";
import walksSheetUrl from "../../assets/walks.png";
import runsSheetUrl from "../../assets/Runs.png";
import attacksSheetUrl from "../../assets/attacks.png";
import katanaUrl from "../../assets/katana.png";

import fidleUrl from "../../assets/fidle.png";
import fwalkUrl from "../../assets/fwalk.png";
import frunUrl from "../../assets/frun.png";
import fattaksUrl from "../../assets/fattaks.png";

import BlueElf from "../entities/BlueElf.js";
import Player from "../entities/Player.js";
import Projectile from "../entities/Projectile.js";

const WORLD_WIDTH = 2400;
const VIEW_HEIGHT = 720;
const FLOOR_Y = 578;
const VILLAIN_ATTACK_RANGE = 780;

export default class GreenPlainsScene extends Phaser.Scene {
  constructor() {
    super("GreenPlainsScene");
  }

  preload() {
    this.load.image("snow-area-bg", snowAreaUrl);
    this.load.image("blue_elf_raw", blueElfUrl);

    this.load.image("hero-idle-raw", idleSheetUrl);
    this.load.image("hero-walk-raw", walksSheetUrl);
    this.load.image("hero-run-raw", runsSheetUrl);
    this.load.image("hero-attack-raw", attacksSheetUrl);
    this.load.image("hero-katana-raw", katanaUrl);

    this.load.image("fidle-raw", fidleUrl);
    this.load.image("fwalk-raw", fwalkUrl);
    this.load.image("frun-raw", frunUrl);
    this.load.image("fattaks-raw", fattaksUrl);

    // تحميل حزم التحول الثاني (s) بأمان إذا كانت متوفرة في مجلد assets
    this.load.on("loaderror", (file) => {
      if (file?.key?.startsWith("s")) {
        console.warn(
          `Optional second-transformation asset not found yet: ${file.key}`,
        );
      }
    });
    this.load.image("sidle-raw", "/src/assets/sidle.png");
    this.load.image("swalk-raw", "/src/assets/swalk.png");
    this.load.image("srun-raw", "/src/assets/srun.png");
    this.load.image("sattacks-raw", "/src/assets/sattacks.png");
  }

  create() {
    this.physics.world.resume();
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, VIEW_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, VIEW_HEIGHT);
    this.cameras.main.setBackgroundColor("#9ad0ec");

    this.buildHeroSheetsAndAnimations();
    this.createBackdrop();
    this.createPlatforms();
    this.createEnemies();

    this.playerProjectiles = this.physics.add.group({ runChildUpdate: true });
    this.enemyProjectiles = this.physics.add.group({ runChildUpdate: true });

    this.player = new Player(this, 240, FLOOR_Y - 80);

    this.keys = this.input.keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      jump: Phaser.Input.Keyboard.KeyCodes.SPACE,
      attack: Phaser.Input.Keyboard.KeyCodes.J,
      special: Phaser.Input.Keyboard.KeyCodes.K,
      fly: Phaser.Input.Keyboard.KeyCodes.F,
      dash: Phaser.Input.Keyboard.KeyCodes.L,
    });

    this.input.keyboard.on("keydown-ONE", () => {
      this.player?.unlockTransformation?.(1);
    });
    this.input.keyboard.on("keydown-TWO", () => {
      this.player?.unlockTransformation?.(2);
    });

    this.input.on("pointerdown", () => {
      if (this.input.keyboard) this.input.keyboard.enabled = true;
      if (this.player?.active) {
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
      }
    });

    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.blueElves || [], this.platforms);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.setupCombatCollisions();

    this.add
      .text(28, 24, "SNOW FIGHT AREA  /  FROST PEAKS", {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#e0f2fe",
        stroke: "#0f172a",
        strokeThickness: 4,
      })
      .setScrollFactor(0)
      .setDepth(20);

    this.hudText = this.add
      .text(
        28,
        50,
        "HP: 100 | Stage: 0 | Flying: false | [A/D: Move, SPACE: Jump, F: Fly + 2nd Sword, L: Dash, J: Hit, K: Black Slash, 1/2: Form]",
        {
          fontFamily: "monospace",
          fontSize: "12px",
          color: "#ffffff",
          backgroundColor: "rgba(15, 23, 42, 0.78)",
          padding: { x: 8, y: 4 },
        },
      )
      .setScrollFactor(0)
      .setDepth(20);
  }

  removeWhiteBackgroundToCanvas(rawKey, cleanKey) {
    if (this.textures.exists(cleanKey)) return cleanKey;
    if (!this.textures.exists(rawKey)) return null;

    const img = this.textures.get(rawKey).getSourceImage();
    if (!img || !img.width || !img.height) return null;

    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;

    for (let i = 0; i < data.length; i += 4) {
      if (data[i] > 238 && data[i + 1] > 238 && data[i + 2] > 238) {
        data[i + 3] = 0;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    this.textures.addCanvas(cleanKey, canvas);
    return cleanKey;
  }

  registerStripFrames(cleanKey, frameCount) {
    if (!cleanKey || !this.textures.exists(cleanKey)) return null;
    const tex = this.textures.get(cleanKey);
    const src = tex.getSourceImage();
    if (!src || !src.width || !src.height) return null;

    const frameW = Math.floor(src.width / frameCount);
    const frameH = src.height;

    for (let i = 0; i < frameCount; i++) {
      if (!tex.has(String(i))) {
        tex.add(String(i), 0, i * frameW, 0, frameW, frameH);
      }
    }
    return cleanKey;
  }

  createAnimFromStrip(animKey, cleanKey, frameCount, frameRate, repeat) {
    if (!cleanKey || this.anims.exists(animKey)) return;
    const frames = [];
    for (let i = 0; i < frameCount; i++) {
      frames.push({ key: cleanKey, frame: i });
    }
    this.anims.create({
      key: animKey,
      frames,
      frameRate,
      repeat,
    });
  }

  buildHeroSheetsAndAnimations() {
    // المرحلة الأساسية (Stage 0)
    const idleKey = this.registerStripFrames(
      this.removeWhiteBackgroundToCanvas("hero-idle-raw", "__hero_idle_clean"),
      6,
    );
    const walkKey = this.registerStripFrames(
      this.removeWhiteBackgroundToCanvas("hero-walk-raw", "__hero_walk_clean"),
      8,
    );
    const runKey = this.registerStripFrames(
      this.removeWhiteBackgroundToCanvas("hero-run-raw", "__hero_run_clean"),
      8,
    );
    const attackKey = this.registerStripFrames(
      this.removeWhiteBackgroundToCanvas(
        "hero-attack-raw",
        "__hero_attack_clean",
      ),
      7,
    );
    this.removeWhiteBackgroundToCanvas(
      "hero-katana-raw",
      "__hero_katana_clean",
    );

    this.createAnimFromStrip("hero-anim-idle", idleKey, 6, 8, -1);
    this.createAnimFromStrip("hero-anim-walk", walkKey, 8, 12, -1);
    this.createAnimFromStrip("hero-anim-run", runKey, 8, 15, -1);
    this.createAnimFromStrip("hero-anim-attack", attackKey, 7, 18, 0);

    // التحول الأول (Stage 1 - f)
    const fIdleKey = this.registerStripFrames(
      this.removeWhiteBackgroundToCanvas("fidle-raw", "__fidle_clean"),
      8,
    );
    const fWalkKey = this.registerStripFrames(
      this.removeWhiteBackgroundToCanvas("fwalk-raw", "__fwalk_clean"),
      8,
    );
    const fRunKey = this.registerStripFrames(
      this.removeWhiteBackgroundToCanvas("frun-raw", "__frun_clean"),
      8,
    );
    const fAttackKey = this.registerStripFrames(
      this.removeWhiteBackgroundToCanvas("fattaks-raw", "__fattaks_clean"),
      8,
    );

    this.createAnimFromStrip("f-anim-idle", fIdleKey, 8, 8, -1);
    this.createAnimFromStrip("f-anim-walk", fWalkKey, 8, 12, -1);
    this.createAnimFromStrip("f-anim-run", fRunKey, 8, 15, -1);
    this.createAnimFromStrip("f-anim-attack", fAttackKey, 8, 18, 0);

    // التحول الثاني (Stage 2 - s)
    const sIdleKey = this.registerStripFrames(
      this.removeWhiteBackgroundToCanvas("sidle-raw", "__sidle_clean"),
      8,
    );
    const sWalkKey = this.registerStripFrames(
      this.removeWhiteBackgroundToCanvas("swalk-raw", "__swalk_clean"),
      8,
    );
    const sRunKey = this.registerStripFrames(
      this.removeWhiteBackgroundToCanvas("srun-raw", "__srun_clean"),
      8,
    );
    const sAttackKey = this.registerStripFrames(
      this.removeWhiteBackgroundToCanvas("sattacks-raw", "__sattacks_clean"),
      8,
    );

    this.createAnimFromStrip("s-anim-idle", sIdleKey, 8, 8, -1);
    this.createAnimFromStrip("s-anim-walk", sWalkKey, 8, 12, -1);
    this.createAnimFromStrip("s-anim-run", sRunKey, 8, 15, -1);
    this.createAnimFromStrip("s-anim-attack", sAttackKey, 8, 18, 0);
  }

  setupCombatCollisions() {
    if (!this.player) return;

    const elfTargets = this.blueElves || [];

    if (this.player.meleeSensor && elfTargets.length > 0) {
      this.physics.add.overlap(
        this.player.meleeSensor,
        elfTargets,
        (_, elf) => {
          if (!this.player.isAttacking || !elf?.active || elf.defeated) return;
          if (this.player.alreadyHitThisSwing.has(elf)) return;

          this.player.alreadyHitThisSwing.add(elf);
          elf.takeDamage?.(this.player.getMeleeDamage());
        },
      );
    }

    if (this.player.meleeSensor) {
      this.physics.add.overlap(
        this.player.meleeSensor,
        this.enemyProjectiles,
        (_, orb) => {
          if (!this.player.isAttacking || !orb?.active) return;
          orb.destroy();
        },
      );
    }

    if (elfTargets.length > 0) {
      this.physics.add.overlap(
        this.playerProjectiles,
        elfTargets,
        (slash, elf) => {
          if (!slash?.active || !elf?.active || elf.defeated) return;
          const dmg = slash.damage ?? 28;
          slash.destroy();
          elf.takeDamage?.(dmg);
        },
      );
    }

    this.physics.add.overlap(
      this.playerProjectiles,
      this.enemyProjectiles,
      (slash, orb) => {
        if (!orb?.active) return;
        orb.destroy();
        if (this.player.stage < 2 && slash?.active) {
          slash.destroy();
        }
      },
    );
  }

  update(time, delta) {
    const now = time ?? this.time.now;

    try {
      if (this.player?.active && this.keys) {
        this.player.update(this.keys, now, delta ?? 16.6);
      }
    } catch (err) {
      console.error("Player update error:", err);
    }

    try {
      this.blueElves?.forEach((elf) => {
        if (!elf?.active || elf.defeated) return;
        elf.update?.(now, this.player);

        if (this.player?.active) {
          const dist = Phaser.Math.Distance.Between(
            elf.x,
            elf.y,
            this.player.x,
            this.player.y,
          );
          if (
            dist <= VILLAIN_ATTACK_RANGE &&
            now - (elf.lastBoltTime || 0) > 1150
          ) {
            elf.lastBoltTime = now;
            const dx = this.player.x - elf.x;
            const dy = this.player.y - elf.y;
            const len = Math.hypot(dx, dy) || 1;
            const speed = 460;
            const vx = (dx / len) * speed;
            const vy = (dy / len) * speed;

            const bolt = new Projectile(this, {
              x: elf.x + Math.sign(dx || -1) * 44,
              y: elf.y - 6,
              vx,
              vy,
              owner: "enemy",
              damage: 12,
              scale: 1.3,
              maxDistance: VILLAIN_ATTACK_RANGE,
            });
            this.enemyProjectiles.add(bolt);
          }
        }
      });

      if (this.player?.active && this.enemyProjectiles) {
        this.enemyProjectiles.getChildren().forEach((orb) => {
          if (!orb?.active) return;
          const hitDist = Phaser.Math.Distance.Between(
            orb.x,
            orb.y,
            this.player.x,
            this.player.y,
          );
          if (hitDist <= 68) {
            this.player.takeDamage(orb.damage ?? 12);
            orb.destroy();
          }
        });
      }
    } catch (err) {
      console.error("BlueElf update error:", err);
    }

    if (this.hudText && this.player) {
      this.hudText.setText(
        `HP: ${this.player.hp} | Stage: ${this.player.stage} | Flying: ${this.player.isFlying} | [A/D: Move, SPACE: Jump, F: Fly + 2nd Sword, L: Dash, J: Hit, K: Black Slash, 1/2: Form]`,
      );
    }
  }

  createBackdrop() {
    const tileW = 1280;
    for (let x = 0; x < WORLD_WIDTH + tileW; x += tileW) {
      this.add
        .image(x + tileW / 2, VIEW_HEIGHT / 2, "snow-area-bg")
        .setDisplaySize(tileW, VIEW_HEIGHT)
        .setDepth(-20);
    }
  }

  createPlatforms() {
    this.platforms = this.physics.add.staticGroup();
    const floor = this.add.rectangle(
      WORLD_WIDTH / 2,
      FLOOR_Y + 70,
      WORLD_WIDTH,
      140,
      0x000000,
      0,
    );
    floor.setVisible(false);
    this.physics.add.existing(floor, true);
    this.platforms.add(floor);
  }

  createEnemies() {
    this.blueElves = [new BlueElf(this, 920, FLOOR_Y - 96, 650, 1550)];
  }
}
