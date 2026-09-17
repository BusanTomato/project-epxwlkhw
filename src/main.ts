import "./style.css";
import { worlds, art, costume } from "./worlds.ts";
import { loadSave, writeSave } from "./storage.ts";
import { icon } from "./icons.ts";
import { Adventure } from "./model.ts";
import { Renderer } from "./renderer.ts";
import { Soundscape } from "./audio.ts";

const root = document.querySelector<HTMLDivElement>("#app")!;
const save = loadSave();
const audio = new Soundscape();
audio.enabled = save.sound;
let tab = "worlds";
let filter = "all";
let game: Adventure | null = null;
let renderer: Renderer | null = null;
let activeIndex = 0;
let paused = false;
let animation = 0;
let previousFrame = 0;
let resultShown = false;
let dialogReturnFocus: HTMLElement | null = null;
const keys = new Set<string>();
const completedCount = () => Object.keys(save.completed).length;
const totalStars = () =>
  Object.values(save.completed).reduce((sum, value) => sum + value, 0);
const stars = (count: number) =>
  `<span class="stars" aria-label="${count} из 3 звёзд">${[1, 2, 3].map((n) => `<span class="${n <= count ? "earned" : ""}">★</span>`).join("")}</span>`;

function persist() {
  if (!writeSave(save))
    toast(
      "Браузер не разрешил сохранение. Прогресс останется до закрытия страницы.",
    );
}
function toast(text: string) {
  document.querySelector(".toast")?.remove();
  const element = document.createElement("div");
  element.className = "toast";
  element.role = "status";
  element.textContent = text;
  document.body.append(element);
  setTimeout(() => element.remove(), 5000);
}
function soundButton() {
  return `<button class="icon-button sound-button" data-action="sound" aria-label="${save.sound ? "Выключить" : "Включить"} звук" aria-pressed="${save.sound}">${icon(save.sound ? "sound" : "mute")}</button>`;
}
function header() {
  return `<header class="site-header"><button class="brand" data-action="home" aria-label="Злата — на главную">
    <span class="brand-mark">${icon("spark")}</span><span><strong>Злата</strong><small>ПО ТУ СТОРОНУ СКАЗКИ</small></span>
    </button><nav aria-label="Главное меню">
    <button class="${tab === "worlds" ? "active" : ""}" data-tab="worlds">${icon("book")}<span>Книга миров</span></button>
    <button class="${tab === "wardrobe" ? "active" : ""}" data-tab="wardrobe">${icon("dress")}<span>Гардероб</span></button>
    <button class="${tab === "collection" ? "active" : ""}" data-tab="collection">${icon("gem")}<span>Мои находки</span>${completedCount() ? `<i>${completedCount()}</i>` : ""}</button>
    </nav><div class="header-actions">${soundButton()}<button class="icon-button" data-action="help" aria-label="Как играть">${icon("help")}</button><span class="header-divider"></span><img class="avatar" src="${costume(14)}" alt="Злата" /></div></header>`;
}
function worldCard(index: number) {
  const world = worlds[index],
    done = save.completed[world.id];
  return `<button class="world-card" data-world="${index}" style="--world-color:${world.color}">
    <div class="card-art"><img src="${art(index)}" alt="${world.place}" loading="lazy" />
    <span class="chapter-number">${String(index + 1).padStart(2, "0")}</span>
    ${done ? `<span class="card-complete">${icon("check")} Пройдено</span>` : index === save.lastWorld ? `<span class="card-available"><span></span> Ждёт тебя</span>` : ""}
    <span class="card-skill">${icon(world.icon)} ${index === 0 ? "Магия волос" : world.attack.split(":")[0]}</span>
    </div><div class="card-body"><span class="card-princess">${world.princess}</span><h3>${world.title}</h3>
    <div class="card-bottom"><span>${world.place}</span>${done ? stars(done) : icon("arrow")}</div></div></button>`;
}
function worldSection() {
  const filtered = worlds
    .map((world, index) => ({ world, index }))
    .filter(({ world }) => filter === "all" || world.group === filter);
  return `<section class="world-section" id="worlds"><div class="section-top"><div><div class="eyebrow">НОВАЯ ГЛАВА — НОВОЕ ВОЛШЕБСТВО</div><h2>Куда отправимся?</h2></div>
    <span class="section-count">${worlds.length} удивительных миров ${icon("spark")}</span></div>
    <div class="filter-row" role="group" aria-label="Фильтр миров">${[
      ["all", "Все миры"],
      ["magic", "Волшебство"],
      ["adventure", "Приключения"],
      ["water", "У воды"],
    ]
      .map(
        ([id, label]) =>
          `<button data-filter="${id}" class="filter ${filter === id ? "selected" : ""}" aria-pressed="${filter === id}">${label}${id === "all" ? "<span>14</span>" : ""}</button>`,
      )
      .join("")}
    <span class="filter-note">${icon("heart")} В каждой сказке ты — главная героиня</span></div>
    <div class="world-grid">${filtered.map(({ index }) => worldCard(index)).join("")}</div>
    <div class="world-footnote">${icon("spark")} Все миры открыты. Выбирай сердцем, путешествуй в своём темпе.</div></section>`;
}
function landing() {
  return `<section class="hero"><div class="hero-art"></div><div class="hero-shade"></div>
    <div class="hero-copy"><div class="hero-eyebrow"><span></span> СКАЗКИ ЖДУТ СВОЮ ГЕРОИНЮ</div>
    <h1>Маленькая Злата.<br><em>Большое волшебство.</em></h1>
    <p>За каждой страницей — новый мир.<br>Подружись с принцессами, открой свою магию<br class="desktop-break"> и напиши собственную сказку.</p>
    <div class="hero-buttons"><button class="gold-button" data-world="${save.lastWorld}">${icon("play")} ${completedCount() ? "Продолжить приключение" : "Начать приключение"} ${icon("arrow")}</button>
    <button class="text-button" data-action="browse">Выбрать мир ${icon("chevron")}</button></div>
    <div class="hero-features"><span>${icon("book")} 14 любимых сказок</span><i></i><span>${icon("spark")} 14 видов магии</span><i></i><span>${icon("heart")} Одна храбрая Злата</span></div></div>
    <div class="hero-character-label"><span class="little-star">✧</span><span>Злата<small>Хранительница сказок</small></span></div>
    <div class="hero-page">ГЛАВА 01 <span>—</span> НАВСТРЕЧУ ОГНЯМ</div></section>
    <section class="progress-strip"><div class="progress-symbol">${icon("book")}</div><div class="progress-copy"><strong>${completedCount() === 14 ? "Твоя книга наполнена волшебством!" : "Великие истории начинаются с маленького шага"}</strong><span>${completedCount() ? "Ещё одна страница твоего удивительного путешествия." : "Открой первую сказку — и пусть приключение начнётся."}</span></div>
    <div class="progress-data"><span>Твоя история <strong>${completedCount()} <small>/ 14 миров</small></strong></span><div class="progress-track"><i style="width:${(completedCount() / 14) * 100}%"></i></div></div>
    <span class="star-count">${icon("spark")} ${totalStars()} <small>/ 42</small></span></section>${worldSection()}`;
}
function wardrobe() {
  return `<section class="secondary-page"><div class="eyebrow">В КАЖДОМ МИРЕ — НОВАЯ ТЫ</div><h1>Гардероб Златы</h1><p class="page-description">Два любимых пучка, смелое сердце и наряд для каждой сказки.<br>При входе в мир Злата переодевается и получает его способности.</p>
    <div class="costume-grid">${worlds.map((world, index) => `<button class="costume-card" data-world="${index}" style="--world-color:${world.color}"><div class="costume-glow"></div><img src="${costume(index)}" alt="Злата в наряде для мира ${world.princess}" loading="lazy"/><span class="costume-number">${String(index + 1).padStart(2, "0")}</span><h3>${world.princess}</h3><p>${world.attack.split(":")[0]}</p><span class="costume-cta">Отправиться в этот мир ${icon("arrow")}</span></button>`).join("")}</div></section>`;
}
function collection() {
  return `<section class="secondary-page"><div class="eyebrow">МАЛЕНЬКИЕ СОКРОВИЩА БОЛЬШОГО ПУТЕШЕСТВИЯ</div><h1>Мои сказочные находки</h1><p class="page-description">За каждую спасённую сказку — особенный подарок на память.<br>Собери 14 реликвий и стань настоящей Хранительницей сказок.</p>
    <div class="collection-summary">${icon("gem")} <strong>${completedCount()} / 14</strong> находок <span></span>${icon("spark")} <strong>${totalStars()} / 42</strong> звезды</div>
    <div class="collection-grid">${worlds.map((world, index) => `<button class="relic-card ${save.completed[world.id] ? "unlocked" : ""}" data-world="${index}" style="--world-color:${world.color}"><div class="relic-icon">${icon(world.icon)}</div><span>${world.princess}</span><h3>${world.reward}</h3>${save.completed[world.id] ? stars(save.completed[world.id]) : "<p>Пройди сказку, чтобы получить</p>"}</button>`).join("")}</div></section>`;
}
function renderHome() {
  cancelAnimationFrame(animation);
  game = null;
  renderer = null;
  keys.clear();
  paused = false;
  resultShown = false;
  audio.stop();
  root.innerHTML = `${header()}<main class="home-main">${tab === "worlds" ? landing() : tab === "wardrobe" ? wardrobe() : collection()}</main>
    <footer class="site-footer"><span class="footer-brand">${icon("spark")} Злата и книга сказок</span><span>Сделано для маленькой героини с большим сердцем</span><button data-action="about">О проекте ${icon("arrow")}</button></footer>
    <dialog id="modal" class="modal"></dialog>`;
}

