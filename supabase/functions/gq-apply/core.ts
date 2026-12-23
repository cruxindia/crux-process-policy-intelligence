// gq-apply — CRUX Policy Questions. Turns an answer into a live document change, or into a project proposal.
//   POST {k, action:"answer", qid}            after an answer is saved: "we do it differently" rewrites the linked documents,
//                                            "not done yet" drafts a project for management.
//   POST {k, action:"change", doc, request}  a requested change to one document, written in at once (undo keeps every version).
// v5 (17-Dec-2026): every change is a set of line edits (patch.ts) – the AI can no longer rewrite whole sections; request
//   changes are previewed line by line before Apply, Apply writes exactly the preview, and open questions are answered by the owner.
//   POST {k, action:"req_analyse"|"req_build"|"req_apply", id}  HR / Admin requests: analyse against every process, draft the
//                                            chosen materials, then apply them (documents, new documents, answers, project).
// The caller's personal link token (k) is checked against gq_people; the service key never leaves this function.
// deno-lint-ignore-file
import { CORS, db, KEY, SELF, chain } from "./config.ts";
export { CORS, db, KEY, SELF, chain };
import { render, applyOps, renderMap, applyMapOps, syncDecisionTable, MAP_RULES } from "./patch.ts";

export const COMPANY = `CRUX Risk Management Pvt Ltd (India; about 160 staff) does risk management for banks, housing finance companies and NBFCs: field investigation (FI), RCU / FCU verification, credit, document and title verification and due diligence. It works through company-owned Crux Branches (COCO) and partner Business Associates. It does NOT do loan recovery; "collections" at Crux means collecting its own invoices from clients. Indian law applies (Companies Act 2013, the four Labour Codes, OSH Code, DPDP Act 2023, RBI outsourcing directions for its bank clients).`;

export const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

export const MAIN = ["gemini-3.5-flash", "gemini-flash-latest", "gemini-3-flash-preview", "gemini-flash-lite-latest"];
export const FAST = ["gemini-flash-lite-latest", "gemini-3.5-flash", "gemini-flash-latest"];
// One call, many models: a busy model (503/429) is skipped at once instead of waited on; thinking is kept low for speed.
// AI errors carry a kind so the queue can decide: quota (wait for the daily reset), busy (back off), paused (circuit open), invalid (bad output)
export class AiErr extends Error { kind: string; retryS: number | null; constructor(kind: string, msg: string, retryS: number | null = null) { super(msg); this.kind = kind; this.retryS = retryS; } }
async function aiState(): Promise<any> { const { data } = await db.from("gq_meta").select("v").eq("k", "secret_ai_state").maybeSingle(); return data?.v || {}; }
// One call, many models: a busy model (503/429) is skipped at once instead of waited on; thinking is kept low for speed.
// Every outcome is noted in the circuit breaker; while it is open no call is made at all.
export async function gemini(prompt: string, models: string[] = MAIN, budget = 115000): Promise<any> {
  const st = await aiState();
  if (st.open_until && new Date(st.open_until).getTime() > Date.now()) throw new AiErr("paused", "The writing service is busy right now (paused until capacity returns). Your work is saved and will resume automatically.");
  const errs: string[] = []; const t0 = Date.now(); let retryS: number | null = null; let bad = 0;
  for (let round = 0; round < 2; round++) {
    for (const m of models) {
      const left = budget - (Date.now() - t0); if (left < 8000) break;
      for (const think of [true, false]) {
        try {
          const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), Math.min(70000, left));
          const gc: any = { responseMimeType: "application/json", temperature: 0.2 }; if (think) gc.thinkingConfig = { thinkingLevel: "low" };
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
            method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
            body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: gc }) });
          clearTimeout(t);
          if (r.status === 400 && think) { errs.push(`${m} 400`); continue; }
          if (!r.ok) {
            if (r.status === 429) { const tx = await r.text().catch(() => ""); const d = tx.match(/"retryDelay"\s*:\s*"(\d+)(?:\.\d+)?s"/); if (d) retryS = Math.max(retryS || 0, +d[1]); }
            errs.push(`${m} ${r.status}`); break;
          }
          const j = await r.json();
          const txt = j?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "";
          let out: any;
          try { out = JSON.parse(txt.replace(/^```json\s*|```$/g, "")); } catch { bad++; errs.push(`${m}: invalid output`); break; }
          await db.rpc("gq_ai_note", { p_ok: true });
          return out;
        } catch (e) { errs.push(`${m}: ${(e as Error).name === "AbortError" ? "timeout" : (e as Error).message}`); break; }
      }
    }
    if (round === 0) await new Promise((z) => setTimeout(z, 2000));
  }
  const quota = errs.some((e) => / 429/.test(e)) && errs.every((e) => / 429/.test(e) || / 400/.test(e));
  const kind = quota ? "quota" : bad && bad === errs.length ? "invalid" : "busy";
  await db.rpc("gq_ai_note", { p_ok: false, p_kind: kind, p_detail: errs.slice(-6).join("; "), p_retry_s: retryS });
  if (quota) throw new AiErr("quota", "The AI's daily limit is used up (it resets at about 13:30 IST). Nothing is lost – it will resume automatically after that.", retryS);
  throw new AiErr(kind, "The writing service is busy right now (" + errs.slice(-4).join("; ") + "). Your answer is saved; it will be written in automatically.", retryS);
}
export const BLOCKS = `Blocks are JSON objects of exactly one kind: {"p":"paragraph"}, {"b":["bullet",...]}, {"n":["numbered step",...]}, {"h2":"sub-heading"}, {"note":"short note"}, {"t":{"cols":[...],"rows":[[...],...]}} (tables; a RACI table also has "raci":true — keep exactly one A per row). Keep any {"fig":1,...} block exactly as it is.`;
export const RULES = `Rules: write plain, formal policy English; keep every marker of the form ⟦p:name|value⟧ exactly as it is; name roles, never people; do not invent numbers, laws or facts; if the described practice would break Indian law, keep the lawful requirement, describe the practice as far as the law allows, and add a {"note"} explaining the gap; change only what the practice requires.`;

