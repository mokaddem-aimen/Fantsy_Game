export default class HealthSystem {
  constructor() {
    this.maxHearts = 3;

    this.hearts = ["healthy", "healthy", "healthy"];

    this.isDead = false;
  }

  takeNormalDamage() {
    if (this.isDead) return;

    const index = this.hearts.indexOf("healthy");

    if (index !== -1) {
      this.hearts[index] = "broken";
    } else {
      this.hearts.shift();
    }

    this.checkDeath();
  }

  takeStrongDamage() {
    if (this.isDead) return;

    this.hearts.shift();

    this.checkDeath();
  }

  checkDeath() {
    if (this.hearts.length === 0) {
      this.isDead = true;

      console.log("GAME OVER!");
    }
  }

  getHearts() {
    return this.hearts;
  }
}
