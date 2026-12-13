import Phaser from 'phaser';
import townSkyUrl from '../../assets/castle_town/640x360/layer_1_sky.png';
import townMountainsUrl from '../../assets/castle_town/640x360/layer_2_mountains.png';
import townHillsUrl from '../../assets/castle_town/640x360/layer_3_hills.png';
import townMarketUrl from '../../assets/castle_town/640x360/layer_4_forest.png';
import townForegroundUrl from '../../assets/castle_town/640x360/layer_5_foreground.png';

const WORLD_WIDTH = 2400;
const VIEW_HEIGHT = 720;

export default class VillageScene extends Phaser.Scene {
  constructor() {
    super('VillageScene');
  }

  preload() {
    this.load.image('town-sky', townSkyUrl);
    this.load.image('town-mountains', townMountainsUrl);
    this.load.image('town-hills', townHillsUrl);
    this.load.image('town-market', townMarketUrl);
    this.load.image('town-foreground', townForegroundUrl);
  }

  create() {
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, VIEW_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, VIEW_HEIGHT);
    this.cameras.main.setBackgroundColor('#94c8df');
    this.createBackdrop();
    this.createPlatforms();
    this.createExits();
    this.enableCameraDrag();

    // Member 1 owns the shared Player class. The scene accepts it when integration is ready.
    const playerFactory = this.registry.get('playerFactory');
    this.player = typeof playerFactory === 'function'
      ? playerFactory(this, 110, 590)
      : null;

    if (this.player) {
      this.physics.add.collider(this.player, this.platforms);
      this.physics.add.overlap(
        this.player,
        this.plainsExit,
        () => this.requestAreaTransition(),
        undefined,
        this,
      );
      this.physics.add.overlap(
        this.player,
        this.castleExit,
        () => this.requestAreaTransition('DungeonGateScene'),
        undefined,
        this,
      );
      this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    }

    this.add.text(28, 24, 'AREA 02  /  WILLOWMERE VILLAGE', {
      fontFamily: 'monospace', fontSize: '14px', color: '#fff1c8',
      stroke: '#344e35', strokeThickness: 4,
    }).setScrollFactor(0).setDepth(20);
    this.add.text(1252, 24, 'DRAG TO PAN', {
      fontFamily: 'monospace', fontSize: '12px', color: '#fff1c8',
      stroke: '#344e35', strokeThickness: 4,
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(20);

  }

  update() {
    this.player?.update?.();

    if (!this.player && this.castleExit && this.cameras.main.scrollX + this.cameras.main.width >= this.castleExit.x) {
      this.requestAreaTransition('DungeonGateScene');
    }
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
      camera.scrollX = Phaser.Math.Clamp(camera.scrollX - deltaX, 0, WORLD_WIDTH - camera.width);
      camera.scrollY = Phaser.Math.Clamp(camera.scrollY - deltaY, 0, VIEW_HEIGHT - camera.height);
      previousPointer = { x: pointer.x, y: pointer.y };
    });

    const releaseDrag = () => {
      previousPointer = null;
      canvas.style.cursor = 'grab';
    };
    this.input.on('pointerup', releaseDrag);
    this.input.on('pointerupoutside', releaseDrag);
  }

  createBackdrop() {
    const layerWidth = WORLD_WIDTH + VIEW_HEIGHT * 3;
    const addParallaxLayer = (key, speed, depth) => this.add
      .tileSprite(0, 0, layerWidth, VIEW_HEIGHT, key)
      .setOrigin(0, 0)
      .setTileScale(2, 2)
      .setScrollFactor(speed, 0)
      .setDepth(depth);

    // Speeds follow the pack's README: sky, mountains, town, market, foreground.
    addParallaxLayer('town-sky', 0.1, -30);
    addParallaxLayer('town-mountains', 0.25, -25);
    addParallaxLayer('town-hills', 0.5, -20);
    addParallaxLayer('town-market', 1, -15);
    addParallaxLayer('town-foreground', 1.6, -10);
  }

  createPlatforms() {
    this.platforms = this.physics.add.staticGroup();
    const floor = this.add.rectangle(WORLD_WIDTH / 2, 704, WORLD_WIDTH, 32, 0x000000, 0);
    floor.setVisible(false);
    this.physics.add.existing(floor, true);
    this.platforms.add(floor);
  }

  createExits() {
    this.plainsExit = this.add.zone(40, 620, 60, 148);
    this.physics.add.existing(this.plainsExit, true);
    this.castleExit = this.add.zone(WORLD_WIDTH - 70, 620, 80, 148);
    this.physics.add.existing(this.castleExit, true);

    this.add.rectangle(40, 620, 10, 140, 0xedd28a)
      .setAlpha(0.45)
      .setDepth(2);
    this.add.text(10, 526, '← GREEN PLAINS', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#fff1c8',
      stroke: '#344e35',
      strokeThickness: 3,
    }).setDepth(3);

    this.add.rectangle(WORLD_WIDTH - 70, 620, 10, 140, 0xc8a4ff)
      .setAlpha(0.5)
      .setDepth(2);
    this.add.text(WORLD_WIDTH - 290, 526, 'TO THE DUNGEON GATE →', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#fff1c8',
      stroke: '#344e35',
      strokeThickness: 3,
    }).setDepth(3);
  }

  requestAreaTransition(target = 'GreenPlainsScene') {
    if (this.areaTransitionStarted) return;
    this.areaTransitionStarted = true;

    this.events.emit('area-transition-request', {
      from: this.scene.key,
      to: target,
    });

    const handler = this.registry.get('areaTransitionHandler');
    if (typeof handler === 'function') {
      handler(target);
    } else {
      this.scene.start(target);
    }
  }

}
