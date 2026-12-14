import Phaser from "phaser";
import Projectile from "./Projectile";

const STAGE_PREFIX = {
  0: "hero-anim",
  1: "f-anim",
  2: "s-anim",
};

const FORM_STATS = {
  0: {
    name: "Base",
    walkSpeed: 240,
    dashSpeed: 540,
    jumpPower: 540,
    attackCooldown: 280,
    damageMult: 1.0,
    slashScale: 1.25,
    desiredHeight: 165,
  },
  1: {
    name: "First Transformation",
    walkSpeed: 310,
    dashSpeed: 660,
    jumpPower: 590,
    attackCooldown: 240,
    damageMult: 1.65,
    slashScale: 1.55,
    desiredHeight: 175,
  },
  2: {
    name: "Second Transformation",
    walkSpeed: 390,
    dashSpeed: 790,
    jumpPower: 640,
    attackCooldown: 190,
    damageMult: 2.5,
    slashScale: 1.95,
    desiredHeight: 185,
  },
};

export default class Player extends Phaser.GameObjects.Container {
  constructor(scene, x, y) {
    super(scene, x, y);

    scene.add.existing(this);
    scene.physics.add.existing(this, false);

    this.body.setSize(68, 138);
    this.body.setOffset(-34, -69);
    this.body.setCollideWorldBounds(true);
    this.body.setMaxVelocity(850, 950);

    this.maxHp = 100;
    this.hp = 100;
    this.stage = 0;
    this.facing = 1;
    this.isFlying = false;
    this.isDashing = false;
    this.isAttacking = false;
    this.invulnerable = false;

    this.comboStep = 0;
    this.lastAttackTime = 0;
    this.dashCooldownTimer = 0;
    this.slashCooldownTimer = 0;
    this.airHoldTimer = 0;
    this.animClock = 0;
    this.afterimageTimer = 0;
    this.alreadyHitThisSwing = new Set();

    this.auraRing = scene.add.ellipse(0, 4, 185, 195, 0xef4444, 0);
    this.auraRing.setStrokeStyle(3, 0xff5555, 0);
    this.add(this.auraRing);

    const idleKey = scene.textures.exists("__hero_idle_clean")
      ? "__hero_idle_clean"
      : "hero-idle-raw";

    if (scene.textures.exists(idleKey)) {
      this.bodySprite = scene.add.sprite(0, 0, idleKey, 0);
    } else {
      this.bodySprite = scene.add.rectangle(0, 0, 74, 136, 0x38bdf8);
      this.bodySprite.setStrokeStyle(2, 0x0f172a);
    }
    this.add(this.bodySprite);

    const katanaKey = scene.textures.exists("__hero_katana_clean")
      ? "__hero_katana_clean"
      : "hero-katana-raw";

    if (scene.textures.exists(katanaKey)) {
      this.secondSwordSprite = scene.add.image(56, 6, katanaKey);
      this.secondSwordSprite.setDisplaySize(96, 96);
      this.secondSwordSprite.setAngle(28);
    } else {
      this.secondSwordSprite = scene.add.rectangle(56, 6, 76, 10, 0xef4444);
    }
    this.secondSwordSprite.setVisible(false);
    this.add(this.secondSwordSprite);

    this.meleeSensor = scene.add.zone(x + 92, y, 150, 145);
    scene.physics.add.existing(this.meleeSensor, false);
    this.meleeSensor.body.setAllowGravity(false);
    this.meleeSensor.body.setSize(150, 145);
    this.meleeSensor.body.enable = false;

    this.enforceHeroSize();
    this.setDepth(25);
  }

  get stats() {
    return FORM_STATS[this.stage] || FORM_STATS[0];
  }

  getAnimKey(action) {
    const prefix = STAGE_PREFIX[this.stage] || "hero-anim";
    const candidate = `${prefix}-${action}`;
    if (this.scene.anims?.exists(candidate)) {
      return candidate;
    }
    if (this.stage === 2 && this.scene.anims?.exists(`f-anim-${action}`)) {
      return `f-anim-${action}`;
    }
    const fallback = `hero-anim-${action}`;
    return this.scene.anims?.exists(fallback) ? fallback : null;
  }

