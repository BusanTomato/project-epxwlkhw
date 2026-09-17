const paths: Record<string, string> = {
  spark:
    '<path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8Z"/>',
  book: '<path d="M12 5C8 2 4 3 2 4v15c4-2 7-1 10 1 3-2 6-3 10-1V4c-2-1-6-2-10 1Zm0 0v15"/>',
  dress: '<path d="m8 3 4 2 4-2 2 4-3 4 5 10H4l5-10-3-4 2-4Zm1 8h6"/>',
  gem: '<path d="m3 8 4-5h10l4 5-9 13L3 8Zm0 0h18M7 3l5 18 5-18"/>',
  sound:
    '<path d="M11 4 5 9H2v6h3l6 5V4Zm4 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M11 4 5 9H2v6h3l6 5V4Zm5 5 6 6m0-6-6 6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 8a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4m0 4h.01"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  play: '<path d="m8 4 13 8-13 8V4Z"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  heart:
    '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  wave: '<path d="M2 16c4 5 8-5 12 0s8 0 8 0M3 11c3 2 5-1 6-4 2-5 9-4 9 1-3-2-5 1-4 4"/>',
  snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4m12 14-1-4 4-1M3 14l4 1-1 4M18 5l-1 4 4 1"/>',
  shell:
    '<path d="M12 21C-4 12 2 4 7 7c-1-7 11-7 10 0 6-3 11 5-5 14Zm0 0V6m0 15L6 10m6 11 6-11"/>',
  rose: '<path d="M12 22V12m0 6c-6 0-7-5-7-5 5 0 7 3 7 5Zm0-2c6 0 7-5 7-5-5 0-7 3-7 5Z"/><path d="M12 3c6-4 12 5 4 9-2 1-6 1-8-1-7-5-1-11 4-8Z"/>',
  moon: '<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>',
  sword: '<path d="m14 3 7-1-1 7L9 20l-5-5L14 3Zm-9 9 7 7M2 22l5-5"/>',
  bow: '<path d="M4 3c20 1 20 17 0 18L4 3Zm0 9h18m-4-4 4 4-4 4"/>',
  leaf: '<path d="M21 3C2 0-2 17 8 20S23 12 21 3ZM3 22 17 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  bird: '<path d="M3 18c9 3 17-2 17-10l3-2h-4c-3-5-8 0-6 3C9 8 5 4 3 3c-2 5 3 11 6 11l-6 4Z"/>',
  flower:
    '<path d="M12 8c-8-12-13 3-5 4-13 6 1 15 5 5 5 11 18 0 5-5 9-1 3-16-5-4Z"/><circle cx="12" cy="12" r="2"/>',
  wind: '<path d="M2 8h12c5 0 5-7 1-7M2 12h17c5 0 5 7 1 7M2 16h8c5 0 5 7 1 7"/>',
  check: '<path d="m5 12 4 4L20 5"/>',
  pause: '<path d="M8 4v16M16 4v16"/>',
  home: '<path d="m2 10 10-8 10 8M5 8v13h14V8M9 21v-8h6v8"/>',
};
export function icon(name: string, className = "") {
  return `<svg class="icon ${className}" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? paths.spark}</svg>`;
}
