import Player from "../entities/Player";
import HealthSystem from "../systems/HealthSystem";
import Phaser from "phaser";

export default class JungleScene extends Phaser.Scene {

    constructor() {
        super("JungleScene");
    }

    create() {

        this.worldWidth = 3000;

        this.physics.world.setBounds(0, 0, this.worldWidth, 720);

    this.createTextures();
    this.createBackground();
    this.createTrees();
    this.createDecorations();
    this.createPlatforms();
    this.createSnakeEnemies();
    this.player = new Player(this, 100, 620);
    this.physics.add.collider(this.player, this.platforms);
    this.healthSystem = new HealthSystem();
    this.snakeHitCooldown = false;
    this.snakes.forEach((snake) => {
        this.physics.add.overlap(
            this.player,
            snake,
            this.handleSnakeCollision,
            undefined,
            this
        );
    });
    this.cameras.main.setBounds(0, 0, this.worldWidth, 720);
    this.cameras.main.startFollow(this.player);
    this.cameras.main.setBackgroundColor("#173b2b");

    }
        update() {
        this.player?.update();
        this.snakes?.forEach((snake) => {
            if (snake.x >= snake.patrolRight) {
                snake.setVelocityX(-60);
                snake.setFlipX(true);
            } else if (snake.x <= snake.patrolLeft) {
                snake.setVelocityX(60);
                snake.setFlipX(false);
            }
        });
    }
        handleSnakeCollision() {
        if (this.snakeHitCooldown || this.healthSystem.isDead) {
            return;
        }

        this.healthSystem.takeNormalDamage();
        this.snakeHitCooldown = true;
        this.player.setTint(0xff5555);

        console.log("Snake hit! Health:", this.healthSystem.getHearts());

        this.time.delayedCall(1000, () => {
            this.snakeHitCooldown = false;

            if (this.player?.active) {
                this.player.clearTint();
            }
        });
    }
    createTextures() {

        const ground = this.make.graphics({ x: 0, y: 0, add: false });

        ground.fillStyle(0x654321);
        ground.fillRect(0, 0, 128, 48);

        ground.fillStyle(0x287a36);
        ground.fillRect(0, 0, 128, 12);

        ground.fillStyle(0x42a047);
        ground.fillRect(0, 0, 128, 4);

        ground.fillStyle(0x4a301d);
        ground.fillRect(8, 20, 12, 5);
        ground.fillRect(55, 30, 18, 5);
        ground.fillRect(95, 17, 10, 6);

        ground.generateTexture("ground", 128, 48);
        ground.destroy();

        const platform = this.make.graphics({ x: 0, y: 0, add: false });

        platform.fillStyle(0x76502d);
        platform.fillRect(0, 0, 160, 24);

        platform.fillStyle(0x369447);
        platform.fillRect(0, 0, 160, 7);

        platform.fillStyle(0x55b85b);
        platform.fillRect(0, 0, 160, 3);

        platform.generateTexture("platform", 160, 24);
        platform.destroy();

        const tree = this.make.graphics({ x: 0, y: 0, add: false });

        tree.fillStyle(0x57351f);
        tree.fillRect(39, 75, 22, 125);

        tree.fillStyle(0x285b2d);
        tree.fillRect(8, 35, 85, 65);

        tree.fillStyle(0x367c38);
        tree.fillRect(20, 15, 60, 65);

        tree.fillStyle(0x479447);
        tree.fillRect(35, 0, 35, 45);

        tree.fillStyle(0x1b4728);
        tree.fillRect(0, 60, 35, 35);
        tree.fillRect(65, 50, 30, 40);

        tree.generateTexture("tree", 100, 200);
        tree.destroy();
                const snake = this.make.graphics({ x: 0, y: 0, add: false });

        snake.fillStyle(0x2f8f3a);
        snake.fillRect(4, 12, 28, 8);
        snake.fillRect(24, 6, 18, 14);

        snake.fillStyle(0x58b957);
        snake.fillRect(8, 9, 20, 4);

        snake.fillStyle(0xffffff);
        snake.fillRect(34, 8, 4, 4);

        snake.fillStyle(0x111111);
        snake.fillRect(36, 9, 2, 2);

        snake.generateTexture("snake", 48, 24);
        snake.destroy();
        const player = this.make.graphics({ x: 0, y: 0, add: false });
        player.fillStyle(0x22aa44);
        player.fillRect(0, 0, 32, 48);

        player.generateTexture("player", 32, 48);
        player.destroy();

    }

