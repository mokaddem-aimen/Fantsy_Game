import Phaser from 'phaser';
import castleWallUrl from '../../assets/castle_brick_wall.png';
import castlePlatformUrl from '../../assets/castle_platform_surface.png';
import castleArchwayUrl from '../../assets/castle_archway_single.png';
import redDrapeUrl from '../../assets/castle_drape_red.png';
import wineDrapeUrl from '../../assets/castle_drape_wine.png';

const WORLD_WIDTH = 3200;
const VIEW_HEIGHT = 720;
const CASTLE_EXIT_X = 2480;

export default class CastlePlatformScene extends Phaser.Scene {
  constructor() {
    super('CastlePlatformScene');
  }

  preload() {
    this.load.image('approach-castle-wall', castleWallUrl);
    this.load.image('approach-castle-platform', castlePlatformUrl);
    this.load.image('approach-castle-archway', castleArchwayUrl);
    this.load.image('approach-red-drape', redDrapeUrl);
    this.load.image('approach-wine-drape', wineDrapeUrl);
  }

  create() {
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, VIEW_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, VIEW_HEIGHT);
    this.cameras.main.setBackgroundColor('#19202b');

    this.createBackdrop();
    this.createInteriorDetails();
    this.createPlatforms();
    this.createSpikes();
    this.createCastleEntrance();
    this.enableCameraDrag();

    const playerFactory = this.registry.get('playerFactory');
    this.player = typeof playerFactory === 'function'
      ? playerFactory(this, 110, 590)
      : null;

    if (this.player) {
      this.physics.add.collider(this.player, this.platforms);
      this.physics.add.overlap(
        this.player,
        this.spikes,
        this.handleSpikeContact,
        undefined,
        this,
      );
      this.physics.add.overlap(
        this.player,
        this.castleEntrance,
        () => this.requestAreaTransition(),
        undefined,
        this,
      );
      this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    }

