import Phaser from 'phaser';
import countryBackUrl from '../../assets/country-platform-files/layers/country-platform-back.png';
import countryForestUrl from '../../assets/country-platform-files/layers/country-platform-forest.png';
import countryGroundUrl from '../../assets/country-platform-files/layers/country-platform-tiles-example.png';
import mageAtlasUrl from '../../assets/characters/arcane_mage/arcane_mage_sheet.png';
import mageAtlasData from '../../assets/characters/arcane_mage/arcane_mage_sheet.json';
import magicBoltUrl from '../../assets/characters/arcane_mage/mage-bolt.png';
import DarkMage from '../entities/DarkMage.js';

const WORLD_WIDTH = 2400;
const VIEW_HEIGHT = 720;

export default class GreenPlainsScene extends Phaser.Scene {
  constructor() {
    super('GreenPlainsScene');
  }

  preload() {
    this.load.image('country-back', countryBackUrl);
    this.load.image('country-forest', countryForestUrl);
    this.load.image('country-ground', countryGroundUrl);
    this.load.atlas('dark-mage', mageAtlasUrl, mageAtlasData);
    this.load.image('magic-bolt', magicBoltUrl);
  }

  create() {
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, VIEW_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, VIEW_HEIGHT);
    this.cameras.main.setBackgroundColor('#94c8df');
    this.createBackdrop();
    this.createPlatforms();
    this.createMageAnimations();
    this.createEnemies();
    this.createExit();
    this.enableCameraDrag();

    // Member 1 owns the shared Player class. The scene accepts it when integration is ready.
    const playerFactory = this.registry.get('playerFactory');
    this.player = typeof playerFactory === 'function'
      ? playerFactory(this, 110, 590)
      : null;

    if (this.player) {
      this.physics.add.collider(this.player, this.platforms);
      this.physics.add.overlap(this.player, this.exit, () => this.requestAreaTransition(), undefined, this);
      this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    }

    this.add.text(28, 24, 'GREEN PLAINS  /  THE OLD KINGDOM ROAD', {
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
    this.darkMages?.forEach((mage) => mage.update(this.time.now, this.player));

    if (!this.player && this.exit && this.cameras.main.scrollX + this.cameras.main.width >= this.exit.x) {
      this.requestAreaTransition();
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
    this.add.image(WORLD_WIDTH / 2, VIEW_HEIGHT / 2, 'country-back')
      .setDisplaySize(WORLD_WIDTH, VIEW_HEIGHT)
      .setDepth(-20);
    this.add.image(WORLD_WIDTH / 2, VIEW_HEIGHT / 2, 'country-forest')
      .setDisplaySize(WORLD_WIDTH, VIEW_HEIGHT)
      .setDepth(-15);
    this.add.tileSprite(
      0,
      0,
      WORLD_WIDTH + VIEW_HEIGHT * 3,
      VIEW_HEIGHT,
      'country-ground',
    )
      .setOrigin(0, 0)
      .setTileScale(3.2, 3.2)
      .setScrollFactor(1, 0)
      .setDepth(-8);
  }

  createPlatforms() {
    this.platforms = this.physics.add.staticGroup();
    const floor = this.add.rectangle(WORLD_WIDTH / 2, 704, WORLD_WIDTH, 32, 0x000000, 0);
    floor.setVisible(false);
    this.physics.add.existing(floor, true);
    this.platforms.add(floor);
  }

  createEnemies() {
    this.darkMages = [new DarkMage(this, 1120, 530, 850, 1450)];
  }

  createMageAnimations() {
    const animations = [
      { key: 'dark-mage-idle', prefix: 'idle_', count: 6, rate: 8, repeat: -1 },
      { key: 'dark-mage-run', prefix: 'run_', count: 7, rate: 12, repeat: -1 },
      { key: 'dark-mage-attack', prefix: 'attack1_', count: 4, rate: 12, repeat: 0 },
    ];

    animations.forEach(({ key, prefix, count, rate, repeat }) => {
      if (this.anims.exists(key)) return;
      this.anims.create({
        key,
        frames: this.anims.generateFrameNames('dark-mage', {
          prefix,
          suffix: '.png',
          start: 0,
          end: count - 1,
          zeroPad: 2,
        }),
        frameRate: rate,
        repeat,
      });
    });
  }

  createExit() {
    this.exit = this.add.zone(WORLD_WIDTH - 70, 620, 80, 148);
    this.physics.add.existing(this.exit, true);
    this.add.rectangle(WORLD_WIDTH - 70, 620, 10, 140, 0xedd28a).setAlpha(0.45).setDepth(2);
    this.add.text(WORLD_WIDTH - 240, 526, 'TO WILLOWMERE VILLAGE →', {
      fontFamily: 'monospace', fontSize: '10px', color: '#fff1c8', stroke: '#344e35', strokeThickness: 3,
    }).setDepth(3);
  }

  requestAreaTransition() {
    if (this.areaTransitionStarted) return;
    this.areaTransitionStarted = true;

    this.events.emit('area-transition-request', { from: this.scene.key, to: 'VillageScene' });
    const handler = this.registry.get('areaTransitionHandler');
    if (typeof handler === 'function') handler('VillageScene');
    else this.scene.start('VillageScene');
  }

}
