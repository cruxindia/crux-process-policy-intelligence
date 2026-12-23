// Surgical document edits. The AI never rewrites a section: it sees every line with an address and returns
// small operations (replace / insert_after / delete) against those addresses. Everything it does not touch
// stays word-for-word. Pure functions – no I/O – so they can be tested on their own.

const MARK = /⟦p:[^⟧]+⟧/g;
const SKIP = /^(version history)/i;
/** Strip a line address / tag the AI copied from the numbered view ("[s5.b0.i5] (step) …", "[m.n6] (task, lane X) …") – anywhere in the text. */
const ECHO = /\[(?:s\d+\.b-?\d+(?:\.(?:i|r)-?\d+|\.cols)?|m\.[A-Za-z0-9_+>-]+)\]\s*(?:\((?:bullet|step|row|p|note|h2|table header|link|task|decision|end|start|document)(?:,[^)]*)?\)\s*)?/g;
export const unecho = (t: string) => String(t).replace(ECHO, "").replace(/^\((?:bullet|step|row|p|note|h2|table header)\)\s*/i, "").replace(/ {2,}/g, " ").trim();

export type Unit = { at: string; sec: number; h: string; kind: string; text: string };
export type Op = { op: string; at: string; text?: string; kind?: string; block?: any };
export type Diff = { at: string; h: string; before: string | null; after: string | null };

const rowText = (cells: any[]) => cells.map((c) => String(c ?? "")).join(" | ");
const cellsOf = (t: string) => t.split("|").map((c) => c.trim());   // tolerant of trimmed or empty trailing cells

/** Every editable line of a document, with its address. */
export function units(spec: any): Unit[] {
  const out: Unit[] = [];
  (spec.sections || []).forEach((s: any, i: number) => {
    if (SKIP.test(s.h || "")) return;
    (s.blocks || []).forEach((b: any, j: number) => {
      const base = `s${i}.b${j}`;
      if (!b || typeof b !== "object" || b.fig) return;
      for (const k of ["p", "note", "h2"]) if (typeof b[k] === "string") out.push({ at: base, sec: i, h: s.h, kind: k, text: b[k] });
      for (const k of ["b", "n"]) if (Array.isArray(b[k])) b[k].forEach((t: any, n: number) => out.push({ at: `${base}.i${n}`, sec: i, h: s.h, kind: k, text: String(t) }));
      if (b.t && Array.isArray(b.t.rows)) {
        out.push({ at: `${base}.cols`, sec: i, h: s.h, kind: "cols", text: rowText(b.t.cols || []) });
        b.t.rows.forEach((r: any[], n: number) => out.push({ at: `${base}.r${n}`, sec: i, h: s.h, kind: "row", text: rowText(r) }));
      }
    });
  });
  return out;
}

/** The document as numbered lines for the AI. */
export function render(spec: any): string {
  const L: string[] = []; let last = -1;
  for (const u of units(spec)) {
    if (u.sec !== last) { L.push(`\n## s${u.sec} ${u.h}`); last = u.sec; }
    const tag = u.kind === "row" ? "row" : u.kind === "cols" ? "table header" : u.kind === "b" ? "bullet" : u.kind === "n" ? "step" : u.kind;
    L.push(`[${u.at}] (${tag}) ${u.text}`);
  }
  return L.join("\n").trim();
}

const ADDR = /^s(\d+)\.b(-?\d+)(?:\.(i|r)(-?\d+)|\.(cols))?$/;
const blockOf = (kind: string | undefined, text: string) => ({ [kind === "note" || kind === "h2" ? kind : "p"]: text });
const okBlock = (b: any) => b && typeof b === "object" && ["p", "b", "n", "h2", "note", "t"].some((k) => k in b);