// ---- Surgical document changes (v5): the AI returns line-level edits only; see patch.ts ----
export const EDIT_RULES = `Edit rules (strict):
- Make the SMALLEST set of edits the change needs. Every line you do not list stays word-for-word, so never re-send, reword, reorder or tidy lines the change does not touch.
- Never remove a control, check, approval, maker/checker step, record or legal requirement unless the change explicitly removes it. When a date or step moves, move it; keep the surrounding steps.
- When you change a date, deadline or owner, also fix every other line of THIS document that would otherwise contradict it (for example the controls table, the decision table, the checklist).
- Earlier changes already written into this document by other requests stand, unless the change below explicitly replaces them.
- Keep every marker of the form ⟦p:name|value⟧ exactly as it is (it is a company setting); write new text beside it instead.
- If the described practice would break Indian law, describe the practice, keep the legal requirement, and add one {"note"} saying what the law requires and that the gap needs a management or legal decision. Do not invent numbers, dates, laws or names; name roles, never people.
Operations (reply with these only):
{"op":"replace","at":"<address>","text":"<the whole new line>"}  (a table row is its cells separated by " | ", same number of cells)
{"op":"insert_after","at":"<address>","text":"<new line>"}  (after a step/bullet/row inserts a sibling; use the address ending .i-1 or .r-1 to insert at the top of a list or table; after a paragraph inserts a paragraph, add "kind":"note" for a note)
{"op":"delete","at":"<address>"}`;

