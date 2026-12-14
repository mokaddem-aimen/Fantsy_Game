import Phaser from "phaser";

export default class BlueElf extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, patrolMinX = 650, patrolMaxX = 1550) {
    const texKey = BlueElf.ensureCleanTexture(scene);
    super(scene, x, y, texKey);

    this.scene = scene;
    this.patrolMinX = patrolMinX;
    this.patrolMaxX = patrolMaxX;

    this.hp = 180;
    this.maxHp = 180;
    this.defeated = false;
    this.moveSpeed = 95;
    this.dir = -1;
    this.lastBoltTime = 0;
    this.animClock = 0;

    this.targetW = 165;
    this.targetH = 190;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDisplaySize(this.targetW, this.targetH);
    this.setDepth(23);

    if (this.body) {
      this.body.setCollideWorldBounds(true);
      this.body.setSize(76, 148);
      this.body.setOffset(
        Math.max(0, (this.width - 76) / 2),
        Math.max(0, (this.height - 148) / 2),
      );
    }
  }

  static ensureCleanTexture(scene) {
    const cleanKey = "__blue_elf_clean_tex";
    if (scene.textures.exists(cleanKey)) {
      return cleanKey;
    }

    if (!scene.textures.exists("blue_elf_raw")) {
      return "__DEFAULT";
    }

    const srcImg = scene.textures.get("blue_elf_raw").getSourceImage();
    if (!srcImg || !srcImg.width || !srcImg.height) {
      return "blue_elf_raw";
    }

    const canvas = document.createElement("canvas");
    canvas.width = srcImg.width;
    canvas.height = srcImg.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(srcImg, 0, 0);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (r > 238 && g > 238 && b > 238) {
        data[i + 3] = 0;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    scene.textures.addCanvas(cleanKey, canvas);
    return cleanKey;
  }

  update(time, player) {
    if (!this.active || this.defeated || !this.body) return;

    const now = time ?? this.scene.time.now;
    this.animClock += 0.016;

    const pulse = now - this.lastBoltTime < 140 ? 1.04 : 1.0;
    this.setDisplaySize(this.targetW * pulse, this.targetH * (2 - pulse));

    const bob = Math.sin(this.animClock * 5) * 2.5;
    this.setAngle(bob * 0.5);

    if (player?.active) {
      const dx = player.x - this.x;
      this.dir = dx < 0 ? -1 : 1;
      this.setFlipX(this.dir < 0);

      const dist = Math.abs(dx);
      if (dist > 280 && dist < 820) {
        const nextX = Phaser.Math.Clamp(
          this.x + this.dir * this.moveSpeed * 0.016,
          this.patrolMinX,
          this.patrolMaxX,
        );
        this.body.setVelocityX((nextX - this.x) / 0.016);
      } else {
        this.body.setVelocityX(0);
      }
    } else {
      if (this.x <= this.patrolMinX) this.dir = 1;
      else if (this.x >= this.patrolMaxX) this.dir = -1;
      this.setFlipX(this.dir < 0);
      this.body.setVelocityX(this.dir * this.moveSpeed);
    }
  }

  takeDamage(amount) {
    if (this.defeated || !this.active) return;

    this.hp = Math.max(0, this.hp - amount);
    this.setTint(0x7dd3fc);
    this.scene.time.delayedCall(110, () => {
      if (this.active) this.clearTint();
    });

    if (this.hp <= 0) {
      this.defeated = true;
      this.scene.player?.unlockTransformation?.(1);
      this.scene.tweens.add({
        targets: this,
        alpha: 0,
        duration: 220,
        onComplete: () => this.destroy(),
      });
    }
  }
}
