// Supporting documents on requests: stored in the private bucket gq-req-files; the same department rule as the request itself;
// downloads are 2-minute signed links, so a copied link stops working.
import { db, json } from "./core.ts";

const OK_TYPES = /^(application\/pdf|image\/(png|jpe?g|webp|heic)|application\/vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet|presentationml\.presentation)|application\/msword|application\/vnd\.ms-excel|text\/(csv|plain))$/;
const MAX = 8 * 1024 * 1024;

export async function fileAction(b: any, me: any, can: (d: string) => boolean, mgmt: boolean) {
  const id = Number(b.id);
  const { data: r } = await db.from("gq_requests").select("id,dept,restricted,files,by_token").eq("id", id).maybeSingle();
  if (!r || !(mgmt || (can(r.dept) && !r.restricted) || (r.by_token && r.by_token === me.token))) {
    await db.from("gq_audit").insert({ who: me.name, role: me.role, action: "ai:" + b.action, target: String(id), ok: false, detail: { msg: "request not in scope" } });
    return json({ error: "This request is not in your department." }, 403);
  }
  if (b.action === "file_put") {
    const name = String(b.name || "file").replace(/[^\w.\- ()]+/g, "_").slice(0, 120);
    const type = String(b.type || "");
    if (!OK_TYPES.test(type)) return json({ error: "Please attach a PDF, Word, Excel, PowerPoint, image, CSV or text file." }, 400);
    const bytes = Uint8Array.from(atob(String(b.data || "")), (c) => c.charCodeAt(0));
    if (!bytes.length) return json({ error: "The file is empty." }, 400);
    if (bytes.length > MAX) return json({ error: "Files can be up to 8 MB. For larger files, paste a Drive link in the request instead." }, 400);
    const files = r.files || [];
    if (files.length >= 15) return json({ error: "A request can hold up to 15 files." }, 400);
    const dup = files.find((f: any) => f.name === name && f.size === bytes.length);   // the same file twice is kept once
    if (dup) return json({ ok: true, files });
    const path = `req/${id}/${Date.now()}-${name}`;
    const { error } = await db.storage.from("gq-req-files").upload(path, bytes, { contentType: type, upsert: false });
    if (error) return json({ error: "Upload failed – please try again. (" + error.message + ")" }, 500);
    const next = [...files, { path, name, size: bytes.length, type, by: me.name, at: new Date().toISOString() }];
    await db.from("gq_requests").update({ files: next, updated_at: new Date().toISOString() }).eq("id", id);
    return json({ ok: true, files: next });
  }
  if (b.action === "file_get") {
    const f = (r.files || []).find((x: any) => x.path === String(b.path || ""));
    if (!f) return json({ error: "File not found." }, 404);
    const { data, error } = await db.storage.from("gq-req-files").createSignedUrl(f.path, 120, { download: f.name });
    if (error || !data) return json({ error: "Could not open the file." }, 500);
    return json({ ok: true, url: data.signedUrl });
  }
  return json({ error: "unknown action" }, 400);
}

// Owner housekeeping: files in the bucket that no request lists (e.g. a test upload or an interrupted save) are removed.
// Files younger than one hour are left alone so an upload in progress is never touched.
export async function purgeOrphans(me: any) {
  const { data: reqs } = await db.from("gq_requests").select("files");
  const keep = new Set<string>();
  for (const r of reqs || []) for (const f of r.files || []) keep.add(f.path);
  const { data: dirs, error } = await db.storage.from("gq-req-files").list("req", { limit: 1000 });
  if (error) return json({ error: "Could not list stored files: " + error.message }, 500);
  const old = Date.now() - 3600 * 1000, drop: string[] = [];
  let seen = 0;
  for (const d of dirs || []) {
    const { data: items } = await db.storage.from("gq-req-files").list("req/" + d.name, { limit: 1000 });
    for (const it of items || []) {
      seen++;
      const path = `req/${d.name}/${it.name}`;
      const at = Date.parse(it.created_at || "") || 0;
      if (!keep.has(path) && at && at < old) drop.push(path);
    }
  }
  if (drop.length) {
    const { error: e2 } = await db.storage.from("gq-req-files").remove(drop);
    if (e2) return json({ error: "Could not remove: " + e2.message }, 500);
  }
  await db.from("gq_audit").insert({ who: me.name, role: me.role, action: "files:purge", target: String(drop.length), ok: true, detail: { removed: drop, checked: seen } });
  return json({ ok: true, checked: seen, removed: drop });
}
