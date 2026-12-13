import Phaser from 'phaser';
import castleWallUrl from '../../assets/castle_brick_wall.png';
import cathedralWallUrl from '../../assets/Free_CursedCathedral_Wall_v1.0/800x200/01_wall.png';

const WORLD_WIDTH = 2400;
const VIEW_HEIGHT = 720;

export default class DarkCastleScene extends Phaser.Scene {
  constructor() {
    super('DarkCastleScene');
  }

  preload() {
    this.load.image('boss-room-wall', castleWallUrl);
    this.load.image('cathedral-wall', cathedralWallUrl);
  }

  create() {
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, VIEW_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, VIEW_HEIGHT);
    this.cameras.main.setBackgroundColor('#151326');

    this.createBackdrop();
    this.createFloor();
    this.createGateExit();
    this.enableCameraDrag();

    const playerFactory = this.registry.get('playerFactory');
    this.player = typeof playerFactory === 'function'
      ? playerFactory(this, 190, 590)
      : null;

    if (this.player) {
      this.physics.add.collider(this.player, this.platforms);
      this.physics.add.overlap(
        this.player,
        this.gateExit,
        () => this.requestAreaTransition(),
        undefined,
        this,
      );
      this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    }

    this.add.text(28, 24, 'AREA 05  /  THE DARK CASTLE — FINAL BOSS ROOM', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#eee3ff',
      stroke: '#251b35',
      strokeThickness: 4,
    }).setScrollFactor(0).setDepth(20);
    this.add.text(1252, 24, 'DRAG TO PAN', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#eee3ff',
      stroke: '#251b35',
      strokeThickness: 4,
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(20);
  }

  update() {
    this.player?.update?.();
  }

  createBackdrop() {
    this.add
      .tileSprite(0, 0, WORLD_WIDTH + VIEW_HEIGHT * 3, VIEW_HEIGHT, 'boss-room-wall')
      .setOrigin(0, 0)
      .setTileScale(2, 2)
      .setScrollFactor(0.15, 0)
      .setDepth(-30);

    this.add
      .tileSprite(0, VIEW_HEIGHT - 400, WORLD_WIDTH + VIEW_HEIGHT * 3, 400, 'cathedral-wall')
      .setOrigin(0, 0)
      .setTileScale(2, 2)
      .setScrollFactor(1, 0)
      .setDepth(-5);
  }

  createFloor() {
    this.platforms = this.physics.add.staticGroup();
    const floor = this.add.rectangle(
      WORLD_WIDTH / 2,
      704,
      WORLD_WIDTH,
      32,
      0x000000,
      0,
    );
    floor.setVisible(false);
    this.physics.add.existing(floor, true);
    this.platforms.add(floor);
  }

  createGateExit() {
    this.gateExit = this.add.zone(70, 620, 80, 148);
    this.physics.add.existing(this.gateExit, true);
    this.add.rectangle(70, 620, 10, 140, 0xc8a4ff)
      .setAlpha(0.5)
      .setDepth(2);
    this.add.text(34, 526, '← TO THE CASTLE APPROACH', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#eee3ff',
      stroke: '#251b35',
      strokeThickness: 3,
    }).setDepth(3);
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
      to: 'CastlePlatformScene',
    });

    const handler = this.registry.get('areaTransitionHandler');
    if (typeof handler === 'function') handler('CastlePlatformScene');
    else this.scene.start('CastlePlatformScene');
  }
}
