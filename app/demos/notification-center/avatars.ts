// Generated avatars (DiceBear, bundled: no network, same face for the same seed).
// People get "adventurer" faces, apps get a "glass" gradient. Demo-only: the component just takes avatar.src.
import * as adventurer from "@dicebear/adventurer";
import { createAvatar } from "@dicebear/core";
import * as glass from "@dicebear/glass";

const cache = new Map<string, string>();

export function personAvatar(seed: string) {
  const key = `p:${seed}`;
  let uri = cache.get(key);
  if (!uri) {
    uri = createAvatar(adventurer, {
      seed,
      backgroundColor: ["b6e3f4", "c0aede", "d1d4f9", "ffd5dc", "ffdfbf"],
    }).toDataUri();
    cache.set(key, uri);
  }
  return { src: uri, alt: "" };
}

export function appAvatar(seed: string) {
  const key = `a:${seed}`;
  let uri = cache.get(key);
  if (!uri) {
    uri = createAvatar(glass, { seed }).toDataUri();
    cache.set(key, uri);
  }
  return { src: uri, alt: "" };
}
