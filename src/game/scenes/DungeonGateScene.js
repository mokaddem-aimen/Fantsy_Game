import Phaser from 'phaser';
import gateSkyUrl from '../../assets/dungeon_gate/640x360/layer_1_sky.png';
import gateMountainsUrl from '../../assets/dungeon_gate/640x360/layer_2_mountains.png';
import gateEntranceUrl from '../../assets/dungeon_gate/640x360/layer_3_hills.png';
import gateFenceUrl from '../../assets/dungeon_gate/640x360/layer_4_forest.png';
import gateForegroundUrl from '../../assets/dungeon_gate/640x360/layer_5_foreground.png';

const WORLD_WIDTH = 2400;
const VIEW_HEIGHT = 720;
const GATE_ENTRY_X = 810;

export default class DungeonGateScene extends Phaser.Scene {
  constructor() {
    super('DungeonGateScene');
  }

  preload() {
    this.load.image('dungeon-gate-sky', gateSkyUrl);
    this.load.image('dungeon-gate-mountains', gateMountainsUrl);
    this.load.image('dungeon-gate-entrance', gateEntranceUrl);
    this.load.image('dungeon-gate-fence', gateFenceUrl);
    this.load.image('dungeon-gate-foreground', gateForegroundUrl);
  }

  create() {
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, VIEW_HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, VIEW_HEIGHT);
    this.cameras.main.setBackgroundColor('#352c39');

    this.createBackdrop();
    this.createFloor();
    this.createCastleEntry();
    this.enableCameraDrag();

    const playerFactory = this.registry.get('playerFactory');
    this.player = typeof playerFactory === 'function'
      ? playerFactory(this, 110, 590)
      : null;

    if (this.player) {
      this.physics.add.collider(this.player, this.platforms);
      this.physics.add.overlap(
        this.player,
        this.castleEntry,
        () => this.requestAreaTransition(),
        undefined,
        this,
      );
      this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    }

    this.add.text(28, 24, 'AREA 03  /  THE DUNGEON GATE', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#fff1c8',
      stroke: '#3d3435',
      strokeThickness: 4,
    }).setScrollFactor(0).setDepth(20);
    this.add.text(1252, 24, 'DRAG TO PAN', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#fff1c8',
      stroke: '#3d3435',
      strokeThickness: 4,
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(20);
  }

  update() {
    this.player?.update?.();

    if (
      !this.player &&
      this.castleEntry &&
      this.cameras.main.scrollX + this.cameras.main.width / 2 >= GATE_ENTRY_X
    ) {
      this.requestAreaTransition();
    }
  }

  createBackdrop() {
    const layerWidth = WORLD_WIDTH + VIEW_HEIGHT * 3;
    const addLayer = (key, speed, depth) => this.add
      .tileSprite(0, 0, layerWidth, VIEW_HEIGHT, key)
      .setOrigin(0, 0)
      .setTileScale(2, 2)
      .setScrollFactor(speed, 0)
      .setDepth(depth);

    addLayer('dungeon-gate-sky', 0.1, -30);
    addLayer('dungeon-gate-mountains', 0.25, -25);
    addLayer('dungeon-gate-entrance', 0.5, -20);
    addLayer('dungeon-gate-fence', 1, -15);
    addLayer('dungeon-gate-foreground', 1.6, -10);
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

  createCastleEntry() {
    this.castleEntry = this.add.zone(GATE_ENTRY_X, 620, 190, 160);
    this.physics.add.existing(this.castleEntry, true);
    this.add.text(GATE_ENTRY_X - 140, 526, 'PASS THROUGH THE GATE →', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#fff1c8',
      stroke: '#3d3435',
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
