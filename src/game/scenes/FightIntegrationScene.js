import Phaser from "phaser";
import Player from "../entities/Player";
import Projectile from "../entities/Projectile";

export default class FightIntegrationScene extends Phaser.Scene {
  constructor() {
    super("FightIntegrationScene");
  }

  create() {
    const worldWidth = 3000;
    const worldHeight = 720;

    this.physics.world.resume();
    this.physics.world.setBounds(0, 0, worldWidth, worldHeight);
    this.cameras.main.setBounds(0, 0, worldWidth, worldHeight);

    this.add.rectangle(
      worldWidth / 2,
      worldHeight / 2,
      worldWidth,
      worldHeight,
      0x0e131f,
    );

    this.platforms = this.physics.add.staticGroup();

    const ground = this.add.rectangle(
      worldWidth / 2,
      688,
      worldWidth,
      64,
      0x1e293b,
    );
    this.physics.add.existing(ground, true);
    this.platforms.add(ground);

    const ledges = [
      { x: 520, y: 540, w: 220 },
      { x: 960, y: 450, w: 240 },
      { x: 1520, y: 510, w: 260 },
      { x: 2100, y: 460, w: 250 },
    ];

    ledges.forEach(({ x, y, w }) => {
      const ledge = this.add.rectangle(x, y, w, 24, 0x334155);
      this.physics.add.existing(ledge, true);
      this.platforms.add(ledge);
    });

    this.playerProjectiles = this.physics.add.group({ runChildUpdate: true });
    this.enemyProjectiles = this.physics.add.group({ runChildUpdate: true });
    this.enemies = this.physics.add.group();

    this.player = new Player(this, 180, 560);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    this.spawnEnemies();
    this.setupCombatCollisions();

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

    // مفاتيح اختبار سريعة للتحولات عند الحاجة: 1 للتحول الأول، 2 للتحول النهائي
    this.input.keyboard.on("keydown-ONE", () => {
      this.player.unlockTransformation(1);
    });
    this.input.keyboard.on("keydown-TWO", () => {
      this.player.unlockTransformation(2);
    });

    this.statusText = this.add
      .text(16, 16, "", {
        fontSize: "14px",
        color: "#f8fafc",
        backgroundColor: "#0f172a",
        padding: { x: 10, y: 6 },
      })
      .setScrollFactor(0)
      .setDepth(50);
  }

  spawnEnemies() {
    const positions = [
      { x: 760, y: 580, hp: 90, isBoss: false },
      { x: 1320, y: 580, hp: 140, isBoss: true },
      { x: 2250, y: 580, hp: 220, isBoss: true },
    ];

    positions.forEach((cfg, idx) => {
      const enemy = this.add.rectangle(
        cfg.x,
        cfg.y,
        cfg.isBoss ? 56 : 42,
        cfg.isBoss ? 76 : 62,
        cfg.isBoss ? 0xdc2626 : 0x9333ea,
      );
      this.physics.add.existing(enemy, false);
      enemy.body.setCollideWorldBounds(true);
      enemy.hp = cfg.hp;
      enemy.maxHp = cfg.hp;
      enemy.isBoss = cfg.isBoss;
      enemy.bossIndex = idx + 1;
      enemy.defeated = false;
      enemy.lastShotTime = 0;

      enemy.takeDamage = (dmg) => {
        if (enemy.defeated || !enemy.active) return;
        enemy.hp = Math.max(0, enemy.hp - dmg);
        enemy.setFillStyle(0xfbbf24);
        this.time.delayedCall(90, () => {
          if (enemy.active && !enemy.defeated) {
            enemy.setFillStyle(enemy.isBoss ? 0xdc2626 : 0x9333ea);
          }
        });

        if (enemy.hp <= 0 && !enemy.defeated) {
          enemy.defeated = true;
          enemy.destroy();
          if (enemy.isBoss && enemy.bossIndex === 1) {
            this.player.unlockTransformation(1);
          } else if (enemy.isBoss && enemy.bossIndex >= 2) {
            this.player.unlockTransformation(2);
          }
        }
      };

      this.enemies.add(enemy);
    });
  }

  setupCombatCollisions() {
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.enemies, this.platforms);

    this.physics.add.overlap(
      this.player.meleeSensor,
      this.enemies,
      (_, enemy) => {
        if (!this.player.isAttacking || !enemy.active || enemy.defeated) return;
        if (this.player.alreadyHitThisSwing.has(enemy)) return;

        this.player.alreadyHitThisSwing.add(enemy);
        enemy.takeDamage(this.player.getMeleeDamage());
      },
    );

    this.physics.add.overlap(
      this.player.meleeSensor,
      this.enemyProjectiles,
      (_, orb) => {
        if (!this.player.isAttacking || !orb.active) return;
        orb.destroy();
      },
    );

    this.physics.add.overlap(
      this.playerProjectiles,
      this.enemies,
      (slash, enemy) => {
        if (!slash.active || !enemy.active || enemy.defeated) return;
        enemy.takeDamage(slash.damage ?? 28);
        slash.destroy();
      },
    );

    this.physics.add.overlap(
      this.playerProjectiles,
      this.enemyProjectiles,
      (slash, orb) => {
        if (!orb.active) return;
        orb.destroy();
        if (this.player.stage < 2 && slash.active) {
          slash.destroy();
        }
      },
    );

    this.physics.add.overlap(this.player, this.enemyProjectiles, (_, orb) => {
      if (!orb.active) return;
      this.player.takeDamage(orb.damage ?? 12);
      orb.destroy();
    });
  }

  update(time, delta) {
    if (this.player && this.player.active) {
      this.player.update(this.keys, time, delta);
    }

    this.enemies.getChildren().forEach((enemy) => {
      if (!enemy.active || enemy.defeated) return;
      const dist = Phaser.Math.Distance.Between(
        enemy.x,
        enemy.y,
        this.player.x,
        this.player.y,
      );
      if (dist < 750 && time - enemy.lastShotTime > 1600) {
        enemy.lastShotTime = time;
        const dir = this.player.x < enemy.x ? -1 : 1;
        const orb = new Projectile(this, {
          x: enemy.x + dir * 28,
          y: enemy.y,
          vx: dir * 340,
          owner: "enemy",
          damage: 12,
          scale: 1,
        });
        this.enemyProjectiles.add(orb);
      }
    });

    if (this.statusText && this.player) {
      this.statusText.setText(
        `HP: ${this.player.hp} | Stage: ${this.player.stage} | Flying: ${this.player.isFlying} | [A/D: Move, SPACE: Jump/Fly, F: Fly, J: Hit, K: Slash, 1/2: Transform]`,
      );
    }
  }
}
