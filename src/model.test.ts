import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { Adventure, GOAL, GROUND } from "./model.ts";
import { worlds } from "./worlds.ts";
import type { Mechanic } from "./worlds.ts";
import { newSave, parseSave } from "./storage.ts";

const create = (id: Mechanic) =>
  new Adventure(worlds.find((world) => world.id === id)!);
function tick(game: Adventure, codes: string[] = [], seconds = 1 / 60) {
  for (let i = 0; i < Math.ceil(seconds * 60); i++)
    game.step(1 / 60, new Set(codes));
}

test("all 14 worlds have distinct mechanics and locally bundled illustrations", () => {
  assert.equal(worlds.length, 14);
  assert.equal(new Set(worlds.map((world) => world.id)).size, 14);
  worlds.forEach((world, index) => {
    assert.ok(world.objective && world.attack && world.magic && world.reward);
    assert.ok(
      existsSync(new URL(`../public/art/world-${index}.webp`, import.meta.url)),
    );
    assert.ok(
      existsSync(new URL(`../public/art/zlata-${index}.png`, import.meta.url)),
    );
  });
});

for (const world of worlds) {
  test(`${world.princess}: objectives and the final condition can be completed`, () => {
    const game = new Adventure(world);
    game.player.invincible = 1000;
    game.player.x = GOAL + 2;
    tick(game, ["KeyE"]);
    assert.equal(
      game.state,
      "playing",
      "reaching the portal without objectives must not win",
    );
    if (world.id === "parry") {
      game.player.x = 500;
      game.player.y = GROUND;
      for (let i = 0; i < 5; i++) {
        game.player.shield = 1;
        game.shots.push({
          x: game.player.x + 65,
          y: game.player.y - 45,
          vx: -100,
          vy: 0,
          life: 1,
          friendly: false,
          power: 1,
        });
        tick(game);
      }
    } else {
      for (const target of game.targets) {
        game.player.x = target.x;
        game.player.y = target.y + 45;
        game.player.vy = 0;
        game.player.magic = 0;
        game.previous.clear();
        if (world.id === "archery") {
          game.player.x = target.x - 110;
          game.player.facing = 1;
          tick(game, ["KeyJ"], 0.8);
          tick(game, [], 0.3);
        } else tick(game, ["KeyE"]);
        assert.equal(target.done, true, `objective ${target.number}`);
      }
    }
    assert.equal(game.count, 5);
    game.player.x = GOAL + 2;
    game.player.y = GROUND;
    game.player.magic = 0;
    game.previous.clear();
    tick(game, ["KeyE"]);
    assert.equal(game.state, "won");
  });
}

test("walking, jumping, landing and level bounds use the same controls as the game", () => {
  const game = create("lantern");
  tick(game, ["KeyD"], 0.5);
  assert.ok(game.player.x > 235);
  tick(game, ["Space"], 0.1);
  assert.ok(game.player.y < GROUND - 40);
  tick(game, [], 1);
  assert.equal(game.player.y, GROUND);
  assert.equal(game.player.grounded, true);
  tick(game, ["KeyA"], 3);
  assert.equal(game.player.x, 40);
});

test("Rapunzel hair freezes shadows and lights lanterns, but the pan does not light them", () => {
  const game = create("lantern");
  game.player.x = game.targets[0].x;
  game.enemies[0].x = game.player.x + 60;
  game.attack();
  assert.equal(game.targets[0].done, false);
  assert.equal(game.enemies[0].hp, 1);
  game.magic();
  assert.equal(game.targets[0].done, true);
  assert.ok(game.enemies[0].frozen >= 5);
  const count = game.count;
  game.magic();
  assert.equal(game.count, count);
});

test("Belle rejects out-of-order pages and accepts the next page", () => {
  const game = create("books");
  game.player.x = game.targets[1].x;
  game.magic();
  assert.equal(game.count, 0);
  assert.match(game.hint, /страницу 1/);
  game.player.magic = 0;
  game.player.x = game.targets[0].x;
  game.magic();
  assert.equal(game.count, 1);
});

test("Ariel and Jasmine move vertically without platform gravity", () => {
  for (const id of ["song", "flight"] as const) {
    const game = create(id);
    tick(game, ["ArrowUp"], 0.7);
    assert.ok(game.player.y < 300);
    const y = game.player.y;
    tick(game, [], 0.5);
    assert.equal(game.player.y, y);
    tick(game, ["ArrowDown"], 0.2);
    assert.ok(game.player.y > y);
  }
});

test("Tiana needs the superjump to reach high ingredients", () => {
  const game = create("recipe");
  game.player.x = game.targets[0].x;
  tick(game, ["Space"], 0.25);
  assert.equal(game.count, 0);
  tick(game, [], 1);
  tick(game, ["KeyE"], 0.45);
  assert.equal(game.targets[0].done, true);
});