export async function docHistory(docId: string) {
  const { data } = await db.from("gq_doc_versions").select("version,reason,source,by_name,at").eq("doc", docId).gt("version", 1).order("version");
  return (data || []).map((v: any) => `v1.${v.version - 1} (${v.source || ""}, ${String(v.at).slice(0, 10)}): ${v.reason}`).join("\n");
}
/** Plan a change without writing it: the line edits, the diff and the new text. */
export async function planChange(docId: string, instruction: string, context = ""): Promise<any> {
  const { data: d, error } = await db.from("gq_docs").select("*").eq("id", docId).single();
  if (error || !d) throw new Error("Document not found: " + docId);
  const hist = await docHistory(docId);
  const map = renderMap(d.dg);
  const out = await gemini(`${COMPANY}\n\nYou maintain the company's controlled document ${docId} "${d.title}". Revise it for the change below. Work the change into the document where it belongs – the rules, the process steps, the roles, controls and records, and the process map – as a properly revised document would read. Do not just add a note or an extra paragraph at the end; a note is only for a legal gap.\n\nTHE CHANGE:\n${instruction}\n${context ? "\nCONTEXT:\n" + context + "\n" : ""}${hist ? "\nEARLIER CHANGES ALREADY IN THIS DOCUMENT (they stand unless the change replaces them):\n" + hist + "\n" : ""}\nTHE DOCUMENT – every line has its address in [ ]:\n${render(d.spec)}\n${map ? "\n" + map + "\n" : ""}\n${EDIT_RULES}\n${map ? MAP_RULES + "\n" : ""}\nReply with JSON only: {"ops":[...],"summary":"<one sentence: exactly what changed, including the map if it changed>"}. If nothing in this document needs to change, reply {"ops":[],"summary":"No change needed: <why>"}.`);
  const ops = Array.isArray(out?.ops) ? out.ops : [];
  const isMap = (o: any) => /^m\./.test(String(o?.at || "")) || ["add_step", "link"].includes(String(o?.op || ""));
  const r = applyOps(d.spec, ops.filter((o: any) => !isMap(o)));
  let dg = null, mdiff: any[] = [], mref: string[] = [];
  if (d.dg && ops.some(isMap)) { const m = applyMapOps(d.dg, ops.filter(isMap)); if (m.diff.length) { dg = m.dg; syncDecisionTable(r.spec, dg); } mdiff = m.diff; mref = m.refused; }
  const big = r.changed > 8 && r.changed > r.total * 0.35;
  const tops = ops.filter((o: any) => !isMap(o));
  const textOnlyNote = r.diff.length > 0 && tops.length > 0 && tops.every((o: any) => o.op === "insert_after" && o.kind === "note");
  return { doc: docId, title: d.title, base_version: d.version, ops, diff: [...r.diff, ...mdiff], refused: [...r.refused, ...mref], summary: String(out?.summary || "").slice(0, 400), spec: r.spec, dg, ask: instruction,
    warn: [big ? `Large change: ${r.changed} of ${r.total} lines. Check it carefully before applying.` : "", textOnlyNote ? "Only a note was added – the document text itself was not revised. Redraft if the practice changed." : "", d.dg && !dg && r.diff.length ? "The process map was not changed – check it still matches." : ""].filter(Boolean).join(" ") };
}
export async function writeVersion(docId: string, spec: any, base: number | null, summary: string, who: string, source: string, dg: any = null, ask = "") {
  const { data: d } = await db.from("gq_docs").select("version,spec,dg").eq("id", docId).single();
  if (!d) throw new Error("Document not found: " + docId);
  if (base !== null && d.version !== base) throw new Error(`${docId} was changed by someone else after this was drafted – redraft it`);
  const { count } = await db.from("gq_doc_versions").select("id", { count: "exact", head: true }).eq("doc", docId);
  if (!count) await db.from("gq_doc_versions").insert({ doc: docId, version: d.version, spec: d.spec, dg: d.dg, reason: "Text as issued (Version 1.0)", by_name: "Book pipeline", source: "base" });
  const v = d.version + 1;
  await db.from("gq_doc_versions").insert({ doc: docId, version: v, spec, dg: dg || d.dg, ask: ask ? ask.slice(0, 4000) : null, reason: summary.slice(0, 400), by_name: who, source });
  await db.from("gq_docs").update({ spec, version: v, updated_at: new Date().toISOString(), updated_by: who, changed_live: true, ...(dg ? { dg, dg_live: true } : {}) }).eq("id", docId);
  return v;
}
/** Plan and write at once (used by "Change this document" and by department answers). */
export async function rewrite(docId: string, instruction: string, who: string, source: string): Promise<{ v: number; summary: string; diff: any[] }> {
  const p = await planChange(docId, instruction);
  if (!p.diff.length) throw new Error(p.summary || ("No change was needed in " + docId + "."));
  const v = await writeVersion(docId, p.spec, p.base_version, p.summary || "Updated to match current practice", who, source, p.dg, instruction);
  return { v, summary: p.summary, diff: p.diff };
}


export async function project(q: any, a: any, who: string) {
  const d = q.docs?.[0] ? (await db.from("gq_docs").select("id,title").eq("id", q.docs[0]).single()).data : null;
  const p = await gemini(`${COMPANY}\n\nA department has confirmed that this is NOT yet done (or only partly done):\nPOINT: ${q.text}\nWHAT THE POLICY REQUIRES: ${q.books_say || "-"}\nDOCUMENT: ${d ? d.id + " " + d.title : "-"}\nTHEIR NOTE: ${a.value?.how || a.value?.note || "-"}\n\nDraft a short, practical project for management to put it in place, using standard practice for a company of this size in India. Do not invent company facts or names; give estimates as ranges and say they are estimates.\nReply with JSON only: {"title":"","problem":"","objective":"","steps":[{"step":"","owner":"<role>","weeks":"1-2"}],"deliverables":[""],"owner":"<accountable role>","duration_weeks":0,"effort_and_cost":"","kpis":[""],"risks":[""],"decision_needed":""}`);
  const { data } = await db.from("gq_projects").insert({ qid: q.id, doc: d?.id || null, title: String(p.title || q.text).slice(0, 200), body: p, by_name: who }).select("id").single();
  return data?.id;
}


/* ===================== Requests (HR & Admin) – v5 =====================
   Analyse → you decide (options, comments, answers to open questions) → materials are drafted, and every document change is
   drafted as line edits you can see (before / after) and untick → Apply writes exactly what you saw. No AI at apply time. */
