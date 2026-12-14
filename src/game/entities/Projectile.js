import Phaser from "phaser";

export default class Projectile extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, config = {}) {
    const {
      x = 0,
      y = 0,
      vx = 600,
      vy = 0,
      owner = "player",
      damage = 25,
      scale = 1,
      maxDistance = null,
    } = config;

    const texKey =
      owner === "player"
        ? "__asta_black_slash_ready"
        : "__blue_elf_frost_orb_ready";

    if (!scene.textures.exists(texKey)) {
      Projectile.buildTexture(scene, owner, texKey);
    }

    super(scene, x, y, texKey);

    this.owner = owner;
    this.damage = damage;
    this.startX = x;
    this.startY = y;
    this.maxDistance = maxDistance ?? (owner === "player" ? 1800 : 780);
    this.lifeTimer = 0;
    this.maxLifeSeconds = owner === "player" ? 2.5 : 3.0;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setScale(scale);
    this.setDepth(owner === "player" ? 26 : 24);

    if (this.body) {
      this.body.setAllowGravity(false);
      this.body.setVelocity(vx, vy);
      this.body.setSize(
        Math.max(32, this.displayWidth * 0.8),
        Math.max(32, this.displayHeight * 0.8),
      );
    }

    if (vx < 0) {
      this.setFlipX(true);
    }
  }

  static buildTexture(scene, owner, key) {
    const g = scene.make.graphics({ x: 0, y: 0, add: false });

    if (owner === "player") {
      // موجة Black Slash بأسلوب أستا: شفرة سوداء قاتمة بحافة حمراء نارية
      g.lineStyle(5, 0xdc2626, 0.95);
      g.beginPath();
      g.arc(34, 34, 24, -1.15, 1.15, false);
      g.strokePath();

      g.lineStyle(8, 0x050507, 1);
      g.beginPath();
      g.arc(30, 34, 21, -1.1, 1.1, false);
      g.strokePath();

      g.lineStyle(2.5, 0xff2a2a, 1);
      g.beginPath();
      g.arc(35, 34, 25, -1.0, 1.0, false);
      g.strokePath();

      g.fillStyle(0x050507, 1);
      g.fillCircle(12, 18, 4);
      g.fillCircle(10, 50, 4);
      g.fillStyle(0xef4444, 1);
      g.fillCircle(16, 26, 2.5);
      g.fillCircle(15, 42, 2.5);

      g.generateTexture(key, 68, 68);
    } else {
      g.fillStyle(0x0284c7, 0.45);
      g.fillCircle(20, 20, 18);
      g.fillStyle(0x38bdf8, 1);
      g.fillCircle(20, 20, 12);
      g.fillStyle(0xe0f2fe, 1);
      g.fillCircle(20, 20, 5);
      g.generateTexture(key, 40, 40);
    }

    g.destroy();
  }

  preUpdate(time, delta) {
    super.preUpdate(time, delta);
    if (!this.active) return;

    const dt = Math.min(delta, 50) / 1000;
    this.lifeTimer += dt;

    if (this.owner === "player") {
      this.setAngle(Math.sin(this.lifeTimer * 28) * 8);
    } else {
      this.setAngle(this.lifeTimer * 420);
    }

    if (this.body) {
      this.body.setAllowGravity(false);
    }

    const traveled = Phaser.Math.Distance.Between(
      this.startX,
      this.startY,
      this.x,
      this.y,
    );

    if (traveled >= this.maxDistance || this.lifeTimer >= this.maxLifeSeconds) {
      this.destroy();
    }
  }
}
