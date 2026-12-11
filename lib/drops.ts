// Drop manifests in storage. Server-only.
import type { Drop } from "@/lib/types";
import { loadJson, saveJson } from "@/lib/storage";

const ID = /^[a-z0-9]{6,32}$/; // ids reach storage keys from URLs, so validate here once

export const newDropId = () => crypto.randomUUID().replaceAll("-", "").slice(0, 10);

export const getDrop = (id: string) => (ID.test(id) ? loadJson<Drop>(`drops/${id}.json`) : Promise.resolve(null));
export const saveDrop = (drop: Drop) => saveJson(`drops/${drop.id}.json`, drop);

export const setLatestDrop = (id: string) => saveJson("drops/latest.json", { id });
export async function getLatestDrop() {
  const pointer = await loadJson<{ id: string }>("drops/latest.json");
  return pointer && getDrop(pointer.id);
}

/** Lookbook token `<dropId>.<random>`: the prefix finds the manifest in one read, the random part makes it unguessable. */
export const newToken = (dropId: string) => `${dropId}.${crypto.randomUUID().slice(0, 8)}`;

export async function getLookbook(token: string) {
  const drop = await getDrop(token.split(".")[0]);
  const shopperId = drop && Object.keys(drop.links).find((id) => drop.links[id] === token);
  return drop && shopperId ? { drop, shopperId } : null;
}
