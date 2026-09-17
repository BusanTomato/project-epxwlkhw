import type { World } from "./worlds.ts";

export interface Point {
  x: number;
  y: number;
}
export interface Target extends Point {
  done: boolean;
  number: number;
}
export interface Enemy extends Point {
  home: number;
  hp: number;
  frozen: number;
  timer: number;
  boss: boolean;
}
export interface Shot extends Point {
  vx: number;
  vy: number;
  life: number;
  friendly: boolean;
  power: number;
}
export interface Particle extends Point {
  vx: number;
  vy: number;
  life: number;
  color: string;
}
export interface Platform extends Point {
  width: number;
  life: number;
}
export interface Player extends Point {
  vx: number;
  vy: number;
  facing: number;
  grounded: boolean;
  hp: number;
  invincible: number;
  shield: number;
  attack: number;
  magic: number;
  charge: number;
}
export const WIDTH = 1100;
export const HEIGHT = 560;
export const GROUND = 445;
export const LEVEL_END = 3750;
export const GOAL = 3600;
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const held = (keys: Set<string>, ...codes: string[]) =>
  codes.some((code) => keys.has(code));

export class Adventure {
  readonly world: World;
  readonly maxHp: number;
  player: Player;
  targets: Target[];
  enemies: Enemy[];
  shots: Shot[] = [];
  particles: Particle[] = [];
  platforms: Platform[];
  state: "playing" | "won" | "lost" = "playing";
  time = 0;
  remaining = 150;
  timeStop = 0;
  hits = 0;
  checkpoint = 100;
  reflected = 0;
  hint = "";
  hintTime = 0;
  events: string[] = [];
  previous = new Set<string>();

  constructor(world: World, cozy = true) {
    this.world = world;
    this.maxHp = cozy ? 7 : 5;
    this.player = {
      x: 110,
      y: GROUND,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      hp: this.maxHp,
      invincible: 0,
      shield: 0,
      attack: 0,
      magic: 0,
      charge: 0,
    };
    this.targets = [590, 1180, 1800, 2440, 3080].map((x, i) => ({
      x,
      y: this.flying
        ? [300, 170, 330, 200, 280][i]
        : world.id === "recipe"
          ? 220
          : GROUND - 45,
      done: false,
      number: i + 1,
    }));
    this.platforms = [440, 1040, 1650, 2280, 2940].map((x) => ({
      x,
      y: world.id === "recipe" ? 265 : 350,
      width: 200,
      life: Infinity,
    }));
    this.enemies = [810, 1380, 2070, 2690, 3290, 3500].map((x, i) => ({
      x,
      y: this.flying ? [310, 210, 350, 230, 280, 260][i] : GROUND - 25,
      home: x,
      hp: i === 5 ? 5 : 2,
      frozen: 0,
      timer: 1.1 + i * 0.2,
      boss: i === 5,
    }));
    this.say(world.objective, 9);
  }

  get flying() {
    return this.world.id === "song" || this.world.id === "flight";
  }
  get count() {
    return this.world.id === "parry"
      ? Math.min(5, this.reflected)
      : this.targets.filter((t) => t.done).length;
  }
  get stars() {
    return this.hits === 0 ? 3 : this.hits < 5 ? 2 : 1;
  }
  get camera() {
    return clamp(this.player.x - WIDTH * 0.36, 0, LEVEL_END - WIDTH);
  }
  get center(): Point {
    return { x: this.player.x, y: this.player.y - 45 };
  }

  say(text: string, seconds = 3) {
    this.hint = text;
    this.hintTime = seconds;
  }

