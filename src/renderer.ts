import { Adventure, GROUND, WIDTH, HEIGHT, GOAL } from "./model.ts";
import { art, costume } from "./worlds.ts";

export class Renderer {
  context: CanvasRenderingContext2D;
  backdrop = new Image();
  sprite = new Image();
  constructor(canvas: HTMLCanvasElement, index: number) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D недоступен в этом браузере.");
    this.context = context;
    canvas.width = WIDTH * 2;
    canvas.height = HEIGHT * 2;
    context.scale(2, 2);
    this.backdrop.src = art(index);
    this.sprite.src = costume(index);
  }

  star(x: number, y: number, radius: number, color: string) {
    const c = this.context;
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5 - Math.PI / 2,
        r = i % 2 ? radius * 0.42 : radius;
      c.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    }
    c.closePath();
    c.fill();
  }

  text(text: string, x: number, y: number, size = 15, color = "#fff7e8") {
    const c = this.context;
    c.font = `600 ${size}px Manrope, sans-serif`;
    c.textAlign = "center";
    c.fillStyle = color;
    c.fillText(text, x, y);
  }

  draw(game: Adventure) {
    const c = this.context,
      p = game.player,
      camera = game.camera,
      t = game.time;
    c.clearRect(0, 0, WIDTH, HEIGHT);
    c.fillStyle = "#25213f";
    c.fillRect(0, 0, WIDTH, HEIGHT);
    if (this.backdrop.complete && this.backdrop.naturalWidth)
      c.drawImage(
        this.backdrop,
        -camera * 0.07,
        -75,
        WIDTH + 250,
        HEIGHT + 160,
      );
    const shade = c.createLinearGradient(0, 0, 0, HEIGHT);
    shade.addColorStop(0, "#100c2538");
    shade.addColorStop(0.6, "#160e2533");
    shade.addColorStop(1, "#100c25d9");
    c.fillStyle = shade;
    c.fillRect(0, 0, WIDTH, HEIGHT);
    for (let i = 0; i < 38; i++) {
      const x =
        (((i * 163 - camera * 0.25 + Math.sin(t * 0.2 + i) * 22) % WIDTH) +
          WIDTH) %
        WIDTH;
      const y = (i * 79 + t * (game.world.id === "ice" ? 12 : -6)) % HEIGHT;
      c.globalAlpha = 0.35 + Math.sin(t + i) * 0.2;
      this.star(x, (y + HEIGHT) % HEIGHT, (i % 3) + 1.5, game.world.color);
    }
    c.globalAlpha = 1;
    c.save();
    c.translate(-camera, 0);
    if (!game.flying) {
      const ground = c.createLinearGradient(0, GROUND, 0, HEIGHT);
      ground.addColorStop(0, game.world.ground);
      ground.addColorStop(0.15, "#302b3d");
      ground.addColorStop(1, "#191625");
      c.fillStyle = ground;
      c.fillRect(camera, GROUND, WIDTH, HEIGHT - GROUND);
      c.fillStyle = game.world.color;
      c.globalAlpha = 0.5;
      c.fillRect(camera, GROUND, WIDTH, 3);
      c.globalAlpha = 1;
      for (let i = 0; i < 130; i++) {
        const x = i * 31;
        if (x < camera - 10 || x > camera + WIDTH + 10) continue;
        c.strokeStyle = game.world.color + "50";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x, GROUND);
        c.quadraticCurveTo(
          x - 7,
          GROUND - 13,
          x + Math.sin(t + i) * 4,
          GROUND - 18,
        );
        c.stroke();
        if (i % 3 === 0) this.star(x, GROUND - 20, 3, game.world.color);
      }
      for (const platform of game.platforms) {
        c.fillStyle = Number.isFinite(platform.life)
          ? "#a1dbefb0"
          : game.world.ground;
        c.beginPath();
        c.roundRect(platform.x, platform.y, platform.width, 18, 8);
        c.fill();
        c.fillStyle = game.world.color + "a0";
        c.fillRect(platform.x + 6, platform.y, platform.width - 12, 3);
        c.fillStyle = "#28223660";
        c.beginPath();
        c.moveTo(platform.x + 10, platform.y + 18);
        c.lineTo(platform.x + platform.width - 10, platform.y + 18);
        c.lineTo(platform.x + platform.width * 0.6, platform.y + 45);
        c.lineTo(platform.x + 35, platform.y + 29);
        c.fill();
      }
    }

    for (const target of game.targets) {
      if (game.world.id === "parry") continue;
      const y = target.y + Math.sin(t * 2 + target.number) * 5;
      c.save();
      c.translate(target.x, y);
      if (target.done) {
        c.globalAlpha = 0.55;
        if (game.world.id === "wind") {
          c.strokeStyle = "#bdd68c";
          c.lineWidth = 4;
          c.beginPath();
          c.moveTo(0, 28);
          c.lineTo(0, -8);
          c.stroke();
          c.fillStyle = "#91c88b";
          c.beginPath();
          c.ellipse(-10, -7, 17, 8, 0.6, 0, Math.PI * 2);
          c.ellipse(10, -20, 17, 9, -0.6, 0, Math.PI * 2);
          c.fill();
        } else this.text("✓", 0, 6, 25, "#cfe9b4");
        c.restore();
        continue;
      }
      c.shadowColor = game.world.color;
      c.shadowBlur = 25;
      c.fillStyle = "#f5d893";
      const id = game.world.id;
      if (id === "lantern") {
        c.fillStyle = "#ffda8c";
        c.beginPath();
        c.roundRect(-14, -20, 28, 38, 5);
        c.fill();
        c.shadowBlur = 0;
        c.strokeStyle = "#996433";
        c.lineWidth = 2;
        c.strokeRect(-14, -20, 28, 38);
        this.star(0, -1, 9, "#b87e42");
      } else if (id === "flight" || id === "archery") {
        c.strokeStyle = "#f5d893";
        c.lineWidth = 5;
        c.beginPath();
        c.ellipse(0, 0, 27, id === "flight" ? 40 : 27, 0, 0, Math.PI * 2);
        c.stroke();
        if (id === "archery") {
          c.lineWidth = 3;
          c.beginPath();
          c.arc(0, 0, 16, 0, Math.PI * 2);
          c.stroke();
          c.beginPath();
          c.arc(0, 0, 5, 0, Math.PI * 2);
          c.fill();
        }
      } else if (id === "books") {
        c.fillStyle = "#cda6f0";
        c.fillRect(-19, -24, 38, 44);
        c.fillStyle = "#faf0d7";
        c.fillRect(-14, -20, 27, 34);
        this.text(String(target.number), 0, 4, 20, "#674a80");
      } else if (id === "friends") {
        c.fillStyle = "#ddbe95";
        c.beginPath();
        c.ellipse(-9, -22, 5, 17, -0.3, 0, Math.PI * 2);
        c.ellipse(9, -22, 5, 17, 0.3, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.arc(0, 0, 19, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#392e36";
        c.beginPath();
        c.arc(-7, -2, 2, 0, Math.PI * 2);
        c.arc(7, -2, 2, 0, Math.PI * 2);
        c.fill();
      } else if (id === "song") {
        c.fillStyle = "#eba4c4";
        for (let i = 0; i < 5; i++) {
          c.beginPath();
          c.ellipse((i - 2) * 8, -4, 8, 22, (i - 2) * 0.27, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = "#fff8ee";
        c.beginPath();
        c.arc(0, 7, 10, 0, Math.PI * 2);
        c.fill();
      } else if (id === "dream" || id === "recipe" || id === "wind") {
        for (let i = 0; i < 5; i++) {
          c.fillStyle = game.world.color;
          c.beginPath();
          c.ellipse(
            Math.cos(i * 1.25) * 10,
            Math.sin(i * 1.25) * 10,
            10,
            10,
            0,
            0,
            Math.PI * 2,
          );
          c.fill();
        }
        c.fillStyle = "#ffe7a1";
        c.beginPath();
        c.arc(0, 0, 7, 0, Math.PI * 2);
        c.fill();
      } else this.star(0, 0, 24, game.world.color);
      c.shadowBlur = 0;
      c.restore();
      if (
        Math.hypot(game.center.x - target.x, game.center.y - target.y) < 180
      ) {
        const key = ["tide", "flight", "recipe", "clock", "dragon"].includes(
          game.world.id,
        )
          ? "✦"
          : game.world.id === "archery"
            ? "J"
            : "E";
        c.fillStyle = "#1b152ddd";
        c.beginPath();
        c.roundRect(target.x - 16, y - 62, 32, 26, 7);
        c.fill();
        this.text(key, target.x, y - 43, 14);
      }
    }

    for (const enemy of game.enemies) {
      if (enemy.hp <= 0) continue;
      const size = enemy.boss ? 38 : 24;
      const y = enemy.y + Math.sin(t * 3 + enemy.home) * 6;
      c.save();
      c.translate(enemy.x, y);
      c.shadowColor = enemy.frozen > 0 ? "#acf0ff" : "#b98bdf";
      c.shadowBlur = enemy.boss ? 30 : 14;
      c.fillStyle = enemy.frozen > 0 ? "#80b4d4b0" : "#4b335edb";
      c.beginPath();
      c.moveTo(-size, 10);
      c.bezierCurveTo(
        -size * 1.6,
        -size * 1.8,
        size * 1.6,
        -size * 1.8,
        size,
        10,
      );
      for (let i = 0; i <= 5; i++)
        c.lineTo(size - i * size * 0.4, 10 + (i % 2) * 12);
      c.closePath();
      c.fill();
      c.shadowBlur = 0;
      c.fillStyle = "#f6d5b6";
      c.beginPath();
      c.ellipse(-size * 0.3, -7, 4, 6, 0, 0, Math.PI * 2);
      c.ellipse(size * 0.3, -7, 4, 6, 0, 0, Math.PI * 2);
      c.fill();
      if (enemy.frozen > 0)
        this.text(
          game.world.id === "dream" ? "z z" : "❄",
          0,
          -size - 10,
          16,
          "#c8f3ff",
        );
      if (enemy.boss) {
        c.fillStyle = "#191226";
        c.fillRect(-30, -57, 60, 4);
        c.fillStyle = "#c69be8";
        c.fillRect(-30, -57, enemy.hp * 12, 4);
      }
      c.restore();
    }

    const portalY = game.flying ? 300 : GROUND - 60;
    c.save();
    c.translate(GOAL + 35, portalY);
    c.shadowColor = "#f7dca0";
    c.shadowBlur = game.count === 5 ? 40 : 10;
    c.strokeStyle = game.count === 5 ? "#f7dca0" : "#c5ace077";
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(0, 0, 45, 72, 0, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = "#cfa1ef30";
    c.fill();
    c.shadowBlur = 0;
    this.star(
      0,
      -5,
      24 + Math.sin(t * 2) * 4,
      game.count === 5 ? "#ffe4a6" : "#c5ace080",
    );
    this.text("Портал сказки", 0, -94, 14);
    if (
      game.count === 5 &&
      ["tide", "recipe", "dragon"].includes(game.world.id)
    )
      this.text("E — сотворить чудо", 0, 100, 14);
    c.restore();

    for (const shot of game.shots) {
      c.save();
      c.shadowColor = shot.friendly ? game.world.color : "#c684dc";
      c.shadowBlur = 14;
      if (shot.friendly && game.world.id === "archery") {
        c.strokeStyle = "#ffdea0";
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(shot.x - shot.vx * 0.035, shot.y - shot.vy * 0.035);
        c.lineTo(shot.x, shot.y);
        c.stroke();
      } else {
        c.fillStyle = shot.friendly ? game.world.color : "#d88bde";
        c.beginPath();
        c.arc(shot.x, shot.y, shot.friendly ? 7 : 9, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    c.save();
    c.translate(p.x, p.y);
    c.fillStyle = "#160f2b50";
    c.beginPath();
    c.ellipse(0, 0, 31, 8, 0, 0, Math.PI * 2);
    c.fill();
    if (p.shield > 0 || (p.magic > 1.9 && game.world.id !== "clock")) {
      c.strokeStyle = game.world.color;
      c.lineWidth = 2;
      c.fillStyle = game.world.color + "15";
      c.beginPath();
      c.ellipse(0, -52, 62, 76, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    if (game.world.id === "flight") {
      c.fillStyle = "#9b71c3";
      c.strokeStyle = "#f4d492";
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(0, 3, 55, 12, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    c.scale(p.facing, 1);
    const walking = Math.abs(p.vx) > 0;
    const bob =
      walking && p.grounded ? Math.sin(t * 15) * 3 : Math.sin(t * 2) * 1.5;
    c.globalAlpha = p.invincible > 0 && Math.sin(t * 22) > 0 ? 0.5 : 1;
    c.rotate(walking ? Math.sin(t * 13) * 0.025 : 0);
    if (this.sprite.complete && this.sprite.naturalWidth)
      c.drawImage(this.sprite, -45, -126 + bob, 90, 135);
    else {
      c.fillStyle = game.world.color;
      c.beginPath();
      c.arc(0, -70, 20, 0, Math.PI * 2);
      c.fill();
      c.fillRect(-20, -50, 40, 50);
    }
    c.globalAlpha = 1;
    if (
      p.attack > 0.15 &&
      ["lantern", "tide", "parry", "dragon"].includes(game.world.id)
    ) {
      c.strokeStyle = "#ffe6af";
      c.lineWidth = game.world.id === "dragon" ? 4 : 7;
      c.beginPath();
      c.arc(0, -52, game.world.id === "dragon" ? 150 : 86, -1.15, 0.9);
      c.stroke();
      if (game.world.id === "lantern") {
        c.fillStyle = "#414052";
        c.beginPath();
        c.arc(80, -47, 18, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "#8d7c78";
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(64, -36);
        c.lineTo(40, -16);
        c.stroke();
      }
    }
    c.restore();
    if (p.charge > 0) {
      c.fillStyle = "#1d172b";
      c.fillRect(p.x - 28, p.y - 140, 56, 5);
      c.fillStyle = "#f5d893";
      c.fillRect(p.x - 28, p.y - 140, (56 * p.charge) / 1.3, 5);
    }
    for (const particle of game.particles) {
      c.globalAlpha = Math.min(1, particle.life * 2);
      this.star(particle.x, particle.y, 3, particle.color);
    }
    c.globalAlpha = 1;
    if (p.x < 390) {
      this.text("Твоё приключение начинается здесь", 265, 220, 17);
      this.text("Двигайся вправо →", 265, 248, 14, "#efd4a0");
    }
    c.restore();
    if (game.hintTime > 0) {
      c.fillStyle = "#181226dd";
      c.beginPath();
      c.roundRect(80, HEIGHT - 64, WIDTH - 160, 41, 12);
      c.fill();
      this.text(game.hint, WIDTH / 2, HEIGHT - 38, 14);
    }
  }
}