/** Apply operations; returns the new spec, a line diff and any operations that were refused (with why). */
export function applyOps(spec: any, ops: Op[]): { spec: any; diff: Diff[]; refused: string[]; changed: number; total: number } {
  const next = structuredClone(spec);
  const all = units(spec); const byAt = new Map(all.map((u) => [u.at, u]));
  const diff: Diff[] = []; const refused: string[] = [];
  // plans keyed by "i.j": in-block edits (items/rows) and block-level edits, applied without shifting indexes
  type P = { rep: Map<string, string>; del: Set<string>; ins: Map<string, string[]>; brep?: string; bdel?: boolean; bins: any[] };
  const plans = new Map<string, P>();
  const plan = (i: number, j: number) => { const k = `${i}.${j}`; if (!plans.has(k)) plans.set(k, { rep: new Map(), del: new Set(), ins: new Map(), bins: [] }); return plans.get(k)!; };
  const touched = new Set<string>();
  for (const o of Array.isArray(ops) ? ops : []) {
    const at = String(o?.at || ""); const m = ADDR.exec(at);
    if (!m) { refused.push(`${at || "?"}: not a line of this document`); continue; }
    const i = +m[1], j = +m[2], sub = m[3], n = m[4] !== undefined ? +m[4] : null, cols = !!m[5];
    const sec = next.sections?.[i]; if (!sec || SKIP.test(sec.h || "")) { refused.push(`${at}: no such section`); continue; }
    const blk = j >= 0 ? sec.blocks?.[j] : null;
    const u = byAt.get(at); const op = String(o.op || "");
    const text = typeof o.text === "string" ? unecho(o.text) : "";   // the AI sometimes echoes the line address and tag
    if (op === "replace" || op === "delete") {
      if (!u) { refused.push(`${at}: no such line`); continue; }
      if (touched.has(at)) { refused.push(`${at}: edited twice`); continue; }
      if (op === "replace") {
        if (!text) { refused.push(`${at}: empty replacement`); continue; }
        if (text === u.text) continue;
        const lost = (u.text.match(MARK) || []).filter((mk) => !text.includes(mk));
        if (lost.length) { refused.push(`${at}: would remove the setting ${lost.join(", ")}`); continue; }
        if (u.kind === "row" || u.kind === "cols") {
          const want = cellsOf(u.text).length, got = cellsOf(text).length;
          if (want !== got) { refused.push(`${at}: a row must keep ${want} cells`); continue; }
        }
      } else if ((u.text.match(MARK) || []).length) { refused.push(`${at}: holds a setting and cannot be deleted`); continue; }
      touched.add(at);
      const p = plan(i, j);
      if (sub || cols) { const key = cols ? "cols" : `${sub}${n}`; if (op === "replace") p.rep.set(key, text); else p.del.add(key); }
      else if (op === "replace") p.brep = text; else p.bdel = true;
      diff.push({ at, h: sec.h, before: u.text, after: op === "replace" ? text : null });
      continue;
    }
    if (op === "insert_after") {
      const newBlock = o.block && okBlock(o.block) ? o.block : null;
      if (!text && !newBlock) { refused.push(`${at}: nothing to insert`); continue; }
      if ((sub === "i" || sub === "r") && !newBlock) {
        if (!blk || (sub === "i" && !Array.isArray(blk.b) && !Array.isArray(blk.n)) || (sub === "r" && !blk.t)) { refused.push(`${at}: no such list or table`); continue; }
        if (sub === "r") { const want = (blk.t.cols || []).length; if (cellsOf(text).length !== want) { refused.push(`${at}: a new row needs ${want} cells`); continue; } }
        const p = plan(i, j); const key = `${sub}${n}`; p.ins.set(key, [...(p.ins.get(key) || []), text]);
        diff.push({ at: `${at}+`, h: sec.h, before: null, after: text });
      } else {
        if (j >= 0 && !blk) { refused.push(`${at}: no such block`); continue; }
        const b = newBlock || blockOf(o.kind, text);
        plan(i, j).bins.push(b);
        diff.push({ at: `${at}+`, h: sec.h, before: null, after: b.p || b.note || b.h2 || JSON.stringify(b).slice(0, 400) });
      }
      continue;
    }
    refused.push(`${at}: unknown operation "${op}"`);
  }
  // rebuild touched sections
  const bySec = new Map<number, Map<number, P>>();
  for (const [k, p] of plans) { const [i, j] = k.split(".").map(Number); if (!bySec.has(i)) bySec.set(i, new Map()); bySec.get(i)!.set(j, p); }
  for (const [i, ps] of bySec) {
    const sec = next.sections[i]; const blocks = sec.blocks || []; const out: any[] = [];
    if (ps.get(-1)) out.push(...ps.get(-1)!.bins);
    blocks.forEach((b: any, j: number) => {
      const p = ps.get(j);
      if (!p) { out.push(b); return; }
      let nb = b;
      if (!p.bdel) {
        nb = structuredClone(b);
        if (p.brep !== undefined) for (const k of ["p", "note", "h2"]) if (typeof nb[k] === "string") nb[k] = p.brep;
        for (const k of ["b", "n"]) if (Array.isArray(nb[k])) {
          const arr: string[] = []; (p.ins.get("i-1") || []).forEach((t) => arr.push(t));
          nb[k].forEach((t: string, n: number) => { if (!p.del.has(`i${n}`)) arr.push(p.rep.get(`i${n}`) ?? t); (p.ins.get(`i${n}`) || []).forEach((x) => arr.push(x)); });
          nb[k] = arr;
        }
        if (nb.t) {
          if (p.rep.has("cols")) nb.t.cols = cellsOf(p.rep.get("cols")!);
          const rows: any[] = []; (p.ins.get("r-1") || []).forEach((t) => rows.push(cellsOf(t)));
          nb.t.rows.forEach((r: any[], n: number) => { if (!p.del.has(`r${n}`)) rows.push(p.rep.has(`r${n}`) ? cellsOf(p.rep.get(`r${n}`)!) : r); (p.ins.get(`r${n}`) || []).forEach((x) => rows.push(cellsOf(x))); });
          nb.t.rows = rows;
        }
        out.push(nb);
      }
      out.push(...p.bins);
    });
    sec.blocks = out;
  }
  return { spec: next, diff, refused, changed: diff.length, total: all.length };
}

