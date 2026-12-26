/* CRUX Policy – Process Universe: the whole company as one connected, living process web.
   Dimensions: 1 organisation (angle = department) · 2 process depth (radius: company → department → process → document → step)
   · 3 governance level (height = document layer L0 constitution … L9 register; ownership/RACI colouring) · 4 time (configured TATs, actual elapsed time,
   timeline replay of real events) · plus health, dependencies and gaps.
   All data comes from gq_universe / gq_universe_node / gq_universe_edge / gq_universe_live, which filter by the viewer's departments on the server.
   Rendering: Canvas 2D with a hand-written 3D projection (no WebGL, no extra library), so it runs on every phone and laptop. */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const MODES = [
    ['company', 'Company', 'The whole company and how work moves between departments'],
    ['dept', 'Department', 'One department, its processes and documents'],
    ['bridges', 'Cross-functional', 'Only the hand-offs between departments'],
    ['e2e', 'End-to-end', 'The 43 end-to-end processes as one value chain'],
    ['raci', 'Ownership & RACI', 'Coloured by the Accountable role; RACI tags at each process entry'],
    ['time', 'TAT & timeline', 'Configured time limits, actual elapsed time and a replay of real activity'],
    ['rag', 'Health (RAG)', 'Red / amber / green from verified data; predicted and unvalidated shown apart'],
    ['blockers', 'Blockers & escalation', 'Decision gates, decisions waiting and items blocked'],
    ['deps', 'Dependencies', 'Every documented dependency, plus suggested links that need validation'],
    ['gaps', 'Gaps & orphans', 'Process-integrity analysis: what is disconnected, unowned or undefined']];
  const DCOL = { board: '#8fb3ff', comms: '#c4a5ff', finance: '#5eead4', hr: '#f9a8d4', ba: '#fcd34d', bd: '#7dd3fc', admin: '#a3e635', ops: '#38bdf8', legal: '#fda4af', tech: '#93c5fd',
    be: '#fb923c', pmo: '#a78bfa', coll: '#2dd4bf', cs: '#f472b6', qc: '#facc15', ia: '#f87171' };   // one group per department since 26-Dec-2026
  const RAGC = { red: '#ff4d6d', amber: '#ffb020', green: '#2ee6a6', grey: '#7c8aa5' };
  const LIVE = '#ffe27a', CYAN = '#4fe3ff', BG0 = '#030814';
  const ELC = { start: '#2ee6a6', end: '#ff7a90', decision: '#ffb020', document: '#c4a5ff', manual: '#dbe9ff', system: '#4fe3ff', automated: '#00ffd5', external: '#8a96b0' };
  const ELN = { start: 'Start / trigger', end: 'End / outcome', decision: 'Decision', document: 'Document or record', manual: 'Manual work', system: 'Work done in a system', automated: 'Automated step', external: 'External party' };
  const BKC = { approved: '#2ee6a6', rejected: '#ff4d6d', returned: '#ffb020', blocked: '#c084fc' };
  const stp = n => (n.k === 'step' ? n.x : n.pub) || {};
  const LAYERS = ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8', 'L9'];
  const LAYN = { L0: 'Constitution & code', L1: 'Policy', L2: 'Standard', L3: 'Department charter', L4: 'Process framework', L5: 'SOP / procedure', L6: 'Checklist / training', L7: 'Form / agreement', L8: 'Control card', L9: 'Register' };
  const GAPCLS = { 1: 'Orphan', 2: 'Missing hand-off', 3: 'Ownership / RACI', 4: 'Approval / decision', 5: 'Input or output undefined', 6: 'No TAT / escalation', 7: 'Circular dependency', 8: 'Duplicate / overlap', 9: 'Approval layers', 10: 'Dependency not referenced', 11: 'Bottleneck', 12: 'No closure / KPI', 13: 'Policy not in a workflow', 14: 'No owner / department', 15: 'Organisation (chair / reporting line)' };
  const KIND_TXT = { flow: 'Process-map hand-off', handover: 'End-to-end hand-off', requires: 'Prerequisite', controls: 'Control used by process', interface: 'Two-way interface', suggested: 'Suggested link – needs validation' };
  const $ = (s, el = document) => el.querySelector(s), E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ago = t => { if (!t) return ''; const h = (Date.now() - new Date(t)) / 36e5; return h < 1 ? Math.max(1, Math.round(h * 60)) + ' min' : h < 48 ? Math.round(h) + ' h' : Math.round(h / 24) + ' days'; };
  const dt = t => t ? new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
  const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const U = { data: null, N: {}, kids: {}, open: new Set(), sel: null, hover: null, mode: 'company', filt: { dept: '', layer: '', rag: '', live: false, risk: false, tat: '', owner: '' },
    cam: { yaw: 0.35, pitch: -0.42, dist: 1650, tx: 0, ty: 0, tz: 0 }, goal: null, auto: true, raf: 0, t0: performance.now(), flowOpen: new Set(), flowLoaded: new Set(), strand: {}, nodeCache: {}, edgeCache: {}, list: false, flat: false, tl: null, fps: 60, lastDraw: 0 };
  window.UNIVERSE = { view, stop, refreshLive };

  /* ---------------- data ---------------- */
  async function load(force) {
    if (U.data && !force) return U.data;
    const d = await rpc('gq_universe', { p_k: S.k });
    U.data = d; U.edgeIds = new Set(d.edges.map(e => e.id)); index();
    U.live = d.live; liveIndex(); health(); layout(true);
    return d;
  }
  function index() {
    const d = U.data; U.N = {}; U.kids = {};
    for (const n of d.nodes) { U.N[n.id] = n; (U.kids[n.p] = U.kids[n.p] || []).push(n.id); }
    for (const k in U.kids) U.kids[k].sort((a, b) => (U.N[a].o ?? 0) - (U.N[b].o ?? 0) || a.localeCompare(b));
    U.strand = {}; U.pf = {};
    for (const n of d.nodes) if (n.k === 'process') {
      const pf = n.pub && n.pub.pf, fw = pf && U.N[pf] ? (U.kids[pf] || []).filter(x => U.N[x].k === 'step') : [];
      if (pf && U.N[pf]) { U.pf[n.id] = pf; U.N[pf].hideDoc = fw.length > 0; }
      U.strand[n.id] = fw.length ? fw : (U.kids[n.id] || []).filter(x => U.N[x].k === 'pstep');
      U.strand[n.id].forEach(x => U.N[x].proc = n.id);
    }
    U.out = {}; for (const e of d.edges) if (e.k === 'step' || e.k === 'pflow') (U.out[e.a] = U.out[e.a] || []).push(e);
  }
  async function loadFlow(id) {
    if (U.flowLoaded.has(id)) return; U.flowLoaded.add(id);
    try {
      const f = await rpc('gq_universe_flow', { p_k: S.k, p_id: id });
      for (const s of f.steps || []) if (!U.N[s.id]) U.data.nodes.push({ id: s.id, k: 'step', p: s.p, l: s.l, o: s.o, d: s.d, ds: [s.d], ok: true, x: s.x, pub: {} });
      for (const e of f.edges || []) if (!U.edgeIds.has(e.id)) { U.edgeIds.add(e.id); U.data.edges.push({ id: e.id, k: 'step', a: e.a, b: e.b, lb: e.lb, bk: e.bk, x: false }); }
      index(); (f.docs || []).forEach(x => U.flowOpen.add(x)); health(); relayout(); if (U.sel) panel();
    } catch (e) { U.flowLoaded.delete(id); toast(e.message); }
  }
  async function refreshLive() {
    if (!U.data || document.hidden) return;
    try { U.live = await rpc('gq_universe_live', { p_k: S.k }); liveIndex(); health(); if (U.sel) panel(); ticker(); } catch (e) {}
  }
  function liveIndex() {
    const L = U.live || {}, now = Date.now(), act = {}, add = (id, item) => { if (U.N[id]) (act[id] = act[id] || []).push(item); };
    for (const r of L.requests || []) if (r.status !== 'Done') for (const d of r.docs || []) add(d, { t: 'request', txt: (r.conf ? 'Confidential item' : r.ref + ' · ' + (r.title || '')) + ' – ' + r.status, at: r.u, age: r.at, ref: r.id, status: r.status });
    for (const j of L.jobs || []) add(j.ref, { t: 'job', txt: 'Automated drafting ' + j.status, at: j.started || j.at });
    for (const [d, n] of Object.entries(L.comments || {})) add(d, { t: 'comment', txt: n + ' open line comment' + (n > 1 ? 's' : ''), at: null });
    for (const v of L.versions || []) if (now - new Date(v.at) < 864e5) add(v.doc, { t: 'change', txt: 'Changed to v' + v.v + ' – ' + (v.why || ''), at: v.at });
    for (const v of L.reviews || []) if (now - new Date(v.at) < 864e5) add(v.doc, { t: 'review', txt: 'Reviewed (' + v.verdict + ')', at: v.at });
    U.act = act;
    U.liveUp = {}; for (const id in act) { let x = id; while (x) { U.liveUp[x] = (U.liveUp[x] || 0) + act[id].length; x = U.N[x] && U.N[x].p; } }
  }

  /* ---------------- health (RAG) – only from real, scoped data ---------------- */
  function health() {
    const L = U.live || {}, H = {}, put = (id, rag, basis, why) => { if (!U.N[id]) return; const h = H[id] = H[id] || { ev: [] }; h.ev.push({ rag, basis, why }); };
    const rank = { red: 3, amber: 2, green: 1 };
    for (const a of L.answers || []) for (const d of a.docs || []) {
      if (a.s === 'no') put(d, 'red', 'actual', 'Department head says this is not done yet: “' + a.text + '”');
      else if (a.s === 'partly') put(d, 'amber', 'actual', 'Department head says this is only partly done' + (a.how ? ': ' + a.how : ''));
      else if (a.s === 'diff') put(d, 'amber', 'actual', 'Practice differs from the document' + (a.how ? ': ' + a.how : '') + ' – the document needs to follow practice');
      else if (a.s === 'yes') put(d, 'green', 'actual', 'Department head confirmed this is how it is done (' + dt(a.at) + ')');
    }
    for (const r of L.requests || []) if (r.status !== 'Done') for (const d of r.docs || []) {
      const days = (Date.now() - new Date(r.at)) / 864e5;
      put(d, days > 7 ? 'red' : 'amber', 'actual', (r.conf ? 'Confidential item' : r.ref) + ' open for ' + ago(r.at) + ' (' + r.status + ')' + (days > 7 ? ' – older than 7 days' : ''));
    }
    for (const j of L.jobs || []) if (/fail|error/i.test(j.status)) put(j.ref, 'red', 'actual', 'Automated change failed');
    for (const [d, n] of Object.entries(L.comments || {})) put(d, 'amber', 'actual', n + ' open line comment(s) waiting');
    // only the latest review of each document counts; "approved with comments" is an approval
    const lastRv = {}; for (const v of L.reviews || []) if (!lastRv[v.doc] || new Date(v.at) > new Date(lastRv[v.doc].at)) lastRv[v.doc] = v;
    for (const v of Object.values(lastRv)) { const ok = v.verdict === 'approved' || v.verdict === 'approved_comments';
      put(v.doc, ok && v.dv >= v.cur ? 'green' : 'amber', 'actual', ok ? (v.dv >= v.cur ? (v.verdict === 'approved' ? 'Reviewed and approved by the department' : 'Reviewed and approved with comments by the department') : 'Approved on v1.' + (v.dv - 1) + ' but changed since (now v1.' + (v.cur - 1) + ') – needs re-check') : 'Review asked for changes'); }
    for (const p of L.projects || []) if (p.doc) put(p.doc, 'amber', 'actual', 'Draft project to close a gap: ' + (p.title || ''));
    const out = {};
    for (const n of U.data.nodes) {
      if (n.k !== 'doc' || !n.ok) continue;
      const h = H[n.id];
      if (h) { h.ev.sort((a, b) => (rank[b.rag] || 0) - (rank[a.rag] || 0)); const w = h.ev.reduce((m, e) => rank[e.rag] > rank[m] ? e.rag : m, 'green'); out[n.id] = { rag: w, basis: 'actual', ev: h.ev }; }
      else if (n.x && n.x.rr) out[n.id] = { rag: n.x.rr.toLowerCase(), basis: 'predicted', ev: [{ rag: n.x.rr.toLowerCase(), basis: 'predicted', why: 'Register estimate of document readiness (master register, not verified)' }] };
      else out[n.id] = { rag: 'grey', basis: 'awaiting', ev: [{ rag: 'grey', basis: 'awaiting', why: 'No verified information yet' }] };
    }
    // roll up: processes and departments take the worst ACTUAL of their visible documents; otherwise predicted counts
    const roll = (id, docs) => {
      const hs = docs.map(d => out[d]).filter(Boolean), act = hs.filter(h => h.basis === 'actual');
      if (act.length) { const w = act.reduce((m, h) => rank[h.rag] > rank[m] ? h.rag : m, 'green'); out[id] = { rag: w, basis: 'actual', ev: act.flatMap(h => h.ev).filter(e => e.basis === 'actual').sort((a, b) => (rank[b.rag] || 0) - (rank[a.rag] || 0)).slice(0, 8), n: act.length, of: hs.length }; }
      else if (hs.length) { const p = hs.filter(h => h.basis === 'predicted'); out[id] = { rag: 'grey', basis: 'awaiting', ev: [{ rag: 'grey', basis: 'awaiting', why: `No verified data for its ${hs.length} visible documents (${p.filter(h => h.rag === 'red').length} red, ${p.filter(h => h.rag === 'amber').length} amber by register estimate)` }], of: hs.length }; }
    };
    for (const n of U.data.nodes) if (n.k === 'process' && n.ok) roll(n.id, docsOfProcess(n.id));
    for (const n of U.data.nodes) if (n.k === 'dept') roll(n.id, U.data.nodes.filter(x => x.k === 'doc' && x.ok && x.d === n.d).map(x => x.id));
    U.H = out;
  }
  function docsOfProcess(pid) { return U.data.nodes.filter(x => x.k === 'doc' && x.ok && ((x.x && (x.x.procs || []).includes(pid)) || x.p === pid)).map(x => x.id); }

  /* ---------------- layout (3D) ---------------- */
  function deptIdx(k) { return U.data.depts.findIndex(d => d.key === k); }
  function layout(first) {
    const N = U.N, nd = U.data.depts.length, UP = [0, 1, 0];
    const P = (id, x, y, z) => { const n = N[id]; if (!n) return; n.tx = x; n.ty = y; n.tz = z; if (first || n.x3 === undefined) { const p = N[n.p]; const q = p && p.x3 !== undefined ? p : null; n.x3 = q ? q.x3 : x; n.y3 = q ? q.y3 : y; n.z3 = q ? q.z3 : z; } };
    const pos = id => N[id] && N[id].tx !== undefined ? [N[id].tx, N[id].ty, N[id].tz] : null;
    // lay a flow out as a strand: main path along dir, branches to the side
    const strand = (ids, base, dir, side, step, up) => {
      const main = ids.filter(x => { const t = N[x].x || N[x].pub || {}; return t.main !== false; });
      const placed = {}, cnt = {}; let k = 0;
      for (const x of ids) {
        const n = N[x], t = n.x || n.pub || {};
        if (t.main === false && t.pre && placed[t.pre]) {
          const b = placed[t.pre], c = cnt[t.pre] = (cnt[t.pre] || 0) + 1, sg = c % 2 ? 1 : -1, w = 30 + Math.floor((c - 1) / 2) * 22;
          const p = [b[0] + side[0] * w * sg + dir[0] * 10, b[1] + up * (16 + c * 4), b[2] + side[2] * w * sg + dir[2] * 10]; placed[x] = p; P(x, ...p);
        } else {
          const p = [base[0] + dir[0] * step * (k + 1), base[1] + dir[1] * step * (k + 1) + Math.sin(k * 0.9) * 6, base[2] + dir[2] * step * (k + 1)]; placed[x] = p; P(x, ...p); k++;
        }
      }
      return placed;
    };
    P('CRUX', 0, 0, 0);
    U.data.depts.forEach((d, i) => { const a = i / nd * TAU; P('D:' + d.key, Math.cos(a) * 330, Math.sin(i * 2.1) * 26, Math.sin(a) * 330); N['D:' + d.key].ang = a; });
    for (const d of U.data.depts) {
      const a0 = N['D:' + d.key].ang, ps = (U.kids['D:' + d.key] || []).filter(id => N[id].k === 'process');
      ps.forEach((id, j) => {
        const a = a0 + (ps.length > 1 ? (j / (ps.length - 1) - 0.5) * 0.5 : 0), yl = ((j % 3) - 1) * 62 + (j % 2 ? 14 : -14);
        P(id, Math.cos(a) * 440, yl, Math.sin(a) * 440); N[id].ang = a;
        const dir = [Math.cos(a), 0, Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)];
        strand(U.strand[id] || [], [Math.cos(a) * 440, yl, Math.sin(a) * 440], dir, side, 31, 1);
      });
      const cl = (U.kids['D:' + d.key] || []).filter(id => N[id].k === 'cluster');
      cl.forEach((id, j) => { const L = N[id].pub.layer || 'L5', li = LAYERS.indexOf(L), a = a0 + (cl.length > 1 ? (j / (cl.length - 1) - 0.5) * 0.42 : 0); P(id, Math.cos(a) * 225, -70 - li * 26, Math.sin(a) * 225); N[id].ang = a; });
    }
    // documents of a document group: ring under the group
    for (const id of Object.keys(U.kids)) {
      const par = N[id]; if (!par || par.k !== 'cluster') continue;
      const ds = U.kids[id].filter(x => N[x].k === 'doc'); const r = Math.min(150, 40 + ds.length * 4.5);
      ds.forEach((x, j) => { const a = j / ds.length * TAU; P(x, par.tx + Math.cos(a) * r, par.ty - 30 - (j % 3) * 10, par.tz + Math.sin(a) * r); N[x].ang = par.ang; });
    }
    // documents of an opened process: each SOP rises from the framework step it details, with its own flow going up
    for (const pid of Object.keys(U.strand)) {
      if (!U.open.has(pid)) continue;
      const pr = N[pid], a = pr.ang || 0, dir = [Math.cos(a), 0, Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)];
      const docs = ((pr.x && pr.x.docs) || []).filter(x => N[x] && x !== U.pf[pid] && !N[x].hideDoc && N[x].k === 'doc');
      const byBase = {};
      for (const x of docs) { const at = (N[x].x && N[x].x.attach && N[x].x.attach[pid]) || null; const b = at && N[at] && N[at].tx !== undefined ? at : pid; (byBase[b] = byBase[b] || []).push(x); }
      for (const [b, list] of Object.entries(byBase)) {
        const bp = pos(b) || pos(pid);
        list.forEach((x, q) => {
          const off = (q - (list.length - 1) / 2) * 58;
          const dp = [bp[0] + side[0] * off, bp[1] + 62, bp[2] + side[2] * off]; P(x, ...dp); N[x].ang = a; N[x].base = b;
          const st = (U.kids[x] || []).filter(y => N[y].k === 'step');
          strand(st, dp, [dir[0] * 0.18, 1, dir[2] * 0.18], side, 27, 0.4);
          const recs = U.data.nodes.filter(r => r.k === 'doc' && r.x && r.x.rec === x);
          recs.forEach((r, k) => { const e = st.length ? pos(st[st.length - 1]) : dp; P(r.id, e[0] + dir[0] * (26 + k * 18), e[1] + 8, e[2] + dir[2] * (26 + k * 18)); N[r.id].ang = a; });
        });
      }
    }
    // a document opened on its own (from a group or search): its flow rises above it
    for (const doc of U.flowOpen) {
      const n = N[doc]; if (!n || n.base || n.tx === undefined) continue;
      const a = n.ang || 0, st = (U.kids[doc] || []).filter(y => N[y].k === 'step');
      strand(st, [n.tx, n.ty, n.tz], [Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2], [-Math.sin(a), 0, Math.cos(a)], 27, 0.4);
    }
    for (const n of U.data.nodes) if (n.k === 'gate') { const p = N[n.p]; if (p && p.tx !== undefined) P(n.id, p.tx, p.ty + 20, p.tz); }
    for (const n of U.data.nodes) if (n.k === 'doc' && !U.open.has(n.p)) n.base = n.base && U.open.has(N[n.base] && N[n.base].proc) ? n.base : null;
  }
  /* ---------------- visibility, filters & aggregated edges ---------------- */
  function isVis(id) {
    const n = U.N[id]; if (!n) return false;
    if (n.k === 'company' || n.k === 'dept' || n.k === 'process') return true;
    if (n.k === 'pstep') return (U.strand[n.p] || []).includes(id);
    if (n.k === 'step') { if (n.proc) return true; return U.flowOpen.has(n.p) && isVis(n.p); }
    if (n.k === 'cluster') return U.open.has(n.p);
    if (n.k === 'doc') {
      if (n.hideDoc) return false;
      if (n.x && n.x.rec && isVis(n.x.rec) && U.flowOpen.has(n.x.rec)) return true;
      for (const pid of (n.x && n.x.procs) || []) if (U.open.has(pid)) return true;
      if (U.N[n.p] && U.N[n.p].k === 'process' && U.open.has(n.p)) return true;
      return U.open.has(n.p) && isVis(n.p);
    }
    return false;
  }
  function rep(id) { let x = id; while (x && !isVis(x)) { const n = U.N[x]; x = n ? (n.k === 'doc' && n.hideDoc ? (n.p || null) : n.p) : null; } return x; }
  function match(n) {
    const mm = U.mm && U.mm.get(n.id); if (mm !== undefined) return mm;
    const r = match0(n); if (U.mm) U.mm.set(n.id, r); return r;
  }
  function match0(n) {
    const f = U.filt, h = U.H[n.id];
    if (f.dept && !(n.ds || []).includes(f.dept) && n.d !== f.dept && n.k !== 'company') return false;
    if (f.layer && n.k === 'doc' && n.pub.layer !== f.layer) return false;
    if (f.layer && n.k === 'cluster' && n.pub.layer !== f.layer) return false;
    if (f.rag && n.k !== 'company' && n.k !== 'dept' && (!h || h.rag !== f.rag)) return false;
    if (f.risk && n.k !== 'company' && n.k !== 'dept' && !(h && h.basis === 'actual' && (h.rag === 'red' || h.rag === 'amber'))) return false;
    if (f.live && n.k !== 'company' && n.k !== 'dept' && !U.liveUp[n.id]) return false;
    if (f.tat && n.k === 'doc') { const t = n.x ? n.x.tat : 0; if (f.tat === 'has' && !t) return false; if (f.tat === 'none' && t) return false; }
    if (f.owner && n.k !== 'company' && n.k !== 'dept') { const o = n.x && (n.x.owner || '') + ' ' + ((n.x.tag && n.x.tag.A) || ''); if (!o || !o.toLowerCase().includes(f.owner.toLowerCase())) return false; }
    return true;
  }
  const MODE_EDGES = { company: ['flow', 'handover', 'requires', 'controls', 'interface'], dept: ['flow', 'handover', 'requires', 'controls', 'interface'], bridges: ['flow', 'handover', 'requires', 'controls', 'interface'],
    e2e: ['handover'], raci: ['handover', 'flow'], time: ['flow', 'handover'], rag: ['flow', 'handover', 'requires'], blockers: ['flow', 'handover'], deps: ['flow', 'handover', 'requires', 'controls', 'interface', 'suggested'], gaps: ['flow', 'handover', 'requires', 'suggested'] };
  function aggEdges() {
    const kinds = MODE_EDGES[U.mode] || MODE_EDGES.company, M = new Map();
    const first = id => { const s = U.strand[id]; if (s && s.length) return s[0]; const st = (U.kids[id] || []).filter(x => U.N[x].k === 'step'); return st.length && U.flowOpen.has(id) ? st[0] : id; };
    const last = id => { const s = U.strand[id] && U.strand[id].length ? U.strand[id] : (U.flowOpen.has(id) ? (U.kids[id] || []).filter(x => U.N[x].k === 'step') : []);
      if (!s.length) return id; const ends = s.filter(x => ((U.N[x].x || U.N[x].pub || {}).t) === 'end' && ((U.N[x].x || {}).main !== false)); return ends.length ? ends[ends.length - 1] : s[s.length - 1]; };
    const put = (a, b, e, extra) => { if (!a || !b || a === b) return; const key = a + '>' + b; let g = M.get(key); if (!g) { g = Object.assign({ a, b, n: 0, ids: [], k: e.k, x: false, sug: false, h: false }, extra || {}); M.set(key, g); } g.n++; if (g.ids.length < 40 && e.id) g.ids.push(e.id); if (e.x) g.x = true; if (e.h) g.h = true; };
    for (const e of U.data.edges) {
      if (e.k === 'step' || e.k === 'pflow') { if (isVis(e.a) && isVis(e.b)) put(e.a, e.b, e, { k: 'step', lb: e.lb, bk: e.bk }); continue; }
      if (!kinds.includes(e.k)) continue;
      if (U.mode === 'bridges' && !e.x) continue;
      let a = rep(e.a), b = rep(e.b); if (!a || !b || a === b) continue;
      if (U.mode === 'bridges' && !U.sel) { a = 'D:' + U.N[a].d; b = 'D:' + U.N[b].d; if (!U.N[a] || !U.N[b] || a === b) continue; }
      else if ((U.mode === 'company' || U.mode === 'rag') && e.k !== 'handover' && !U.sel && !(U.N[a].k === 'doc' && U.N[b].k === 'doc')) { if (!e.x) continue; a = 'D:' + U.N[a].d; b = 'D:' + U.N[b].d; if (!U.N[a] || !U.N[b] || a === b) continue; }
      // hand-offs connect the end of one flow to the start of the next
      const A = U.N[a], B = U.N[b];
      if ((A.k === 'process' || (A.k === 'doc' && U.flowOpen.has(a))) && (B.k === 'process' || (B.k === 'doc' && U.flowOpen.has(b)))) { put(last(a), first(b), e, { k: e.k, hand: true }); continue; }
      put(a, b, e, { k: e.k, sug: e.k === 'suggested', ref: e.k === 'reference' });
    }
    // pins: a process to its first step; an opened document to its first step and to the framework step it details
    for (const [pid, st] of Object.entries(U.strand)) if (st.length) put(pid, st[0], { k: 'pin' }, { k: 'pin' });
    for (const n of U.vis || []) if (n.k === 'doc') { const st = (U.kids[n.id] || []).filter(x => U.N[x].k === 'step'); if (st.length && U.flowOpen.has(n.id)) put(n.id, st[0], { k: 'pin' }, { k: 'pin' }); if (n.base && isVis(n.base)) put(n.base, n.id, { k: 'pin' }, { k: 'pin', link: true }); if (n.x && n.x.rec && isVis(n.x.rec)) put(last(n.x.rec), n.id, { k: 'pin' }, { k: 'pin', link: true }); }
    U.E = [...M.values()];
  }
  function visNodes() { const out = []; for (const n of U.data.nodes) if (isVis(n.id)) out.push(n); return out; }
  function relayout() { layout(false); U.vis = visNodes(); aggEdges(); }

  /* ---------------- view ---------------- */
  async function view(mode, id) {
    stop();
    document.body.classList.add('uni-on');
    const main = $('#main');
    main.innerHTML = `<section class="uni" id="uni" aria-label="Process Universe">
      <canvas id="unic" role="img" aria-label="Interactive 3D web of Crux departments, processes and documents. Use the List button for a text version."></canvas>
      <div class="uni-map" id="unimap" tabindex="-1" hidden aria-live="polite"></div>
      <div class="uni-top">
        <div class="uni-title"><b>PROCESS UNIVERSE</b><span id="unisub">Loading the company…</span></div>
        <div class="uni-search"><input id="unis" type="search" placeholder="Search departments, processes, documents, decisions…" aria-label="Search the process web" autocomplete="off"><div id="unisr" class="uni-sr" role="listbox"></div></div>
        <div class="uni-btns">
          <button class="ubtn" id="unifilt" aria-expanded="false" title="Filters">⚲ Filters<span id="unifn"></span></button>
          <button class="ubtn" id="univ" title="Switch between the readable map and the 3D web">◎ 3D web</button>
          <button class="ubtn" id="unidrag" aria-pressed="true" title="What dragging does in the 3D web">✥ Drag moves</button>
          <button class="ubtn" id="uni2d" title="Flat 2D web (top view)">2D</button>
          <button class="ubtn" id="unilist" title="Text list of the whole web – for screen readers and small screens">☰ List</button>
          <button class="ubtn" id="unireset" title="Back to the whole company">⟲ Reset</button>
          <button class="ubtn" id="unifs" title="Full screen">⛶</button>
        </div>
      </div>
      <nav class="uni-modes" id="unim" aria-label="Ways to explore"></nav>
      <div class="uni-crumb" id="unicr" aria-label="Where you are"></div>
      <div class="uni-filt" id="uniF" hidden></div>
      <aside class="uni-panel" id="unip" aria-live="polite" tabindex="-1"></aside>
      <div class="uni-legend" id="unilg"></div>
      <canvas class="uni-mini" id="unimini" width="150" height="150" aria-label="Minimap – click a department to go there"></canvas>
      <div class="uni-live" id="unilive"></div>
      <div class="uni-tl" id="unitl" hidden></div>
      <div class="uni-tip" id="unitip" hidden></div>
      <div class="uni-listv" id="unilv" hidden></div>
      <div class="uni-hint" id="unihint">Drag to move · Ctrl + drag (or right-drag) to turn · scroll or pinch to zoom · tap a node to open it</div>
    </section>`;
    try { await load(); } catch (e) { $('#unisub').textContent = e.message; return; }
    if (mode && MODES.some(m => m[0] === mode)) U.mode = mode;
    const c = $('#unic'); const ok = !!(c.getContext && c.getContext('2d'));
    U.cv = c; U.ctx = ok ? c.getContext('2d') : null;
    U.map = window.UNIMAP ? window.UNIMAP({ U, $, E, focus, home, setMode, loadFlow, deptOf, docsOfProcess, DCOL, GAPCLS, ago, select }) : null;
    try { U.view2 = U.map ? (localStorage.getItem('crux_uni_view') || 'map') : '3d'; } catch (e) { U.view2 = U.map ? 'map' : '3d'; }
    wire(); modes(); legend(); ticker();
    relayout();
    if (id && U.N[id]) focus(id, true); else if (U.sel && U.N[U.sel]) { panel(); crumbs(); } else home(true);
    if (!ok && U.view2 !== 'map') toggleList(true);
    applyView(); sub();
    U.raf = requestAnimationFrame(frame);
    U.liveT = setInterval(refreshLive, 20000);
    if (!localStorage.getItem('crux_uni_hint')) { setTimeout(() => { const h = $('#unihint'); if (h) h.classList.add('gone'); try { localStorage.setItem('crux_uni_hint', '1'); } catch (e) {} }, 9000); } else $('#unihint').classList.add('gone');
  }
  function applyView() {   // readable map (default) or the 3D web
    const map = U.view2 === 'map', m = $('#unimap'); if (!m) return;
    m.hidden = !map; const c = $('#unic'); if (c) c.style.visibility = map || U.list ? 'hidden' : 'visible';
    for (const sel of ['#unimini', '#unihint', '#unilg']) { const x = $(sel); if (x) x.style.display = map ? 'none' : ''; }
    const b2 = $('#uni2d'); if (b2) b2.hidden = map; const bd = $('#unidrag'); if (bd) bd.hidden = map;
    const b = $('#univ'); if (b) { b.textContent = map ? '◎ 3D web' : '▦ Readable map'; b.title = map ? 'Show the 3D web' : 'Back to the readable map'; }
    document.body.classList.toggle('uni-map-on', map);
    if (map && U.map) U.map.render(); else if (!map && U.raf === 0 && U.data) U.raf = requestAnimationFrame(frame);
    if (U.sel) panel(); else overview();
  }
  function stop() { cancelAnimationFrame(U.raf); U.raf = 0; clearInterval(U.liveT); document.body.classList.remove('uni-on'); if (U.ro) { U.ro.disconnect(); U.ro = null; } }
  function sub() {
    const d = U.data, s = d.build && d.build.stats, me = d.me, nd = d.nodes.filter(n => n.k === 'doc').length, hid = Object.values(d.hidden || {}).reduce((a, b) => a + b, 0);
    const live = Object.values(U.act || {}).reduce((a, b) => a + b.length, 0);
    $('#unisub').innerHTML = `${d.depts.length} departments · 43 processes · ${nd} documents${hid ? ` (+${hid} summary only)` : ''} · <span class="lv">● ${live} being worked on now</span>`;
  }
  function modes() {
    const me = (U.data && U.data.me) || {}, hod = me.mgmt || me.owner || (me.scope || []).length > 0;
    $('#unim').innerHTML = MODES.filter(m => hod || m[0] !== 'gaps').map(([k, l, t]) => `<button class="umode${U.mode === k ? ' on' : ''}" data-m="${k}" title="${E(t)}" aria-pressed="${U.mode === k}">${E(l)}</button>`).join('');
    $('#unim').querySelectorAll('[data-m]').forEach(b => b.onclick = () => setMode(b.dataset.m));
  }
  function setMode(m) {
    U.mode = m; modes(); legend();
    if (m === 'dept') { const d = U.sel && U.N[U.sel] ? deptOf(U.sel) : (S.dept || (U.data.me.scope || [])[0] || 'ops'); expand('D:' + d, true); focus('D:' + d); }
    if (m === 'e2e' || m === 'bridges') { U.cam.goal = { dist: 1900, pitch: -0.62 }; }
    if (m === 'gaps') { if (!U.sel) gapList(); }
    if (m === 'blockers') { for (const id of Object.keys(U.act || {})) openTo(id); }
    if (m === 'time') timeline(); else { $('#unitl').hidden = true; liveIndex(); ticker(); }
    relayout(); if (U.sel) panel(); else if (m !== 'gaps') overview();
    history.replaceState(null, '', '#universe/' + m + (U.sel ? '/' + encodeURIComponent(U.sel) : ''));
    if (U.map && U.view2 === 'map') U.map.render();
  }
  function deptOf(id) { const n = U.N[id]; return n ? (n.d || (n.k === 'dept' ? n.id.slice(2) : null)) : null; }

  /* ---------------- interaction ---------------- */
  function wire() {
    const c = U.cv, st = { down: false, x: 0, y: 0, moved: 0, btn: 0, pts: new Map(), pinch: 0, lastTap: 0 };
    const resize = () => { const r = c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, r.width < 700 ? 1.5 : 2); c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); U.dpr = dpr; U.W = r.width; U.Hh = r.height; };
    resize(); U.ro = new ResizeObserver(resize); U.ro.observe(c);
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); st.pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); st.down = true; st.x = e.clientX; st.y = e.clientY; st.moved = 0; st.btn = e.button; U.auto = false; if (st.pts.size === 2) { const [p, q] = [...st.pts.values()]; st.pinch = Math.hypot(p.x - q.x, p.y - q.y); } });
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect();
      if (!st.down) { U.mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; const h = hit(U.mouse.x, U.mouse.y); if (h !== U.hover) { U.hover = h; tip(h, U.mouse); } return; }
      const p = st.pts.get(e.pointerId); if (p) { p.x = e.clientX; p.y = e.clientY; }
      if (st.pts.size === 2) { const [a, b] = [...st.pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        if (st.pinch) zoom(st.pinch / d); if (st.mid) pan(mx - st.mid.x, my - st.mid.y); st.pinch = d; st.mid = { x: mx, y: my }; st.moved += 5; return; }
      const dx = e.clientX - st.x, dy = e.clientY - st.y; st.x = e.clientX; st.y = e.clientY; st.moved += Math.abs(dx) + Math.abs(dy);
      const turn = U.flat ? false : U.dragMode === 'rotate' ? !(st.btn === 2 || e.shiftKey) : (st.btn === 2 || e.ctrlKey || e.altKey || e.metaKey);
      if (turn) { U.cam.yaw += dx * 0.006; U.cam.pitch = Math.max(-1.45, Math.min(0.25, U.cam.pitch - dy * 0.005)); } else pan(dx, dy);
      U.cam.goal = null;
    });
    const up = e => {
      st.pts.delete(e.pointerId); if (st.pts.size < 2) { st.pinch = 0; st.mid = null; } if (st.pts.size) return; st.down = false;
      if (st.moved < 8) {
        const r = c.getBoundingClientRect(), h = hit(e.clientX - r.left, e.clientY - r.top), now = Date.now();
        if (h && now - st.lastTap < 350 && st.lastId === h) { toggle(h); } else if (h) { select(h); } else { const eh = hitEdge(e.clientX - r.left, e.clientY - r.top); if (eh) bundle(eh); }
        st.lastTap = now; st.lastId = h;
      }
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0011)); U.auto = false; }, { passive: false });
    c.addEventListener('mouseleave', () => { U.hover = null; tip(null); });
    c.tabIndex = 0;
    c.addEventListener('keydown', e => {
      const k = e.key; let used = true;
      const mv = U.dragMode !== 'rotate' && !e.ctrlKey;
      if (mv && /^Arrow/.test(k)) pan(k === 'ArrowLeft' ? 40 : k === 'ArrowRight' ? -40 : 0, k === 'ArrowUp' ? 40 : k === 'ArrowDown' ? -40 : 0);
      else if (k === 'ArrowLeft') U.cam.yaw -= 0.12; else if (k === 'ArrowRight') U.cam.yaw += 0.12; else if (k === 'ArrowUp') U.cam.pitch = Math.max(-1.45, U.cam.pitch - 0.08); else if (k === 'ArrowDown') U.cam.pitch = Math.min(0.25, U.cam.pitch + 0.08);
      else if (k === '+' || k === '=') zoom(0.85); else if (k === '-') zoom(1.18); else if (k === 'Enter' && U.sel) toggle(U.sel); else if (k === 'Escape') back(); else if (k === 'Home') home(); else if (k === 'Tab' && !e.shiftKey && U.sel) { used = false; } else used = false;
      if (used) { e.preventDefault(); U.auto = false; }
    });
    $('#unis').oninput = search; $('#unis').onkeydown = e => { if (e.key === 'Enter') { const f = $('#unisr [data-id]'); if (f) f.click(); } if (e.key === 'Escape') { $('#unis').value = ''; search(); } };
    $('#unireset').onclick = () => home();
    try { U.dragMode = localStorage.getItem('crux_uni_drag') || 'move'; } catch (x) { U.dragMode = 'move'; }
    const dm = $('#unidrag'), setDrag = m => { U.dragMode = m; if (dm) { dm.setAttribute('aria-pressed', String(m === 'move')); dm.textContent = m === 'move' ? '✥ Drag moves' : '⟳ Drag turns'; }
      const h = $('#unihint'); if (h) h.textContent = m === 'move' ? 'Drag to move · Ctrl + drag (or right-drag) to turn · scroll or pinch to zoom · tap a node to open it' : 'Drag to turn · Shift + drag (or right-drag) to move · scroll or pinch to zoom · tap a node to open it';
      try { localStorage.setItem('crux_uni_drag', m); } catch (x) { /* private mode */ } };
    setDrag(U.dragMode); if (dm) dm.onclick = () => setDrag(U.dragMode === 'move' ? 'rotate' : 'move');
    $('#unifs').onclick = () => { const el = $('#uni'); if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => el.classList.toggle('max')); else el.classList.toggle('max'); };
    $('#uni2d').onclick = () => { U.flat = !U.flat; $('#uni2d').classList.toggle('on', U.flat); U.cam.goal = U.flat ? { pitch: -1.5699, dist: U.cam.dist } : { pitch: -0.42 }; U.auto = false; };
    $('#unilist').onclick = () => toggleList();
    $('#univ').onclick = () => { U.view2 = U.view2 === 'map' ? '3d' : 'map'; try { localStorage.setItem('crux_uni_view', U.view2); } catch (e) {} applyView(); };
    $('#unifilt').onclick = () => filters();
    $('#unimini').onclick = e => { const r = e.target.getBoundingClientRect(), x = (e.clientX - r.left - 75) / 75 * 900, z = (e.clientY - r.top - 75) / 75 * 900; let best = null, bd = 1e9; for (const d of U.data.depts) { const n = U.N['D:' + d.key], q = Math.hypot(n.tx - x, n.tz - z); if (q < bd) { bd = q; best = n.id; } } if (best) select(best); };
    document.addEventListener('fullscreenchange', () => setTimeout(() => window.dispatchEvent(new Event('resize')), 50));
  }
  function pan(dx, dy) { const c = U.cam, s = c.dist / 900, cy = Math.cos(c.yaw), sy = Math.sin(c.yaw); c.tx -= (dx * cy) * s; c.tz -= (dx * sy) * s; c.ty += dy * s * Math.cos(c.pitch); c.goal = null; }
  function zoom(f) { U.cam.dist = Math.max(160, Math.min(4200, U.cam.dist * f)); U.cam.goal = null; }
  function home(instant) {
    U.sel = null; U.open.clear(); U.flowOpen.clear(); U.filt = { dept: '', layer: '', rag: '', live: false, risk: false, tat: '', owner: '' };
    U.cam.goal = { tx: 0, ty: 0, tz: 0, dist: window.innerWidth < 700 ? 1600 : 1750, pitch: U.flat ? -1.5699 : -0.5 }; if (instant) Object.assign(U.cam, U.cam.goal), U.cam.goal = null;
    U.auto = !reduce(); relayout(); overview(); crumbs(); filterBadge();
    history.replaceState(null, '', '#universe/' + U.mode);
    if (U.map && U.view2 === 'map') U.map.render();
  }
  function back() { if (!U.sel) return home(); const n = U.N[U.sel]; const p = n && (n.proc || n.p); if (p && p !== 'CRUX') focus(p); else home(); }
  function openTo(id) { const n0 = U.N[id]; let x = n0 ? (n0.k === 'step' ? (n0.proc || n0.p) : n0.p) : null; const chain = [];
    if (n0 && n0.k === 'step' && !n0.proc) U.flowOpen.add(n0.p);
    while (x && x !== 'CRUX') { chain.push(x); const n = U.N[x]; x = n ? n.p : null; } chain.reverse().forEach(c => { if (U.N[c] && U.N[c].k !== 'doc') U.open.add(c); }); }
  function expand(id, on) { const n = U.N[id]; if (!n) return; if (on) { openTo(id); U.open.add(id); if (n.k === 'process') loadFlow(id); } else { U.open.delete(id); for (const x of [...U.open]) { let y = U.N[x] && U.N[x].p; while (y) { if (y === id) { U.open.delete(x); break; } y = U.N[y] && U.N[y].p; } } if (n.k === 'process') for (const d of (n.x && n.x.docs) || []) if (U.N[d] && U.N[d].base) U.flowOpen.delete(d); } relayout(); }
  function toggle(id) {
    const n = U.N[id]; if (!n || n.k === 'step' || n.k === 'pstep') return id && select(id);
    if (n.k === 'doc') { if (U.flowOpen.has(id)) { U.flowOpen.delete(id); relayout(); } else showSteps(id); return; }
    if (n.k === 'process') { if (U.open.has(id)) expand(id, false); else { expand(id, true); loadFlow(id); } return; }
    if (!U.kids[id] || n.k === 'gate') return select(id);
    expand(id, !U.open.has(id));
  }
  function select(id) { U.sel = id; const n = U.N[id]; if (n && (n.k === 'dept' || n.k === 'cluster') && !U.open.has(id) && U.kids[id]) expand(id, true); if (n && n.k === 'process' && !U.open.has(id)) expand(id, true); if (n && (n.k === 'gate' || n.k === 'step')) { openTo(id); relayout(); } panel(); crumbs(); fly(id); history.replaceState(null, '', '#universe/' + U.mode + '/' + encodeURIComponent(id)); if (U.map && U.view2 === 'map') U.map.render(); }
  function focus(id, instant) { openTo(id); relayout(); select(id); if (instant && U.cam.goal) { Object.assign(U.cam, U.cam.goal); U.cam.goal = null; } }
  function fly(id) { const n = U.N[id]; if (!n || n.tx === undefined) return;
    const pid = n.k === 'process' ? id : (n.k === 'step' || n.k === 'pstep') ? (n.proc || (n.k === 'pstep' ? n.p : null)) : null;
    if (pid && U.strand[pid] && U.strand[pid].length) {   // look along the process: its flow runs left to right, SOP flows rise above it
      const ids = [pid, ...U.strand[pid]].concat(((U.N[pid].x && U.N[pid].x.docs) || []).filter(x => U.N[x] && U.N[x].base)), pts = ids.map(x => U.N[x]).filter(q => q && q.tx !== undefined);
      const c = pts.reduce((m, q) => [m[0] + q.tx / pts.length, m[1] + q.ty / pts.length, m[2] + q.tz / pts.length], [0, 0, 0]);
      const span = Math.max(...pts.map(q => Math.hypot(q.tx - c[0], q.ty - c[1], q.tz - c[2])));
      const tgt = n.k === 'process' ? c : [n.tx, n.ty, n.tz];
      let yaw = (U.N[pid].ang || 0); while (yaw - U.cam.yaw > Math.PI) yaw -= TAU; while (U.cam.yaw - yaw > Math.PI) yaw += TAU;
      U.cam.goal = { tx: tgt[0], ty: tgt[1], tz: tgt[2], yaw, pitch: -0.32, dist: n.k === 'process' ? Math.max(520, span * 2.3) * (window.innerWidth < 700 ? 1.3 : 1) : 360 }; U.auto = false; return;
    } const d = { company: 1750, dept: 950, process: 720, cluster: 620, doc: 460, gate: 300, step: 330, pstep: 420 }[n.k] || 600; U.cam.goal = { tx: n.tx, ty: n.ty, tz: n.tz, dist: window.innerWidth < 700 ? d * 1.1 : d }; U.auto = false; }
  function stepById(id) { const n = U.N[id]; return n && (n.k === 'step' || n.k === 'pstep') ? n : null; }
  async function showSteps(doc) {
    const n = U.N[doc]; if (!n || !n.ok) return;
    if (!n.x || !n.x.steps) { toast('This document has no process map yet.'); return; }
    openTo(doc); await loadFlow(doc); U.flowOpen.add(doc); relayout(); select(doc);
  }
  /* ---------------- search & filters ---------------- */
  function search() {
    const q = $('#unis').value.trim().toLowerCase(), box = $('#unisr');
    if (q.length < 2) { box.innerHTML = ''; box.classList.remove('on'); return; }
    const hits = U.data.nodes.filter(n => n.k !== 'company' && (String(n.l).toLowerCase().includes(q) || n.id.toLowerCase().includes(q) || (n.x && String(n.x.owner || '').toLowerCase().includes(q)))).slice(0, 14);
    const hid = Object.values(U.data.hidden || {}).reduce((a, b) => a + b, 0);
    box.innerHTML = hits.map(n => `<button data-id="${E(n.id)}" role="option"><i style="background:${col(n)}"></i><span><b>${E(n.id.startsWith('G:') ? 'Decision' : n.id.startsWith('D:') ? 'Department' : n.id)}</b> ${E(n.l)}<small>${E(kindName(n))}${n.d ? ' · ' + E(dName(n.d)) : ''}</small></span></button>`).join('')
      + `<button class="ask-go" data-ask="1"><span>🔎 Ask the documents: “${E($('#unis').value.trim())}”<small>search inside the text of every document you can see</small></span></button>`;
    box.classList.add('on');
    box.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { box.classList.remove('on'); $('#unis').value = ''; focus(b.dataset.id); });
    const ag = box.querySelector('[data-ask]'); if (ag) ag.onclick = () => { S.ask = $('#unis').value.trim(); S.askR = null; location.hash = '#documents'; };
  }
  function filters() {
    const F = $('#uniF'), open = F.hidden; F.hidden = !open; $('#unifilt').setAttribute('aria-expanded', String(open)); if (!open) return;
    const f = U.filt, owners = [...new Set(U.data.nodes.filter(n => n.ok && n.x && n.x.owner).map(n => n.x.owner))].sort();
    F.innerHTML = `<b>Show only</b>
      <label>Department<select id="ufd"><option value="">All</option>${U.data.depts.map(d => `<option value="${d.key}"${f.dept === d.key ? ' selected' : ''}>${E(d.label)}</option>`).join('')}</select></label>
      <label>Owner<select id="ufo"><option value="">Anyone</option>${owners.map(o => `<option${f.owner === o ? ' selected' : ''}>${E(o)}</option>`).join('')}</select></label>
      <label>Document type<select id="ufl"><option value="">All types</option>${LAYERS.map(l => `<option value="${l}"${f.layer === l ? ' selected' : ''}>${l} · ${E(LAYN[l])}</option>`).join('')}</select></label>
      <label>Health<select id="ufr"><option value="">All</option><option value="red"${f.rag === 'red' ? ' selected' : ''}>Red</option><option value="amber"${f.rag === 'amber' ? ' selected' : ''}>Amber</option><option value="green"${f.rag === 'green' ? ' selected' : ''}>Green</option><option value="grey"${f.rag === 'grey' ? ' selected' : ''}>Awaiting validation</option></select></label>
      <label>TAT<select id="uft"><option value="">Any</option><option value="has"${f.tat === 'has' ? ' selected' : ''}>Has a configured TAT</option><option value="none"${f.tat === 'none' ? ' selected' : ''}>No TAT documented</option></select></label>
      <label class="ck"><input type="checkbox" id="ufk"${f.risk ? ' checked' : ''}> Only at risk or blocked (verified)</label>
      <label class="ck"><input type="checkbox" id="ufv"${f.live ? ' checked' : ''}> Only what is being worked on now</label>
      <div class="row"><button class="ubtn" id="ufx">Clear</button><button class="ubtn pri" id="ufok">Done</button></div>`;
    const set = () => { f.dept = $('#ufd').value; f.owner = $('#ufo').value; f.layer = $('#ufl').value; f.rag = $('#ufr').value; f.tat = $('#uft').value; f.risk = $('#ufk').checked; f.live = $('#ufv').checked;
      if (f.layer || f.rag || f.risk || f.live || f.tat || f.owner) { for (const n of U.data.nodes) if (n.k === 'doc' && match(n)) openTo(n.id); }
      relayout(); filterBadge(); };
    F.querySelectorAll('select,input').forEach(x => x.onchange = set);
    $('#ufx').onclick = () => { U.filt = { dept: '', layer: '', rag: '', live: false, risk: false, tat: '', owner: '' }; relayout(); filterBadge(); filters(); filters(); };
    $('#ufok').onclick = () => { F.hidden = true; $('#unifilt').setAttribute('aria-expanded', 'false'); };
  }
  function filterBadge() { const n = Object.values(U.filt).filter(Boolean).length; $('#unifn').textContent = n ? ' · ' + n : ''; }

  /* ---------------- colours ---------------- */
  function hashCol(s) { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return `hsl(${h % 360},70%,66%)`; }
  function col(n) { const k = U.cc && U.cc.get(n.id); if (k) return k; const c = col0(n); if (U.cc) U.cc.set(n.id, c); return c; }
  function col0(n) {
    if (n.k === 'company') return CYAN;
    if (n.k === 'step' || n.k === 'pstep') {
      const t = stp(n), doc = n.k === 'step' ? n.p : null;
      if (U.mode === 'raci') { const w = t.lane || t.by || (doc && U.N[doc] && U.N[doc].x && U.N[doc].x.tag && U.N[doc].x.tag.A); return w ? hashCol(w) : '#53607a'; }
      if ((U.mode === 'rag' || U.mode === 'gaps' || U.mode === 'time') && doc && U.N[doc]) { if (U.mode === 'rag') { const h = U.H[doc]; return h ? RAGC[h.rag] : RAGC.grey; } if (U.mode === 'gaps') { const g = gapCount(doc); return g.high ? '#ff4d6d' : g.n ? '#ffb020' : '#2ee6a6'; } return U.N[doc].x && U.N[doc].x.tat ? '#4fe3ff' : '#4a5670'; }
      return ELC[t.t === 'task' ? t.m : t.t] || '#dbe9ff';
    }
    const h = U.H && U.H[n.id];
    if (U.mode === 'rag' || U.mode === 'blockers') { if (n.k === 'gate') return '#ffb020'; return h ? RAGC[h.rag] : (n.ok === false ? '#3a4660' : RAGC.grey); }
    if (U.mode === 'raci') { const a = n.x && n.x.tag && n.x.tag.A; return a ? hashCol(a) : '#53607a'; }
    if (U.mode === 'time') { if (n.k === 'doc') return n.x && n.x.tat ? (n.x.tatv ? '#4fe3ff' : '#8fb3ff') : '#4a5670'; }
    if (U.mode === 'gaps') { const g = gapCount(n.id); if (n.k === 'doc' || n.k === 'process') return g.high ? '#ff4d6d' : g.n ? '#ffb020' : '#2ee6a6'; }
    if (n.k === 'gate') return '#ffb020';
    return DCOL[n.d] || '#8fb3ff';
  }
  function gapCount(id) { U._gc = U._gc || {}; if (U._gc[id]) return U._gc[id]; const gs = (U.data.gaps || []).filter(g => g.nodes.includes(id) && !String(g.status).startsWith('Resolved') && g.status !== 'Not a gap'); return (U._gc[id] = { n: gs.length, high: gs.some(g => g.pri === 'High') }); }
  const SPR = {};
  function sprite(c) { if (SPR[c]) return SPR[c]; const s = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, c); g.addColorStop(0.22, c); g.addColorStop(0.45, hexA(c, 0.28)); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (SPR[c] = s); }
  function hexA(c, a) {
    if (c.startsWith('#')) { const v = parseInt(c.slice(1), 16); return `rgba(${v >> 16 & 255},${v >> 8 & 255},${v & 255},${a})`; }
    if (c.startsWith('hsl')) return c.replace('hsl', 'hsla').replace(')', `,${a})`);
    return c;
  }

  /* ---------------- render loop ---------------- */
  function proj(x, y, z) {
    const c = U.cam, cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    x -= c.tx; y -= c.ty; z -= c.tz;
    const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
    const d = z2 + c.dist; if (d < 20) return null;
    const f = Math.min(U.W, U.Hh * 1.3) * 0.95 / d * (c.dist / 1000) * 1000 / c.dist;
    return { x: U.cx0 + x1 * f, y: U.cy0 - y2 * f, s: f, d };
  }
  function frame(t) {
    if (!U.raf) return;
    U.raf = requestAnimationFrame(frame);
    if (document.hidden || !U.ctx || U.list || U.view2 === 'map') return;
    const dtm = Math.min(64, t - (U.lastT || t)); U.lastT = t; U.fps = U.fps * 0.95 + (1000 / Math.max(dtm, 1)) * 0.05;
    const c = U.cam, g = c.goal;
    if (g) { let done = true; for (const k of ['tx', 'ty', 'tz', 'dist', 'pitch', 'yaw']) if (g[k] !== undefined) { const v = c[k] + (g[k] - c[k]) * (reduce() ? 1 : 0.09); if (Math.abs(g[k] - v) > (k === 'pitch' || k === 'yaw' ? 0.002 : 0.6)) done = false; c[k] = v; } if (done) c.goal = null; }
    if (U.auto && !reduce() && !U.sel) c.yaw += dtm * 0.00004;
    for (const n of U.vis || []) { if (n.tx === undefined) continue; const k = reduce() ? 1 : 0.12; n.x3 += (n.tx - n.x3) * k; n.y3 += (n.ty - n.y3) * k; n.z3 += (n.tz - n.z3) * k; }
    draw(t);
    if (t - (U.lastMini || 0) > 250) { mini(); U.lastMini = t; }
  }
  function draw(t) {
    const x = U.ctx, W = U.W, H = U.Hh, dpr = U.dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pn = $('#unip'), pw = pn && pn.classList.contains('on') && W > 700 ? pn.offsetWidth + 14 : 0; const mob = W < 700; U.cy0 = mob ? (210 + H - (pn && pn.classList.contains('on') && !pn.classList.contains('peek') ? pn.offsetHeight : 110)) / 2 : (110 + H - 40) / 2; if (!(U.cx0 > 0)) U.cx0 = W / 2; U.cx0 += ((W - pw) / 2 - U.cx0) * (reduce() ? 1 : 0.12);
    const bg = x.createRadialGradient(W * 0.5, H * 0.45, 0, W * 0.5, H * 0.5, Math.max(W, H) * 0.75); bg.addColorStop(0, '#0a1a3a'); bg.addColorStop(0.55, '#060f24'); bg.addColorStop(1, BG0);
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    const motion = !reduce(), lowPerf = U.fps < 28; U.mm = new Map(); U.cc = new Map();
    web(x, t);
    // project nodes
    const P = new Map(); for (const n of U.vis) { const p = proj(n.x3, n.y3, n.z3); if (p) P.set(n.id, p); }
    U.P = P;
    const selRel = relSet();
    // edges
    x.lineCap = 'round';
    const parts = []; U.drawnE = [];
    for (const e of U.E) {
      const a = U.N[e.a] || stepById(e.a), b = U.N[e.b] || stepById(e.b), pa = P.get(e.a), pb = P.get(e.b); if (!pa || !pb || !a || !b) continue;
      const dim = (!match(a) || !match(b)) ? 0.12 : selRel && !(selRel.has(e.a) && selRel.has(e.b)) ? 0.16 : 1;
      const w = Math.min(4, 0.6 + Math.log2(1 + e.n) * 0.7) * (e.x ? 1.25 : 1);
      const isStep = e.k === 'step', isPin = e.k === 'pin';
      const base = isStep ? (BKC[e.bk] || '#9fc2ff') : isPin ? '#7f93b8' : e.ref ? '#8a96b0' : e.sug ? '#9aa7c7' : e.hand ? '#7ff0ff' : e.x ? CYAN : '#6f8fd8';
      const al = (isStep ? 0.85 : isPin ? 0.35 : e.ref ? 0.25 : e.sug ? 0.35 : e.hand ? 0.75 : e.x ? 0.55 : 0.32) * dim * fog(pa.d, pb.d);
      x.strokeStyle = hexA(base, al); x.lineWidth = isStep ? Math.max(1, 1.4 * Math.min(1.6, pa.s)) : isPin ? 1 : e.hand ? 1.8 : w; x.setLineDash(isPin ? [2, 3] : e.ref ? [1, 4] : e.sug ? [4, 5] : e.h ? [2, 4] : []);
      x.beginPath(); x.moveTo(pa.x, pa.y);
      let cx = null, cy = null;
      if (!isStep && !isPin && (e.hand || e.x) && (e.hand || a.k === 'dept' || a.k === 'process' || b.k === 'dept' || b.k === 'process')) { const mx = (a.x3 + b.x3) / 2 * 0.55, my = (a.y3 + b.y3) / 2 + 120 + Math.hypot(a.x3 - b.x3, a.z3 - b.z3) * 0.12, mz = (a.z3 + b.z3) / 2 * 0.55; const pm = proj(mx, my, mz); if (pm) { cx = pm.x; cy = pm.y; } }
      if (cx !== null) x.quadraticCurveTo(cx, cy, pb.x, pb.y); else x.lineTo(pb.x, pb.y);
      x.stroke(); if (dim > 0.5) U.drawnE.push([e, pa, pb, cx, cy]);
      if (isStep && dim > 0.5 && pa.s > 0.45) { const ang = Math.atan2(pb.y - (cy ?? pa.y), pb.x - (cx ?? pa.x)), rr2 = 6 * Math.min(1.4, pb.s), bx = pb.x - Math.cos(ang) * 6 * pb.s, by = pb.y - Math.sin(ang) * 6 * pb.s; x.fillStyle = hexA(base, al); x.beginPath(); x.moveTo(bx, by); x.lineTo(bx - Math.cos(ang - 0.45) * rr2, by - Math.sin(ang - 0.45) * rr2); x.lineTo(bx - Math.cos(ang + 0.45) * rr2, by - Math.sin(ang + 0.45) * rr2); x.closePath(); x.fill();
        if (e.lb && pa.s > 0.9) { const mx = (pa.x + pb.x) / 2, my = (pa.y + pb.y) / 2; x.font = '600 9.5px "Segoe UI",Arial,sans-serif'; const tw = x.measureText(e.lb).width + 8; x.fillStyle = 'rgba(3,10,26,.85)'; rr(x, mx - tw / 2, my - 7, tw, 14, 7); x.fill(); x.fillStyle = BKC[e.bk] || '#cfe0ff'; x.textBaseline = 'middle'; x.fillText(e.lb, mx - tw / 2 + 4, my); } }
      if (U.mode === 'bridges' && a.k === 'dept' && b.k === 'dept' && dim > 0.5 && e.n > 2) { const mx = cx !== null ? 0.25 * pa.x + 0.5 * cx + 0.25 * pb.x : (pa.x + pb.x) / 2, my = cx !== null ? 0.25 * pa.y + 0.5 * cy + 0.25 * pb.y : (pa.y + pb.y) / 2; x.font = '600 10px "Segoe UI",Arial,sans-serif'; x.fillStyle = 'rgba(4,12,30,.8)'; const tw = x.measureText(String(e.n)).width + 8; rr(x, mx - tw / 2, my - 8, tw, 16, 8); x.fill(); x.fillStyle = '#bff6ff'; x.textBaseline = 'middle'; x.fillText(String(e.n), mx - tw / 2 + 4, my); }
      if (motion && !lowPerf && dim > 0.5 && !e.sug && !e.ref && !isPin && parts.length < 520) parts.push([pa, pb, cx, cy, e]);
    }
    x.setLineDash([]);
    // flow particles (direction = hand-over direction)
    if (parts.length) {
      for (const [pa, pb, cx, cy, e] of parts) {
        const k = e.k === 'step' ? 1 : Math.min(3, 1 + Math.floor(Math.log2(1 + e.n))), sp = e.k === 'step' ? 0.00035 : e.x ? 0.00018 : 0.00012;
        for (let i = 0; i < k; i++) {
          const u = ((t * sp) + i / k + (hashN(e.a + e.b) % 100) / 100) % 1;
          let px, py; if (cx !== null) { const v = 1 - u; px = v * v * pa.x + 2 * v * u * cx + u * u * pb.x; py = v * v * pa.y + 2 * v * u * cy + u * u * pb.y; } else { px = pa.x + (pb.x - pa.x) * u; py = pa.y + (pb.y - pa.y) * u; }
          const c = e.x ? '#bff6ff' : '#9fb8ff', r = e.x ? 2.4 : 1.8;
          x.drawImage(sprite(c), px - r * 3, py - r * 3, r * 6, r * 6);
        }
      }
    }
    // nodes, back to front
    const order = [...U.vis].filter(n => P.has(n.id)).sort((a, b) => P.get(b.id).d - P.get(a.id).d);
    const labels = [];
    for (const n of order) {
      const p = P.get(n.id), m = match(n), dim = !m ? 0.18 : selRel && !selRel.has(n.id) ? 0.35 : 1;
      const base = { company: 30, dept: 15, process: 9.5, cluster: 7, doc: 5.4, gate: 4.2, step: 5, pstep: 5 }[n.k] || 5;
      let r = Math.max(1.6, base * p.s * 1.0); if (n.k === 'company') r = Math.max(14, r);
      const c = col(n), fo = fog(p.d) * dim;
      x.globalAlpha = fo;
      x.drawImage(sprite(c), p.x - r * 3.2, p.y - r * 3.2, r * 6.4, r * 6.4);
      const hh = U.H && U.H[n.id], hollow = (U.mode === 'rag' || U.mode === 'blockers') && hh && hh.basis !== 'actual' && n.k !== 'gate';
      x.fillStyle = n.ok === false ? '#1b2540' : hollow ? 'rgba(8,16,40,.92)' : hexA(c, 0.9);
      x.strokeStyle = hexA(c, 1); x.lineWidth = n.id === U.sel ? 2.4 : 1.2;
      x.beginPath();
      const st = (n.k === 'step' || n.k === 'pstep') ? stp(n) : null, shp = st ? (st.t === 'task' ? st.m : st.t) : null;
      if (n.k === 'gate' || shp === 'decision') { x.moveTo(p.x, p.y - r * 1.3); x.lineTo(p.x + r * 1.3, p.y); x.lineTo(p.x, p.y + r * 1.3); x.lineTo(p.x - r * 1.3, p.y); x.closePath(); }
      else if (shp === 'start') { rr(x, p.x - r * 1.5, p.y - r * 0.75, r * 3, r * 1.5, r * 0.75); }
      else if (shp === 'end') { x.arc(p.x, p.y, r * 0.95, 0, TAU); x.moveTo(p.x + r * 0.5, p.y); x.arc(p.x, p.y, r * 0.5, 0, TAU); }
      else if (shp === 'document') { const w = r * 1.1; x.moveTo(p.x - w, p.y - w); x.lineTo(p.x + w * 0.45, p.y - w); x.lineTo(p.x + w, p.y - w * 0.45); x.lineTo(p.x + w, p.y + w); x.lineTo(p.x - w, p.y + w); x.closePath(); }
      else if (shp === 'system') { rr(x, p.x - r * 0.9, p.y - r * 0.9, r * 1.8, r * 1.8, r * 0.35); }
      else if (shp === 'automated') { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; x[i ? 'lineTo' : 'moveTo'](p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } x.closePath(); }
      else if (shp === 'external') { x.setLineDash([2, 2]); x.arc(p.x, p.y, r * 0.8, 0, TAU); }
      else if (n.k === 'doc') { const w = r * 0.85; x.moveTo(p.x - w, p.y - w * 1.2); x.lineTo(p.x + w * 0.4, p.y - w * 1.2); x.lineTo(p.x + w, p.y - w * 0.6); x.lineTo(p.x + w, p.y + w * 1.2); x.lineTo(p.x - w, p.y + w * 1.2); x.closePath(); }
      else if (n.k === 'process') { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; x[i ? 'lineTo' : 'moveTo'](p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } x.closePath(); }
      else if (n.k === 'cluster') { x.rect(p.x - r * 0.8, p.y - r * 0.8, r * 1.6, r * 1.6); }
      else x.arc(p.x, p.y, r * (n.k === 'company' ? 0.55 : 0.62), 0, TAU);
      x.fill(); x.stroke(); x.setLineDash([]);
      if (shp === 'automated' && p.s > 0.6) { x.fillStyle = '#031022'; x.font = `700 ${Math.max(7, r * 1.1)}px Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('⚙', p.x, p.y + 0.5); x.textAlign = 'left'; }
      if (shp === 'system' && p.s > 0.6) { x.strokeStyle = '#031022'; x.lineWidth = 1; x.strokeRect(p.x - r * 0.45, p.y - r * 0.35, r * 0.9, r * 0.6); }
      if (st && st.rec && shp !== 'document') { x.fillStyle = '#c4a5ff'; x.fillRect(p.x + r * 0.7, p.y - r * 1.3, r * 0.7, r * 0.85); }
      if (n.k === 'company') core(x, p, r, t);
      if (n.k === 'dept') { x.strokeStyle = hexA(c, 0.5); x.lineWidth = 1; x.beginPath(); x.arc(p.x, p.y, r * 1.05 + Math.sin(t / 700 + hashN(n.id)) * (motion ? 1.5 : 0), 0, TAU); x.stroke(); }
      // health ring (RAG modes): solid = verified, dashed = predicted
      const h = U.H && U.H[n.id];
      if (h && (U.mode === 'rag' || U.mode === 'blockers' || U.mode === 'company' || U.mode === 'dept') && n.k !== 'company' && h.rag !== 'grey' && !(U.mode !== 'rag' && h.basis !== 'actual')) {
        x.strokeStyle = RAGC[h.rag]; x.lineWidth = 1.6; x.setLineDash(h.basis === 'actual' ? [] : [2, 3]); x.beginPath(); x.arc(p.x, p.y, r * 0.98 + 3, 0, TAU); x.stroke(); x.setLineDash([]);
        if (h.basis === 'actual' && h.rag === 'red') pulse(x, p, r, t, RAGC.red);
      }
      // live work: gold pulse
      if (U.liveUp && U.liveUp[n.id] && n.k !== 'company') pulse(x, p, r, t, LIVE, true);
      if (n.id === U.sel) { x.strokeStyle = '#ffffff'; x.lineWidth = 1.4; x.setLineDash([3, 3]); x.beginPath(); x.arc(p.x, p.y, r * 1.2 + 7, (t / 900) % TAU, (t / 900) % TAU + TAU * 0.8); x.stroke(); x.setLineDash([]); }
      x.globalAlpha = 1;
      // label policy: always depts/company; processes when close or relevant; docs when expanded parent and close
      const want = n.k === 'dept' || n.k === 'company' || n.id === U.sel || n.id === U.hover || (selRel ? selRel.has(n.id) && n.k !== 'gate' && (n.k !== 'step' && n.k !== 'pstep' || p.s > 0.55) : false) || (!selRel && (
        (n.k === 'process' && (p.s > 0.5 || U.mode === 'e2e')) || (n.k === 'cluster' && p.s > 0.6) || (n.k === 'doc' && p.s > 0.8) || ((n.k === 'step' || n.k === 'pstep') && p.s > 1.05) || (n.k === 'gate' && p.s > 1.6)));
      if (want && m) labels.push([n, p, r, fo]);
    }
    // labels with collision avoidance
    const boxes = []; x.textBaseline = 'middle';
    const small = W < 700;
    for (const [n, p, r, fo] of labels.sort((a, b) => prio(b[0]) - prio(a[0]))) {
      const isD = n.k === 'dept' || n.k === 'company', fs = isD ? (small ? 11 : 12.5) : (small ? 10 : 11.5);
      x.font = `${isD ? 700 : 500} ${fs}px "Segoe UI",Inter,Roboto,Arial,sans-serif`;
      let txt = n.k === 'dept' ? n.l.toUpperCase() : n.k === 'process' ? n.id + '  ' + n.l : n.k === 'doc' ? n.id + '  ' + n.l : n.k === 'company' ? 'CRUX' : n.l;
      if ((n.k === 'step' || n.k === 'pstep') && txt.length > 46 && n.id !== U.sel) txt = txt.slice(0, 44) + '…';
      const maxw = isD ? 230 : n.id === U.sel ? 320 : (n.k === 'step' || n.k === 'pstep') ? 190 : 210; while (x.measureText(txt).width > maxw && txt.length > 8) txt = txt.slice(0, -2); if (txt !== (n.k === 'dept' ? n.l.toUpperCase() : txt)) {}
      if (x.measureText(txt).width >= maxw) txt += '…';
      const w = x.measureText(txt).width + 12, hh = fs + 8, lx = p.x + (n.k === 'company' ? -w / 2 : r + 6), ly = p.y + (n.k === 'company' ? r + 16 : 0);
      const bx = [lx, ly - hh / 2, w, hh]; if (n.id !== U.sel && boxes.some(b => b[0] < bx[0] + bx[2] && b[0] + b[2] > bx[0] && b[1] < bx[1] + bx[3] && b[1] + b[3] > bx[1])) continue;
      boxes.push(bx); x.globalAlpha = Math.min(1, fo + 0.25);
      x.fillStyle = n.id === U.sel ? 'rgba(20,60,110,.92)' : 'rgba(4,12,30,.72)'; rr(x, bx[0], bx[1], bx[2], bx[3], 6); x.fill();
      x.strokeStyle = hexA(col(n), n.id === U.sel ? 0.9 : 0.35); x.lineWidth = 1; x.stroke();
      x.fillStyle = isD ? '#e8f4ff' : '#cfe0ff'; x.fillText(txt, lx + 6, ly + 0.5);
      if (n.k === 'process' && ((U.mode === 'raci' && p.s > 0.75) || n.id === U.sel || n.id === U.hover) && n.x && n.x.tag) { raciTag(x, n.x.tag, lx, ly + hh / 2 + 3); boxes.push([lx, ly + hh / 2 + 3, 260, 15]); }
      x.globalAlpha = 1;
    }
    // HUD frame
    hud(x, t);
  }
  function prio(n) { return n.id === U.sel ? 99 : n.k === 'company' ? 90 : n.k === 'dept' ? 80 : n.id === U.hover ? 70 : n.k === 'process' ? 50 : n.k === 'cluster' ? 40 : 30; }
  function raciTag(x, tag, lx, ly) {
    x.font = '600 9.5px "Segoe UI",Inter,Arial,sans-serif'; let cx = lx;
    for (const [k, v, c] of [['R', tag.R, '#7dd3fc'], ['A', tag.A, '#fcd34d']]) { if (!v) continue; const s = k + ' · ' + String(v).slice(0, 26), w = x.measureText(s).width + 10; x.fillStyle = hexA(c, 0.16); rr(x, cx, ly, w, 15, 7); x.fill(); x.strokeStyle = hexA(c, 0.6); x.stroke(); x.fillStyle = c; x.fillText(s, cx + 5, ly + 8); cx += w + 4; }
  }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function fog(d1, d2) { const d = d2 ? (d1 + d2) / 2 : d1, c = U.cam.dist; return Math.max(0.22, Math.min(1, 1.35 - (d - c * 0.55) / (c * 1.6))); }
  function hashN(s) { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
  function pulse(x, p, r, t, c, live) {
    if (reduce()) { x.strokeStyle = hexA(c, 0.9); x.lineWidth = 2; x.beginPath(); x.arc(p.x, p.y, r + 6, 0, TAU); x.stroke(); return; }
    const k = ((t + hashN(p.x | 0)) % 1600) / 1600; x.strokeStyle = hexA(c, (1 - k) * 0.9); x.lineWidth = live ? 2 : 1.6; x.beginPath(); x.arc(p.x, p.y, r + 3 + k * (live ? 16 : 12), 0, TAU); x.stroke();
  }
  function core(x, p, r, t) {
    const m = reduce() ? 0 : t / 1000;
    for (let i = 0; i < 3; i++) { x.strokeStyle = hexA(CYAN, 0.45 - i * 0.12); x.lineWidth = 1; x.beginPath(); x.ellipse(p.x, p.y, r * (1.3 + i * 0.55), r * (0.42 + i * 0.16), m * (0.3 + i * 0.17) + i, 0, TAU); x.stroke(); }
    x.fillStyle = 'rgba(190,245,255,.9)'; x.beginPath(); x.arc(p.x, p.y, r * 0.28, 0, TAU); x.fill();
  }
  function web(x, t) {
    // the "web": concentric rings through departments and processes, spokes to every department, height rings for the layer dimension
    const nd = U.data.depts.length, rings = [330, 455, 600, 678, 756], m = reduce() ? 0 : t;
    x.lineWidth = 1;
    for (const R of rings) {
      x.strokeStyle = hexA(CYAN, R === 330 ? 0.16 : 0.07); x.beginPath(); let first = true;
      for (let i = 0; i <= nd * 4; i++) { const a = i / (nd * 4) * TAU, p = proj(Math.cos(a) * R, 0, Math.sin(a) * R); if (!p) { first = true; continue; } if (first) { x.moveTo(p.x, p.y); first = false; } else x.lineTo(p.x, p.y); }
      x.stroke();
    }
    for (let i = 0; i < nd; i++) { const a = i / nd * TAU, p0 = proj(0, 0, 0), p1 = proj(Math.cos(a) * 800, 0, Math.sin(a) * 800); if (!p0 || !p1) continue; const g = x.createLinearGradient(p0.x, p0.y, p1.x, p1.y); g.addColorStop(0, hexA(CYAN, 0.28)); g.addColorStop(1, hexA(CYAN, 0)); x.strokeStyle = g; x.beginPath(); x.moveTo(p0.x, p0.y); x.lineTo(p1.x, p1.y); x.stroke(); }
    // slow outer halo with ticks (HUD)
    const R = 900, rot = m * 0.00003; x.strokeStyle = hexA(CYAN, 0.12); x.beginPath(); let f = true;
    for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU + rot, p = proj(Math.cos(a) * R, -40, Math.sin(a) * R); if (!p) { f = true; continue; } if (f) { x.moveTo(p.x, p.y); f = false; } else x.lineTo(p.x, p.y); } x.stroke();
    for (let i = 0; i < 72; i++) { const a = i / 72 * TAU + rot, p = proj(Math.cos(a) * R, -40, Math.sin(a) * R), q = proj(Math.cos(a) * (R + (i % 6 ? 14 : 34)), -40, Math.sin(a) * (R + (i % 6 ? 14 : 34))); if (!p || !q) continue; x.strokeStyle = hexA(CYAN, i % 6 ? 0.1 : 0.22); x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); }
  }
  function hud(x, t) {
    const W = U.W, H = U.Hh; x.strokeStyle = hexA(CYAN, 0.25); x.lineWidth = 1;
    const k = 18; for (const [a, b, sx, sy] of [[10, 10, 1, 1], [W - 10, 10, -1, 1], [10, H - 10, 1, -1], [W - 10, H - 10, -1, -1]]) { x.beginPath(); x.moveTo(a, b + sy * k); x.lineTo(a, b); x.lineTo(a + sx * k, b); x.stroke(); }
  }
  function relSet() {
    if (!U.sel) return null; const s = new Set([U.sel, 'CRUX']); const n = U.N[U.sel]; if (!n) return s;
    const addStrand = pid => { (U.strand[pid] || []).forEach(x => s.add(x)); s.add(pid); for (const d of (U.N[pid] && U.N[pid].x && U.N[pid].x.docs) || []) if (U.N[d]) { s.add(d); (U.kids[d] || []).forEach(x => s.add(x)); } };
    if (n.k === 'process') addStrand(n.id);
    if (n.k === 'step' || n.k === 'pstep') { if (n.proc) addStrand(n.proc); else { s.add(n.p); (U.kids[n.p] || []).forEach(x => s.add(x)); const d = U.N[n.p]; if (d && d.base) s.add(d.base); } }
    if (n.k === 'doc') { (U.kids[n.id] || []).forEach(x => s.add(x)); if (n.base) s.add(n.base); }
    if (n.k === 'dept') for (const k of U.kids[n.id] || []) { s.add(k); if (U.N[k].k === 'process') addStrand(k); }
    if (n.p) s.add(n.p);
    const base = new Set(s); for (const e of U.E) { if (e.k === 'step' || e.k === 'pin') continue; if (base.has(e.a)) s.add(e.b); else if (base.has(e.b)) s.add(e.a); }
    return s;
  }
  function hit(mx, my) {
    let best = null, bd = 1e9;
    for (const n of U.vis || []) { const p = U.P && U.P.get(n.id); if (!p) continue; const base = { company: 30, dept: 15, process: 9.5, cluster: 7, doc: 5.4, gate: 4.2, step: 5, pstep: 5 }[n.k] || 5; const r = Math.max(9, base * p.s * 1.1 + 6); const d = Math.hypot(p.x - mx, p.y - my); if (d < r && d - (n.k === 'dept' ? 4 : 0) < bd) { bd = d; best = n.id; } }
    return best;
  }
  function hitEdge(mx, my) {
    let best = null, bd = 7;
    for (const [e, pa, pb, cx, cy] of U.drawnE || []) for (let i = 0; i <= 16; i++) { const u = i / 16, v = 1 - u; const px = cx !== null ? v * v * pa.x + 2 * v * u * cx + u * u * pb.x : pa.x + (pb.x - pa.x) * u, py = cx !== null ? v * v * pa.y + 2 * v * u * cy + u * u * pb.y : pa.y + (pb.y - pa.y) * u; const d = Math.hypot(px - mx, py - my); if (d < bd) { bd = d; best = e; } }
    return best;
  }
  function bundle(e) {
    if (!e.ids.length) return;
    if (e.ids.length === 1) return edgePanel(e.ids[0]);
    const nm = id => U.N[id] ? (id.startsWith('D:') ? U.N[id].l : id + ' ' + U.N[id].l) : id, P = $('#unip');
    const rows = e.ids.map(id => U.data.edges.find(x => x.id === id)).filter(Boolean);
    P.innerHTML = `<button class="up-close" aria-label="Close">×</button><div class="up-h"><small>${e.x ? 'BRIDGE BETWEEN DEPARTMENTS' : 'CONNECTIONS'}</small><h3>${E(nm(e.a))} → ${E(nm(e.b))}</h3></div>
      <p class="small">${e.n} documented connection${e.n > 1 ? 's' : ''}${e.n > rows.length ? ` (first ${rows.length} listed)` : ''}. Open one to see why they are linked, what is handed over, by whom, the trigger, approval, TAT and what happens if it fails.</p>
      <div class="up-sec">${rows.map(x => `<button class="up-link${x.x ? ' x' : ''}" data-edge="${E(x.id)}"><b>${E(KIND_TXT[x.k] || x.k)}</b> ${E(nm(x.a))} → ${E(nm(x.b))}</button>`).join('')}</div>`;
    P.classList.add('on'); P.classList.remove('peek'); wirePanel();
  }
  function tip(id, m) {
    const el = $('#unitip'); if (!el) return; const n = id && (U.N[id] || stepById(id));
    if (!n || window.matchMedia('(hover: none)').matches) { el.hidden = true; return; }
    const h = U.H && U.H[id];
    el.innerHTML = `<b>${E(n.k === 'gate' ? 'Decision' : n.k === 'step' ? 'Step' : n.id.startsWith('D:') ? 'Department' : n.id)}</b> ${E(n.l)}<br><small>${E(kindName(n))}${n.d ? ' · ' + E(dName(n.d)) : ''}${h ? ' · ' + ragTxt(h) : ''}${U.liveUp && U.liveUp[id] ? ' · ● being worked on' : ''}${n.ok === false ? ' · summary only' : ''}</small>`;
    el.style.left = Math.min(U.W - 260, m.x + 14) + 'px'; el.style.top = (m.y + 14) + 'px'; el.hidden = false;
  }
  function mini() {
    const c = $('#unimini'); if (!c) return; const x = c.getContext('2d'); x.clearRect(0, 0, 150, 150); x.fillStyle = 'rgba(4,12,30,.75)'; x.beginPath(); x.arc(75, 75, 74, 0, TAU); x.fill();
    x.strokeStyle = hexA(CYAN, 0.3); x.beginPath(); x.arc(75, 75, 74, 0, TAU); x.stroke();
    const s = 75 / 900;
    for (const n of U.vis || []) { if (n.k === 'gate' || n.k === 'step' || n.k === 'pstep') continue; const px = 75 + n.x3 * s, pz = 75 + n.z3 * s; x.fillStyle = col(n); x.globalAlpha = n.k === 'doc' ? 0.6 : 1; x.beginPath(); x.arc(px, pz, n.k === 'dept' ? 3.5 : n.k === 'company' ? 4 : n.k === 'process' ? 1.8 : 1.1, 0, TAU); x.fill(); }
    x.globalAlpha = 1;
    const cx = 75 + U.cam.tx * s, cz = 75 + U.cam.tz * s, a = U.cam.yaw, v = Math.min(70, U.cam.dist * s * 0.55);
    x.strokeStyle = '#fff'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(cx, cz); x.lineTo(cx + Math.sin(a - 0.45) * v, cz - Math.cos(a - 0.45) * v); x.moveTo(cx, cz); x.lineTo(cx + Math.sin(a + 0.45) * v, cz - Math.cos(a + 0.45) * v); x.stroke();
  }

  /* ---------------- panels ---------------- */
  const kindName = n => ({ company: 'Company', dept: 'Department', process: 'End-to-end process', cluster: 'Document group', doc: (n.pub && LAYN[n.pub.layer]) || 'Document', gate: 'Decision gate', step: 'Process step', pstep: 'End-to-end process step' }[n.k] || n.k);
  const dName = k => (U.data.depts.find(d => d.key === k) || {}).label || k;
  const ragTxt = h => ({ red: 'Red', amber: 'Amber', green: 'Green', grey: 'Awaiting validation' }[h.rag]) + (h.rag === 'grey' ? '' : h.basis === 'actual' ? ' (verified)' : ' (predicted)');
  function ragBlock(id) {
    const h = U.H && U.H[id]; if (!h) return '';
    return `<div class="up-rag r-${h.rag}"><span class="dot"></span><b>${ragTxt(h)}</b>${h.of ? `<small> · ${h.n || 0} of ${h.of} documents verified</small>` : ''}
      <ul>${h.ev.slice(0, 6).map(e => `<li><span class="tag b-${e.basis}">${e.basis === 'actual' ? 'Actual' : e.basis === 'predicted' ? 'Predicted' : 'Awaiting validation'}</span> ${E(e.why)}</li>`).join('')}</ul>
      <details><summary>How health is worked out</summary><p class="small">Red: a department head says it is not done, an item has been open more than 7 days, or an automated change failed. Amber: practice differs or is partial, a change or comment is open, or the document changed after its review. Green: confirmed by the department head or approved on the current version. Predicted = the master register's readiness estimate (not verified). Operational case timings are not connected to CRUX Policy yet, so no RAG is based on them.</p></details></div>`;
  }
  function liveBlock(id) {
    const items = []; const add = x => (U.act[x] || []).forEach(i => items.push([x, i]));
    add(id); if (U.N[id] && ['dept', 'process', 'cluster'].includes(U.N[id].k)) for (const n of U.data.nodes) { if (n.k !== 'doc') continue; let y = n.p; while (y) { if (y === id || (U.N[id].k === 'process' && (n.x && (n.x.procs || []).includes(id)))) { add(n.id); break; } y = U.N[y] && U.N[y].p; } }
    if (!items.length) return '';
    return `<div class="up-sec"><h4><span class="lv">●</span> Being worked on now</h4>${items.slice(0, 8).map(([d, i]) => `<button class="up-link" data-go="${E(d)}"><b>${E(d)}</b> ${E(i.txt)}<small>${i.at ? ' · ' + ago(i.at) + ' ago' : ''}</small></button>`).join('')}</div>`;
  }
  function overview() {
    const d = U.data, s = (d.build && d.build.stats) || {}, gaps = d.gaps || [], H = U.H || {};
    const depts = d.depts.map(x => { const id = 'D:' + x.key, h = H[id]; return `<button class="up-row" data-go="${id}"><i style="background:${DCOL[x.key]}"></i><span>${E(x.label)}</span>${h ? `<em class="r-${h.rag}">${h.rag === 'grey' ? '·' : h.rag[0].toUpperCase()}</em>` : ''}${U.liveUp[id] ? '<em class="lv">●</em>' : ''}</button>`; }).join('');
    const bridgeN = new Map(); for (const e of d.edges) if (e.x && e.k !== 'suggested') { const a = deptOf(e.a), b = deptOf(e.b); if (a && b && a !== b) { const k = a + '→' + b; bridgeN.set(k, (bridgeN.get(k) || 0) + 1); } }
    const top = [...bridgeN.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    const red = Object.entries(H).filter(([id, h]) => h.basis === 'actual' && h.rag === 'red' && U.N[id] && U.N[id].k === 'doc');
    $('#unip').innerHTML = `<div class="up-h"><small>COMPANY</small><h3>How Crux works</h3></div>
      <p class="small">${U.view2 === 'map' ? 'The map on the left shows each department, where work passes between them, and – when you open a process or a document – its flowchart: start, steps, decisions with their outcomes, end, who does each step and how. Details of whatever you open appear here. ● marks work happening now. Prefer the spatial view? Use “3D web”.' : 'Every end-to-end process is drawn as its flow – start, steps, decisions and end – fanning out from the department that owns it. Bright arcs hand the outcome of one process to the start of the next. Open a process to see the SOP flows that carry out each step, with their records; open any step for who does it, how (manual, in a system or automated) and what comes next. Gold pulses show work happening now.'}</p>
      <div class="up-kpis"><div><b>${d.depts.length}</b>departments</div><div><b>43</b>processes</div><div><b>${s.bridges ?? '–'}</b>cross-dept hand-offs</div><div><b>${(s.nodes && s.nodes.gate) ?? '–'}</b>decision gates</div></div>
      ${red.length ? `<div class="up-sec"><h4 class="r">Critical now (verified)</h4>${red.slice(0, 6).map(([id, h]) => `<button class="up-link" data-go="${E(id)}"><b>${E(id)}</b> ${E(U.N[id].l)}<small>${E(h.ev[0].why)}</small></button>`).join('')}</div>` : ''}
      ${liveBlockAll()}
      <div class="up-sec"><h4>Departments</h4><div class="up-grid">${depts}</div></div>
      <div class="up-sec"><h4>Busiest hand-offs between departments</h4>${top.map(([k, n]) => `<div class="up-br"><span>${E(dName(k.split('→')[0]))}</span><i>→</i><span>${E(dName(k.split('→')[1]))}</span><b>${n}</b></div>`).join('') || '<p class="small mut">None visible to you.</p>'}</div>
      <div class="up-sec"><h4>Process integrity</h4><p class="small">${gaps.filter(g => !String(g.status).startsWith('Resolved')).length} open gaps · ${gaps.filter(g => String(g.status).startsWith('Resolved')).length} fixed (proposed – confirm in review) · <a href="#" id="upg">open the gap analysis</a></p></div>
      <p class="small mut">Graph version ${E(d.build && d.build.version)} built ${E(dt(d.build && d.build.at))} from the live documents, the process register and the dependency register.</p>`;
    wirePanel(); const mob = window.innerWidth < 700; $('#unip').classList.toggle('peek', mob && !U.ovOpen); if (mob) $('#unip .up-h').onclick = () => { U.ovOpen = !U.ovOpen; $('#unip').classList.toggle('peek', !U.ovOpen); };
    $('#upg') && ($('#upg').onclick = e => { e.preventDefault(); setMode('gaps'); gapList(); });
  }
  function liveBlockAll() {
    const items = Object.entries(U.act || {}).flatMap(([d, is]) => is.map(i => [d, i])).sort((a, b) => new Date(b[1].at || 0) - new Date(a[1].at || 0));
    if (!items.length) return `<div class="up-sec"><h4><span class="lv">●</span> Being worked on now</h4><p class="small mut">Nothing in progress in your departments at the moment.</p></div>`;
    return `<div class="up-sec"><h4><span class="lv">●</span> Being worked on now</h4>${items.slice(0, 8).map(([d, i]) => `<button class="up-link" data-go="${E(d)}"><b>${E(d)}</b> ${E(i.txt)}<small>${i.at ? ' · ' + ago(i.at) + ' ago' : ''}</small></button>`).join('')}</div>`;
  }
  function wirePanel() {
    const P = $('#unip'); P.classList.add('on');
    P.querySelectorAll('[data-go]').forEach(b => b.onclick = e => { e.preventDefault(); const id = b.dataset.go; if (U.N[id] || stepById(id)) focus(id); });
    P.querySelectorAll('[data-gap]').forEach(b => b.onclick = e => { e.preventDefault(); U.gapOpen = b.dataset.gap; U.gf = { pri: '', cls: '', st: '' }; U.sel = null; setMode('gaps'); gapList(); });
    P.querySelectorAll('[data-edge]').forEach(b => b.onclick = e => { e.preventDefault(); edgePanel(b.dataset.edge); });
    P.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { const a = b.dataset.x; if (a === 'expand') toggle(U.sel); if (a === 'steps') showSteps(U.sel); if (a === 'close') { U.sel = null; overview(); crumbs(); if (U.map && U.view2 === 'map') U.map.render(); } if (a === 'doc') location.hash = '#documents/' + U.sel; if (a === 'req') raise(U.sel); if (a === 'map') { U.view2 = 'map'; try { localStorage.setItem('crux_uni_view', 'map'); } catch (x) { /* private mode */ } applyView(); } });
    const cl = P.querySelector('.up-close'); if (cl) cl.onclick = () => { U.sel = null; P.classList.remove('on'); overview(); crumbs(); if (window.innerWidth < 700) P.classList.remove('on'); if (U.map && U.view2 === 'map') U.map.render(); };
    if (U.view2 === 'map' && window.innerWidth < 700 && U.sel) {   // on phones the map is the main view: details start folded, tap the title to open
      if (U.peekSel !== U.sel) { P.classList.add('peek'); U.peekSel = U.sel; }
      const h = P.querySelector('.up-h'); if (h) h.onclick = () => P.classList.toggle('peek');
    }
  }
  async function panel() {
    const id = U.sel, n = U.N[id] || stepById(id), P = $('#unip'); if (!n) return overview(); P.classList.remove('peek');
    if (U.mode === 'gaps' && n.k !== 'step') { /* gap context first */ }
    const head = `<button class="up-close" aria-label="Close">×</button><div class="up-h"><small>${E(kindName(n).toUpperCase())}${n.d ? ' · ' + E(dName(n.d).toUpperCase()) : ''}</small><h3>${n.k === 'doc' || n.k === 'process' ? `<span class="id">${E(n.id)}</span> ` : ''}${E(n.l)}</h3></div>${U.map && U.view2 !== 'map' ? '<button class="ubtn pri up-map" data-x="map">▦ Show as a diagram</button>' : ''}`;
    if (n.k === 'company') return overview();
    if (n.k === 'dept') {
      const k = n.id.slice(2), ps = (U.kids[id] || []).filter(x => U.N[x].k === 'process'), cl = (U.kids[id] || []).filter(x => U.N[x].k === 'cluster');
      const hid = (U.data.hidden || {})[k], mine = (U.data.me.scope || []).includes(k);
      const br = new Map(); for (const e of U.data.edges) if (e.x && e.k !== 'suggested') { const a = deptOf(e.a), b = deptOf(e.b); if (a === k && b !== k) br.set('→ ' + b, (br.get('→ ' + b) || 0) + 1); if (b === k && a !== k) br.set('← ' + a, (br.get('← ' + a) || 0) + 1); }
      P.innerHTML = head + `${ragBlock(id)}${liveBlock(id)}
        <div class="up-sec"><h4>End-to-end processes owned here (${ps.length})</h4>${ps.map(p => `<button class="up-link" data-go="${p}"><b>${p}</b> ${E(U.N[p].l)}</button>`).join('') || '<p class="small mut">None – this department takes part in processes owned elsewhere.</p>'}</div>
        <div class="up-sec"><h4>Documents</h4>${mine ? cl.map(c => `<button class="up-link" data-go="${c}"><b>${E(U.N[c].pub.layer)}</b> ${E(U.N[c].l)} <small>(${(U.kids[c] || []).length})</small></button>`).join('') : `<p class="small">${hid || 0} documents – visible to this department and management only.</p>`}</div>
        <div class="up-sec"><h4>Hand-offs with other departments</h4>${[...br.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([x, c]) => `<div class="up-br"><span>${E(x[0])}</span><span>${E(dName(x.slice(2)))}</span><b>${c}</b></div>`).join('') || '<p class="small mut">None visible.</p>'}</div>
        <div class="row"><button class="ubtn pri" data-x="expand">${U.open.has(id) ? 'Collapse' : 'Expand'}</button></div>`;
      return wirePanel();
    }
    if (n.k === 'cluster') {
      const ds = (U.kids[id] || []);
      P.innerHTML = head + `<p class="small">${ds.length} ${E(LAYN[n.pub.layer] || 'documents')} of ${E(dName(n.d))} that are not part of an end-to-end process owned by this department.</p>${liveBlock(id)}
        <div class="up-sec">${ds.map(x => `<button class="up-link" data-go="${x}"><b>${x}</b> ${E(U.N[x].l)}${U.liveUp[x] ? ' <em class="lv">●</em>' : ''}</button>`).join('')}</div>`;
      return wirePanel();
    }
    if (n.k === 'step' || n.k === 'pstep') {
      const t = stp(n), doc = n.k === 'step' ? U.N[n.p] : null, pid = n.proc || (n.k === 'pstep' ? n.p : (doc && (doc.base ? U.N[doc.base] && U.N[doc.base].proc : (doc.x && doc.x.procs || [])[0])));
      const nx = (U.data.edges || []).filter(e => e.a === n.id && (e.k === 'step' || e.k === 'pflow')).map(e => [U.N[e.b], e.lb, e.bk]).filter(x => x[0]);
      const pv = (U.data.edges || []).filter(e => e.b === n.id && (e.k === 'step' || e.k === 'pflow')).map(e => [U.N[e.a], e.lb]).filter(x => x[0]);
      const sib = n.k === 'step' ? (U.kids[n.p] || []).filter(x => U.N[x].k === 'step') : (U.kids[n.p] || []).filter(x => U.N[x].k === 'pstep');
      const recs = doc ? U.data.nodes.filter(r => r.k === 'doc' && r.x && r.x.rec === doc.id) : [];
      const live = doc && (U.act[doc.id] || []);
      const shp = t.t === 'task' ? t.m : t.t;
      P.innerHTML = head + `<div class="up-el"><span class="el el-${E(shp)}"></span><b>${E(ELN[shp] || shp)}</b>${t.t === 'task' ? '' : ` · ${E(ELN[t.m] || '')}`}${t.rec ? ' · <span class="tag b-predicted">creates or uses a record</span>' : ''}</div>
        <p class="small">Step ${(sib.indexOf(n.id)) + 1} of ${sib.length} in ${doc ? `<button class="up-inline" data-go="${E(doc.id)}">${E(doc.id)} ${E(doc.l)}</button>` : `the end-to-end process <button class="up-inline" data-go="${E(n.p)}">${E(n.p)} ${E((U.N[n.p] || {}).l || '')}</button>`}${pid && doc ? ` · part of <button class="up-inline" data-go="${E(pid)}">${E(pid)}</button>` : ''}</p>
        ${live && live.length ? `<div class="up-sec"><h4><span class="lv">●</span> Being worked on now</h4>${live.map(i => `<p class="small">${E(i.txt)}${i.at ? ' · ' + ago(i.at) + ' ago' : ''}</p>`).join('')}</div>` : ''}
        <dl class="up-dl">${n.k === 'step' ? `<dt>Who does it</dt><dd>${E(t.lane || t.by || 'Not shown in the map')} <small>${t.lane ? '(Responsible – lane of the process map)' : t.by ? '(named for this decision – proposed)' : ''}</small></dd>
        <dt>Accountable</dt><dd>${E((doc && doc.x && doc.x.tag && doc.x.tag.A) || 'Not documented')} <small>(document RACI${doc && doc.x && doc.x.tag && t.lane && doc.x.tag.A !== t.lane ? ' – responsibility changes from the step to the accountable role' : ''})</small></dd>` : '<dt>Detail</dt><dd>This is the process register\'s summary of the step. The full process map with every decision is visible to the departments that run it.</dd>'}
        <dt>How it is done</dt><dd>${E(ELN[t.m] || '')}<small> – classified from the step wording; confirm in review</small></dd>
        <dt>Comes after</dt><dd>${pv.map(([s2, l]) => `<button class="up-inline" data-go="${E(s2.id)}">${l ? '<b>' + E(l) + '</b> · ' : ''}${E(s2.l)}</button>`).join('<br>') || 'Starts the process'}</dd>
        <dt>Goes next</dt><dd>${nx.map(([s2, l, bk]) => `<button class="up-inline" data-go="${E(s2.id)}">${l ? `<b style="color:${BKC[bk] || '#cfe0ff'}">${E(l)}</b> → ` : ''}${E(s2.l)}</button>`).join('<br>') || 'Process ends here'}</dd>
        ${recs.length ? `<dt>Records</dt><dd>${recs.map(r => `<button class="up-inline" data-go="${E(r.id)}">${E(r.id)} ${E(r.l)}</button>`).join('<br>')}</dd>` : ''}
        ${doc && doc.x && doc.x.tat ? `<dt>Time limits</dt><dd>${doc.x.tat} in ${E(doc.id)} – open the document panel for each one</dd>` : ''}</dl>`;
      return wirePanel();
    }
    P.innerHTML = head + '<p class="small mut">Loading…</p>'; P.classList.add('on');
    if (n.ok === false) {
      let det = '';
      if (n.k === 'process') det = `<p class="small">${E(n.pub.output || '')}</p><p class="small"><b>Departments involved:</b> ${(n.ds || []).map(dName).map(E).join(', ')}</p>`;
      P.innerHTML = head + det + `<div class="up-note">The details of this ${n.k === 'process' ? 'process' : 'item'} belong to ${E(dName(n.d))}. You can see that it exists and how it connects; its documents, owners and status are visible to that department and management.</div>${edgesBlock(id)}`;
      return wirePanel();
    }
    let d; try { d = U.nodeCache[id] || (U.nodeCache[id] = await rpc('gq_universe_node', { p_k: S.k, p_id: id })); } catch (e) { P.innerHTML = head + `<div class="up-note">${E(e.message)}</div>`; return wirePanel(); }
    if (U.sel !== id) return;
    const x = d.det || {};
    if (n.k === 'process') {
      const docs = (x.docs || []).filter(q => U.N[q]);
      P.innerHTML = head + `${tagHTML(x.tag)}${ragBlock(id)}${liveBlock(id)}
        <dl class="up-dl"><dt>Purpose / flow</dt><dd>${E(x.flow)}</dd><dt>Trigger (input)</dt><dd>${E(x.trigger)}</dd><dt>Output</dt><dd>${E(x.output)}</dd>
        <dt>Process owner</dt><dd>${E(x.owner || 'Not documented')} <small>${E(x.owner_src)}</small></dd>
        <dt>Departments</dt><dd>${(n.ds || []).map(dName).map(E).join(', ')}</dd>
        <dt>Comes after</dt><dd>${(x.up || []).map(p => `<button class="up-inline" data-go="${p}">${p} ${E((U.N[p] || {}).l || '')}</button>`).join('<br>') || 'Starts the chain'}</dd>
        <dt>Leads to</dt><dd>${(x.down || []).map(p => `<button class="up-inline" data-go="${p}">${p} ${E((U.N[p] || {}).l || '')}</button>`).join('<br>') || 'Not documented'}</dd>
        <dt>Key control</dt><dd>${E(x.control)}</dd></dl>
        ${raciFn(x.raci)}
        <div class="up-sec"><h4>Documents (${docs.length})</h4>${docs.map(q => `<button class="up-link" data-go="${q}"><b>${q}</b> ${E(U.N[q].l)}${U.N[q].x && U.N[q].x.gates ? ` <small>· ${U.N[q].x.gates} decision${U.N[q].x.gates > 1 ? 's' : ''}</small>` : ''}</button>`).join('')}</div>
        ${gapsBlock(d.gaps)}${edgesBlock(id)}
        <p class="small mut">Source: ${E(d.src)}. Escalation route: see the documents' TAT and escalation entries; no process-level escalation is documented.</p>`;
      return wirePanel();
    }
    if (n.k === 'doc') {
      const dg = d.dg || {}, lk = dg.links || {};
      P.innerHTML = head + `<div class="up-meta">${E(x.layer_name)} · v${E(d.v)} · updated ${E(dt(d.u))}${x.crit ? ' · ' + E(x.crit) : ''}</div>${tagHTML(x.tag)}${ragBlock(id)}${liveBlock(id)}
        <p class="small">${E(x.gist || '')} ${x.gist ? '<small class="mut">(AI summary of the document text)</small>' : ''}</p>
        <dl class="up-dl"><dt>Owner</dt><dd>${E(x.owner || 'Not documented')}</dd><dt>Approver (register)</dt><dd>${E(x.approver || 'Not documented')}</dd>
        <dt>Part of</dt><dd>${(x.processes || []).map(p => `<button class="up-inline" data-go="${p}">${p} ${E((U.N[p] || {}).l || '')}</button>`).join('<br>') || 'No end-to-end process'}</dd>
        <dt>Inputs</dt><dd>${(lk.up || []).map(([i, t]) => U.N[i] ? `<button class="up-inline" data-go="${i}">${i} ${E(U.N[i].l)}</button>` : `${E(i)} <small>(other department)</small>`).join('<br>') || (x.start ? 'Trigger: ' + E(x.start) : 'Not documented')}</dd>
        <dt>Outputs / next</dt><dd>${(lk.down || []).map(([i, t]) => U.N[i] ? `<button class="up-inline" data-go="${i}">${i} ${E(U.N[i].l)}</button>` : `${E(i)} <small>(other department)</small>`).join('<br>') || 'Not shown in the process map'}</dd>
        <dt>Cadence</dt><dd>${E(x.cadence || 'Not documented')}</dd></dl>
        ${tatHTML(x.tat)}
        ${(d.gates || []).length ? `<div class="up-sec"><h4>Decision gates (${d.gates.length})</h4>${d.gates.map(gateHTML).join('')}</div>` : ''}
        ${raciHTML(x.raci, x.raci_reg)}
        ${x.laws && x.laws.length ? `<div class="up-sec"><h4>Laws referred to</h4><p class="small">${x.laws.map(E).join(' · ')}</p></div>` : ''}
        ${gapsBlock(d.gaps)}${edgesBlock(id)}
        <div class="row up-act"><button class="ubtn pri" data-x="steps">${U.flowOpen.has(id) ? 'Hide its flow' : 'Show its flow (' + (x.steps || 0) + ' steps)'}</button><button class="ubtn" data-x="doc">Open document</button><button class="ubtn" data-x="req">Raise a change</button></div>
        <p class="small mut">Source: ${E(d.src)}</p>`;
      return wirePanel();
    }
    if (n.k === 'gate') {
      P.innerHTML = head + `<p class="small">In <button class="up-inline" data-go="${E(n.p)}">${E(n.p)} ${E(U.N[n.p].l)}</button></p>${gateHTML({ label: n.l, det: x })}${edgesBlock(n.p)}`;
      return wirePanel();
    }
  }
  function tagHTML(t) { if (!t) return '<div class="up-tags"><span class="t0">RACI not documented</span></div>'; return `<div class="up-tags">${t.R ? `<span class="tR">R · ${E(t.R)}</span>` : ''}${t.A ? `<span class="tA">A · ${E(t.A)}</span>` : '<span class="t0">No Accountable role</span>'}<small>${E(t.src)}${t.n ? ' · most frequent over ' + t.n + ' activities' : ''}</small></div>`; }
  function raciFn(r) { if (!r) return ''; return `<div class="up-sec"><h4>RACI (function level)</h4><dl class="up-dl tight"><dt>Responsible</dt><dd>${E(r.R)}</dd><dt>Accountable</dt><dd>${E(r.A)}</dd><dt>Consulted</dt><dd>${E(r.C)}</dd><dt>Informed</dt><dd>${E(r.I)}</dd></dl><p class="small mut">${E(r.src)}. The process owner and the Accountable function are shown separately; they are not assumed to be the same.</p></div>`; }
  function raciHTML(r, reg) {
    if (!r || !r.rows) return `<div class="up-sec"><h4>RACI</h4><p class="small">${reg ? 'Register (function codes, to validate): ' + E(reg) : 'No RACI documented.'}</p></div>`;
    return `<div class="up-sec"><h4>RACI matrix</h4><div class="up-tw"><table class="up-t"><thead><tr><th>Activity</th>${r.roles.map(x => `<th>${E(x)}</th>`).join('')}</tr></thead><tbody>${r.rows.map(row => `<tr><td>${E(row.activity)}</td>${row.cells.map(c => `<td class="c-${String(c).replace('/', '')}">${E(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="small mut">From the released document. Steps inherit this RACI only where the step's lane matches a role here.</p></div>`;
  }
  function tatHTML(t) {
    if (!t || !t.length) return `<div class="up-sec"><h4>TAT and time limits</h4><p class="small">No TAT or escalation time is documented. <span class="tag b-awaiting">Gap</span></p></div>`;
    return `<div class="up-sec"><h4>TAT and time limits (configured)</h4>${t.map(x => `<div class="up-tat"><b>${E(x.value)}</b><span>${E(x.what)}</span><small>${x.sec === 'map' ? 'process map' : '§' + E(x.sec)} · ${x.verified ? '✓ found in the document text' : 'not found word-for-word – check'}</small></div>`).join('')}
      <p class="small mut">Expected time comes from the document. Actual completion times for operational cases are not connected to CRUX Policy yet, so expected-versus-actual is shown only for policy work (requests and reviews).</p></div>`;
  }
  function gateHTML(g) {
    const x = g.det || {}, B = { approved: ['Approved', 'b-ok'], rejected: ['Rejected', 'b-no'], returned: ['Returned for clarification', 'b-ret'], blocked: ['Escalated / blocked', 'b-blk'], other: ['Other path', 'b-oth'] };
    const has = new Set((x.branches || []).map(b => b.kind));
    return `<div class="up-gate"><div class="gq">◆ ${E(g.label)}</div>
      <dl class="up-dl tight"><dt>Decides</dt><dd>${x.authority ? E(x.authority) + ` <small>(${E(x.authority_src)})</small>` : '<span class="tag b-awaiting">Not documented</span>'}</dd>
      <dt>Needs</dt><dd>${(x.needs || []).map(E).join('; ') || 'Not documented'}</dd>
      <dt>TAT</dt><dd>${(x.tat || []).map(t => E(t.value) + ' – ' + E(t.what)).join('<br>') || 'Not documented'}</dd></dl>
      <div class="gb">${(x.branches || []).map(b => `<div class="${B[b.kind][1]}"><b>${E(b.label || B[b.kind][0])}</b> → ${E(b.to)}</div>`).join('')}
      ${['rejected', 'returned', 'blocked'].filter(k => !has.has(k)).map(k => `<div class="b-miss">${B[k][0]}: not documented</div>`).join('')}
      <div class="b-miss">If the decision is delayed: ${(x.tat || []).length ? 'escalate when the TAT above is passed' : 'not documented'}</div></div></div>`;
  }
  function gapsBlock(gs) { if (!gs || !gs.length) return ''; return `<div class="up-sec"><h4>Gaps and fixes (${gs.length})</h4>${gs.slice(0, 8).map(g => `<button class="up-link" data-gap="${E(g.id)}"><b class="p-${E(g.pri)}">${E(g.pri)}</b> ${E(g.title)}<small>${E(g.id)} · ${E(g.status)}</small></button>`).join('')}</div>`; }
  function edgesBlock(id) {
    const ins = U.data.edges.filter(e => e.b === id && e.k !== 'suggested'), outs = U.data.edges.filter(e => e.a === id && e.k !== 'suggested'), sug = U.data.edges.filter(e => (e.a === id || e.b === id) && e.k === 'suggested');
    const nm = x => U.N[x] ? (x.startsWith('D:') ? U.N[x].l + ' (restricted)' : x + ' ' + U.N[x].l) : x;
    const li = (e, other) => `<button class="up-link${e.x ? ' x' : ''}" data-edge="${E(e.id)}"><b>${E(KIND_TXT[e.k] || e.k)}</b> ${E(nm(other))}${e.x ? ' <small>· bridge</small>' : ''}</button>`;
    if (!ins.length && !outs.length && !sug.length) return '<div class="up-sec"><h4>Connections</h4><p class="small">No documented connections. <span class="tag b-awaiting">Orphan</span></p></div>';
    return `<div class="up-sec"><h4>Receives from (${ins.length})</h4>${ins.slice(0, 12).map(e => li(e, e.a)).join('') || '<p class="small mut">Nothing documented.</p>'}</div>
      <div class="up-sec"><h4>Hands over to (${outs.length})</h4>${outs.slice(0, 12).map(e => li(e, e.b)).join('') || '<p class="small mut">Nothing documented.</p>'}</div>
      ${sug.length ? `<div class="up-sec"><h4>Suggested links – need validation (${sug.length})</h4>${sug.slice(0, 8).map(e => li(e, e.a === id ? e.b : e.a)).join('')}</div>` : ''}`;
  }
  async function edgePanel(eid) {
    const P = $('#unip'); P.innerHTML = '<p class="small mut">Loading the hand-off…</p>';
    let e; try { e = U.edgeCache[eid] || (U.edgeCache[eid] = await rpc('gq_universe_edge', { p_k: S.k, p_id: eid })); } catch (er) { P.innerHTML = `<button class="up-close">×</button><div class="up-note">${E(er.message)}</div>`; return wirePanel(); }
    const d = e.det || {}, ap = d.approval || {}, tat = Array.isArray(d.tat) ? d.tat.map(t => E(t.value) + ' – ' + E(t.what)).join('<br>') : E(d.tat || 'Not visible');
    const v = x => x === null || x === undefined ? '<span class="mut">Visible to the other department</span>' : E(x);
    P.innerHTML = `<button class="up-close" aria-label="Close">×</button><div class="up-h"><small>${e.cross ? 'CROSS-DEPARTMENT BRIDGE' : 'CONNECTION'} · ${E(KIND_TXT[e.kind] || e.kind).toUpperCase()}</small>
      <h3><button class="up-inline" data-go="${E(e.a.id)}">${E(e.a.label)}</button> → <button class="up-inline" data-go="${E(e.b.id)}">${E(e.b.label)}</button></h3></div>
      ${d.validated === false ? '<div class="up-note">Suggested relationship: one document refers to the other, but no dependency is documented. Validate before treating it as a hand-off.</div>' : ''}
      <dl class="up-dl"><dt>Why they are connected</dt><dd>${E(d.why)}</dd><dt>What is handed over</dt><dd>${v(d.transfer)}</dd><dt>Handed over by</dt><dd>${v(d.by)}</dd><dt>Received by</dt><dd>${v(d.to)}</dd>
      <dt>What starts the next activity</dt><dd>${v(d.trigger)}</dd>
      <dt>Approval needed</dt><dd>${ap.required ? 'Yes – ' + E(ap.gate) + (ap.authority ? ' <small>(' + E(ap.authority) + ')</small>' : '') : ap.note ? E(ap.note) : v(null)}</dd>
      <dt>TAT</dt><dd>${tat}</dd><dt>If it fails or is late</dt><dd>${E(d.fail)}</dd>
      <dt>Evidence</dt><dd><small>${(d.evidence || []).map(E).join('<br>')}</small></dd></dl>`;
    wirePanel();
  }
  function crumbs() {
    const id = U.sel, chain = []; let n = U.N[id] || stepById(id);
    while (n) { chain.unshift(n); n = n.p ? U.N[n.p] : null; }
    if (!chain.length || chain[0].id !== 'CRUX') chain.unshift(U.N.CRUX);
    $('#unicr').innerHTML = chain.map((c, i) => `<button data-c="${E(c.id)}"${i === chain.length - 1 ? ' aria-current="location"' : ''}>${E(c.k === 'company' ? 'Crux' : c.k === 'step' ? 'Step' : c.id.startsWith('D:') || c.k === 'cluster' || c.k === 'gate' ? c.l : c.id)}</button>`).join('<i>›</i>');
    $('#unicr').querySelectorAll('[data-c]').forEach(b => b.onclick = () => b.dataset.c === 'CRUX' ? home() : focus(b.dataset.c));
  }
  function legend() {
    const L = { rag: `<span><i class="lg r"></i>Red</span><span><i class="lg a"></i>Amber</span><span><i class="lg g"></i>Green</span><span><i class="lg n"></i>Awaiting validation</span><span>solid ring = verified · dashed = predicted</span>`,
      raci: `<span>Colour = Accountable role · R / A tags at each process entry</span>`,
      time: `<span><i class="lg c"></i>TAT documented and found in text</span><span><i class="lg n"></i>No TAT</span>`,
      gaps: `<span><i class="lg r"></i>High-priority gap</span><span><i class="lg a"></i>Gaps</span><span><i class="lg g"></i>No gap found</span>`,
      blockers: `<span>◆ decision gate</span><span><i class="lg r"></i>verified red</span><span class="lv">● decision or work in progress</span>` };
    $('#unilg').innerHTML = `<b>${E((MODES.find(m => m[0] === U.mode) || [])[1] || '')}</b><small>${E((MODES.find(m => m[0] === U.mode) || [])[2] || '')}</small><div>${L[U.mode] || Object.entries(ELN).map(([k, v]) => `<span><i class="el el-${k}"></i>${E(v)}</span>`).join('') + '<span><i class="lg c"></i>hand-off to another process</span><span class="lv">● being worked on</span>'}</div>`;
  }
  function ticker() {
    const items = Object.entries(U.act || {}).flatMap(([d, is]) => is.map(i => [d, i])).sort((a, b) => new Date(b[1].at || 0) - new Date(a[1].at || 0));
    const el = $('#unilive'); if (!el) return;
    el.innerHTML = items.length ? `<b class="lv">● LIVE</b> ${items.slice(0, 3).map(([d, i]) => `<button data-go="${E(d)}">${E(d)} · ${E(i.txt.slice(0, 60))}</button>`).join('')}${items.length > 3 ? `<small>+${items.length - 3} more</small>` : ''}` : '<b class="mut">● Nothing in progress right now</b>';
    el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => focus(b.dataset.go));
    sub();
  }
  function raise(id) {
    const n = U.N[id]; if (!n) return;
    try { sessionStorage.setItem('crux_uni_prefill', JSON.stringify({ title: `Change to ${id} – ${n.l}`.slice(0, 120), details: `Raised from the Process Universe on ${id} (${n.l}).\n\nWhat should change and why:\n` })); } catch (e) {}
    location.hash = '#requests';
  }

  /* ---------------- gaps view ---------------- */
  function gapList() {
    const by = {}; (U.data.gaps || []).forEach(g => by[g.cls] = (by[g.cls] || 0) + 1);
    const all = U.data.gaps || [], P = $('#unip'), f = U.gf = U.gf || { pri: '', cls: '', st: 'open' };
    const isFix = g => String(g.status).startsWith('Resolved') || g.status === 'Not a gap', open = all.filter(g => !isFix(g)), fixed = all.filter(isFix);
    const gs = f.st === 'open' ? open : f.st === 'fixed' ? fixed : all;
    const res = gs.filter(g => (!f.pri || g.pri === f.pri) && (!f.cls || String(g.cls) === f.cls) && (!U.filt.dept || (g.depts || []).includes(U.filt.dept)));
    const can = g => U.data.me.mgmt || (g.depts || []).every(d => (U.data.me.scope || []).includes(d));
    P.innerHTML = `<button class="up-close" aria-label="Close">×</button><div class="up-h"><small>PROCESS INTEGRITY</small><h3>Gap & orphan analysis</h3></div>
      <p class="small">${fixed.length} gaps were fixed in the documents on 20-Dec-2026 by evidence-based rules – each fix is in the document text and marked “proposed – confirm in review”. ${open.length} remain open for the departments to settle in review. Every check is re-run each time the web is rebuilt.</p>
      <div class="up-kpis"><div><b class="p-High">${open.filter(g => g.pri === 'High').length}</b>open · high</div><div><b class="p-Medium">${open.filter(g => g.pri === 'Medium').length}</b>open · medium</div><div><b>${open.filter(g => g.pri === 'Low').length}</b>open · low</div><div><b class="r-green">${fixed.length}</b>fixed</div></div>
      <div class="up-filt"><select id="gfp"><option value="">All priorities</option>${['High', 'Medium', 'Low'].map(p => `<option${f.pri === p ? ' selected' : ''}>${p}</option>`).join('')}</select>
      <select id="gfc"><option value="">All types</option>${Object.keys(GAPCLS).filter(k => by[k]).map(k => `<option value="${k}"${f.cls === k ? ' selected' : ''}>${E(GAPCLS[k])} (${by[k]})</option>`).join('')}</select>
      <select id="gfs"><option value="open"${f.st === 'open' ? ' selected' : ''}>Open gaps (${open.length})</option><option value="fixed"${f.st === 'fixed' ? ' selected' : ''}>Fixed – confirm in review (${fixed.length})</option><option value="all"${f.st === 'all' ? ' selected' : ''}>All (${all.length})</option></select></div>
      <div class="up-gaps">${res.slice(0, 80).map(g => `<details class="up-gapd"${g.id === U.gapOpen ? ' open' : ''}><summary><b class="p-${E(g.pri)}">${E(g.pri)}</b> ${E(g.title)}<small>${E(g.id)} · ${E(GAPCLS[g.cls])} · ${E(dName(g.dept))} · ${E(g.status)}</small></summary>
        <dl class="up-dl tight"><dt>Affected</dt><dd>${g.nodes.map(x => `<button class="up-inline" data-go="${E(x)}">${E(x)}</button>`).join(' ')}</dd><dt>Why it matters</dt><dd>${E(g.det.why)}</dd><dt>Impact</dt><dd>${E(g.det.impact)}</dd>
        <dt>Recommended correction</dt><dd>${E(g.det.fix)}</dd><dt>Suggested owner</dt><dd>${E(g.det.owner)}</dd>${(g.det.up || []).length ? `<dt>Upstream</dt><dd>${g.det.up.map(E).join(', ')}</dd>` : ''}${(g.det.down || []).length ? `<dt>Downstream</dt><dd>${g.det.down.map(E).join(', ')}</dd>` : ''}
        <dt>Basis</dt><dd>${E(g.det.basis)}${g.det.org ? ` · <a href="#org/gaps">Open in the Org chart</a>` : ''}</dd><dt>Status</dt><dd>${E(g.status)}${g.snote ? ' – ' + E(g.snote) : ''}${g.sat ? ' <small>(' + E(dt(g.sat)) + ')</small>' : ''}</dd></dl>
        ${can(g) ? `<div class="row"><select data-gs="${E(g.id)}">${['Open – awaiting validation', 'Validated – to fix', 'In progress', 'Resolved', 'Resolved – proposed fix applied (confirm in review)', 'Not a gap'].map(s => `<option${g.status === s ? ' selected' : ''}>${E(s)}</option>`).join('')}</select><button class="ubtn" data-gsave="${E(g.id)}">Save status</button><button class="ubtn" data-graise="${E(g.nodes[0])}">Raise a change</button></div>` : ''}</details>`).join('')}
        ${res.length > 80 ? `<p class="small mut">Showing 80 of ${res.length} – narrow with the filters.</p>` : ''}</div>`;
    wirePanel();
    P.querySelectorAll('select[id^=gf]').forEach(s => s.onchange = () => { f.pri = $('#gfp').value; f.cls = $('#gfc').value; f.st = $('#gfs').value; gapList(); });
    P.querySelectorAll('[data-gsave]').forEach(b => b.onclick = async () => { const id = b.dataset.gsave, st = P.querySelector(`[data-gs="${id}"]`).value, note = prompt('Note for this status (optional):') || '';
      try { await rpc('gq_universe_gap', { p_k: S.k, p_id: id, p_status: st, p_note: note }); const g = all.find(x => x.id === id); g.status = st; g.snote = note; g.sat = new Date().toISOString(); U._gc = {}; toast('Saved'); gapList(); } catch (e) { toast(e.message); } });
    P.querySelectorAll('[data-graise]').forEach(b => b.onclick = () => raise(b.dataset.graise));
    const op = P.querySelector('details[open]'); if (op) op.scrollIntoView({ block: 'nearest' });
  }

  /* ---------------- time dimension ---------------- */
  function timeline() {
    const el = $('#unitl'), L = U.live || {}, ev = [];
    for (const v of L.versions || []) ev.push({ at: v.at, id: v.doc, t: 'Changed to v' + v.v });
    for (const r of L.reviews || []) ev.push({ at: r.at, id: r.doc, t: 'Reviewed – ' + r.verdict });
    for (const a of L.answers || []) for (const d of a.docs || []) ev.push({ at: a.at, id: d, t: 'Practice confirmed: ' + a.s });
    for (const r of L.requests || []) { for (const d of r.docs || []) { ev.push({ at: r.at, id: d, t: (r.conf ? 'Confidential item' : r.ref) + ' raised' }); if (r.status === 'Done') ev.push({ at: r.u, id: d, t: (r.conf ? 'Confidential item' : r.ref) + ' completed' }); } }
    ev.sort((a, b) => new Date(a.at) - new Date(b.at));
    const t0 = ev.length ? new Date(ev[0].at).getTime() : Date.now() - 30 * 864e5, t1 = Date.now();
    // configured day-of-month deadlines (scheduled) from visible documents
    const today = new Date().getDate(), sched = [];
    for (const n of U.data.nodes) if (n.k === 'doc' && n.x && n.x.cal) for (const c of n.x.cal) { const m = String(c.v).match(/(\d{1,2})(st|nd|rd|th)/); if (m && +m[1] >= 1 && +m[1] <= 31) sched.push({ day: +m[1], id: n.id, w: c.w, v: c.v }); }
    sched.sort((a, b) => a.day - b.day);
    const nextI = sched.findIndex(s => s.day >= today);
    const open = (L.requests || []).filter(r => r.status !== 'Done');
    el.hidden = false;
    el.innerHTML = `<div class="tl-h"><b>TIME</b><span>Replay of real activity · ${ev.length} events since ${E(dt(new Date(t0)))}</span><button class="ubtn" id="tlplay">▶ Play</button><button class="ubtn" id="tlnow">Now</button></div>
      <input type="range" id="tlr" min="${t0}" max="${t1}" value="${t1}" step="${Math.max(60000, Math.round((t1 - t0) / 400))}" aria-label="Move through time">
      <div class="tl-ev" id="tlev"></div>
      <div class="tl-cal"><b>This month's configured deadlines</b> <small>(from documents · scheduled, not tracked against actual cases · today is the ${today}${['th','st','nd','rd'][(today % 10 < 4 && Math.floor(today / 10) !== 1) ? today % 10 : 0]})</small><div class="cal">${Array.from({ length: 31 }, (_, i) => i + 1).map(d => { const h = sched.filter(s => s.day === d); return `<span class="cd${d === today ? ' today' : ''}${d < today ? ' past' : ''}${h.length ? ' has' : ''}" title="${E(h.map(s => s.id + ': ' + s.v + ' – ' + s.w).join('\n'))}">${d}${h.length ? `<i>${h.length}</i>` : ''}</span>`; }).join('')}</div>
        ${nextI >= 0 ? `<div class="small">Next: ${sched.filter(s => s.day === sched[nextI].day).slice(0, 4).map(s => `<button data-go="${E(s.id)}">${E(s.id)} · ${E(s.v)} – ${E(s.w)}</button>`).join('')}</div>` : ''}</div>
      <div class="tl-open"><b>Open work – actual elapsed time</b> ${open.length ? open.map(r => `<span>${E(r.conf ? 'Confidential item' : r.ref)} · ${E(r.status)} · <b>${ago(r.at)}</b></span>`).join('') : '<span class="mut">none</span>'}</div>`;
    const r = $('#tlr'), out = $('#tlev');
    const show = () => { const t = +r.value, win = Math.max(864e5, (t1 - t0) / 30); const cur = ev.filter(e => { const x = new Date(e.at).getTime(); return x <= t && x > t - win; });
      U.timeHi = new Set(cur.map(e => e.id)); U.act = {}; for (const e of cur) (U.act[e.id] = U.act[e.id] || []).push({ t: 'event', txt: e.t, at: e.at });
      U.liveUp = {}; for (const id in U.act) { let x = id; while (x) { U.liveUp[x] = (U.liveUp[x] || 0) + 1; x = U.N[x] && U.N[x].p; } }
      out.innerHTML = `<b>${E(dt(new Date(t)))}</b> ${cur.slice(-4).map(e => `<button data-go="${E(e.id)}">${E(e.id)} · ${E(e.t)}</button>`).join('') || '<span class="mut">no activity in this window</span>'}`;
      out.querySelectorAll('[data-go]').forEach(b => b.onclick = () => U.N[b.dataset.go] && focus(b.dataset.go)); };
    el.querySelectorAll('.tl-cal [data-go]').forEach(b => b.onclick = () => U.N[b.dataset.go] && focus(b.dataset.go));
    r.oninput = show;
    let play = null; $('#tlplay').onclick = () => { if (play) { clearInterval(play); play = null; $('#tlplay').textContent = '▶ Play'; return; } if (+r.value >= t1 - 1) r.value = t0; $('#tlplay').textContent = '❚❚ Pause'; play = setInterval(() => { r.value = Math.min(t1, +r.value + (t1 - t0) / 120); show(); if (+r.value >= t1) { clearInterval(play); play = null; $('#tlplay').textContent = '▶ Play'; } }, reduce() ? 600 : 120); };
    $('#tlnow').onclick = () => { r.value = t1; liveIndex(); show(); };
    show();
  }

  /* ---------------- list (2D/accessible) view ---------------- */
  function toggleList(force) {
    U.list = force === undefined ? !U.list : force; const lv = $('#unilv'); lv.hidden = !U.list; $('#unilist').classList.toggle('on', U.list); $('#unic').style.visibility = U.list ? 'hidden' : 'visible';
    if (!U.list) return;
    const H = U.H || {}, rg = id => H[id] ? ` <span class="r-${H[id].rag}">[${ragTxt(H[id])}]</span>` : '';
    const docs = pid => (U.kids[pid] || []).filter(x => U.N[x].k === 'doc');
    lv.innerHTML = `<h2>Process Universe – text view</h2><p class="small">Same data as the 3D web. Open an item to see its details on the right.</p><ul class="tree">${U.data.depts.map(d => { const id = 'D:' + d.key, kids = U.kids[id] || [];
      return `<li><details${U.open.has(id) ? ' open' : ''}><summary><button data-go="${id}">${E(d.label)}</button>${rg(id)}${U.liveUp[id] ? ' <span class="lv">● being worked on</span>' : ''}</summary><ul>${kids.map(k => { const n = U.N[k];
        return `<li><details><summary><button data-go="${k}">${n.k === 'process' ? E(k) + ' ' : ''}${E(n.l)}</button>${rg(k)}${n.ok === false ? ' <small class="mut">(summary only)</small>' : ''}</summary><ul>${docs(k).map(x => `<li><button data-go="${x}">${E(x)} ${E(U.N[x].l)}</button>${rg(x)}${U.liveUp[x] ? ' <span class="lv">●</span>' : ''}</li>`).join('')}</ul></details></li>`; }).join('')}
        ${(U.data.hidden || {})[d.key] ? `<li class="mut small">${U.data.hidden[d.key]} documents – visible to ${E(d.label)} and management</li>` : ''}</ul></details></li>`; }).join('')}</ul>`;
    lv.querySelectorAll('[data-go]').forEach(b => b.onclick = e => { e.preventDefault(); const id = b.dataset.go; openTo(id); relayout(); U.sel = id; panel(); crumbs(); });
  }
})();