export const REQ_RULES = `House rules: partner branches are "Business Associates" (never the word franchise); own branches are "Crux Branches". Name roles, never people. Nothing you write is approved: circulars and emails are drafts for issue by the authorised role under the Delegation of Authority (GOV-002); new documents are "Version 1.0 – issued for adoption". Employee letters and acceptances name the courts at Thane and/or Mumbai as the only jurisdiction. Respect statutory routes: sexual-harassment complaints go only to the Internal Committee under the POSH Act 2013 and stay confidential; grievances follow the Grievance Redressal Committee under the Industrial Relations Code; protected disclosures follow the whistle-blower policy; personal data follows the DPDP Act 2023. Do not invent facts, numbers, names or dates; if something must be decided by management, say so as a decision needed. Never put a document ID in a new document's title (IDs are given automatically). Prefer changing the existing documents over creating new ones; propose a new document only when no existing document can carry the rule.`;
export const reqOK = (me: any) => me.is_admin || ["all", "hr", "admin"].includes(me.dept);
export async function reqGet(id: number) { const { data } = await db.from("gq_requests").select("*").eq("id", id).single(); if (!data) throw new Error("Request not found"); return data; }
export async function reqSet(id: number, patch: any) { await db.from("gq_requests").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id); }
export function docText(d: any, max = 6000) {
  const secs = (d.spec?.sections || []).filter((s: any) => !/^version history|^process map/i.test(s.h || ""))
    .map((s: any) => ({ h: s.h, blocks: (s.blocks || []).filter((b: any) => !b.fig) }));
  return JSON.stringify(secs).slice(0, max);
}
export async function openQuestions(docIds: string[], depts: string[]) {
  const { data: qs } = await db.from("gq_questions").select("id,dept,text,books_say,type,docs").eq("active", true);
  const { data: an } = await db.from("gq_answers").select("qid");
  const done = new Set((an || []).map((a: any) => a.qid));
  return (qs || []).filter((q: any) => !done.has(q.id) && q.type === "practice" && ((q.docs || []).some((x: string) => docIds.includes(x)) || depts.includes(q.dept)))
    .slice(0, 60).map((q: any) => ({ qid: q.id, dept: q.dept, point: q.text, docs: q.docs }));
}
export const STOP = new Set("the and for with that this from will have been are was were shall must each all any not but into their they them then than when what which who whom also only other such per our its it's on of to in by be is at as or an a".split(" "));
export const words = (t: string) => [...new Set(String(t || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 3 && !STOP.has(w)))];
export const touchedDocs = (x: any) => [...(x.analysis?.docs || []), ...((x.applied?.docs || []).map((d: any) => d.id)), ...((x.outputs?.doc_changes || []).map((c: any) => c.doc))];
/** Earlier requests that touched the same documents or the same subject – so a new request builds on them instead of undoing them. */
export async function relatedReqs(r: any, ids: string[]) {
  const { data } = await db.from("gq_requests").select("id,ref,title,details,comment,status,at,analysis,applied,outputs").neq("id", r.id).not("status", "in", "(New,Closed)").order("at", { ascending: false }).limit(40);
  const mine = words(r.title + " " + r.details);
  return (data || []).filter((x: any) => touchedDocs(x).some((d) => ids.includes(d)) || words(x.title + " " + x.details).filter((w) => mine.includes(w)).length >= 6)
    .slice(0, 6).map((x: any) => ({ ref: x.ref, title: x.title, status: x.status, at: String(x.at).slice(0, 10), details: String(x.details || "").slice(0, 700), comment: x.comment || "", docs: [...new Set(touchedDocs(x))] }));
}
export const relText = (rel: any[]) => rel.map((x) => `${x.ref} (${x.status}, ${x.at}) "${x.title}": ${x.details}${x.comment ? `\n   Owner's comment: ${x.comment}` : ""}${x.docs.length ? `\n   Documents: ${x.docs.join(", ")}` : ""}`).join("\n");
export const ANS_WORD: any = { yes: "Yes, this is what we do", diff: "We do it differently", partly: "Partly in place", no: "Not done yet" };
export const qaText = (r: any) => Object.entries(r.qa || {}).filter(([, v]: any) => v && ANS_WORD[v.s]).map(([q, v]: any) => `${q} – ${v.point || ""}: ${ANS_WORD[v.s]}${v.how ? " – " + v.how : ""}`).join("\n");

declare const EdgeRuntime: any;
export const ACTIVE = ["Analysing", "Building", "Applying"];
export async function prog(id: number, pct: number, to: number, label: string, step: number, eta: number) {
  const now = new Date().toISOString();
  await reqSet(id, { progress: { pct, to, label, step, eta_s: eta, at: now }, job_at: now });
}
// Each step runs in its own short invocation (well inside the time limit) and hands over to the next one.

export async function analyseStep(id: number, step: number) {
  const r = await reqGet(id);
  const ask = `${r.kind}: ${r.title}\n${r.details}${r.raised_by ? "\nRaised by: " + r.raised_by : ""}`;
  if (step === 0) {
    await prog(id, 5, 30, "Finding the policies that govern this", 0, 8);
    const { data: cat } = await db.from("gq_docs").select("id,title,dept,summary").order("ord");
    const all = cat || []; const has = (x: string) => all.some((d: any) => d.id === x);
    const catTxt = all.map((d: any) => `${d.id} | ${d.title} | ${d.dept}`).join("\n");
    let ids: string[] = [];
    try {
      const pick = await gemini(`${COMPANY}\n\nThe ${r.dept === "admin" ? "Administration" : r.dept === "hr" ? "HR" : "Governance"} office received this:\n${ask}\n\nBelow is the full catalogue of the company's controlled documents (ID | title | department). Pick the documents that govern this matter today (up to 8, most relevant first), including every document that states a date, step or owner this would change.\n\n${catTxt}\n\nReply with JSON only: {"docs":["ID"]}`, FAST, 60000);
      ids = (Array.isArray(pick?.docs) ? pick.docs : []).map(String).filter(has);
    } catch (_) { /* fall back below */ }
    if (ids.length < 3) {   // never analyse blind: rank by the words of the request
      const w = words(ask);
      const scored = all.map((d: any) => { const t = String(d.title).toLowerCase(), s = String(d.summary || "").toLowerCase(); return [d.id, w.reduce((n, x) => n + (t.includes(x) ? 3 : 0) + (s.includes(x) ? 1 : 0), 0)] as [string, number]; })
        .filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).map(([x]) => x);
      ids = [...new Set([...ids, ...scored])].slice(0, 8);
    }
    if (r.src === "comment" && r.src_ref) {   // raised from comments: the commented document first, then the documents linked to it (the chain)
      let base = [String(r.src_ref)];
      if (!has(base[0])) { const { data: ins } = await db.from("gq_instruments").select("data").eq("id", base[0]).maybeSingle(); base = ((ins?.data?.source) || []).map(String).filter(has); }
      const { data: lk } = base.length ? await db.from("gq_docs").select("id,refs").in("id", base) : { data: [] };
      const out = (lk || []).flatMap((d: any) => (d.refs?.xref || []).map(String)).filter(has);
      const { data: cit } = base.length ? await db.from("gq_docs").select("id").contains("refs", { xref: [base[0]] }).limit(6) : { data: [] };
      ids = [...new Set([...base, ...ids.slice(0, 5), ...out.slice(0, 3), ...(cit || []).map((x: any) => x.id).slice(0, 3)])];
    }
    const rel = await relatedReqs(r, ids);   // documents earlier requests on the same subject changed must be read too
    ids = [...new Set([...ids.slice(0, 8), ...rel.flatMap((x) => x.docs).filter(has)])].slice(0, 12);
    if (!ids.length) throw new Error("Could not find the documents that govern this. Add a few more words to the request and analyse again.");
    await reqSet(id, { work: { docs: ids } });
    return 1;
  }
  const ids: string[] = r.work?.docs || [];
  await prog(id, 30, 95, `Reading ${ids.length} policies and writing the analysis`, 1, 35);
  const { data: full } = ids.length ? await db.from("gq_docs").select("id,title,dept,spec").in("id", ids) : { data: [] as any[] };
  const texts = (full || []).map((d: any) => `### ${d.id} ${d.title}\n${docText(d, ids.length > 8 ? 3500 : 5000)}`).join("\n\n");
  const oq = await openQuestions(ids, [r.dept]);
  const rel = await relatedReqs(r, ids);
  const a = await gemini(`${COMPANY}\n\nYou are the company's process and policy office. Analyse this ${r.kind.toLowerCase()} against what the company's documents say today, and propose what is needed.\n\nRECEIVED:\n${ask}\n\n${rel.length ? `EARLIER REQUESTS ON THE SAME SUBJECT OR DOCUMENTS (their changes are already in the documents below; this request builds on them and replaces them only where it says something different):\n${relText(rel)}\n\n` : ""}CURRENT DOCUMENTS (JSON sections):\n${texts}\n\nOPEN QUESTIONS NOT YET ANSWERED BY DEPARTMENTS (qid, point):\n${JSON.stringify(oq)}\n\n${REQ_RULES}\n\nOption types you may propose: "process_change" (amend existing documents), "new_process" (a new controlled document: policy, SOP or form), "circular" (an office circular to staff), "email" (a simple email notification), "project" (a piece of work for management to approve), "no_change" (current rules already cover it: explain and reply). Propose 2 to 5 options, from lightest to fullest; mark the ones you recommend. In each option list every document it would change (only IDs from the documents above).\nReply with JSON only: {"summary":"<2 sentences>","category":"","urgency":"Low|Medium|High","statutory":["<law or statutory route that applies, if any>"],"related":[{"ref":"R-0000","relation":"builds on|replaces part of|conflicts with|repeats","note":"<1 sentence>"}],"current_position":[{"doc":"ID","says":"<what it says today, 1 sentence>"}],"gaps":["<what is missing, unclear or contradicted>"],"options":[{"id":"o1","type":"","title":"","what":"<what exactly would be done>","why":"","effort":"Low|Medium|High","recommended":true,"docs":["ID"]}],"recommendation":"<1-2 sentences>","open_questions":[{"qid":"","how":"<how this matter would answer it>"}]}`);
  const okId = (x: string) => ids.includes(x);
  a.docs = ids; a.doc_titles = Object.fromEntries((full || []).map((d: any) => [d.id, d.title]));
  a.options = (Array.isArray(a.options) ? a.options : []).map((o: any) => ({ ...o, docs: (o.docs || []).map(String).filter(okId), title: String(o.title || "").replace(/\b(SOP-)?[A-Z]{2,5}-\d{2,3}\b\s*/g, (m: string) => o.type === "new_process" ? "" : m).trim() }));
  a.current_position = (a.current_position || []).filter((c: any) => okId(c.doc));
  a.related = (Array.isArray(a.related) ? a.related : []).filter((x: any) => rel.some((y) => y.ref === x.ref));
  a.open_questions = (Array.isArray(a.open_questions) ? a.open_questions : []).filter((x: any) => oq.some((q: any) => q.qid === x.qid))
    .map((x: any) => ({ ...x, point: oq.find((q: any) => q.qid === x.qid)?.point }));
  const sel = (a.options || []).filter((o: any) => o.recommended).map((o: any) => o.id);
  await reqSet(id, { status: "Ready to decide", analysis: a, selected: sel, progress: null, job_at: null, work: null });
  return -1;
}

