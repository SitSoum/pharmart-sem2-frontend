// GET with a short-lived shared cache, for public data many components ask for at once
// (the category list is loaded by six components). Callers on the same page share one request,
// and the result is reused for `ttlMs` so a newly added category still shows up within minutes.
import api from "@/lib/axios";

const memory = new Map(); // url -> { at, data } or { promise }

export function cachedGet(url, { ttlMs = 5 * 60 * 1000 } = {}) {
  const hit = memory.get(url);
  if (hit?.promise) return hit.promise;
  if (hit && Date.now() - hit.at < ttlMs) return Promise.resolve(hit.data);

  const promise = api
    .get(url)
    .then((res) => {
      memory.set(url, { at: Date.now(), data: res.data });
      return res.data;
    })
    .catch((err) => {
      memory.delete(url);
      throw err;
    });
  memory.set(url, { promise });
  return promise;
}

// The list inside a response that may be `[...]` or `{ data: [...] }`.
export const listOf = (body) => {
  const result = body?.data ?? body ?? [];
  return Array.isArray(result) ? result : [];
};