function openDialog(content: string, className = "") {
  const dialog = document.querySelector<HTMLDialogElement>("#modal")!;
  if (!dialog.open)
    dialogReturnFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
  dialog.className = `modal ${className}`;
  dialog.innerHTML = `<button class="dialog-close icon-button" data-action="close" aria-label="Закрыть">${icon("close")}</button>${content}`;
  if (!dialog.open) dialog.showModal();
  dialog.oncancel = (event) => {
    event.preventDefault();
    closeDialog();
  };
  dialog.onclick = (event) => {
    if (event.target === dialog) {
      const bounds = dialog.getBoundingClientRect();
      if (
        event.clientX < bounds.left ||
        event.clientX > bounds.right ||
        event.clientY < bounds.top ||
        event.clientY > bounds.bottom
      )
        closeDialog();
    }
  };
}
function closeDialog() {
  if (game && game.state !== "playing") return;
  document.querySelector<HTMLDialogElement>("#modal")?.close();
  dialogReturnFocus?.focus();
  if (game) {
    paused = false;
    previousFrame = performance.now();
    audio.start();
  }
}
function openWorld(index: number) {
  const world = worlds[index];
  openDialog(
    `<div class="world-modal-art" style="background-image:url('${art(index)}')"><div class="eyebrow">ГЛАВА ${String(index + 1).padStart(2, "0")} · ${world.princess}</div><img src="${costume(index)}" alt="Сказочный наряд Златы" /></div>
    <div class="world-modal-body"><span class="eyebrow" style="color:${world.color}">${world.place}</span><h2>${world.title}</h2><p>${world.intro}</p>
    <div class="ability-grid"><div><span class="key">J</span><span><small>АТАКА</small><strong>${world.attack}</strong></span></div><div><span class="key">E</span><span><small>ОСОБАЯ МАГИЯ</small><strong>${world.magic}</strong></span></div></div>
    <div class="mission">${icon("book")}<div><strong>Твоя миссия</strong><p>${world.objective}</p></div></div>
    <button class="gold-button full-width" data-start="${index}">${icon("play")} Войти в сказку ${icon("arrow")}</button><p class="modal-controls">${index === 3 || index === 5 ? "WASD / стрелки — движение во все стороны" : "A / D — идти · Пробел — прыжок"} · Esc — пауза</p></div>`,
    "world-modal",
  );
}
function help() {
  if (game) pause(false);
  openDialog(`<div class="simple-dialog"><div class="eyebrow">НЕМНОГО МАГИИ — И ТЫ ГОТОВА</div><h2>Как играть</h2><p>Злата спасает сказки с помощью их собственной магии. В каждом мире своя цель — она всегда написана над игрой.</p>
    <div class="help-controls"><div><span class="key">A</span><span class="key">D</span><span>Идти влево и вправо</span></div><div><span class="key wide">Пробел</span><span>Прыгать (или W / ↑)</span></div><div><span class="key">J</span><span>Атаковать · у Мериды — удержать и отпустить</span></div><div><span class="key">E</span><span>Особая магия (или K)</span></div><div><span class="key wide">Esc</span><span>Пауза и выход в книгу миров</span></div></div>
    <p>У Ариэль и Жасмин: WASD / стрелки для плавания и полёта. На телефоне используй кнопки под игрой.</p>
    <label class="cozy-option"><input type="checkbox" id="cozy" ${save.cozy ? "checked" : ""}/> <span><strong>Уютное приключение</strong><small>7 сердечек вместо 5. Применяется при следующем входе в сказку.</small></span></label>
    <p class="muted">Предметы восстанавливают сердечко. При неудаче можно продолжить с последней находки. Прогресс сохраняется в этом браузере.</p>
    <button class="gold-button full-width" data-action="close">Всё понятно ${icon("check")}</button></div>`);
}
function start(index: number) {
  document.querySelector<HTMLDialogElement>("#modal")?.close();
  cancelAnimationFrame(animation);
  activeIndex = index;
  save.lastWorld = index;
  game = new Adventure(worlds[index], save.cozy);
  paused = false;
  resultShown = false;
  keys.clear();
  const world = worlds[index];
  root.innerHTML = `<div class="play-page"><header class="play-header"><button class="icon-button" data-action="leave" aria-label="В книгу миров">${icon("home")}</button><span class="play-header-line"></span><div><small>ГЛАВА ${String(index + 1).padStart(2, "0")} · ${world.princess}</small><h2>${world.title}</h2></div><div class="play-actions">${soundButton()}<button class="icon-button" data-action="help" aria-label="Управление">${icon("help")}</button><button class="icon-button" data-action="pause" aria-label="Пауза">${icon("pause")}</button></div></header>
    <main class="play-main"><div class="game-hud"><div class="health" id="health"></div><div class="objective-counter">${icon(world.icon)}<span>${world.target} <strong id="count">0 / 5</strong></span></div><span id="game-time">${icon("spark")} Сказка оживает</span></div>
    <div class="game-stage"><canvas id="game" tabindex="0" aria-label="Игра: Злата в мире ${world.princess}. WASD — движение, пробел — прыжок, J — атака, E — магия.">${world.objective}</canvas><div class="stage-corner">ЗЛАТА И КНИГА СКАЗОК</div></div>
    <div class="game-bottom"><div class="magic-status">${icon(world.icon)}<div><strong id="magic-label">Магия готова</strong><div class="magic-bar"><span id="magic-fill"></span></div></div><kbd>E</kbd></div><p>${world.objective}</p></div>
    <div class="touch-controls"><div class="direction-pad"><button data-key="KeyA" aria-label="Идти влево">←</button><div><button data-key="KeyW" aria-label="Вверх">↑</button><button data-key="KeyS" aria-label="Вниз">↓</button></div><button data-key="KeyD" aria-label="Идти вправо">→</button></div><div class="touch-actions"><button data-key="Space">Прыжок</button><button data-key="KeyJ">Атака <kbd>J</kbd></button><button class="magic-touch" data-key="KeyE">Магия <kbd>E</kbd></button></div></div>
    <div class="keyboard-guide"><span><kbd>A</kbd><kbd>D</kbd> движение</span><span><kbd>Пробел</kbd> прыжок</span><span><kbd>J</kbd> ${index === 7 ? "держи и отпусти — лук" : "атака"}</span><span><kbd>E</kbd> магия</span><span><kbd>Esc</kbd> пауза</span></div></main><div class="play-footer">${icon("heart")} Смелость бывает маленького роста.</div></div><dialog id="modal" class="modal"></dialog>`;
  persist();
  const canvas = document.querySelector<HTMLCanvasElement>("#game")!;
  renderer = new Renderer(canvas, index);
  canvas.focus();
  audio.start();
  previousFrame = performance.now();
  animation = requestAnimationFrame(frame);
}
function frame(now: number) {
  if (!game || !renderer) return;
  if (!paused) {
    game.step((now - previousFrame) / 1000, keys);
    for (const event of game.events.splice(0)) audio.play(event);
  }
  previousFrame = now;
  renderer.draw(game);
  const health = document.querySelector<HTMLElement>("#health")!;
  const healthLabel = `${game.player.hp} из ${game.maxHp} сердечек`;
  if (health.getAttribute("aria-label") !== healthLabel) {
    health.setAttribute("aria-label", healthLabel);
    health.innerHTML = Array.from({ length: game.maxHp }, (_, i) =>
      icon("heart", i < game!.player.hp ? "full-heart" : "empty-heart"),
    ).join("");
  }
  document.querySelector("#count")!.textContent = `${game.count} / 5`;
  document.querySelector("#magic-label")!.textContent =
    game.player.magic <= 0
      ? "Магия готова"
      : `Магия через ${Math.ceil(game.player.magic)} с`;
  (document.querySelector("#magic-fill") as HTMLElement).style.width =
    `${Math.max(0, 1 - game.player.magic / (game.world.id === "clock" ? 8 : game.world.id === "parry" ? 0.9 : 2.4)) * 100}%`;
  if (game.world.id === "clock")
    document.querySelector("#game-time")!.textContent =
      `${game.timeStop > 0 ? "Часы остановлены · " : "До полуночи · "}${Math.ceil(game.remaining)} с`;
  if (game.state !== "playing" && !resultShown) showResult();
  animation = requestAnimationFrame(frame);
}
function pause(show = true) {
  if (!game || game.state !== "playing") return;
  paused = true;
  keys.clear();
  game.previous.clear();
  audio.stop();
  if (show)
    openDialog(
      `<div class="simple-dialog pause-dialog"><div class="dialog-emblem">${icon("moon")}</div><div class="eyebrow">СКАЗКА ПОДОЖДЁТ</div><h2>Маленькая передышка</h2><p>Отдохни. Волшебство никуда не убежит.</p><button class="gold-button full-width" data-action="close">${icon("play")} Продолжить</button><button class="secondary-button full-width" data-action="exit">В книгу миров</button><p class="muted">Награды пройденных миров сохранены. Текущая сказка при выходе начнётся заново.</p></div>`,
    );
}
function showResult() {
  if (!game) return;
  resultShown = true;
  keys.clear();
  audio.stop();
  const world = game.world;
  if (game.state === "won") {
    save.completed[world.id] = Math.max(
      save.completed[world.id] ?? 0,
      game.stars,
    );
    save.lastWorld = Math.min(worlds.length - 1, activeIndex + 1);
    persist();
    openDialog(
      `<div class="simple-dialog result-dialog"><div class="reward-halo" style="--world-color:${world.color}">${icon(world.icon)}</div><div class="eyebrow">ЕЩЁ ОДНА СКАЗКА СПАСЕНА</div><h2>${completedCount() === 14 ? "Хранительница всех сказок!" : "Ты сотворила чудо!"}</h2>${stars(game.stars)}<p>${world.princess} благодарит тебя.<br>В твоей коллекции — <strong>«${world.reward}»</strong>.</p><button class="gold-button full-width" data-start="${(activeIndex + 1) % worlds.length}">Следующая сказка ${icon("arrow")}</button><button class="secondary-button full-width" data-action="exit">Вернуться в книгу миров</button></div>`,
    );
  } else {
    openDialog(
      `<div class="simple-dialog result-dialog"><div class="dialog-emblem">${icon("heart")}</div><div class="eyebrow">КАЖДАЯ ГЕРОИНЯ УЧИТСЯ</div><h2>Попробуем ещё раз?</h2><p>${game.remaining <= 0 ? "Полночь наступила чуть раньше. Часы снова дадут тебе 150 секунд." : "Даже самым храбрым иногда нужна передышка."}<br>Найденные в этой попытке чудеса останутся с тобой.</p><button class="gold-button full-width" data-action="retry">Продолжить с последней находки ${icon("arrow")}</button><button class="secondary-button full-width" data-action="exit">В книгу миров</button></div>`,
    );
  }
}

