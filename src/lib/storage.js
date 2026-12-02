const BASE = "/api/kv";

async function apiGet(key) {
  const res = await fetch(`${BASE}?key=${encodeURIComponent(key)}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Storage GET failed");
  const data = await res.json();
  return data.value;
}

async function apiSet(key, value) {
  const res = await fetch(`${BASE}?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ value }),
  });
  if (!res.ok) throw new Error("Storage SET failed");
}

async function apiDelete(key) {
  const res = await fetch(`${BASE}?key=${encodeURIComponent(key)}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Storage DELETE failed");
}

// Same shape as the old artifact window.storage helpers: (key, shared, fallback).
// "shared" is ignored here — every visitor to the deployed site reads/writes the
// same backend, since there's no per-user account system beyond the admin login.
export async function storageGet(key, _shared, fallback) {
  try {
    const raw = await apiGet(key);
    if (raw === null || raw === undefined) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

// Strict read: returns null when the key doesn't exist, but THROWS if the server
// can't be reached — so callers can tell "no record" apart from "couldn't check".
export async function storageRead(key) {
  const raw = await apiGet(key);
  return raw === null || raw === undefined ? null : JSON.parse(raw);
}

export async function storageSet(key, value, _shared) {
  try {
    await apiSet(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export async function storageDelete(key, _shared) {
  try {
    await apiDelete(key);
    return true;
  } catch {
    return false;
  }
}

// Everything stored under a key prefix, as [{ key, value }] (values parsed).
// Returns null if the server can't be reached.
export async function storageList(prefix) {
  try {
    const res = await fetch(`${BASE}?prefix=${encodeURIComponent(prefix)}`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    return (data.items || []).map((i) => {
      let value = null;
      try { value = JSON.parse(i.value); } catch { /* skip unreadable record */ }
      return { key: i.key, value };
    });
  } catch {
    return null;
  }
}
