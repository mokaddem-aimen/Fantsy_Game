import Phaser from 'phaser';

export default class DarkMage extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, patrolLeft, patrolRight) {
    super(scene, x, y, 'dark-mage', 'idle_00.png');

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
    this.play('dark-mage-idle');
  }

  update(time, player) {
    if (!this.active) return;

    const dx = player?.x - this.x;
    const dy = player?.y - this.y;
    const canSeePlayer =
      player?.active &&
      Math.abs(dx) < this.attackRange &&
      Math.abs(dy) < 115;
    const isCasting =
      this.anims.isPlaying &&
      this.anims.currentAnim?.key === 'dark-mage-attack';

    if (canSeePlayer) {
      const towardPlayer = Math.sign(dx) || 1;
      this.setFlipX(towardPlayer < 0);
      this.setVelocityX(
        Math.abs(dx) < this.comfortDistance ? -towardPlayer * 38 : 0
      );

      if (time >= this.attackCooldown) {
        this.play('dark-mage-attack', true);
        this.castBolt(player);
        this.attackCooldown = time + 1900;
      } else if (!isCasting) {
        this.play(
          this.body.velocity.x === 0 ? 'dark-mage-idle' : 'dark-mage-run',
          true
        );
      }
      return;
    }

    if (this.x <= this.patrolLeft) this.direction = 1;
    if (this.x >= this.patrolRight) this.direction = -1;

    this.setVelocityX(this.direction * 42);
    this.setFlipX(this.direction < 0);

    if (!isCasting) this.play('dark-mage-run', true);
  }

  castBolt(player) {
    const direction = Math.sign(player.x - this.x) || 1;
    const bolt = this.scene.physics.add.image(
      this.x + direction * 18,
      this.y + 3,
      'magic-bolt'
    );

    bolt.setDepth(6);
    bolt.setAllowGravity(false);
    bolt.setVelocity(
      direction * 250,
      Phaser.Math.Clamp((player.y - this.y) * 1.2, -55, 55)
    );

    this.scene.physics.add.overlap(
      bolt,
      player,
      () => {
        if (!bolt.active || !player.active) return;

        this.scene.events.emit('mage-projectile-hit', {
          mage: this,
          bolt,
          target: player,
        });
        bolt.destroy();
      },
      undefined,
      this.scene,
    );

    this.scene.time.delayedCall(2200, () => {
      if (bolt.active) bolt.destroy();
    });
    this.scene.events.emit('mage-attack', {
      mage: this,
      bolt,
      target: player,
    });
  }
}
