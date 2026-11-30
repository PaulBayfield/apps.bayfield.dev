// When an admin signed someone out of every device. Sessions are sealed cookies, with no database to
// delete them from: one opened before this time is refused. One small JSON file: {"<pk>": <ms>}.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DATA_DIR } from "./config.ts";
import { HttpError } from "./http.ts";

const FILE = join(DATA_DIR, "signouts.json");

function load(): Record<string, number> {
  let raw: string;
  try {
    raw = readFileSync(FILE, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw e;
  }
  // A damaged file must not quietly bring signed-out sessions back: the server refuses to start.
  return JSON.parse(raw) as Record<string, number>;
}

let times = load();

export const signedOutAt = (pk: number): number => times[pk] ?? 0;

export function signOutEverywhere(pk: number) {
  const next = { ...times, [pk]: Date.now() };
  try {
    mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(`${FILE}.tmp`, JSON.stringify(next));
    renameSync(`${FILE}.tmp`, FILE);
  } catch (e) {
    console.error("Couldn't save the sign-out:", e);
    throw new HttpError(503, "The sign-out couldn't be saved: check that DATA_DIR is writable");
  }
  times = next;
}
