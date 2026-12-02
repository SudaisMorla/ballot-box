import { getStore } from "@netlify/blobs";

// Simple JSON key-value API backed by Netlify Blobs.
// GET    /api/kv?key=foo         -> { value: string|null }
// GET    /api/kv?prefix=ballot:  -> { items: [{ key, value }] }   (everything under a prefix)
// POST   /api/kv?key=foo         body: { value: string }  -> { ok: true }
// DELETE /api/kv?key=foo         -> { ok: true }

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

export default async (req) => {
  const url = new URL(req.url);
  const key = url.searchParams.get("key");
  const prefix = url.searchParams.get("prefix");
  const store = getStore("ballot-box");

  try {
    if (req.method === "GET" && prefix !== null) {
      const { blobs } = await store.list({ prefix });
      const items = [];
      // Read in small batches so a large election doesn't open hundreds of requests at once.
      for (let i = 0; i < blobs.length; i += 25) {
        const batch = blobs.slice(i, i + 25);
        const values = await Promise.all(batch.map((b) => store.get(b.key, { type: "text" })));
        batch.forEach((b, idx) => {
          if (values[idx] !== null && values[idx] !== undefined) {
            items.push({ key: b.key, value: values[idx] });
          }
        });
      }
      return json({ items });
    }

    if (!key) return json({ error: "Missing 'key' query parameter" }, 400);

    if (req.method === "GET") {
      const value = await store.get(key, { type: "text" });
      return json({ value: value ?? null });
    }

    if (req.method === "POST" || req.method === "PUT") {
      const body = await req.json();
      await store.set(key, String(body.value ?? ""));
      return json({ ok: true });
    }

    if (req.method === "DELETE") {
      await store.delete(key);
      return json({ ok: true });
    }

    return json({ error: "Method not allowed" }, 405);
  } catch (err) {
    return json({ error: err.message || "Storage error" }, 500);
  }
};

export const config = {
  path: "/api/kv",
};
