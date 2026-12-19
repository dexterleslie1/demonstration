export const PLAYER_Z = 8;
export const PLAY_X = 11;
export const PLAY_Y_MIN = 1.6;
export const PLAY_Y_MAX = 9.2;

const PLAYER_SPEED = 13;
const PLAYER_FIRE_INTERVAL = 0.13;
const PLAYER_BULLET_SPEED = 42;
const ENEMY_BULLET_SPEED = 18;
const HIT_RADIUS_PLAYER = 1.25;
const HIT_RADIUS_ENEMY = 1.85;
const HIT_RADIUS_BULLET = 0.42;

let nextId = 1;

function uid() {
  return nextId++;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function dist2(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}

export class PlaneGame {
  constructor() {
    this.reset();
  }

  reset() {
    this.phase = "ready";
    this.score = 0;
    this.lives = 3;
    this.wave = 1;
    this.time = 0;
    this.spawnTimer = 0.6;
    this.fireCooldown = 0;
    this.player = {
      x: 0,
      y: 4.2,
      z: PLAYER_Z,
      vx: 0,
      vy: 0,
      roll: 0,
      pitch: 0,
      invuln: 0,
    };
    this.playerBullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.explosions = [];
  }

  start() {
    if (this.phase === "over") this.reset();
    this.phase = "playing";
    this.player.invuln = 1.2;
  }

  update(dt, input) {
    this.time += dt;
    this.updateExplosions(dt);

    if (this.phase !== "playing") {
      this.idlePlayer(dt);
      return;
    }

    this.wave = 1 + Math.floor(this.time / 14);
    this.updatePlayer(dt, input);
    this.updatePlayerBullets(dt);
    this.updateEnemies(dt);
    this.updateEnemyBullets(dt);
    this.spawnEnemies(dt);
    this.resolveCollisions();
  }

  idlePlayer(dt) {
    this.player.roll += (0 - this.player.roll) * Math.min(1, dt * 4);
    this.player.pitch += (0 - this.player.pitch) * Math.min(1, dt * 4);
  }

  updatePlayer(dt, input) {
    const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const ay = (input.up ? 1 : 0) - (input.down ? 1 : 0);
    this.player.vx = ax * PLAYER_SPEED;
    this.player.vy = ay * PLAYER_SPEED;
    this.player.x = clamp(this.player.x + this.player.vx * dt, -PLAY_X, PLAY_X);
    this.player.y = clamp(this.player.y + this.player.vy * dt, PLAY_Y_MIN, PLAY_Y_MAX);
    this.player.roll += ((-ax * 0.55) - this.player.roll) * Math.min(1, dt * 8);
    this.player.pitch += ((ay * 0.28) - this.player.pitch) * Math.min(1, dt * 8);
    this.player.invuln = Math.max(0, this.player.invuln - dt);

    this.fireCooldown -= dt;
    if (input.fire && this.fireCooldown <= 0) {
      this.fireCooldown = PLAYER_FIRE_INTERVAL;
      for (const offset of [-1.15, 1.15]) {
        this.playerBullets.push({
          id: uid(),
          x: this.player.x + offset,
          y: this.player.y,
          z: this.player.z - 1.6,
          vz: -PLAYER_BULLET_SPEED,
        });
      }
    }
  }

  updatePlayerBullets(dt) {
    for (const bullet of this.playerBullets) {
      bullet.z += bullet.vz * dt;
    }
    this.playerBullets = this.playerBullets.filter((bullet) => bullet.z > -58);
  }

  spawnEnemies(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;

    const difficulty = Math.min(1, this.time / 70);
    this.spawnTimer = 1.35 - difficulty * 0.55;
    const roll = Math.random();
    const type = roll < 0.55 ? "scout" : roll < 0.84 ? "weaver" : "gunner";
    this.enemies.push({
      id: uid(),
      type,
      x: (Math.random() * 2 - 1) * (PLAY_X - 1.4),
      y: PLAY_Y_MIN + Math.random() * (PLAY_Y_MAX - PLAY_Y_MIN),
      z: -52,
      hp: type === "gunner" ? 3 : type === "weaver" ? 2 : 1,
      speed: type === "scout" ? 10 + difficulty * 4 : type === "weaver" ? 8.5 + difficulty * 3.5 : 7 + difficulty * 2.5,
      phase: Math.random() * Math.PI * 2,
      fireTimer: 0.8 + Math.random() * 0.8,
      roll: 0,
    });
  }

  updateEnemies(dt) {
    for (const enemy of this.enemies) {
      enemy.z += enemy.speed * dt;
      if (enemy.type === "weaver") {
        enemy.x += Math.sin(this.time * 2.4 + enemy.phase) * 5.2 * dt;
        enemy.x = clamp(enemy.x, -PLAY_X, PLAY_X);
        enemy.roll = Math.cos(this.time * 2.4 + enemy.phase) * 0.45;
      }
      if (enemy.type === "gunner") {
        enemy.fireTimer -= dt;
        if (enemy.fireTimer <= 0 && enemy.z < this.player.z - 4) {
          enemy.fireTimer = 1.15 - Math.min(0.4, this.wave * 0.04);
          const dx = this.player.x - enemy.x;
          const dy = this.player.y - enemy.y;
          const dz = this.player.z - enemy.z;
          const len = Math.hypot(dx, dy, dz) || 1;
          this.enemyBullets.push({
            id: uid(),
            x: enemy.x,
            y: enemy.y,
            z: enemy.z + 1.1,
            vx: (dx / len) * ENEMY_BULLET_SPEED,
            vy: (dy / len) * ENEMY_BULLET_SPEED,
            vz: (dz / len) * ENEMY_BULLET_SPEED,
          });
        }
      }
    }
    this.enemies = this.enemies.filter((enemy) => enemy.z < this.player.z + 2.4);
  }

  updateEnemyBullets(dt) {
    for (const bullet of this.enemyBullets) {
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.z += bullet.vz * dt;
    }
    this.enemyBullets = this.enemyBullets.filter(
      (bullet) => bullet.z < 18 && Math.abs(bullet.x) < 20 && bullet.y > -2 && bullet.y < 14,
    );
  }

  updateExplosions(dt) {
    for (const blast of this.explosions) blast.age += dt;
    this.explosions = this.explosions.filter((blast) => blast.age < 0.55);
  }

  resolveCollisions() {
    const remainBullets = [];
    for (const bullet of this.playerBullets) {
      let hit = false;
      for (const enemy of this.enemies) {
        if (enemy.hp <= 0) continue;
        if (dist2(bullet, enemy) <= (HIT_RADIUS_BULLET + HIT_RADIUS_ENEMY) ** 2) {
          enemy.hp -= 1;
          hit = true;
          if (enemy.hp <= 0) {
            this.score += enemy.type === "gunner" ? 180 : enemy.type === "weaver" ? 140 : 100;
            this.explosions.push({ id: uid(), x: enemy.x, y: enemy.y, z: enemy.z, age: 0, big: true });
          }
          break;
        }
      }
      if (!hit) remainBullets.push(bullet);
    }
    this.playerBullets = remainBullets;
    this.enemies = this.enemies.filter((enemy) => enemy.hp > 0);

    if (this.player.invuln > 0) return;

    for (const enemy of this.enemies) {
      if (dist2(this.player, enemy) <= (HIT_RADIUS_PLAYER + HIT_RADIUS_ENEMY) ** 2) {
        this.hurtPlayer();
        enemy.hp = 0;
        this.explosions.push({ id: uid(), x: enemy.x, y: enemy.y, z: enemy.z, age: 0, big: true });
        this.enemies = this.enemies.filter((item) => item.hp > 0);
        return;
      }
    }

    const remainEnemyBullets = [];
    for (const bullet of this.enemyBullets) {
      if (dist2(this.player, bullet) <= (HIT_RADIUS_PLAYER + HIT_RADIUS_BULLET) ** 2) {
        this.hurtPlayer();
      } else {
        remainEnemyBullets.push(bullet);
      }
    }
    this.enemyBullets = remainEnemyBullets;
  }

  hurtPlayer() {
    this.lives -= 1;
    this.player.invuln = 1.6;
    this.explosions.push({
      id: uid(),
      x: this.player.x,
      y: this.player.y,
      z: this.player.z,
      age: 0,
      big: false,
    });
    if (this.lives <= 0) {
      this.lives = 0;
      this.phase = "over";
    }
  }
}