  burst(point: Point, color = this.world.color, count = 18) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      this.particles.push({
        ...point,
        vx: Math.cos(angle) * (60 + (i % 4) * 30),
        vy: Math.sin(angle) * 95 - 40,
        life: 0.6 + (i % 3) * 0.15,
        color,
      });
    }
  }

  completeTarget(target: Target) {
    if (target.done) return;
    if (this.world.id === "books" && target.number !== this.count + 1) {
      this.say(`Сначала найди страницу ${this.count + 1}. Порядок важен!`);
      return;
    }
    target.done = true;
    this.checkpoint = Math.max(this.checkpoint, target.x - 90);
    this.burst(target, "#f5d893", 26);
    this.events.push("collect");
    this.player.hp = Math.min(this.maxHp, this.player.hp + 1);
    this.say(
      this.count === 5
        ? "Все чудеса найдены! Вперёд, к порталу →"
        : `${this.world.target}: ${this.count} из 5`,
    );
  }

  hitEnemy(enemy: Enemy, power: number) {
    if (enemy.hp <= 0) return;
    enemy.hp -= power;
    enemy.frozen = Math.max(enemy.frozen, 0.45);
    this.burst(enemy, enemy.hp <= 0 ? "#f3d68c" : this.world.color, 12);
    this.events.push("hit");
  }

  shoot(power = 1) {
    const p = this.player;
    const source = this.center;
    const target =
      this.world.id === "archery"
        ? this.targets.find(
            (t) =>
              !t.done &&
              (t.x - p.x) * p.facing > 0 &&
              distance(source, t) < 650,
          )
        : this.enemies.find(
            (e) =>
              e.hp > 0 &&
              (e.x - p.x) * p.facing > 0 &&
              distance(source, e) < 550,
          );
    const dx = target ? target.x - source.x : p.facing;
    const dy = target ? target.y - source.y : 0;
    const length = Math.hypot(dx, dy) || 1;
    this.shots.push({
      x: source.x + p.facing * 25,
      y: source.y,
      vx: (dx / length) * 560,
      vy: (dy / length) * 560,
      life: 1.5,
      friendly: true,
      power,
    });
  }

  attack() {
    if (this.player.attack > 0) return;
    this.player.attack = 0.38;
    this.events.push("attack");
    if (["lantern", "tide", "parry", "dragon"].includes(this.world.id)) {
      const range = this.world.id === "dragon" ? 230 : 135;
      for (const enemy of this.enemies)
        if (
          distance(this.center, enemy) < range &&
          (enemy.x - this.player.x) * this.player.facing > -30
        )
          this.hitEnemy(enemy, 1);
    } else this.shoot();
  }

  magic() {
    const p = this.player;
    if (p.magic > 0) return;
    p.magic = this.world.id === "parry" ? 0.9 : 2.4;
    this.events.push("magic");
    this.burst(this.center, this.world.color, 30);
    const id = this.world.id;
    const radius = id === "song" ? 200 : 170;
    if (
      ["lantern", "ice", "song", "books", "friends", "dream", "wind"].includes(
        id,
      )
    ) {
      for (const target of this.targets)
        if (!target.done && distance(this.center, target) < radius)
          this.completeTarget(target);
    }
    if (["books", "parry", "clock"].includes(id))
      p.shield = id === "parry" ? 0.8 : 2.3;
    if (id === "clock") {
      this.timeStop = 4;
      p.magic = 8;
    }
    if (id === "ice") {
      this.platforms.push({ x: p.x - 90, y: p.y + 4, width: 180, life: 5 });
      p.vy = -490;
      p.grounded = false;
    }
    if (id === "recipe" || id === "wind") {
      p.vy = id === "recipe" ? -740 : -650;
      p.grounded = false;
    }
    if (id === "flight" || id === "dragon") {
      p.invincible = 0.9;
      p.shield = 0.9;
    }
    for (const enemy of this.enemies) {
      if (
        enemy.hp <= 0 ||
        distance(this.center, enemy) > (id === "tide" ? 280 : 230)
      )
        continue;
      if (id === "tide") {
        enemy.x += p.facing * 140;
        this.hitEnemy(enemy, 1);
      } else if (
        [
          "ice",
          "song",
          "lantern",
          "archery",
          "friends",
          "dream",
          "wind",
        ].includes(id)
      ) {
        enemy.frozen = id === "friends" || id === "dream" ? 12 : 5;
        if (id === "friends") this.hitEnemy(enemy, 5);
      }
    }
    if (["tide", "recipe", "dragon"].includes(id) && p.x > GOAL - 150) {
      if (this.count === 5) this.win();
      else
        this.say(
          `Нужно найти все предметы: ${this.count} из 5. Можно вернуться назад.`,
        );
    }
  }

  damage() {
    const p = this.player;
    if (p.invincible > 0 || p.shield > 0) return;
    p.hp--;
    this.hits++;
    p.invincible = 2;
    this.events.push("hurt");
    this.burst(this.center, "#efa1bb", 10);
    if (p.hp <= 0) this.state = "lost";
  }

  win() {
    this.state = "won";
    this.events.push("win");
    this.burst(this.center, "#f5d893", 60);
  }

  retry() {
    this.state = "playing";
    this.player.x = this.checkpoint;
    this.player.y = GROUND;
    this.player.vy = 0;
    this.player.hp = this.maxHp;
    this.player.invincible = 3;
    this.shots = [];
    this.remaining = 150;
    this.previous.clear();
  }

  step(delta: number, keys: Set<string>) {
    if (this.state !== "playing") return;
    const dt = clamp(delta, 0, 0.04);
    const p = this.player;
    this.time += dt;
    this.hintTime -= dt;
    for (const timer of ["invincible", "shield", "attack", "magic"] as const)
      p[timer] = Math.max(0, p[timer] - dt);
    this.timeStop = Math.max(0, this.timeStop - dt);
    if (this.world.id === "clock" && this.timeStop <= 0) {
      this.remaining -= dt;
      if (this.remaining <= 0) {
        this.state = "lost";
        this.say("Часы пробили полночь. Попробуем снова!");
        return;
      }
    }
    const left = held(keys, "KeyA", "ArrowLeft");
    const right = held(keys, "KeyD", "ArrowRight");
    const up = held(keys, "KeyW", "ArrowUp", "Space");
    const down = held(keys, "KeyS", "ArrowDown");
    p.vx =
      ((right ? 1 : 0) - (left ? 1 : 0)) *
      (p.shield > 0 && ["flight", "dragon"].includes(this.world.id)
        ? 620
        : 265);
    if (p.vx) p.facing = Math.sign(p.vx);
    if (this.flying) {
      p.vy = ((down ? 1 : 0) - (up ? 1 : 0)) * 245;
    } else {
      if (
        up &&
        p.grounded &&
        !held(this.previous, "KeyW", "ArrowUp", "Space")
      ) {
        p.vy = -580;
        p.grounded = false;
        this.events.push("jump");
      }
      p.vy += 1450 * dt;
    }
    const previousY = p.y;
    p.x = clamp(p.x + p.vx * dt, 40, LEVEL_END - 40);
    p.y += p.vy * dt;
    p.grounded = false;
    if (this.flying) p.y = clamp(p.y, 110, GROUND);
    else {
      for (const platform of this.platforms) {
        if (
          platform.life > 0 &&
          p.vy >= 0 &&
          previousY <= platform.y + 2 &&
          p.y >= platform.y &&
          p.x > platform.x - 15 &&
          p.x < platform.x + platform.width + 15
        ) {
          p.y = platform.y;
          p.vy = 0;
          p.grounded = true;
        }
      }
      if (p.y >= GROUND) {
        p.y = GROUND;
        p.vy = 0;
        p.grounded = true;
      }
    }
    if (held(keys, "KeyE", "KeyK") && !held(this.previous, "KeyE", "KeyK"))
      this.magic();
    if (this.world.id === "archery") {
      if (keys.has("KeyJ")) p.charge = Math.min(1.3, p.charge + dt);
      else if (p.charge > 0) {
        this.shoot(p.charge > 0.7 ? 3 : 1);
        p.charge = 0;
        p.attack = 0.35;
        this.events.push("attack");
      }
    } else if (keys.has("KeyJ")) this.attack();
    if (this.state !== "playing") {
      this.previous = new Set(keys);
      return;
    }
    if (["tide", "flight", "recipe", "clock", "dragon"].includes(this.world.id))
      for (const target of this.targets)
        if (
          !target.done &&
          distance(this.center, target) < (this.flying ? 66 : 60)
        )
          this.completeTarget(target);

    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) continue;
      enemy.frozen -= dt;
      if (enemy.frozen > 0 || this.timeStop > 0) continue;
      enemy.x += Math.sin(this.time * 1.2 + enemy.home) * dt * 36;
      if (distance(this.center, enemy) < (enemy.boss ? 60 : 40)) this.damage();
      enemy.timer -= dt;
      if (enemy.timer <= 0 && distance(this.center, enemy) < 660) {
        enemy.timer = this.world.id === "parry" ? 1.35 : 2.8;
        const dx = p.x - enemy.x,
          dy = p.y - 45 - enemy.y;
        const length = Math.hypot(dx, dy) || 1;
        this.shots.push({
          x: enemy.x,
          y: enemy.y,
          vx: (dx / length) * 210,
          vy: (dy / length) * 210,
          friendly: false,
          life: 4,
          power: 1,
        });
      }
    }
    for (const shot of this.shots) {
      shot.life -= dt;
      if (this.timeStop > 0 && !shot.friendly) continue;
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      if (shot.friendly) {
        if (this.world.id === "archery")
          for (const target of this.targets) {
            if (!target.done && shot.life > 0 && distance(shot, target) < 32) {
              this.completeTarget(target);
              shot.life = 0;
            }
          }
        for (const enemy of this.enemies)
          if (
            enemy.hp > 0 &&
            shot.life > 0 &&
            distance(shot, enemy) < (enemy.boss ? 48 : 30)
          ) {
            this.hitEnemy(enemy, shot.power);
            shot.life = 0;
          }
      } else if (p.shield > 0 && distance(shot, this.center) < 110) {
        shot.friendly = true;
        shot.vx *= -2;
        shot.vy *= -2;
        shot.life = 1.8;
        this.burst(shot, "#f8dfa0", 12);
        this.events.push("collect");
        if (this.world.id === "parry" && this.reflected < 5) {
          this.reflected++;
          this.say(`Отличное отражение! ${this.reflected} / 5`);
          if (this.reflected === 5)
            this.say("Тренировка завершена! Иди к воротам →");
        }
      } else if (distance(shot, this.center) < 30) {
        this.damage();
        shot.life = 0;
      }
    }
    this.shots = this.shots.filter((shot) => shot.life > 0);
    for (const particle of this.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += dt * 130;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
    for (const platform of this.platforms) platform.life -= dt;
    this.platforms = this.platforms.filter((platform) => platform.life > 0);
    if (p.x > GOAL) {
      if (
        this.count === 5 &&
        !["tide", "recipe", "dragon"].includes(this.world.id) &&
        this.state === "playing"
      )
        this.win();
      else if (this.hintTime <= 0)
        this.say(
          this.count === 5
            ? "Нажми E, чтобы завершить чудо!"
            : `Ещё не всё найдено: ${this.count} / 5. Вернись за оставшимися чудесами.`,
        );
    }
    this.previous = new Set(keys);
  }
}
