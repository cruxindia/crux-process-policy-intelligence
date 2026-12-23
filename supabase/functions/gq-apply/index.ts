// gq-apply — CRUX Policy Questions. Turns an answer into a live document change, or into a project proposal.
//   POST {k, action:"answer", qid}            after an answer is saved: "we do it differently" rewrites the linked documents,
//                                            "not done yet" drafts a project for management.
//   POST {k, action:"change", doc, request}  a requested change to one document, written in at once (undo keeps every version).
//   POST {k, action:"req_analyse"|"req_build"|"req_apply", id}  HR / Admin requests: analyse against every process, draft the
//                                            chosen materials, then apply them. req_analyse with fresh:true re-analyses from scratch.
// v10 (19-Dec-2026): split into core.ts (engine) + this handler. v11 (20-Dec-2026): department scope on every action (role + depts),
// AI work goes through the persistent queue (jobs.ts): saved first, processed fairly, resumed after outages; "work" = queue worker.
// v12 (20-Dec-2026): request attachments (files.ts). v13: owner-only orphan file cleanup (file_purge).
// v14: extra-department document access (xdepts); the person who raised a request can attach files to it; comment-made requests start from their document.
// The caller's personal link token (k) is checked against gq_people; the service key never leaves this function.
// deno-lint-ignore-file
import { CORS, db, json, planChange, writeVersion, rewrite, project, reqGet, reqSet, ACTIVE, runJob } from "./core.ts";
import { enqueue, work } from "./jobs.ts";
import { fileAction, purgeOrphans } from "./files.ts";