  enforceHeroSize() {
    if (!this.bodySprite?.setScale) return;
    const frameH =
      this.bodySprite.frame?.height || this.bodySprite.height || 128;
    const scale = this.stats.desiredHeight / Math.max(1, frameH);
    this.bodySprite.setScale(scale);
  }

  update(keys, time, delta) {
    if (!this.active || !this.body || this.hp <= 0 || !keys) return;

    const dt = Math.min(delta || 16.6, 50) / 1000;
    this.animClock += dt;

    if (this.dashCooldownTimer > 0) {
      this.dashCooldownTimer = Math.max(0, this.dashCooldownTimer - dt);
    }
    if (this.slashCooldownTimer > 0) {
      this.slashCooldownTimer = Math.max(0, this.slashCooldownTimer - dt);
    }

    const onGround = this.body.blocked.down || this.body.touching.down;
    if (onGround) {
      this.airHoldTimer = 0;
      if (this.isFlying && this.body.velocity.y > 20) {
        this.setFlying(false);
      }
    }

    this.handleMovement(keys, onGround, dt);
    this.handleCombatInputs(keys, time);
    this.updateSecondSword(dt);
    this.updateAnimations(onGround);
    this.enforceHeroSize();
    this.updateMeleeSensorPosition();
    this.updateStageEffects(dt);
  }

  handleMovement(keys, onGround, dt) {
    if (this.isDashing) return;

    const left = Boolean(keys.left?.isDown);
    const right = Boolean(keys.right?.isDown);
    const up = Boolean(keys.up?.isDown || keys.jump?.isDown);
    const down = Boolean(keys.down?.isDown);

    if (!this.isAttacking) {
      if (left && !right) this.facing = -1;
      else if (right && !left) this.facing = 1;
    }

    if (
      keys.dash &&
      Phaser.Input.Keyboard.JustDown(keys.dash) &&
      this.dashCooldownTimer <= 0
    ) {
      this.performDash();
      return;
    }

    if (keys.fly && Phaser.Input.Keyboard.JustDown(keys.fly)) {
      this.setFlying(!this.isFlying, onGround);
    }

    if (!onGround && keys.jump?.isDown && !this.isFlying) {
      this.airHoldTimer += dt;
      if (this.airHoldTimer >= 0.25 && this.body.velocity.y > -120) {
        this.setFlying(true, false);
      }
    }

    if (this.isFlying) {
      const flySpeed = this.stats.walkSpeed * 1.25;
      let vx = 0;
      let vy = 0;
      if (left) vx -= 1;
      if (right) vx += 1;
      if (up) vy -= 1;
      if (down) vy += 1;

      if (vx !== 0 && vy !== 0) {
        vx *= Math.SQRT1_2;
        vy *= Math.SQRT1_2;
      }

      this.body.setVelocity(vx * flySpeed, vy * flySpeed);
      return;
    }

    const moveSpeed = this.stats.walkSpeed;
    if (left && !right) {
      this.body.setVelocityX(-moveSpeed);
    } else if (right && !left) {
      this.body.setVelocityX(moveSpeed);
    } else if (!this.isAttacking) {
      this.body.setVelocityX(0);
    }

    if (keys.jump && Phaser.Input.Keyboard.JustDown(keys.jump) && onGround) {
      this.body.setVelocityY(-this.stats.jumpPower);
    }

    if (
      keys.jump &&
      Phaser.Input.Keyboard.JustUp(keys.jump) &&
      this.body.velocity.y < -150
    ) {
      this.body.setVelocityY(this.body.velocity.y * 0.55);
    }
  }

  performDash() {
    this.isDashing = true;
    this.invulnerable = true;
    this.dashCooldownTimer = this.stage === 2 ? 0.65 : 0.95;

    this.body.setVelocityX(this.facing * this.stats.dashSpeed);
    if (this.isFlying) this.body.setVelocityY(0);

    this.scene.vfx?.spawnAfterimage?.(this.bodySprite, 0xef4444);

    this.scene.time.delayedCall(160, () => {
      this.isDashing = false;
      this.invulnerable = false;
      if (this.active && this.body) {
        this.body.setVelocityX(this.facing * this.stats.walkSpeed * 0.35);
      }
    });
  }