test("Elsa builds a temporary ice step and freezes enemies", () => {
  const game = create("ice");
  game.enemies[0].x = game.player.x + 50;
  const platforms = game.platforms.length;
  game.magic();
  assert.equal(game.platforms.length, platforms + 1);
  assert.ok(game.player.vy < 0);
  assert.equal(game.enemies[0].frozen, 5);
  tick(game, [], 5.2);
  assert.equal(game.platforms.length, platforms);
});

test("Mulan reflects hostile shots without taking damage and enemies actually fire", () => {
  const game = create("parry");
  game.player.x = game.enemies[0].x - 200;
  tick(game, [], 1.2);
  assert.ok(game.shots.some((shot) => !shot.friendly));
  game.shots = [
    {
      x: game.player.x + 60,
      y: game.player.y - 45,
      vx: -100,
      vy: 0,
      life: 1,
      power: 1,
      friendly: false,
    },
  ];
  tick(game, ["KeyE"]);
  assert.equal(game.reflected, 1);
  assert.equal(game.shots[0].friendly, true);
  assert.ok(game.shots[0].vx > 0);
  assert.equal(game.player.hp, game.maxHp);
});

test("charged arrows are stronger, while normal attacks cannot complete an archery target", () => {
  const game = create("archery");
  tick(game, ["KeyJ"], 1);
  assert.equal(game.shots.length, 0);
  tick(game);
  assert.equal(game.shots[0].power, 3);
  assert.equal(game.player.charge, 0);
});

test("Cinderella can stop the timer and retry after midnight", () => {
  const game = create("clock");
  tick(game, [], 1);
  const time = game.remaining;
  tick(game, ["KeyE"], 2);
  assert.equal(game.remaining, time - 1 / 60);
  game.timeStop = 0;
  game.remaining = 0.01;
  tick(game);
  assert.equal(game.state, "lost");
  game.retry();
  assert.equal(game.state, "playing");
  assert.equal(game.remaining, 150);
});

test("wave push, peaceful friendship, sleep pollen, wind lift and dragon dodge differ", () => {
  const tide = create("tide");
  tide.enemies[0].x = 180;
  tide.magic();
  assert.equal(tide.enemies[0].x, 320);
  assert.equal(tide.enemies[0].hp, 1);
  const friends = create("friends");
  friends.enemies[0].x = 180;
  friends.magic();
  assert.ok(friends.enemies[0].hp <= 0);
  const dream = create("dream");
  dream.enemies[0].x = 180;
  dream.magic();
  assert.equal(dream.enemies[0].frozen, 12);
  const wind = create("wind");
  wind.magic();
  assert.equal(wind.player.vy, -650);
  const dragon = create("dragon");
  dragon.magic();
  dragon.damage();
  assert.equal(dragon.player.hp, dragon.maxHp);
  tick(dragon, ["KeyD"]);
  assert.equal(dragon.player.vx, 620);
});

test("damage has an invulnerability window and retry retains objective checkpoints", () => {
  const game = create("lantern");
  game.player.x = game.targets[0].x;
  game.magic();
  game.damage();
  const hp = game.player.hp;
  game.damage();
  assert.equal(game.player.hp, hp);
  for (let i = 0; i < 7; i++) {
    game.player.invincible = 0;
    game.damage();
  }
  assert.equal(game.state, "lost");
  game.retry();
  assert.equal(game.count, 1);
  assert.equal(game.player.x, game.targets[0].x - 90);
  assert.equal(game.player.hp, game.maxHp);
  assert.equal(game.state, "playing");
});

test("large frame gaps are bounded rather than teleporting the player", () => {
  const game = create("lantern");
  game.step(20, new Set(["KeyD"]));
  assert.ok(game.player.x < 125);
  assert.ok(game.time <= 0.04);
});

test("invalid and partially damaged saves cannot corrupt world selection or rewards", () => {
  assert.deepEqual(parseSave("not json"), newSave());
  assert.deepEqual(parseSave("null"), newSave());
  assert.deepEqual(parseSave("[]"), newSave());
  const value = parseSave(
    JSON.stringify({
      completed: { lantern: 3, tide: -1, ice: 99, nope: 2 },
      lastWorld: 99,
      cozy: false,
      sound: false,
    }),
  );
  assert.deepEqual(value.completed, { lantern: 3 });
  assert.equal(value.lastWorld, 0);
  assert.equal(value.cozy, false);
  assert.equal(value.sound, false);
  assert.equal(parseSave('{"lastWorld":1.5}').lastWorld, 0);
});