    createBackground() {

        const bg = this.add.graphics();

        bg.fillGradientStyle(
            0x183c32,
            0x183c32,
            0x315f39,
            0x315f39,
            1
        );

        bg.fillRect(0, 0, this.worldWidth, 720);

        // Distant jungle trees
        for (let x = 0; x < this.worldWidth; x += 180) {

            bg.fillStyle(0x214b31, 1);
            bg.fillRect(x, 260, 100, 460);

            bg.fillRect(x + 40, 190, 100, 530);

            bg.fillStyle(0x30663a, 1);
            bg.fillRect(x + 20, 230, 90, 80);

        }

        // Jungle floor decoration
        bg.fillStyle(0x193c29, 1);
        bg.fillRect(0, 650, this.worldWidth, 70);

    }

    createTrees() {

        for (let x = 100; x < this.worldWidth; x += 450) {

            this.add.image(x, 520, "tree")
                .setOrigin(0.5, 1)
                .setDepth(1);

        }

    }

    createPlatforms() {

        this.platforms = this.physics.add.staticGroup();

        // Main ground
        for (let x = 0; x < this.worldWidth; x += 128) {

            this.platforms.create(x + 64, 696, "ground");

        }

        // Floating platforms
        const positions = [
            [350, 550],
            [600, 470],
            [850, 530],
            [1100, 430],
            [1400, 520],
            [1700, 450],
            [2000, 540],
            [2300, 450],
            [2600, 520]
        ];

        positions.forEach(([x, y]) => {

            this.platforms.create(x, y, "platform");

        });

    }
        createSnakeEnemies() {
        this.snakes = [];

        const snake = this.physics.add.sprite(500, 660, "snake");

        snake.setDepth(3);
        snake.body.setAllowGravity(false);
        snake.body.setSize(42, 18);
        snake.body.setOffset(3, 5);

        snake.patrolLeft = 420;
        snake.patrolRight = 580;
        snake.setVelocityX(60);

        this.physics.add.collider(snake, this.platforms);

        this.snakes.push(snake);
    }

createDecorations() {

    // Hanging vines
    const vines = this.add.graphics();

    vines.lineStyle(5, 0x245b30, 1);

    for (let x = 150; x < this.worldWidth; x += 350) {

        const length = Phaser.Math.Between(70, 150);

        vines.beginPath();
        vines.moveTo(x, 0);
        vines.lineTo(x + 15, length);
        vines.strokePath();

        // Small leaves
        this.add.rectangle(
            x - 8,
            length / 2,
            18,
            9,
            0x3c963e
        ).setRotation(-0.5);

    }

    vines.setDepth(2);

    // Bushes
    for (let x = 200; x < this.worldWidth; x += 300) {

        const bush = this.add.graphics();

        bush.fillStyle(0x245c2e);
        bush.fillRect(x, 620, 65, 30);

        bush.fillStyle(0x36833b);
        bush.fillRect(x + 10, 605, 45, 25);

        bush.fillStyle(0x50a34a);
        bush.fillRect(x + 20, 600, 18, 10);

        bush.setDepth(2);

    }

    // Small jungle rocks
    for (let x = 100; x < this.worldWidth; x += 250) {

        const rock = this.add.graphics();

        rock.fillStyle(0x626b4d);
        rock.fillRect(x, 675, 25, 15);

        rock.fillStyle(0x85866a);
        rock.fillRect(x + 5, 670, 15, 5);

        rock.setDepth(2);

    }

    // Small plants
    for (let x = 50; x < this.worldWidth; x += 180) {

        this.add.rectangle(
            x,
            670,
            5,
            25,
            0x267b35
        ).setOrigin(0.5, 1).setDepth(2);

        this.add.rectangle(
            x - 8,
            657,
            12,
            5,
            0x48a848
        ).setRotation(-0.5).setDepth(2);

        this.add.rectangle(
            x + 8,
            650,
            12,
            5,
            0x48a848
        ).setRotation(0.5).setDepth(2);
    }
}
}