  setFlying(enabled, fromGround = false) {
    this.isFlying = enabled;
    this.body.setAllowGravity(!enabled);

    if (enabled) {
      this.body.setVelocityY(fromGround ? -230 : -50);
      this.secondSwordSprite?.setVisible(true);
      this.scene.vfx?.spawnAntiMagicSparks?.(this.x, this.y + 52, 14);
    } else {
      this.body.setVelocityY(0);
      this.secondSwordSprite?.setVisible(false);
    }
  }

  updateSecondSword(dt) {
    if (!this.secondSwordSprite) return;

    if (!this.isFlying) {
      this.secondSwordSprite.setVisible(false);
      return;
    }

    this.secondSwordSprite.setVisible(true);
    const hoverY = Math.sin(this.animClock * 8) * 6;
    this.secondSwordSprite.setPosition(64, 4 + hoverY);
    this.secondSwordSprite.setAngle(24 + Math.sin(this.animClock * 6) * 8);

    if (this.isAttacking) {
      this.secondSwordSprite.setAngle(this.secondSwordSprite.angle + dt * 260);
    }
  }

  handleCombatInputs(keys, time) {
    if (keys.attack && Phaser.Input.Keyboard.JustDown(keys.attack)) {
      if (
        !this.isAttacking &&
        time - this.lastAttackTime >= this.stats.attackCooldown
      ) {
        this.performMeleeCombo(time);
      }
    }

    if (keys.special && Phaser.Input.Keyboard.JustDown(keys.special)) {
      if (this.slashCooldownTimer <= 0) {
        this.fireRangedSlash(false);
      }
    }
  }

  playAttackPose(enableMeleeSensor = false) {
    this.isAttacking = true;
    if (enableMeleeSensor && this.meleeSensor?.body) {
      this.meleeSensor.body.enable = true;
      this.updateMeleeSensorPosition();
    }

    const attackAnim = this.getAnimKey("attack");
    if (this.bodySprite?.anims && attackAnim) {
      this.bodySprite.removeAllListeners("animationcomplete");
      this.bodySprite.play(attackAnim, true);
      this.enforceHeroSize();

      this.bodySprite.once("animationcomplete", () => {
        this.isAttacking = false;
        this.enforceHeroSize();
        if (this.meleeSensor?.body) {
          this.meleeSensor.body.enable = false;
        }
      });
    } else {
      this.scene.time.delayedCall(260, () => {
        this.isAttacking = false;
        this.enforceHeroSize();
        if (this.meleeSensor?.body) {
          this.meleeSensor.body.enable = false;
        }
      });
    }
  }

  performMeleeCombo(time) {
    if (time - this.lastAttackTime > 950) {
      this.comboStep = 0;
    }
    this.comboStep = (this.comboStep % 3) + 1;
    this.lastAttackTime = time;
    this.alreadyHitThisSwing.clear();

    this.scene.sfx?.playSwing?.(this.stage);

    if (!this.isDashing && !this.isFlying) {
      this.body.setVelocityX(this.facing * (120 + this.comboStep * 35));
    }

    this.playAttackPose(true);

    if (this.stage === 2 && this.comboStep === 3) {
      this.fireRangedSlash(true);
    }
  }

  fireRangedSlash(isBonusFinisher = false) {
    if (!isBonusFinisher) {
      this.slashCooldownTimer = this.stage === 2 ? 0.22 : 0.35;
    }

    // تشغيل صورة/أنيميشن الهجوم عند إطلاق Black Slash بنفس الحجم الثابت
    this.playAttackPose(false);
    this.scene.sfx?.playSlashWave?.();

    const slashSpeed = this.stage === 2 ? 1450 : 1150;
    const maxRange = this.stage === 2 ? 2000 : 1400;
    const damage = Math.round(28 * this.stats.damageMult);
    const dir = this.facing;
    const startX = this.x + dir * 72;
    const startY = this.y - 6;

    const slash = new Projectile(this.scene, {
      x: startX,
      y: startY,
      vx: dir * slashSpeed,
      owner: "player",
      damage,
      scale: this.stats.slashScale * (this.stage === 2 ? 1.65 : 1.35),
      maxDistance: maxRange,
    });

    slash.damage = damage;
    slash.setDepth(26);
    slash.setFlipX?.(dir === -1);

    if (this.scene.playerProjectiles) {
      this.scene.playerProjectiles.add(slash);
    }

    if (slash.body) {
      slash.body.setAllowGravity(false);
      slash.body.setSize(76, 64);
      slash.body.setVelocity(dir * slashSpeed, 0);
    }

    this.scene.vfx?.spawnAntiMagicSparks?.(startX, startY, 12);
  }