/* ---------------- Process map (chart) edits ----------------
   The chart is data (nodes and links). The AI sees it as addressed lines and changes it with the same kind of small edits,
   so a change to the steps, dates, owners or decisions also changes the chart – and the decision table is rebuilt from it. */
export function renderMap(dg: any): string {
  if (!dg || !Array.isArray(dg.nodes) || !dg.nodes.length) return "";
  const L = [`## map Process map – ${dg.title || ""} (${dg.type || "flowchart"}${(dg.lanes || []).length ? "; lanes: " + dg.lanes.join(", ") : ""})`];
  for (const n of dg.nodes) L.push(`[m.${n.id}] (${n.kind || "task"}${n.lane ? ", lane " + n.lane : ""}) ${n.label}`);
  (dg.edges || []).forEach((e: any, k: number) => L.push(`[m.e${k}] (link) ${e.from} → ${e.to}${e.label ? ` "${e.label}"` : ""}`));
  return L.join("\n");
}
export const MAP_RULES = `Process map operations (use them whenever the change alters a step, date, owner, decision or outcome shown on the map – the map must always match the text):
{"op":"replace","at":"m.<node id>","text":"<new step label>"}  (may also give "kind" task|decision|end|document and "lane")
{"op":"replace","at":"m.e<k>","text":"<new link label>"}
{"op":"delete","at":"m.<node id>"}  (the steps before and after are joined) · {"op":"delete","at":"m.e<k>"}
{"op":"add_step","after":"<node id>","id":"x1","text":"<label>","kind":"task","lane":"<lane>"}  (inserted after that step; after a decision also give "label" for the outcome, e.g. "Not approved")
{"op":"link","from":"<node id>","to":"<node id>","text":"<label>"}
Every decision must show every outcome; short labels (under 8 words), dates as in the text.`;

