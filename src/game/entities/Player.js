import Phaser from "phaser";

export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, "player");

    scene.add.existing(this);

    scene.physics.add.existing(this);

    this.setCollideWorldBounds(true);
    this.setBounce(0);

    this.speed = 370;

    this.jumpPower = 650;

    this.cursors = scene.input.keyboard.createCursorKeys();

    this.keys = scene.input.keyboard.addKeys("A,D");
  }

  update() {
    if (this.cursors.left.isDown || this.keys.A.isDown) {
      this.setVelocityX(-this.speed);
    } else if (this.cursors.right.isDown || this.keys.D.isDown) {
      this.setVelocityX(this.speed);
    } else {
      this.setVelocityX(0);
    }

    if (
      (this.cursors.up.isDown || this.cursors.space.isDown) &&
      this.body.blocked.down
    ) {
      this.setVelocityY(-this.jumpPower);
    }
  }
}