// ---- Build: step 0 drafts the materials; steps 1..n draft each document change as line edits (preview) ----
export const buildItems = (o: any): [string, any][] => [...(o.doc_changes || []).map((x: any) => ["chg", x]), ...(o.new_docs || []).map((x: any) => ["new", x])] as any;
export async function buildMaterials(id: number) {
  const r = await reqGet(id);
  const a = r.analysis || {}; const sel = new Set((r.selected || []) as string[]);
  const opts = (a.options || []).filter((o: any) => sel.has(o.id));
  if (!opts.length) throw new Error("Choose at least one option first.");
  await prog(id, 3, 25, "Drafting the circular, emails and the list of document changes", 0, 30);
  const ids = [...new Set(opts.flatMap((o: any) => o.docs || []).concat(a.docs || []))].slice(0, 12) as string[];
  const { data: full } = ids.length ? await db.from("gq_docs").select("id,title,dept,spec").in("id", ids) : { data: [] as any[] };
  const texts = (full || []).map((d: any) => `### ${d.id} ${d.title}\n${docText(d, ids.length > 8 ? 3000 : 4500)}`).join("\n\n");
  const rel = await relatedReqs(r, ids);
  const { data: pre } = await db.from("gq_docs").select("id");
  const prefixes = [...new Set((pre || []).map((d: any) => d.id.split("-")[0]))].join(", ");
  const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const qa = qaText(r);
  const m = await gemini(`${COMPANY}\n\nRECEIVED (${r.kind}): ${r.title}\n${r.details}\n\nANALYSIS: ${a.summary || ""}\nGAPS: ${JSON.stringify(a.gaps || [])}\n\nTHE OWNER CHOSE THESE OPTIONS:\n${JSON.stringify(opts)}\nTHE OWNER'S COMMENTS (follow them): ${r.comment || "-"}\n${qa ? `THE OWNER'S ANSWERS TO OPEN QUESTIONS (facts – follow them):\n${qa}\n` : ""}\n${rel.length ? `EARLIER REQUESTS ON THE SAME SUBJECT (already written into the documents; keep what they settled unless this request says otherwise):\n${relText(rel)}\n\n` : ""}CURRENT DOCUMENTS:\n${texts}\n\n${REQ_RULES}\nToday is ${today}.\n\nCreate every material the chosen options need, ready to use:\n- circulars: office circulars to staff (title, to, from_role, subject, body paragraphs, effective "From the date of issue" unless the owner said otherwise);\n- emails: short notification emails (to, cc as roles or groups, subject, body);\n- doc_changes: one entry per existing document that must change. "instruction" lists ONLY the specific points to change in that document (dates, steps, owners, names of systems), each as "change X to Y" or "add Y after X" – never "rewrite" or "update the section". Include every document above that would otherwise contradict the new practice;\n- new_docs: only if a "new_process" option was chosen and no existing document can carry it (prefix one of: ${prefixes}; layer L2 standard, L3 framework, L4 role, L5 SOP or L6 form; title WITHOUT any ID; owner role; purpose; outline of section headings);\n- project: only if a "project" option was chosen;\n- reply: a reply to the person who raised it (acknowledgement and outcome; for complaints keep it neutral and confidential).\nReply with JSON only: {"summary":"<what happens when applied, 2 sentences>","circulars":[{"title":"","to":"","from_role":"","subject":"","body":[""],"effective":""}],"emails":[{"to":"","cc":"","subject":"","body":""}],"doc_changes":[{"doc":"ID","instruction":""}],"new_docs":[{"prefix":"","title":"","layer":"L5","owner":"","purpose":"","outline":[""]}],"project":null,"reply":{"subject":"","body":""}}`);
  const okDoc = (x: string) => (full || []).some((d: any) => d.id === x);
  const seen = new Set<string>();
  const outs: any = {
    summary: String(m.summary || ""),
    circulars: (m.circulars || []).slice(0, 3), emails: (m.emails || []).slice(0, 5),
    doc_changes: (m.doc_changes || []).filter((c: any) => okDoc(c.doc) && c.instruction && !seen.has(c.doc) && seen.add(c.doc)).slice(0, 10).map((c: any) => ({ doc: c.doc, title: (full || []).find((d: any) => d.id === c.doc)?.title, instruction: c.instruction, state: "pending" })),
    new_docs: (m.new_docs || []).filter((n: any) => n.title && n.prefix).slice(0, 2).map((n: any) => ({ ...n, title: String(n.title).replace(/\b(SOP-)?[A-Z]{2,5}-\d{2,3}\b[\s:–-]*/g, "").replace(/^\(|\)$/g, "").trim(), state: "pending" })),
    project: m.project && typeof m.project === "object" ? m.project : null, reply: m.reply || null, date: today,
  };
  await reqSet(id, { outputs: outs, skip: [] });
  return outs;
}
export async function draftNew(r: any, n: any) {
  const g = await gemini(`${COMPANY}\n\nWrite a new controlled document "${n.title}" for the company, needed because of: ${r.title} – ${r.details}\nOwner's comments: ${r.comment || "-"}\nPurpose: ${n.purpose}\nOutline: ${JSON.stringify(n.outline || [])}\nExisting documents it must agree with: ${(r.analysis?.docs || []).join(", ")}\n\nUse standard good practice for a company of this size in India. Start with sections "Purpose", "Scope", then the substance, then "Roles and responsibilities" (a RACI table), "Records" and "Related documents". Where a step involves a decision, state what happens on every outcome. Keep it short: what to do, by whom, by when.\n${BLOCKS}\nRules: plain formal English; name roles, never people; do not invent numbers, laws or facts.\n${REQ_RULES}\nReply with JSON only: {"sections":[{"h":"","blocks":[...]}]}`);
  const secs = (g?.sections || []).filter((s: any) => s && s.h && Array.isArray(s.blocks) && s.blocks.length);
  if (secs.length < 3) throw new Error("The AI returned an incomplete draft (" + secs.length + " sections)");
  return secs;
}
export async function buildStep(id: number, step: number, retry: boolean) {
  if (step === 0) { await buildMaterials(id); return 1; }
  const r = await reqGet(id); const o = r.outputs || {}; const items = buildItems(o);
  let i = step - 1;
  while (i < items.length && !(items[i][1].state === "pending" || (retry && items[i][1].state === "failed"))) i++;
  if (i >= items.length) { await reqSet(id, { status: "Ready to apply", progress: null, job_at: null }); return -1; }
  const [k, x] = items[i];
  await prog(id, Math.round(25 + 72 * i / items.length), Math.round(25 + 72 * (i + 1) / items.length), k === "chg" ? `Drafting the change to ${x.doc} (${i + 1} of ${items.length})` : `Drafting the new document “${x.title}” (${i + 1} of ${items.length})`, i + 1, 25);
  let stop = false;
  try {
    if (k === "chg") {
      const ctx = `Request ${r.ref} (${r.kind}): ${r.title}\n${r.details}\nOwner's comments: ${r.comment || "-"}${qaText(r) ? "\nOwner's answers: " + qaText(r) : ""}`;
      const p = await planChange(x.doc, x.instruction, ctx);
      Object.assign(x, { state: p.diff.length ? "ok" : "none", ops: p.ops, diff: p.diff, refused: p.refused, summary: p.summary, base_version: p.base_version, warn: p.warn, spec: p.diff.length ? p.spec : null, dg: p.dg, error: null });
    } else {
      x.sections = await draftNew(r, x); x.state = "ok"; x.error = null;
    }
  } catch (e) {
    const m = (e as Error).message || "error";
    x.state = "failed"; x.error = m.replace(/ Your answer is saved.*$/, "").slice(0, 300);
    stop = /daily limit/.test(m);   // no point trying the rest today
  }
  const last = stop || i + 1 >= items.length;
  await reqSet(id, last ? { outputs: o, status: "Ready to apply", progress: null, job_at: null } : { outputs: o });
  return last ? -1 : i + 2;
}

export async function insertNew(r: any, n: any, who: string) {
  const { data: same } = await db.from("gq_docs").select("id").like("id", n.prefix + "-%");
  const num = Math.max(0, ...(same || []).map((d: any) => parseInt(d.id.split("-")[1], 10) || 0)) + 1;
  const id = `${n.prefix}-${String(num).padStart(3, "0")}`;
  const layer = /^L[0-9]$/.test(n.layer) ? n.layer : "L5";
  const meta = { owner: n.owner || "AVP – Business Excellence & HR", status: "Version 1.0 – issued for adoption", new: { ref: r.ref, layer, owner: n.owner, fn: r.dept === "admin" ? "Administration" : "Human Resources", type: ({ L2: "Standard", L3: "Framework", L4: "Role", L5: "Procedure", L6: "Form" } as any)[layer] || "Procedure" } };
  const spec = { id, title: n.title, meta, sections: n.sections };
  const { data: mx } = await db.from("gq_docs").select("ord").order("ord", { ascending: false }).limit(1);
  await db.from("gq_docs").insert({ id, title: n.title, layer, owner: meta.owner, dept: r.dept, ord: (mx?.[0]?.ord || 0) + 1, books: [], params: [], spec, version: 1, updated_by: who, changed_live: true });
  await db.from("gq_doc_versions").insert({ doc: id, version: 1, spec, reason: `Created from request ${r.ref}`, by_name: who, source: "request " + r.ref });
  return id;
}
/** Apply writes exactly what was previewed – no AI involved, so it is fast and cannot drift. */
export async function applyAll(id: number, who: string) {
  const r = await reqGet(id); const o = r.outputs || {}; const skip = new Set((r.skip || []) as string[]);
  const done: any = r.applied || { docs: [], new_docs: [], answers: [], project: null, errors: [] };
  done.errors = [];
  const items = buildItems(o).filter(([, x]) => x.state === "ok");
  let n = 0; const total = items.length + 1;
  for (const [k, x] of items) {
    n++; await prog(id, Math.round(100 * (n - 1) / total), Math.round(100 * n / total), k === "chg" ? `Writing ${x.doc}` : `Creating “${x.title}”`, n, 2);
    const key = k === "chg" ? "chg:" + x.doc : "new:" + x.title;
    if (skip.has(key)) continue;
    try {
      if (k === "chg") { if (done.docs.some((d: any) => d.id === x.doc)) continue; const v = await writeVersion(x.doc, x.spec, x.base_version, x.summary || `Change from request ${r.ref}`, who, "request " + r.ref, x.dg || null, x.instruction || ""); done.docs.push({ id: x.doc, v, summary: x.summary, lines: (x.diff || []).length }); }
      else { if (done.new_docs.some((d: any) => d.title === x.title)) continue; const nid = await insertNew(r, x, who); done.new_docs.push({ id: nid, title: x.title }); }
    } catch (e) { done.errors.push(`${k === "chg" ? x.doc : x.title}: ${(e as Error).message}`.slice(0, 300)); }
  }
  // answers: only what the owner chose in the request – never guessed
  for (const [qid, v] of Object.entries(r.qa || {}) as [string, any][]) {
    if (!v || !ANS_WORD[v.s] || done.answers.includes(qid)) continue;
    const { data: q } = await db.from("gq_questions").select("id,dept").eq("id", qid).maybeSingle(); if (!q) continue;
    const { data: ex } = await db.from("gq_answers").select("qid").eq("qid", qid).maybeSingle(); if (ex) continue;
    const value: any = { s: v.s }; if (v.how) value.how = String(v.how).slice(0, 1500);
    await db.from("gq_answers").insert({ qid, value, by_name: who, dept: q.dept, at: new Date().toISOString(), apply_state: ["yes", "diff"].includes(v.s) ? "applied" : null, apply_note: `Answered in request ${r.ref}` });
    await db.from("gq_answer_log").insert({ qid, value, by_name: who + " (request " + r.ref + ")" });
    done.answers.push(qid);
  }
  if (o.project && !done.project && !skip.has("project")) { const { data: p } = await db.from("gq_projects").insert({ qid: null, doc: (o.doc_changes?.[0]?.doc) || null, title: String(o.project.title || r.title).slice(0, 200), body: o.project, by_name: who }).select("id").single(); done.project = p?.id || null; }
  await reqSet(id, { status: done.errors.length && !done.docs.length && !done.new_docs.length ? "Ready to apply" : "Done", applied: done, progress: null, job_at: null, error: done.errors.length ? "Not written: " + done.errors.join(" · ") : null });
  return -1;
}
export async function runJob(k: string, apikey: string, id: number, job: string, step: number, who: string, fromQueue = false) {
  try {
    let next = -1;
    if (job === "analyse") next = await analyseStep(id, step);
    else if (job === "build" || job === "build_retry") next = await buildStep(id, step, job === "build_retry");
    else if (job === "apply") next = await applyAll(id, who);
    if (next >= 0) await chain(k, apikey, id, job, next);
  } catch (e) {
    const ai = e instanceof AiErr && job !== "apply";
    const msg = ai ? "Saved – waiting for AI capacity. It resumes automatically; no need to press anything."
      : ((e as Error).message || "error").replace(" Your answer is saved; it will be written in automatically.", " Press Resume to try again.");
    const r = await reqGet(id).catch(() => null);
    const back = job === "analyse" ? "New" : job === "apply" ? "Ready to apply" : (r?.outputs ? "Ready to apply" : "Ready to decide");
    await reqSet(id, { status: back, error: msg.slice(0, 400), progress: null, job_at: null });
    if (fromQueue) throw e;
    if (ai) await db.rpc("gq_job_enqueue", { p_idem: `req:${id}:${job}:${step}`, p_kind: "request", p_ref: String(id), p_dept: r?.dept || null, p_token: k, p_name: who, p_input: { job, step, back } });
  }
}