const nodeLabel = (dg: any, id: string) => (dg.nodes.find((n: any) => n.id === id) || {}).label || id;
export function applyMapOps(dg: any, ops: any[]): { dg: any; diff: Diff[]; refused: string[] } {
  const g = structuredClone(dg || {}); g.nodes = g.nodes || []; g.edges = g.edges || [];
  const diff: Diff[] = []; const refused: string[] = []; const H = "Process map";
  const has = (id: string) => g.nodes.some((n: any) => n.id === id);
  const edgeRef = new Map<number, any>((dg?.edges || []).map((e: any, k: number) => [k, g.edges[k]]));   // addresses refer to the map as sent
  let seq = Math.max(0, ...g.nodes.map((n: any) => parseInt(String(n.id).replace(/\D/g, ""), 10) || 0));
  for (const o of Array.isArray(ops) ? ops : []) {
    const op = String(o?.op || ""), text = typeof o?.text === "string" ? unecho(o.text) : "";
    const at = String(o?.at || "").replace(/^m\./, "");
    if ((op === "replace" || op === "delete") && /^e\d+$/.test(at)) {
      const e = edgeRef.get(+at.slice(1)); if (!e || !g.edges.includes(e)) { refused.push(`m.${at}: no such link`); continue; }
      const was = `${nodeLabel(g, e.from)} → ${nodeLabel(g, e.to)}${e.label ? ` (${e.label})` : ""}`;
      if (op === "delete") { g.edges = g.edges.filter((x: any) => x !== e); diff.push({ at: "m." + at, h: H, before: was, after: null }); }
      else { e.label = text; diff.push({ at: "m." + at, h: H, before: was, after: `${nodeLabel(g, e.from)} → ${nodeLabel(g, e.to)} (${text})` }); }
      continue;
    }
    if (op === "replace") {
      const n = g.nodes.find((x: any) => x.id === at); if (!n) { refused.push(`m.${at}: no such step`); continue; }
      if (!text) { refused.push(`m.${at}: empty label`); continue; }
      const was = n.label; n.label = text; if (o.kind) n.kind = String(o.kind); if (o.lane !== undefined && (!g.lanes?.length || g.lanes.includes(o.lane))) n.lane = o.lane;
      diff.push({ at: "m." + at, h: H, before: was, after: text }); continue;
    }
    if (op === "delete") {
      const n = g.nodes.find((x: any) => x.id === at); if (!n) { refused.push(`m.${at}: no such step`); continue; }
      const ins = g.edges.filter((e: any) => e.to === at), outs = g.edges.filter((e: any) => e.from === at);
      g.edges = g.edges.filter((e: any) => e.to !== at && e.from !== at);
      for (const a of ins) for (const b of outs) if (a.from !== b.to) g.edges.push({ from: a.from, to: b.to, ...(a.label ? { label: a.label } : {}) });
      g.nodes = g.nodes.filter((x: any) => x !== n); diff.push({ at: "m." + at, h: H, before: n.label, after: null }); continue;
    }
    if (op === "add_step") {
      const after = String(o.after || ""); if (!has(after)) { refused.push(`add_step: no step ${after}`); continue; }
      if (!text) { refused.push(`add_step after ${after}: no label`); continue; }
      let id = String(o.id || ""); if (!id || has(id)) id = "n" + (++seq);
      const prev = g.nodes.find((x: any) => x.id === after);
      const node: any = { id, label: text, kind: String(o.kind || "task"), lane: o.lane !== undefined ? o.lane : prev.lane ?? null };
      g.nodes.splice(g.nodes.indexOf(prev) + 1, 0, node);
      if (prev.kind === "decision") {   // a step on an existing outcome goes between the decision and that outcome's next step
        const lab = String(o.label || "Other"), same = g.edges.find((e: any) => e.from === after && String(e.label || "").toLowerCase() === lab.toLowerCase());
        if (same) { const to = same.to; same.to = id; if (node.kind !== "end" && node.kind !== "decision") g.edges.push({ from: id, to }); } else g.edges.push({ from: after, to: id, label: lab });
      }
      else { for (const e of g.edges) if (e.from === after) e.from = id; g.edges.push({ from: after, to: id }); }
      diff.push({ at: "m." + id + "+", h: H, before: null, after: `${text}${prev.kind === "decision" ? ` (after “${prev.label}” → ${o.label || "Other"})` : ` (after “${prev.label}”)`}` }); continue;
    }
    if (op === "link") {
      const f = String(o.from || ""), t = String(o.to || ""); if (!has(f) || !has(t)) { refused.push(`link ${f} → ${t}: no such step`); continue; }
      g.edges.push({ from: f, to: t, ...(text ? { label: text } : {}) }); diff.push({ at: `m.${f}>${t}`, h: H, before: null, after: `${nodeLabel(g, f)} → ${nodeLabel(g, t)}${text ? ` (${text})` : ""}` }); continue;
    }
    refused.push(`map: unknown operation "${op}"`);
  }
  for (const n of g.nodes) if (n.kind === "decision") {
    const outs = g.edges.filter((e: any) => e.from === n.id), labs = outs.map((e: any) => String(e.label || "").toLowerCase());
    if (outs.length < 2) refused.push(`map: the decision “${n.label}” shows fewer than two outcomes`);
    if (new Set(labs).size < labs.length) refused.push(`map: the decision “${n.label}” has two outcomes with the same label – check the chart`);
  }
  return { dg: g, diff, refused };
}
/** The decision table under the chart, rebuilt from the chart (one row per decision with all its outcomes). */
export function decisionRows(dg: any): string[][] {
  const N = new Map((dg?.nodes || []).map((n: any) => [n.id, n]));
  return (dg?.nodes || []).filter((n: any) => n.kind === "decision").map((n: any) => [n.label, n.lane || "As shown in the map",
    (dg.edges || []).filter((e: any) => e.from === n.id && N.has(e.to)).map((e: any) => `${e.label || "Next"} → ${(N.get(e.to) as any).label}`).join("; ")]);
}
export function syncDecisionTable(spec: any, dg: any) {
  const rows = decisionRows(dg);
  for (const s of spec.sections || []) for (const b of s.blocks || []) if (b?.t && String((b.t.cols || [])[0]).toLowerCase() === "decision point") { b.t.rows = rows.length ? rows : b.t.rows; return true; }
  return false;
}
