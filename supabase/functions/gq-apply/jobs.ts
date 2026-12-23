// AI job queue worker. Every AI task is saved first (gq_jobs), then processed here:
// fair share + concurrency cap (gq_job_claim), checkpoints so a retry never repeats finished work,
// failures classified for back-off / circuit breaker (gq_job_fail), results saved against the original submission.
import { db, AiErr, rewrite, project, planChange, runJob, reqGet, reqSet } from "./core.ts";

const MAX_PAR = 2;

export async function enqueue(idem: string, kind: string, ref: string, dept: string | null, token: string, name: string, input: any) {
  const { data, error } = await db.rpc("gq_job_enqueue", { p_idem: idem, p_kind: kind, p_ref: ref, p_dept: dept, p_token: token, p_name: name, p_input: input });
  if (error) throw new Error("Could not save to the queue: " + error.message);
  return data;
}

export async function work(apikey: string, budgetMs = 55000) {
  const t0 = Date.now(); const running = new Set<Promise<void>>(); let n = 0;
  while (Date.now() - t0 < budgetMs) {
    const { data } = await db.rpc("gq_job_claim", { p_max: MAX_PAR });
    const j = Array.isArray(data) ? data[0] : null;
    if (!j) { if (!running.size) break; await Promise.race(running); continue; }
    n++;
    const p: Promise<void> = runOne(j, apikey).finally(() => { running.delete(p); });
    running.add(p);
    if (running.size >= MAX_PAR) await Promise.race(running);
  }
  await Promise.allSettled([...running]);
  return n;
}

const ckpt = (id: number, c: any) => db.rpc("gq_job_checkpoint", { p_id: id, p_checkpoint: c });

async function runOne(j: any, apikey: string) {
  try {
    const out = j.kind === "answer" ? await doAnswer(j) : j.kind === "change" ? await doChange(j) : await doRequest(j, apikey);
    await db.rpc("gq_job_done", { p_id: j.id, p_result: out.res, p_note: out.note });
  } catch (e) {
    const kind = e instanceof AiErr ? e.kind : /not found|another department|not in your department/i.test((e as Error).message) ? "fatal" : "busy";
    const { data: st } = await db.rpc("gq_job_fail", { p_id: j.id, p_kind: kind, p_detail: (e as Error).message, p_retry_s: e instanceof AiErr ? e.retryS : null });
    if (j.kind === "answer") await db.from("gq_answers").update({ apply_state: st === "failed" ? "failed" : "queued",
      apply_note: st === "failed" ? "Action required – this could not be written in automatically. Your answer is saved; Shantanu has been alerted." : "Saved – processing was interrupted and will resume automatically." })
      .eq("qid", j.ref).eq("at", j.input.at);
  }
}

// An answer that says "we do it differently" is written into up to three linked documents; "not done / partly" drafts a project.
async function doAnswer(j: any) {
  const { data: q } = await db.from("gq_questions").select("*").eq("id", j.ref).single();
  const { data: a } = await db.from("gq_answers").select("*").eq("qid", j.ref).maybeSingle();
  if (!q) throw new Error("Question not found");
  if (!a || new Date(a.at).getTime() !== new Date(j.input.at).getTime()) return { res: { superseded: true }, note: "Replaced by a newer answer." };
  await db.from("gq_answers").update({ apply_state: "processing", apply_note: "Processing." }).eq("qid", j.ref).eq("at", a.at);
  const s = a.value?.s;
  if (s === "diff") {
    const how = String(a.value?.how || "").trim();
    const done: Record<string, string> = { ...(j.checkpoint?.done || {}) }; const errs: string[] = [];
    for (const id of (q.docs || []).slice(0, 3)) {
      if (done[id]) continue;
      // written in an earlier attempt that stopped before its checkpoint: never write it twice
      const { data: prev } = await db.from("gq_doc_versions").select("version,reason").eq("doc", id).eq("source", "answer " + j.ref).gte("at", j.created_at).order("version", { ascending: false }).limit(1);
      if (prev?.length) { done[id] = `${id} (v${prev[0].version}): ${prev[0].reason}`; await ckpt(j.id, { done }); continue; }
      try {
        const rw = await rewrite(id, `Point: ${q.text}\nThe policy said: ${q.books_say || "-"}\nWhat ${a.dept} confirms is actually done: ${how}`, j.by_name, "answer " + j.ref);
        done[id] = `${id} (v${rw.v}): ${rw.summary}`;
        await ckpt(j.id, { done });
      } catch (e) { if (e instanceof AiErr) throw e; errs.push(`${id}: ${(e as Error).message}`); }
    }
    const list = Object.values(done);
    const note = list.join(" · ") || errs.join(" · ") || "No linked document";
    await db.from("gq_answers").update({ apply_state: "applied", apply_note: note }).eq("qid", j.ref).eq("at", a.at);
    return { res: { applied: list, errors: errs }, note: "Completed – written into " + (list.length || 0) + " document(s)." };
  }
  if (s === "no" || s === "partly") {
    let pid = j.checkpoint?.project;
    if (!pid) { pid = await project(q, a, j.by_name); await ckpt(j.id, { project: pid }); }
    await db.from("gq_answers").update({ apply_state: "project", apply_note: String(pid) }).eq("qid", j.ref).eq("at", a.at);
    return { res: { project: pid }, note: "Completed – project drafted for management." };
  }
  await db.from("gq_answers").update({ apply_state: null, apply_note: null }).eq("qid", j.ref).eq("at", a.at);
  return { res: {}, note: "Completed." };
}

// A change drafted from the Review screen: the draft (exact lines) is saved; the person reviews and applies it.
async function doChange(j: any) {
  if (j.checkpoint?.res) return { res: j.checkpoint.res, note: "Completed – draft ready to review." };
  const p = await planChange(j.ref, j.input.ask);
  let res: any;
  if (!p.diff.length) res = { doc: j.ref, none: true, summary: p.summary || "No change was needed.", refused: p.refused, ops: (p.ops || []).length };   // say when edits were drafted but could not be applied
  else {
    const { data: pl } = await db.from("gq_change_plans").insert({ doc: j.ref, base: p.base_version, spec: p.spec, dg: p.dg, summary: p.summary, ask: j.input.ask, by_name: j.by_name }).select("id").single();
    res = { doc: j.ref, plan: pl?.id, diff: p.diff, refused: p.refused, warn: p.warn, summary: p.summary };
  }
  await ckpt(j.id, { res });
  return { res, note: res.none ? (res.ops ? `Completed – no change made (${res.refused?.length || 0} drafted edit(s) could not be applied)` : "Completed – no change was needed.") : "Completed – draft ready to review." };
}

// A request step that stopped for lack of AI capacity resumes from its saved step.
async function doRequest(j: any, apikey: string) {
  const id = Number(j.ref); const r = await reqGet(id);
  if (r.status !== j.input.back || !r.error) return { res: { skipped: true }, note: "Already resumed." };
  const status = ({ analyse: "Analysing", build: "Building", build_retry: "Building" } as any)[j.input.job];
  const now = new Date().toISOString();
  await reqSet(id, { status, error: null, job_at: now, progress: { pct: 5, to: 95, label: "Resuming…", step: j.input.step, eta_s: 20, at: now } });
  await runJob(j.by_token, apikey, id, j.input.job, j.input.step, j.by_name, true);
  return { res: { resumed: true }, note: "Completed – resumed." };
}