root.addEventListener("click", (event) => {
  const button =
    event.target instanceof Element
      ? event.target.closest<HTMLElement>("button")
      : null;
  if (!button) return;
  if (button.dataset.world !== undefined) {
    openWorld(Number(button.dataset.world));
    return;
  }
  if (button.dataset.start !== undefined) {
    start(Number(button.dataset.start));
    return;
  }
  if (button.dataset.tab) {
    tab = button.dataset.tab;
    renderHome();
    window.scrollTo(0, 0);
    return;
  }
  if (button.dataset.filter) {
    filter = button.dataset.filter;
    document.querySelector("#worlds")!.outerHTML = worldSection();
    document
      .querySelector<HTMLButtonElement>(`[data-filter="${filter}"]`)
      ?.focus();
    return;
  }
  switch (button.dataset.action) {
    case "home":
    case "exit":
      tab = "worlds";
      renderHome();
      window.scrollTo(0, 0);
      break;
    case "browse":
      document.querySelector("#worlds")?.scrollIntoView({ behavior: "smooth" });
      break;
    case "help":
      help();
      break;
    case "close":
      closeDialog();
      break;
    case "pause":
    case "leave":
      pause();
      break;
    case "sound":
      save.sound = !save.sound;
      audio.enabled = save.sound;
      persist();
      if (save.sound && game && !paused) audio.start();
      else audio.stop();
      document
        .querySelectorAll(".sound-button")
        .forEach((element) => (element.outerHTML = soundButton()));
      break;
    case "retry":
      game?.retry();
      resultShown = false;
      closeDialog();
      break;
    case "about":
      openDialog(
        `<div class="simple-dialog"><div class="eyebrow">ИСТОРИЯ, В КОТОРОЙ ТЫ — ГЕРОИНЯ</div><h2>Злата и книга сказок</h2><p>Персональное фанатское приключение: 13 миров официальных принцесс Disney и отдельная история Анны и Эльзы. Образ Златы и иллюстрации созданы специально для игры по фотографии.</p><p>Здесь 14 коротких глав с разными условиями победы. Чары развеивают теней без жестокости, а доброта часто сильнее меча.</p><p class="muted">Неофициальный проект, не связан с The Walt Disney Company. Имена и сказочные миры принадлежат их правообладателям. Музыка синтезируется в игре.</p><a class="source-link" href="https://princess.disney.com/" target="_blank" rel="noreferrer">Истории принцесс · официальный источник ↗</a><button class="gold-button full-width" data-action="close">Вернуться к сказкам</button></div>`,
      );
  }
});
root.addEventListener("change", (event) => {
  if (event.target instanceof HTMLInputElement && event.target.id === "cozy") {
    save.cozy = event.target.checked;
    persist();
  }
});
const gameCodes = [
  "KeyA",
  "KeyD",
  "KeyW",
  "KeyS",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Space",
  "KeyJ",
  "KeyE",
  "KeyK",
];
document.addEventListener("keydown", (event) => {
  if (!game) return;
  if (event.code === "Escape") {
    if (!document.querySelector<HTMLDialogElement>("#modal")?.open) {
      event.preventDefault();
      pause();
    }
    return;
  }
  if (paused || game.state !== "playing") return;
  if (gameCodes.includes(event.code)) {
    event.preventDefault();
    keys.add(event.code);
  }
});
document.addEventListener("keyup", (event) => keys.delete(event.code));
const touches = new Map<number, string>();
root.addEventListener("pointerdown", (event) => {
  const button =
    event.target instanceof Element
      ? event.target.closest<HTMLElement>("[data-key]")
      : null;
  if (!button?.dataset.key || paused) return;
  event.preventDefault();
  button.setPointerCapture(event.pointerId);
  touches.set(event.pointerId, button.dataset.key);
  keys.add(button.dataset.key);
  button.classList.add("pressed");
});
function releasePointer(event: PointerEvent) {
  const key = touches.get(event.pointerId);
  touches.delete(event.pointerId);
  if (key && !Array.from(touches.values()).includes(key)) keys.delete(key);
  if (key)
    root.querySelector(`[data-key="${key}"]`)?.classList.remove("pressed");
}
root.addEventListener("pointerup", releasePointer);
root.addEventListener("pointercancel", releasePointer);
window.addEventListener("blur", () => {
  keys.clear();
  touches.clear();
  if (game && !paused && game.state === "playing") pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    keys.clear();
    if (game && !paused && game.state === "playing") pause();
  }
});
renderHome();