    this.add.text(28, 24, 'AREA 04  /  CASTLE APPROACH', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#fff1c8',
      stroke: '#241e2c',
      strokeThickness: 4,
    }).setScrollFactor(0).setDepth(20);
    this.add.text(1252, 24, 'DRAG TO PAN', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#fff1c8',
      stroke: '#241e2c',
      strokeThickness: 4,
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(20);
  }

  update() {
    this.player?.update?.();

    if (
      !this.player &&
      this.castleEntrance &&
      this.cameras.main.scrollX + this.cameras.main.width / 2 >= CASTLE_EXIT_X
    ) {
      this.requestAreaTransition();
    }
  }

  createBackdrop() {
    this.add
      .tileSprite(0, 0, WORLD_WIDTH + VIEW_HEIGHT * 3, VIEW_HEIGHT, 'approach-castle-wall')
      .setOrigin(0, 0)
      .setTileScale(2, 2)
      .setScrollFactor(0.2, 0)
      .setDepth(-30);
  }

  createInteriorDetails() {
    this.add
      .tileSprite(0, 72, WORLD_WIDTH, 38, 'approach-castle-platform')
      .setOrigin(0, 0)
      .setTileScale(1.5, 1.5)
      .setDepth(-8);

    this.windowGraphics = this.add.graphics().setDepth(-18);
    this.torchGraphics = this.add.graphics().setDepth(-12);

    for (let x = 190; x < WORLD_WIDTH; x += 360) {
      this.drawGothicWindow(x, 205, 76, 146);
    }

    for (let x = 400; x < WORLD_WIDTH; x += 720) {
      this.drawWallTorch(x, 412);
    }

    [
      [330, 'approach-wine-drape'],
      [860, 'approach-red-drape'],
      [1490, 'approach-wine-drape'],
      [2090, 'approach-red-drape'],
      [2720, 'approach-wine-drape'],
    ].forEach(([x, texture]) => {
      this.add.image(x, 82, texture)
        .setOrigin(0, 0)
        .setScale(2)
        .setDepth(-10);
    });
  }

  drawGothicWindow(x, y, width, height) {
    const art = this.windowGraphics;
    const archHeight = 28;

    art.fillStyle(0x100d15, 1);
    art.fillRect(x, y + archHeight, width, height - archHeight);
    art.fillTriangle(x, y + archHeight, x + width / 2, y, x + width, y + archHeight);

    art.fillStyle(0x58313b, 1);
    art.fillRect(x + 10, y + archHeight + 8, width - 20, height - archHeight - 18);
    art.fillTriangle(x + 10, y + archHeight + 8, x + width / 2, y + 10, x + width - 10, y + archHeight + 8);

    art.fillStyle(0x95635c, 1);
    art.fillRect(x + width / 2 - 2, y + 32, 4, height - 42);
    art.fillRect(x + 12, y + 82, width - 24, 4);

    art.fillStyle(0x45404a, 1);
    art.fillRect(x, y + archHeight, 6, height - archHeight);
    art.fillRect(x + width - 6, y + archHeight, 6, height - archHeight);
    art.fillRect(x + 6, y + height - 6, width - 12, 6);
  }

  drawWallTorch(x, y) {
    const art = this.torchGraphics;
    art.fillStyle(0x25232d, 1);
    art.fillRect(x - 8, y, 16, 30);
    art.fillStyle(0x78614a, 1);
    art.fillRect(x - 5, y + 4, 10, 20);
    art.fillStyle(0xff6b24, 1);
    art.fillTriangle(x - 8, y + 4, x, y - 18, x + 8, y + 4);
    art.fillStyle(0xffd76b, 1);
    art.fillTriangle(x - 3, y + 2, x, y - 10, x + 3, y + 2);
    art.fillStyle(0x392e31, 1);
    art.fillRect(x - 12, y + 26, 24, 4);
  }

  createPlatforms() {
    this.platforms = this.physics.add.staticGroup();

    // Gaps in the floor and raised ledges make this a distinct platforming area.
    [
      [190, 704, 380, 32],
      [980, 704, 380, 32],
      [1770, 704, 380, 32],
      [2530, 704, 500, 32],
      [430, 600, 210, 26],
      [715, 510, 190, 26],
      [1000, 590, 210, 26],
      [1285, 490, 190, 26],
      [1570, 580, 210, 26],
      [1855, 480, 190, 26],
      [2140, 575, 210, 26],
      [2410, 500, 200, 26],
      [2740, 595, 210, 26],
      [310, 390, 190, 26],
      [860, 300, 190, 26],
      [1410, 380, 190, 26],
      [1960, 290, 190, 26],
      [2520, 370, 190, 26],
    ].forEach(([x, y, width, height], index) => {
      this.addStonePlatform(x, y, width, height, index);
    });
  }

  createSpikes() {
    this.spikes = this.physics.add.staticGroup();
    this.spikeGraphics = this.add.graphics().setDepth(1);

    // Spike beds sit in the floor gaps, underneath the platform route.
    [
      [400, 714, 15],
      [1190, 714, 15],
      [1980, 714, 11],
      [2800, 714, 15],
    ].forEach(([startX, baseY, count]) => {
      this.addSpikeCluster(startX, baseY, count);
    });

    // Smaller clusters on ledges add hazards without covering each landing.
    [
      [385, 600, 3],
      [950, 590, 3],
      [1510, 580, 3],
      [2070, 575, 3],
      [2360, 500, 3],
    ].forEach(([startX, baseY, count]) => {
      this.addSpikeCluster(startX, baseY, count, 24);
    });
  }

  addSpikeCluster(startX, baseY, count, spacing = 24) {
    for (let i = 0; i < count; i += 1) {
      const x = startX + i * spacing;
      this.drawSpike(x, baseY);

      const hitbox = this.add.rectangle(x, baseY - 12, 18, 24, 0x000000, 0);
      this.physics.add.existing(hitbox, true);
      this.spikes.add(hitbox);
    }
  }

  drawSpike(x, baseY) {
    const graphics = this.spikeGraphics;
    graphics.fillStyle(0x14141c, 1);
    graphics.fillTriangle(x - 12, baseY, x, baseY - 34, x + 12, baseY);
    graphics.fillStyle(0x737783, 1);
    graphics.fillTriangle(x - 8, baseY - 2, x - 1, baseY - 27, x + 2, baseY - 2);
    graphics.fillStyle(0xaaaeb5, 1);
    graphics.fillRect(x - 1, baseY - 26, 3, 5);
    graphics.fillStyle(0x33333f, 1);
    graphics.fillRect(x - 12, baseY - 3, 24, 3);
  }

  handleSpikeContact(player) {
    if (this.spikeHitCooldown) return;
    this.spikeHitCooldown = true;

    player.setVelocityY?.(-300);
    player.setTint?.(0xff7777);
    this.events.emit('spike-hit', { player, scene: this });

    this.time.delayedCall(650, () => {
      player.clearTint?.();
      this.spikeHitCooldown = false;
    });
  }

  addStonePlatform(x, y, width, height, index) {
    const body = this.add.rectangle(x, y + 7, width, 14, 0x000000, 0);
    this.physics.add.existing(body, true);
    this.platforms.add(body);

    const art = this.add
      .tileSprite(x - width / 2, y, width, height, 'approach-castle-platform')
      .setOrigin(0, 0)
      .setTileScale(1.5, 1.5)
      .setDepth(-8);

    art.tilePositionX = index % 2 ? 16 : 0;
  }

  createCastleEntrance() {
    this.castleEntrance = this.add.zone(CASTLE_EXIT_X, 620, 150, 170);
    this.physics.add.existing(this.castleEntrance, true);

    this.add.image(CASTLE_EXIT_X, 620, 'approach-castle-archway')
      .setScale(1.15)
      .setDepth(-5);
    this.add.text(CASTLE_EXIT_X - 120, 512, 'ENTER THE DARK CASTLE →', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#fff1c8',
      stroke: '#241e2c',
      strokeThickness: 3,
    }).setDepth(2);
  }

  enableCameraDrag() {
    const camera = this.cameras.main;
    const canvas = this.game.canvas;
    let previousPointer = null;

    canvas.style.cursor = 'grab';
    canvas.style.touchAction = 'none';

    this.input.on('pointerdown', (pointer) => {
      camera.stopFollow();
      previousPointer = { x: pointer.x, y: pointer.y };
      canvas.style.cursor = 'grabbing';
    });

    this.input.on('pointermove', (pointer) => {
      if (!previousPointer || !pointer.isDown) return;
      const deltaX = (pointer.x - previousPointer.x) / camera.zoom;
      const deltaY = (pointer.y - previousPointer.y) / camera.zoom;
      camera.scrollX = Phaser.Math.Clamp(
        camera.scrollX - deltaX,
        0,
        WORLD_WIDTH - camera.width,
      );
      camera.scrollY = Phaser.Math.Clamp(
        camera.scrollY - deltaY,
        0,
        VIEW_HEIGHT - camera.height,
      );
      previousPointer = { x: pointer.x, y: pointer.y };
    });

    const releaseDrag = () => {
      previousPointer = null;
      canvas.style.cursor = 'grab';
    };
    this.input.on('pointerup', releaseDrag);
    this.input.on('pointerupoutside', releaseDrag);
  }

  requestAreaTransition() {
    if (this.areaTransitionStarted) return;
    this.areaTransitionStarted = true;
    this.events.emit('area-transition-request', {
      from: this.scene.key,
      to: 'DarkCastleScene',
    });

    const handler = this.registry.get('areaTransitionHandler');
    if (typeof handler === 'function') handler('DarkCastleScene');
    else this.scene.start('DarkCastleScene');
  }
}