// one access rule for every action (mirrors gq_scope in the database): owner and management see every department; a department head only theirs
const ALL = ["board", "comms", "finance", "hr", "ops", "ba", "legal", "tech", "bd", "admin"];
const scopeOf = (me: any) => !me?.active ? [] : ["owner", "mgmt"].includes(me.role) ? ALL : me.role === "hod" ? (me.depts || []).filter((d: string) => ALL.includes(d)) : [];
const isMgmt = (me: any) => !!me?.active && ["owner", "mgmt"].includes(me.role);
const sha = async (t: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
async function deny(me: any, action: string, target: string, msg: string) {
  await db.from("gq_audit").insert({ who: me?.name || "(invalid link)", role: me?.role || null, action: "ai:" + action, target, ok: false, detail: { msg } });
  return json({ error: msg }, 403);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  let qid = "";
  try {
    const b = await req.json();
    const ak = req.headers.get("apikey") || "";
    if (b.action === "work") {   // queue worker: started every minute by the database scheduler, and right after each new submission
      const { data: w } = await db.from("gq_meta").select("v").eq("k", "secret_worker").maybeSingle();
      if (!w || String(b.wk || "") !== String(w.v)) return json({ error: "not allowed" }, 403);
      return json({ ok: true, processed: await work(ak) });
    }
    const k = String(b.k || "");
    const { data: me } = await db.from("gq_people").select("*").eq("token", k).maybeSingle();
    if (!me || k.length < 24 || !me.active) return json({ error: "This link is not valid any more. Please ask Shantanu for your current link." }, 403);
    const scope = scopeOf(me); const can = (d: string) => scope.includes(d);
    const canDoc = (d: any) => can(d.dept) || (d.xdepts || []).some(can);   // Legal also works on agreements, letters and forms filed elsewhere
    if (b.action === "file_put" || b.action === "file_get") return fileAction(b, me, can, isMgmt(me));   // request attachments
    if (b.action === "file_purge") {   // housekeeping: remove stored files that no request lists any more (owner only)
      if (me.role !== "owner") return deny(me, "file_purge", "", "Only the owner can clean up stored files.");
      return purgeOrphans(me);
    }
    if (String(b.action || "").startsWith("req_")) {
      if (!isMgmt(me)) return deny(me, String(b.action), String(b.id || ""), "Requests are processed by management. You can raise and track requests in the Requests tab.");
      const rid = Number(b.id); if (!rid) return json({ error: "No request" }, 400);
      const r = await reqGet(rid);
      if (r.restricted && !isMgmt(me)) return deny(me, String(b.action), String(rid), "This request is confidential.");
      if (b.action === "req_step") { EdgeRuntime.waitUntil(runJob(k, ak, rid, String(b.job), Number(b.step) || 0, me.name)); return json({ ok: true, started: true }); }
      const job = ({ req_analyse: "analyse", req_build: "build", req_apply: "apply" } as any)[b.action];
      if (!job) return json({ error: "unknown action" }, 400);
      const fresh = r.job_at && Date.now() - new Date(r.job_at).getTime() < 170000;
      if (ACTIVE.includes(r.status) && fresh) return json({ ok: true, busy: true });   // already running: never start twice
      if (job === "build" && !(r.selected || []).length) return json({ error: "Choose at least one option first." }, 400);
      if (job === "apply" && !["Ready to apply", "Applying"].includes(r.status)) return json({ error: "Nothing to apply." }, 400);
      // resume from the saved step when a previous run stopped part-way; "retry" redrafts only the items that failed
      let step = 0, jb = job;
      if (job === "analyse" && b.fresh) {   // Re-analyse: start again from the request text (answers, choices and drafts are cleared)
        if (["Done", "Applying"].includes(r.status)) return json({ error: "Already applied – log a follow-up request instead." }, 400);
        await reqSet(rid, { analysis: null, work: null, selected: null, qa: null, skip: [], outputs: null });
      } else if (job === "analyse" && r.status === "Analysing" && r.work?.docs) step = 1;
      if (job === "build" && r.outputs && (b.retry || r.status === "Building")) { step = 1; if (b.retry) jb = "build_retry"; }
      const status = { analyse: "Analysing", build: "Building", apply: "Applying" }[job as "analyse"];
      const now = new Date().toISOString();
      await reqSet(rid, { status, error: null, job_at: now, progress: { pct: step ? 30 : 2, to: step ? 95 : 30, label: "Starting…", step, eta_s: 10, at: now }, ...(job === "build" && !step ? { outputs: null, skip: [] } : {}) });
      EdgeRuntime.waitUntil(runJob(k, ak, rid, jb, step, me.name));
      return json({ ok: true, started: true });
    }
    if (b.action === "change") {
      const { data: d } = await db.from("gq_docs").select("id,dept,version,xdepts").eq("id", b.doc).maybeSingle();
      if (!d) return json({ error: "Document not found" }, 404);
      if (!canDoc(d)) return deny(me, "change", d.id, "This document is not in your department.");
      const ask = String(b.request || "").trim().slice(0, 3000);
      if (ask.length < 8) return json({ error: "Please describe the change." }, 400);
      // saved first, then drafted by the queue; the same request twice gives the same job (no duplicate drafts)
      const job = await enqueue(`change:${d.id}:v${d.version}:${me.token.slice(0, 8)}:${await sha(ask)}`, "change", d.id, d.dept, me.token, me.name, { ask });
      EdgeRuntime.waitUntil(work(ak, 50000));
      return json({ ok: true, queued: true, job: job.id, status: job.status, result: job.status === "done" ? job.result : undefined });
    }
    if (b.action === "change_apply") {
      const { data: pl } = await db.from("gq_change_plans").select("*").eq("id", String(b.plan || "")).maybeSingle();
      if (!pl) return json({ error: "This draft has expired – draft the change again." }, 404);
      const { data: d } = await db.from("gq_docs").select("id,dept,xdepts").eq("id", pl.doc).maybeSingle();
      if (!d || !canDoc(d)) return deny(me, "change_apply", pl.doc, "This document is not in your department.");
      const v = await writeVersion(pl.doc, pl.spec, pl.base, pl.summary || "Updated", me.name, "change", pl.dg, pl.ask || "");
      await db.from("gq_change_plans").delete().eq("id", pl.id);
      return json({ ok: true, doc: pl.doc, v, summary: pl.summary });
    }
    if (b.action === "answer") {
      qid = String(b.qid || "");
      const { data: q } = await db.from("gq_questions").select("id,dept").eq("id", qid).maybeSingle();
      const { data: a } = await db.from("gq_answers").select("qid,value,at").eq("qid", qid).maybeSingle();
      if (!q || !a) return json({ error: "Answer not found" }, 404);
      if (!can(q.dept)) return deny(me, "answer", qid, "This question is not in your department.");
      const s = a.value?.s;
      if (!["diff", "no", "partly"].includes(s)) return json({ ok: true });
      if (s === "diff" && String(a.value?.how || "").trim().length < 5) return json({ error: "Please say how it is done today." }, 400);
      // the saved answer is the input; one job per saved version of the answer (a second tap returns the same job)
      const job = await enqueue(`answer:${qid}:${new Date(a.at).toISOString()}`, "answer", qid, q.dept, me.token, me.name, { at: a.at, s });
      if (job.status !== "done") await db.from("gq_answers").update({ apply_state: "queued", apply_note: "Saved and added to the processing queue." }).eq("qid", qid).eq("at", a.at);
      EdgeRuntime.waitUntil(work(ak, 50000));
      return json({ ok: true, queued: true, job: job.id, status: job.status });
    }
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    const msg = (e as Error).message || "error";
    return json({ error: msg }, 500);
  }
});
