import { worlds } from "./worlds.ts";

export interface Save {
  completed: Record<string, number>;
  lastWorld: number;
  sound: boolean;
  cozy: boolean;
}
export const newSave = (): Save => ({
  completed: {},
  lastWorld: 0,
  sound: true,
  cozy: true,
});

export function parseSave(raw: string | null): Save {
  const result = newSave();
  if (!raw) return result;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return result;
    if (
      "completed" in value &&
      value.completed &&
      typeof value.completed === "object"
    ) {
      for (const [id, stars] of Object.entries(value.completed)) {
        if (
          worlds.some((world) => world.id === id) &&
          typeof stars === "number" &&
          Number.isInteger(stars) &&
          stars >= 1 &&
          stars <= 3
        )
          result.completed[id] = stars;
      }
    }
    if (
      "lastWorld" in value &&
      typeof value.lastWorld === "number" &&
      Number.isInteger(value.lastWorld) &&
      value.lastWorld >= 0 &&
      value.lastWorld < worlds.length
    )
      result.lastWorld = value.lastWorld;
    if ("sound" in value && typeof value.sound === "boolean")
      result.sound = value.sound;
    if ("cozy" in value && typeof value.cozy === "boolean")
      result.cozy = value.cozy;
  } catch {
    /* A damaged save starts a fresh adventure. */
  }
  return result;
}

const key = "zlata-storybook-v1";
export function loadSave(): Save {
  try {
    return parseSave(localStorage.getItem(key));
  } catch {
    return newSave();
  }
}
export function writeSave(save: Save): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