  updateMeleeSensorPosition() {
    if (!this.meleeSensor) return;
    const reach = this.stage === 2 ? 105 : 92;
    const targetX = this.x + this.facing * reach;
    const targetY = this.y;
    this.meleeSensor.setPosition(targetX, targetY);
    if (this.meleeSensor.body) {
      this.meleeSensor.body.reset(targetX, targetY);
    }
  }

  updateAnimations(onGround) {
    if (!this.bodySprite?.anims) return;

    this.scaleX = this.facing;
    this.bodySprite.setFlipX?.(false);

    const speedX = Math.abs(this.body.velocity.x);
    const isMoving = speedX > 18;
    const idleAnim = this.getAnimKey("idle");

    if (this.isFlying) {
      const hover = Math.sin(this.animClock * 7.5);
      this.bodySprite.y = hover * 5 - 4;
      this.bodySprite.setAngle(isMoving ? 8 : 3);
      if (
        !this.isAttacking &&
        idleAnim &&
        this.bodySprite.anims.currentAnim?.key !== idleAnim
      ) {
        this.bodySprite.play(idleAnim, true);
      }
      return;
    }

    this.bodySprite.y = 0;
    this.bodySprite.setAngle(0);

    if (this.isAttacking) return;

    let action = "idle";
    if (!onGround) {
      action = "run";
    } else if (isMoving) {
      action =
        this.isDashing || this.stage >= 1 || speedX > 260 ? "run" : "walk";
    }

    const desiredAnim = this.getAnimKey(action);
    if (desiredAnim && this.bodySprite.anims.currentAnim?.key !== desiredAnim) {
      this.bodySprite.play(desiredAnim, true);
    }
  }

  updateStageEffects(dt) {
    if (this.stage === 0) {
      this.auraRing.setAlpha(0);
      this.auraRing.setStrokeStyle(3, 0xff5555, 0);
      return;
    }

    const pulse = 0.35 + Math.sin(this.animClock * 9) * 0.15;
    this.auraRing.setFillStyle(this.stage === 2 ? 0xef4444 : 0xf97316, pulse);
    this.auraRing.setStrokeStyle(3, 0xff7777, 0.75);

    if (this.isFlying && Math.random() < 0.45) {
      this.scene.vfx?.spawnAntiMagicSparks?.(this.x, this.y + 62, 2);
    }

    if (this.stage === 2) {
      const speed = this.body.velocity.length();
      if (speed > 80) {
        this.afterimageTimer += dt;
        if (this.afterimageTimer >= 0.055) {
          this.afterimageTimer = 0;
          this.scene.vfx?.spawnAfterimage?.(this.bodySprite, 0x09090d);
        }
      }
    }
  }

  unlockTransformation(targetStage) {
    if (targetStage <= this.stage || targetStage > 2) return;

    this.stage = targetStage;
    this.hp = this.maxHp;
    this.enforceHeroSize();

    const idleAnim = this.getAnimKey("idle");
    if (idleAnim && this.bodySprite?.anims) {
      this.bodySprite.play(idleAnim, true);
      this.enforceHeroSize();
    }

    this.scene.sfx?.playTransform?.(targetStage);
    this.scene.vfx?.playTransformationBurst?.(this.x, this.y, targetStage);
  }

  takeDamage(amount) {
    if (this.invulnerable || this.hp <= 0) return;

    this.hp = Math.max(0, this.hp - amount);
    this.invulnerable = true;
    this.scene.sfx?.playHit?.();
    this.scene.cameras.main.shake(140, 0.008);

    this.bodySprite.setTint?.(0xff4444);
    this.scene.time.delayedCall(650, () => {
      this.invulnerable = false;
      if (this.bodySprite?.active) this.bodySprite.clearTint?.();
    });
  }

  getMeleeDamage() {
    const comboBonus =
      this.comboStep === 3 ? 1.45 : this.comboStep === 2 ? 1.15 : 1.0;
    return Math.round(28 * this.stats.damageMult * comboBonus);
  }

  destroy(fromScene) {
    if (this.meleeSensor) this.meleeSensor.destroy();
    super.destroy(fromScene);
  }
}
