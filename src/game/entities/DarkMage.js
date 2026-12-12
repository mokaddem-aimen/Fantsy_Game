import Phaser from 'phaser';

/**
 * Green Plains' patrol enemy. The scene owns the mage's attacks and damage
 * handling so that combat can be connected to the shared Player later.
 */
export default class DarkMage extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, patrolLeft, patrolRight) {
    super(scene, x, y, 'dark-mage');
    this.scene = scene;
    this.patrolLeft = patrolLeft;
    this.patrolRight = patrolRight;
    this.direction = -1;
    this.attackRange = 330;
    this.comfortDistance = 145;
    this.attackCooldown = 0;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.setDepth(5);
    this.setVelocityX(-42);
  }

  update(time, player) {
    if (!this.active) return;
    const dx = player?.x - this.x;
    const dy = player?.y - this.y;
    const canSeePlayer = player?.active && Math.abs(dx) < this.attackRange && Math.abs(dy) < 115;

    if (canSeePlayer) {
      const towardPlayer = Math.sign(dx) || 1;
      this.setFlipX(towardPlayer < 0);
      this.setVelocityX(Math.abs(dx) < this.comfortDistance ? -towardPlayer * 38 : 0);
      if (time >= this.attackCooldown) {
        this.castBolt(player);
        this.attackCooldown = time + 1900;
      }
      return;
    }

    if (this.x <= this.patrolLeft) this.direction = 1;
    if (this.x >= this.patrolRight) this.direction = -1;
    this.setVelocityX(this.direction * 42);
    this.setFlipX(this.direction > 0);
  }

  castBolt(player) {
    const direction = Math.sign(player.x - this.x) || 1;
    const bolt = this.scene.physics.add.image(this.x + direction * 18, this.y + 3, 'magic-bolt');
    bolt.setDepth(6);
    bolt.setAllowGravity(false);
    bolt.setVelocity(direction * 250, Phaser.Math.Clamp((player.y - this.y) * 1.2, -55, 55));
    this.scene.time.delayedCall(2200, () => bolt.destroy());
    this.scene.events.emit('mage-attack', { mage: this, bolt, target: player });
  }
}
