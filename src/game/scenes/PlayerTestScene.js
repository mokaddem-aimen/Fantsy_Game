import Phaser from "phaser";
import Player from "../entities/Player";

export default class PlayerTestScene extends Phaser.Scene {
  constructor() {
    super("PlayerTestScene");
  }

  create() {
    const playerGraphics = this.add.graphics();

    playerGraphics.fillStyle(0x22aa44);
    playerGraphics.fillRect(0, 0, 32, 48);

    playerGraphics.generateTexture("player", 32, 48);
    playerGraphics.destroy();

    const groundGraphics = this.add.graphics();

    groundGraphics.fillStyle(0x79502b);
    groundGraphics.fillRect(0, 0, 800, 40);

    groundGraphics.generateTexture("ground", 800, 40);
    groundGraphics.destroy();

    const platformGraphics = this.add.graphics();

    platformGraphics.fillStyle(0x8b6542);
    platformGraphics.fillRect(0, 0, 200, 20);

    platformGraphics.generateTexture("platform", 200, 20);
    platformGraphics.destroy();

    const platforms = this.physics.add.staticGroup();

    platforms.create(400, 580, "ground");

    platforms.create(550, 420, "platform");

    this.player = new Player(this, 100, 500);

    this.physics.add.collider(this.player, platforms);

    this.add.text(20, 20, "A/D or Arrows: Move | SPACE: Jump", {
      fontSize: "18px",
      color: "#ffffff",
    });
  }

  update() {
    this.player.update();
  }
}
