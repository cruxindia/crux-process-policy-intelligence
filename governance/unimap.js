/* CRUX Policy – Process Universe: the readable map (23-Dec-2026).
   The same data as the 3D web, drawn as plain diagrams people can read: a company map of departments, the hand-off matrix
   between departments, a page per department, a swimlane flowchart for every end-to-end process and SOP (start, steps,
   decisions with their outcomes, end, who does each step and how), the value chain of the 43 processes and a dependency view.
   Text is always horizontal, never smaller than 12px and never drawn on top of other text. The 3D web stays one click away. */
(function () {
  'use strict';
  window.UNIMAP = function (A) {
    const { U, $, E } = A;
    const RAGL = { red: 'Red', amber: 'Amber', green: 'Green', grey: 'Not yet verified' };
    const SHORT = { board: 'Board', comms: 'Comms & Strategy', finance: 'Finance', hr: 'People & HR', ops: 'Operations', ba: 'Business Associates', legal: 'Legal', tech: 'Technology', bd: 'Clients & BD', admin: 'Admin & Procurement' };
    const LINKK = { handover: 'Process hand-offs', flow: 'Document flows', requires: 'Prerequisites', controls: 'Controls used', reference: 'References' };
    const M_ICON = { manual: '👤', system: '🖥', automated: '⚙', external: '🌐' }, M_TXT = { manual: 'done by a person', system: 'done in a system', automated: 'automated', external: 'external party' };
    const dn = k => (U.data.depts.find(d => d.key === k) || {}).label || k, sn = k => SHORT[k] || dn(k);
    const node = id => U.N[id];
    const rag = id => ((U.H || {})[id] || {}).rag || 'grey';
    const ragT = id => { const h = (U.H || {})[id]; return h ? RAGL[h.rag] + (h.rag === 'grey' ? '' : h.basis === 'actual' ? ' (verified)' : ' (predicted)') : RAGL.grey; };
    const dot = id => `<i class="um-dot r-${rag(id)}" title="${E(ragT(id))}"></i>`;
    const liveN = id => (U.act && U.act[id] ? U.act[id].length : 0), liveUp = id => (U.liveUp && U.liveUp[id]) || 0;
    const liveTag = (id, up) => { const n = up ? liveUp(id) : liveN(id); return n ? `<span class="um-live" title="Being worked on now">● ${n} live</span>` : ''; };
    const canGaps = () => { const me = U.data.me || {}; return me.mgmt || me.owner || (me.scope || []).length > 0; };
    const narrow = () => (el() ? el().clientWidth : window.innerWidth) < 760;
    const el = () => $('#unimap');

    /* ---------- cross-department links, counted once per data load ---------- */
    function agg() {
      if (A._agg && A._agg.d === U.data && A._agg.n === U.data.edges.length) return A._agg;
      const pairs = new Map();
      for (const e of U.data.edges) {
        if (!LINKK[e.k] || e.k === 'reference') continue;
        const da = A.deptOf(e.a), db = A.deptOf(e.b); if (!da || !db || da === db) continue;
        const k = da + '>' + db; if (!pairs.has(k)) pairs.set(k, []); pairs.get(k).push(e);
      }
      return (A._agg = { d: U.data, n: U.data.edges.length, pairs });
    }
    const docsOfDept = k => U.data.nodes.filter(n => n.k === 'doc' && n.ok && n.d === k);
    const procsOfDept = k => U.data.nodes.filter(n => n.k === 'process' && n.d === k);
    function healthBar(ids) {
      const c = { red: 0, amber: 0, green: 0, grey: 0 }; for (const id of ids) c[rag(id)]++;
      const t = ids.length || 1, seg = k => c[k] ? `<i class="r-${k}" style="width:${(100 * c[k] / t).toFixed(1)}%"></i>` : '';
      const txt = `${c.red} red · ${c.amber} amber · ${c.green} green · ${c.grey} not yet verified`;
      return `<div class="um-hb" title="${E(txt)}" aria-label="${E(txt)}">${seg('red')}${seg('amber')}${seg('green')}${seg('grey')}</div><div class="um-hbt">${c.red ? `<b class="r-red">${c.red} red</b> · ` : ''}${c.amber ? `<b class="r-amber">${c.amber} amber</b> · ` : ''}${c.green} green · ${c.grey} not yet verified</div>`;
    }
    const tags = x => x && x.tag ? `<div class="um-tags">${x.tag.A ? `<span title="Accountable">A · ${E(x.tag.A)}</span>` : ''}${x.tag.R && x.tag.R !== x.tag.A ? `<span title="Responsible">R · ${E(x.tag.R)}</span>` : ''}</div>` : '';
    const tatTxt = x => x && x.tat ? `<span class="um-mini">⏱ ${x.tat} time limit${x.tat > 1 ? 's' : ''}${x.tatv ? ` (${x.tatv} checked)` : ''}</span>` : '';
    const btnDoc = (id, extra = '') => { const n = node(id); if (!n) return ''; return `<button class="um-row" data-go="${E(id)}">${dot(id)}<b>${E(id)}</b><span>${E(n.l)}</span>${extra}${liveTag(id)}</button>`; };
    const procCard = (id, sub = '') => { const n = node(id); if (!n) return ''; const x = n.x || {}, ag = agg();
      const ins = new Set(), outs = new Set(); for (const e of U.data.edges) if (e.k === 'handover') { if (e.b === id && node(e.a)) ins.add(node(e.a).d); if (e.a === id && node(e.b)) outs.add(node(e.b).d); }
      ins.delete(n.d); outs.delete(n.d); void ag;
      return `<button class="um-card um-proc" data-go="${E(id)}" style="--dc:${A.DCOL[n.d] || '#8fb3ff'}">
        <div class="um-cid">${E(id)} · ${E(sn(n.d))}${liveTag(id, true)}</div><div class="um-ct">${E(n.l)}</div>
        <div class="um-cs">${x.owner ? 'Owner: ' + E(x.owner) + ' · ' : ''}${(x.docs || []).length} documents</div>${tags(x)}
        ${ins.size || outs.size ? `<div class="um-cs">${ins.size ? 'Receives from ' + [...ins].map(sn).map(E).join(', ') : ''}${ins.size && outs.size ? ' · ' : ''}${outs.size ? 'hands over to ' + [...outs].map(sn).map(E).join(', ') : ''}</div>` : ''}${sub}</button>`; };

    /* ---------- the swimlane flowchart ---------- */
    function wrap(s, max, lines = 4) {
      const words = String(s || '').replace(/\s+/g, ' ').trim().split(' '), out = []; let cur = '';
      for (const w of words) { if ((cur + ' ' + w).trim().length <= max) cur = (cur + ' ' + w).trim(); else { if (cur) out.push(cur); cur = w.length > max ? w.slice(0, max - 1) + '…' : w; } }
      if (cur) out.push(cur);
      if (out.length > lines) { out.length = lines; out[lines - 1] = out[lines - 1].replace(/.{0,2}$/, '') + '…'; }
      return out;
    }
    const kindOf = n => { const t = (n.x && n.x.t) || (n.pub && n.pub.t) || 'task'; return t === 'start' || t === 'end' || t === 'decision' || t === 'document' ? t : 'task'; };
    const modeOf = n => (n.x && n.x.m) || (n.pub && n.pub.m) || 'manual';
    const laneOf = n => (n.x && (n.x.lane || n.x.by)) || '';
    const recOf = n => !!((n.x && n.x.rec) || (n.pub && n.pub.rec));
    function layer(ids, edges) {   // longest-path ranks on the graph without its loops
      const out = new Map(ids.map(i => [i, []])); for (const e of edges) out.get(e.a).push(e);
      const st = new Map(), back = new Set();
      const order = [...ids].sort((a, b) => (kindOf(node(a)) === 'start' ? -1 : 0) - (kindOf(node(b)) === 'start' ? -1 : 0));
      const dfs = v => { st.set(v, 1); for (const e of out.get(v)) { const s = st.get(e.b); if (s === 1) back.add(e); else if (!s) dfs(e.b); } st.set(v, 2); };
      for (const v of order) if (!st.get(v)) dfs(v);
      const fwd = edges.filter(e => !back.has(e)), indeg = new Map(ids.map(i => [i, 0])); for (const e of fwd) indeg.set(e.b, indeg.get(e.b) + 1);
      const rank = new Map(ids.map(i => [i, 0])), q = ids.filter(i => !indeg.get(i)), seen = new Set();
      while (q.length) { const v = q.shift(); seen.add(v); for (const e of fwd.filter(x => x.a === v)) { rank.set(e.b, Math.max(rank.get(e.b), rank.get(v) + 1)); indeg.set(e.b, indeg.get(e.b) - 1); if (!indeg.get(e.b)) q.push(e.b); } }
      return { rank, back };
    }
    function flowchart(ids, hl, opt = {}) {
      ids = ids.filter(id => node(id)); if (!ids.length) return `<p class="um-empty">No flowchart is documented for this yet.</p>`;
      const set = new Set(ids), edges = []; for (const id of ids) for (const e of (U.out[id] || [])) if (set.has(e.b) && e.a !== e.b) edges.push(e);
      const { rank, back } = layer(ids, edges);
      const lanes = []; for (const id of ids) { const l = laneOf(node(id)); if (!lanes.includes(l)) lanes.push(l); }
      if (lanes.length > 1 && lanes.includes('')) { lanes.splice(lanes.indexOf(''), 1); lanes.push(''); }
      const TB = narrow() || U.mdir === 'down', NW = TB ? 168 : 180, LH = 16, hasLanes = lanes.length > 1 || !!lanes[0], LANEW = hasLanes && !TB ? 150 : 0, GAP = 16;
      const labOf = e => { const t = String(e.lb || '').trim(); return t.length > 24 ? t.slice(0, 23) + '…' : t; }, labW = t => t ? Math.max(30, t.length * 7 + 14) : 0;
      const box = {}; for (const id of ids) { const n = node(id), k = kindOf(n), lines = wrap(n.l, k === 'decision' ? 20 : 22, 4); box[id] = { n, k, lines, w: NW, h: Math.max(50, 28 + lines.length * LH + (recOf(n) ? 16 : 0)), lane: lanes.indexOf(laneOf(n)), r: rank.get(id) }; }
      const nR = Math.max(...ids.map(i => box[i].r)) + 1, cells = {};
      for (const id of ids) { const k = box[id].r + '|' + box[id].lane; (cells[k] = cells[k] || []).push(id); }
      const loopLane = new Set(); for (const e of back) { loopLane.add(box[e.a].lane); loopLane.add(box[e.b].lane); }
      const gapAfter = new Array(nR).fill(0); for (const e of edges) if (!back.has(e)) { const r = box[e.a].r; gapAfter[r] = Math.max(gapAfter[r], labW(labOf(e))); }
      let W, H; const band = [];
      if (!TB) {   // ranks left → right, lanes as horizontal bands; the gap after a column widens to fit its branch labels
        const colX = []; let x = LANEW + 24; for (let r = 0; r < nR; r++) { colX[r] = x; x += NW + 40 + gapAfter[r]; }
        let y = 8;
        lanes.forEach((l, li) => { let hmax = 0; for (let r = 0; r < nR; r++) { const c = cells[r + '|' + li] || []; hmax = Math.max(hmax, c.reduce((s, id) => s + box[id].h + GAP, 0) - GAP); }
          const pad = loopLane.has(li) ? 26 : 0, bh = Math.max(78, hmax + 34) + pad; band.push({ l, y, h: bh, pad });
          for (let r = 0; r < nR; r++) { const c = cells[r + '|' + li] || []; const tot = c.reduce((s, id) => s + box[id].h + GAP, 0) - GAP; let yy = y + pad + (bh - pad - tot) / 2; for (const id of c) { box[id].x = colX[r]; box[id].y = yy; yy += box[id].h + GAP; } }
          y += bh + 6; });
        W = x - 20; H = y + 2;
      } else {    // ranks top → bottom, lanes as columns
        const rowH = []; for (let r = 0; r < nR; r++) { let h = 0; for (let li = 0; li < lanes.length; li++) { const c = cells[r + '|' + li] || []; h = Math.max(h, Math.max(0, ...c.map(id => box[id].h))); } rowH.push(h || 50); }
        const colW = lanes.map((l, li) => { let m = 1; for (let r = 0; r < nR; r++) m = Math.max(m, (cells[r + '|' + li] || []).length); return m * (NW + 12) + 16 + (loopLane.has(li) ? 22 : 0); });
        const head = hasLanes ? 40 : 6; let x = 6;
        lanes.forEach((l, li) => { band.push({ l, x, w: colW[li] }); let y = head + 10; for (let r = 0; r < nR; r++) { const c = cells[r + '|' + li] || []; let xx = x + 8 + (colW[li] - 16 - (loopLane.has(li) ? 22 : 0) - c.length * (NW + 12) + 12) / 2; for (const id of c) { box[id].x = xx; box[id].y = y + (rowH[r] - box[id].h) / 2; xx += NW + 12; } y += rowH[r] + 44 + Math.min(40, gapAfter[r] ? 18 : 0); } x += colW[li] + 4; });
        W = x + 2; H = head + 10 + rowH.reduce((a, b, r) => a + b + 44 + Math.min(40, gapAfter[r] ? 18 : 0), 0);
      }
      // connectors: elbows; long jumps run along the edge of the target lane so they never cross a box; loops run along the lane top
      const paths = [], labels = [];
      for (const e of edges) {
        const a = box[e.a], b = box[e.b], t = labOf(e); let d, lx, ly;
        if (!TB) {
          const tb = band[b.lane];
          if (back.has(e)) { const yy = band[a.lane].y + 10; d = `M${a.x + a.w / 2},${a.y} V${yy} H${b.x + b.w / 2 + 10} V${b.y - 2}`; lx = Math.min(a.x, b.x) + (Math.abs(a.x - b.x) + a.w) / 2 - labW(t) / 2; ly = yy + 4; }
          else if (b.r > a.r) { const x1 = a.x + a.w, y1 = a.y + a.h / 2, x2 = b.x - 2, y2 = b.y + b.h / 2, mx = x1 + 14;
            const jump = b.r - a.r > 1 && ids.some(o => box[o].lane === b.lane && box[o].r > a.r && box[o].r < b.r && Math.abs(box[o].y + box[o].h / 2 - y2) < box[o].h);
            if (jump) { const yc = tb.y + tb.h - 7; d = `M${x1},${y1} H${mx} V${yc} H${x2 - 16} V${y2} H${x2}`; lx = mx + 6; ly = yc - 5; }
            else { d = `M${x1},${y1} H${mx} V${y2} H${x2}`; lx = mx + 6; ly = y2 - 6; } }
          else { const x1 = a.x + a.w / 2, down = b.y > a.y, y1 = down ? a.y + a.h : a.y, y2 = down ? b.y - 2 : b.y + b.h + 2; d = `M${x1},${y1} V${(y1 + y2) / 2} H${b.x + b.w / 2} V${y2}`; lx = x1 + 8; ly = (y1 + y2) / 2 - 5; }
        } else {
          const tb = band[b.lane];
          if (back.has(e)) { const xx = band[a.lane].x + band[a.lane].w - 8; d = `M${a.x + a.w},${a.y + a.h / 2} H${xx} V${b.y + b.h / 2} H${b.x + b.w + 2}`; lx = xx - labW(t) - 4; ly = (a.y + b.y + b.h) / 2; }
          else if (b.r > a.r) { const x1 = a.x + a.w / 2, y1 = a.y + a.h, x2 = b.x + b.w / 2, y2 = b.y - 2, my = y1 + 14;
            const jump = b.r - a.r > 1 && ids.some(o => box[o].lane === b.lane && box[o].r > a.r && box[o].r < b.r);
            if (jump) { const xc = tb.x + tb.w - 6; d = `M${x1},${y1} V${my} H${xc} V${y2 - 12} H${x2} V${y2}`; lx = Math.min(x1, xc) + 6; ly = my + 14; }
            else { d = `M${x1},${y1} V${my} H${x2} V${y2}`; lx = x2 + 6; ly = Math.max(my + 14, y2 - 6); } }
          else { const y1 = a.y + a.h / 2, right = b.x > a.x; d = right ? `M${a.x + a.w},${y1} H${b.x - 2}` : `M${a.x},${y1} H${b.x + b.w + 2}`; lx = right ? a.x + a.w + 4 : b.x + b.w + 4; ly = y1 - 6; }
        }
        paths.push(`<path d="${d}" class="um-e${back.has(e) ? ' back' : ''}${hl && (e.a === hl || e.b === hl) ? ' hl' : ''}" marker-end="url(#umarr)"/>`);
        if (t) labels.push({ x: lx, y: ly, t });
      }
      const lane = band.map((bd, i) => !TB
        ? `<rect x="0" y="${bd.y}" width="${W}" height="${bd.h}" class="um-lane${i % 2 ? ' alt' : ''}"/>${LANEW ? `<text x="12" y="${bd.y + 22}" class="um-lt">${wrap(bd.l || 'Other steps', 17, 3).map((t, k) => `<tspan x="12" dy="${k ? 16 : 0}">${E(t)}</tspan>`).join('')}</text>` : ''}`
        : `<rect x="${bd.x}" y="0" width="${bd.w}" height="${H}" class="um-lane${i % 2 ? ' alt' : ''}"/>${hasLanes ? `<text x="${bd.x + 8}" y="18" class="um-lt">${E((bd.l || 'Other steps').slice(0, Math.max(8, Math.floor(bd.w / 7.6))))}</text>` : ''}`).join('');
      const nodes = ids.map(id => { const bx = box[id], n = bx.n, m = modeOf(n), sel = id === hl;
        const shape = bx.k === 'decision' ? `<rect x="${bx.x}" y="${bx.y}" width="${bx.w}" height="${bx.h}" rx="6" class="um-n dec${sel ? ' sel' : ''}"/><path d="M${bx.x + 12},${bx.y + bx.h / 2} l8,-8 l8,8 l-8,8 z" class="um-dia"/>`
          : `<rect x="${bx.x}" y="${bx.y}" width="${bx.w}" height="${bx.h}" rx="${bx.k === 'start' || bx.k === 'end' ? Math.min(24, bx.h / 2) : 8}" class="um-n ${bx.k} m-${m}${sel ? ' sel' : ''}"/>`;
        const tx = bx.x + (bx.k === 'decision' ? 34 : 13), ty = bx.y + 21;
        const txt = `<text x="${tx}" y="${ty}" class="um-nt">${bx.lines.map((t, k) => `<tspan x="${tx}" dy="${k ? LH : 0}">${E(t)}</tspan>`).join('')}</text>`;
        const icon = bx.k === 'start' ? '▶ start' : bx.k === 'end' ? '■ end' : bx.k === 'decision' ? '' : (M_ICON[m] || '');
        const badge = icon ? `<text x="${bx.x + bx.w - 9}" y="${bx.y + bx.h - 8}" class="um-ic" text-anchor="end">${icon}</text>` : '';
        const rec = recOf(n) ? `<text x="${tx}" y="${bx.y + bx.h - 8}" class="um-rec">📄 record</text>` : '';
        const tip = `${n.l}${laneOf(n) ? ' – ' + laneOf(n) : ''} · ${bx.k === 'decision' ? 'decision' : bx.k === 'start' ? 'start' : bx.k === 'end' ? 'end' : M_TXT[m] || 'step'}`;
        return `<g class="um-ng" data-go="${E(id)}" tabindex="0" role="button" aria-label="${E(tip)}"><title>${E(tip)}</title>${shape}${txt}${badge}${rec}</g>`; }).join('');
      const lab = labels.map(l => { const w = labW(l.t); return `<g class="um-el"><rect x="${l.x}" y="${l.y - 13}" width="${w}" height="18" rx="9"/><text x="${l.x + w / 2}" y="${l.y}" text-anchor="middle">${E(l.t)}</text></g>`; }).join('');
      const z = U.mz || 1;
      return `<div class="um-flowbar"><span class="um-leg"><i class="lg-s"></i>start <i class="lg-e"></i>end <i class="lg-d"></i>decision · ${M_ICON.manual} person · ${M_ICON.system} system · ${M_ICON.automated} automated · 📄 creates a record${back.size ? ' · dashed = goes back' : ''}</span><span class="sp"></span>
          <span class="um-hint" hidden>↔ scroll sideways to follow the flow</span>
          ${narrow() ? '' : `<button class="um-zb${TB ? '' : ' on'}" data-dir="across" title="Steps run left to right, one band per role">Across</button><button class="um-zb${TB ? ' on' : ''}" data-dir="down" title="Steps run top to bottom, one column per role">Down</button>`}
          <button class="um-zb" data-z="0.8" title="Smaller">−</button><button class="um-zb" data-z="1" title="Actual size">100%</button><button class="um-zb" data-z="1.25" title="Larger">+</button></div>
        <div class="um-flow"><svg width="${Math.round(W * z)}" height="${Math.round(H * z)}" viewBox="0 0 ${Math.ceil(W)} ${Math.ceil(H)}" role="img" aria-label="${E(opt.title || 'Flowchart')}">
          <defs><marker id="umarr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="um-ah"/></marker></defs>
          ${lane}${paths.join('')}${nodes}${lab}</svg></div>`;
    }

    /* ---------- views ---------- */
    function head(kicker, title, sub, right = '') { return `<div class="um-head"><div><div class="um-k">${kicker}</div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${right}</div>`; }
    function company() {
      const ag = agg(), D = U.data.depts;
      const flows = [...ag.pairs].map(([k, es]) => [k, es.length]).sort((a, b) => b[1] - a[1]);
      const mx = flows.length ? flows[0][1] : 1;
      const cards = D.map(d => { const id = 'D:' + d.key, docs = docsOfDept(d.key).map(n => n.id), procs = procsOfDept(d.key);
        const outs = flows.filter(([k]) => k.startsWith(d.key + '>')).slice(0, 3).map(([k, n]) => `${sn(k.split('>')[1])} (${n})`);
        return `<button class="um-card um-dept" data-go="${id}" style="--dc:${A.DCOL[d.key] || '#8fb3ff'}">
          <div class="um-ct">${E(d.label)}${liveTag(id, true)}</div>
          <div class="um-cs">${procs.length} end-to-end process${procs.length === 1 ? '' : 'es'} · ${docs.length} documents${(U.data.hidden || {})[d.key] ? ` (+${U.data.hidden[d.key]} you cannot open)` : ''}</div>
          ${healthBar(docs)}
          ${procs.length ? `<div class="um-cl">${procs.slice(0, 4).map(p => `<span>${E(p.id)} ${E(p.l)}</span>`).join('')}${procs.length > 4 ? `<span class="mut">+${procs.length - 4} more</span>` : ''}</div>` : ''}
          ${outs.length ? `<div class="um-cs">Hands most work to: ${E(outs.join(', '))}</div>` : ''}</button>`; }).join('');
      return head('COMPANY · READABLE MAP', 'How Crux works', `${D.length} departments · ${U.data.nodes.filter(n => n.k === 'process').length} end-to-end processes · ${U.data.nodes.filter(n => n.k === 'doc' && n.ok).length} documents. Open a department to see its processes and documents; every process and SOP opens as a flowchart.`)
        + `<div class="um-grid">${cards}</div>
        <h3 class="um-h3">Where work passes between departments</h3><p class="um-p">Each row counts the documented hand-offs, document flows, prerequisites and controls from one department to another. Open a row to see what passes.</p>
        <div class="um-flows">${flows.slice(0, 12).map(([k, n]) => { const [a, b] = k.split('>'); return `<button class="um-fl" data-pair="${k}"><span class="um-fa" style="--dc:${A.DCOL[a]}">${E(sn(a))}</span><i>→</i><span class="um-fa" style="--dc:${A.DCOL[b]}">${E(sn(b))}</span><span class="um-fb"><i style="width:${(100 * n / mx).toFixed(0)}%"></i></span><b>${n}</b></button>`; }).join('')}</div>
        <p class="um-p"><a href="#" data-mode="bridges">See every department pair as a table →</a> · <a href="#" data-mode="e2e">See the 43 processes as one value chain →</a></p>`;
    }
    function matrix() {
      const ag = agg(), D = U.data.depts.map(d => d.key), mx = Math.max(1, ...[...ag.pairs.values()].map(v => v.length));
      const sel = U.mpair && ag.pairs.has(U.mpair) ? U.mpair : null;
      const cell = (a, b) => { if (a === b) return '<td class="um-x">–</td>'; const es = ag.pairs.get(a + '>' + b) || [], n = es.length;
        return `<td><button class="um-mc${sel === a + '>' + b ? ' on' : ''}" data-pair="${a}>${b}" style="--v:${(n / mx).toFixed(2)}" title="${E(dn(a))} → ${E(dn(b))}: ${n}" ${n ? '' : 'disabled'}>${n || ''}</button></td>`; };
      let list = '';
      if (sel) { const [a, b] = sel.split('>'), es = ag.pairs.get(sel), by = {}; for (const e of es) (by[e.k] = by[e.k] || []).push(e);
        list = `<h3 class="um-h3">${E(dn(a))} → ${E(dn(b))} <span class="um-n">${es.length}</span></h3>` + Object.entries(by).map(([k, L]) => `<h4 class="um-h4">${E(LINKK[k] || k)} (${L.length})</h4><div class="um-list">${L.slice(0, 60).map(e => `<div class="um-pair"><button data-go="${E(e.a)}">${E(e.a)} ${E((node(e.a) || {}).l || '')}</button><i>→</i><button data-go="${E(e.b)}">${E(e.b)} ${E((node(e.b) || {}).l || '')}</button></div>`).join('')}${L.length > 60 ? `<p class="um-p">…and ${L.length - 60} more.</p>` : ''}</div>`).join(''); }
      return head('CROSS-FUNCTIONAL', 'Hand-offs between departments', 'Rows hand over to columns. The number counts documented process hand-offs, document flows, prerequisites and controls; darker means more. Tap a number to see each hand-off.')
        + `<div class="um-mwrap"><table class="um-mt"><thead><tr><th>From ↓ · To →</th>${D.map(k => `<th title="${E(dn(k))}">${E(sn(k))}</th>`).join('')}</tr></thead><tbody>${D.map(a => `<tr><th>${E(sn(a))}</th>${D.map(b => cell(a, b)).join('')}</tr>`).join('')}</tbody></table></div>${list}`;
    }
    function dept(key, hlCluster) {
      const id = 'D:' + key, own = procsOfDept(key), part = U.data.nodes.filter(n => n.k === 'process' && n.d !== key && ((n.pub && n.pub.depts) || n.ds || []).includes(key));
      const docs = docsOfDept(key), groups = new Map();
      for (const n of docs) { let g = n.p, gn = node(g); while (gn && gn.k === 'doc') { g = gn.p; gn = node(g); } const label = gn ? (gn.k === 'cluster' ? gn.l : gn.k === 'process' ? `${gn.id} ${gn.l}` : 'Other documents') : 'Other documents';
        if (!groups.has(label)) groups.set(label, { id: g, ids: [] }); groups.get(label).ids.push(n.id); }
      const order = (U.mode === 'rag') ? { red: 0, amber: 1, green: 2, grey: 3 } : null;
      const ag = agg(), ins = [...ag.pairs].filter(([k]) => k.endsWith('>' + key)).sort((a, b) => b[1].length - a[1].length), outs = [...ag.pairs].filter(([k]) => k.startsWith(key + '>')).sort((a, b) => b[1].length - a[1].length);
      return head('DEPARTMENT', E(dn(key)) + liveTag(id, true), `${own.length} end-to-end process${own.length === 1 ? '' : 'es'} owned · takes part in ${part.length} more · ${docs.length} documents`)
        + `<div class="um-box">${healthBar(docs.map(n => n.id))}</div>
        ${own.length ? `<h3 class="um-h3">End-to-end processes it owns</h3><div class="um-grid">${own.map(p => procCard(p.id)).join('')}</div>` : ''}
        ${part.length ? `<h3 class="um-h3">Processes it takes part in</h3><div class="um-grid">${part.map(p => procCard(p.id)).join('')}</div>` : ''}
        ${ins.length || outs.length ? `<h3 class="um-h3">Hand-offs with other departments</h3><div class="um-two"><div><h4 class="um-h4">Receives from</h4>${ins.map(([k, es]) => `<button class="um-fl sm" data-pair="${k}"><span class="um-fa" style="--dc:${A.DCOL[k.split('>')[0]]}">${E(sn(k.split('>')[0]))}</span><b>${es.length}</b></button>`).join('') || '<p class="um-p">Nothing documented.</p>'}</div>
          <div><h4 class="um-h4">Hands over to</h4>${outs.map(([k, es]) => `<button class="um-fl sm" data-pair="${k}"><span class="um-fa" style="--dc:${A.DCOL[k.split('>')[1]]}">${E(sn(k.split('>')[1]))}</span><b>${es.length}</b></button>`).join('') || '<p class="um-p">Nothing documented.</p>'}</div></div>` : ''}
        <h3 class="um-h3">Documents</h3>${[...groups].map(([label, g]) => { const ids = order ? [...g.ids].sort((a, b) => order[rag(a)] - order[rag(b)]) : g.ids;
          return `<details class="um-grp"${hlCluster && g.id === hlCluster ? ' open' : groups.size <= 3 ? ' open' : ''}><summary><b>${E(label)}</b> <span class="um-n">${ids.length}</span>${ids.some(x => rag(x) === 'red') ? ' <span class="r-red um-mini">has red items</span>' : ''}</summary><div class="um-list">${ids.map(x => btnDoc(x, U.mode === 'time' ? tatTxt((node(x) || {}).x) : '')).join('')}</div></details>`; }).join('')}`;
    }
    function neighbours(id, kind) { const ins = [], outs = []; for (const e of U.data.edges) { if (kind && !kind.includes(e.k)) continue; if (e.b === id && node(e.a)) ins.push(e); if (e.a === id && node(e.b)) outs.push(e); } return { ins, outs }; }
    function process(pid, hl) {
      const n = node(pid), x = n.x || {}, pub = n.pub || {};
      if (!U.flowLoaded.has(pid)) A.loadFlow(pid).then(() => { if (active() && U.sel === (hl || pid)) render(); });
      const ids = (U.strand[pid] || []).filter(i => node(i));
      const { ins, outs } = neighbours(pid, ['handover']);
      const docs = A.docsOfProcess(pid);
      return head(`END-TO-END PROCESS · ${E(pid)} · ${E(sn(n.d))}`, E(n.l) + liveTag(pid, true), `${x.owner ? 'Owner: ' + E(x.owner) + ' · ' : ''}${pub.output ? 'Delivers: ' + E(pub.output) : ''}`, `<a class="um-btn" href="#documents/${E(pub.pf || (x.docs || [])[0] || '')}">Open the process document ↗</a>`)
        + tags(x)
        + `<div class="um-two thin"><div><h4 class="um-h4">Comes after</h4>${ins.map(e => `<button class="um-chip" data-go="${E(e.a)}" style="--dc:${A.DCOL[node(e.a).d]}">${E(e.a)} ${E(node(e.a).l)}</button>`).join('') || '<p class="um-p">Starts on its own trigger.</p>'}</div>
          <div><h4 class="um-h4">Hands over to</h4>${outs.map(e => `<button class="um-chip" data-go="${E(e.b)}" style="--dc:${A.DCOL[node(e.b).d]}">${E(e.b)} ${E(node(e.b).l)}</button>`).join('') || '<p class="um-p">Ends here.</p>'}</div></div>
        <h3 class="um-h3">How it runs, step by step</h3>${ids.length ? flowchart(ids, hl, { title: n.l }) : (U.flowLoaded.has(pid) ? '<p class="um-empty">No flowchart documented yet.</p>' : '<p class="um-empty">Loading the flow…</p>')}
        <h3 class="um-h3">Documents that carry it out <span class="um-n">${docs.length}</span></h3><div class="um-list">${docs.map(d => btnDoc(d, U.mode === 'time' ? tatTxt((node(d) || {}).x) : '')).join('') || '<p class="um-p">None linked.</p>'}</div>`;
    }
    function doc(id, hl) {
      const n = node(id), x = n.x || {};
      const steps = () => (U.kids[id] || []).filter(k => node(k) && node(k).k === 'step');
      if (x.steps && !U.flowLoaded.has(id)) A.loadFlow(id).then(() => { if (active() && U.sel === (hl || id)) render(); });
      const { ins, outs } = neighbours(id, ['flow', 'requires', 'controls', 'handover', 'reference']);
      const grp = (L, side) => { const by = {}; for (const e of L) (by[e.k] = by[e.k] || []).push(e); return Object.entries(by).map(([k, es]) => `<h4 class="um-h4">${E(LINKK[k] || k)}</h4>${es.slice(0, 20).map(e => { const o = side === 'in' ? e.a : e.b, on = node(o); return `<button class="um-chip" data-go="${E(o)}" style="--dc:${A.DCOL[on.d] || '#8fb3ff'}">${o.startsWith('D:') ? E(on.l) : E(o) + ' ' + E(on.l)}</button>`; }).join('')}${es.length > 20 ? `<p class="um-p">+${es.length - 20} more</p>` : ''}`).join(''); };
      const procs = (x.procs || []).filter(p => node(p));
      const st = steps();
      const deps = U.mode === 'deps';
      return head(`${E((n.pub && n.pub.layer) || 'DOCUMENT')} · ${E(sn(n.d))}`, `<span class="um-idt">${E(id)}</span> ${E(n.l)}` + liveTag(id), `${x.owner ? 'Owner: ' + E(x.owner) + ' · ' : ''}${dot(id)} ${E(ragT(id))}`, `<a class="um-btn" href="#documents/${E(id)}">Read the document ↗</a>`)
        + tags(x) + (U.mode === 'time' && x.tat ? `<div class="um-box">${tatTxt(x)}${x.cal ? ' · ' + E(String(x.cal)) : ''}</div>` : '')
        + (procs.length ? `<div class="um-box"><b>Part of:</b> ${procs.map(p => `<button class="um-chip" data-go="${E(p)}" style="--dc:${A.DCOL[node(p).d]}">${E(p)} ${E(node(p).l)}</button>`).join('')}</div>` : '')
        + (deps ? '' : `<h3 class="um-h3">How it runs, step by step</h3>${st.length ? flowchart(st, hl, { title: n.l }) : x.steps && !U.flowLoaded.has(id) ? '<p class="um-empty">Loading the flow…</p>' : '<p class="um-empty">This document has no process map (for example a form, register or record).</p>'}`)
        + `<h3 class="um-h3">${deps ? 'Dependencies' : 'Connections'}</h3><div class="um-dep"><div><h4 class="um-h4 big">Receives from (${ins.length})</h4>${grp(ins, 'in') || '<p class="um-p">Nothing documented.</p>'}</div><div class="um-depc"><b>${E(id)}</b><span>${E(n.l)}</span></div><div><h4 class="um-h4 big">Hands over to (${outs.length})</h4>${grp(outs, 'out') || '<p class="um-p">Nothing documented.</p>'}</div></div>`
        + (deps && st.length ? `<h3 class="um-h3">How it runs, step by step</h3>${flowchart(st, hl, { title: n.l })}` : '');
    }
    function chain(dk) {   // the 43 processes in hand-off order (dk: show one department's processes in front)
      const P = U.data.nodes.filter(n => n.k === 'process'), ids = P.map(n => n.id), set = new Set(ids);
      const edges = U.data.edges.filter(e => e.k === 'handover' && set.has(e.a) && set.has(e.b) && e.a !== e.b);
      const out = new Map(ids.map(i => [i, []])); for (const e of edges) out.get(e.a).push(e);
      const st = new Map(), back = new Set(); const dfs = v => { st.set(v, 1); for (const e of out.get(v)) { const s = st.get(e.b); if (s === 1) back.add(e); else if (!s) dfs(e.b); } st.set(v, 2); };
      for (const v of [...ids].sort()) if (!st.get(v)) dfs(v);
      const fwd = edges.filter(e => !back.has(e)), indeg = new Map(ids.map(i => [i, 0])); for (const e of fwd) indeg.set(e.b, indeg.get(e.b) + 1);
      const rank = new Map(ids.map(i => [i, 0])), q = ids.filter(i => !indeg.get(i)).sort();
      while (q.length) { const v = q.shift(); for (const e of fwd.filter(x => x.a === v)) { rank.set(e.b, Math.max(rank.get(e.b), rank.get(v) + 1)); indeg.set(e.b, indeg.get(e.b) - 1); if (!indeg.get(e.b)) q.push(e.b); } }
      const cols = []; for (const id of ids) { const r = rank.get(id); (cols[r] = cols[r] || []).push(id); }
      return head('END-TO-END', 'The value chain – 43 processes in hand-off order', (dk ? `${E(dn(dk))}'s processes are shown in full colour. ` : '') + 'Each column receives work from the columns before it. Point at a process to light up what comes before (blue) and after (gold); open it for its flowchart.')
        + `<div class="um-chain">${cols.map((c, i) => `<div class="um-col"><div class="um-colh">Stage ${i + 1}</div>${c.sort((a, b) => (node(a).d || '').localeCompare(node(b).d || '') || a.localeCompare(b)).map(id => `<button class="um-cp${dk && node(id).d !== dk && !((node(id).pub || {}).depts || []).includes(dk) ? ' dim' : ''}" data-go="${E(id)}" data-pid="${E(id)}" style="--dc:${A.DCOL[node(id).d]}">${dot(id)}<b>${E(id)}</b> ${E(node(id).l)}<small>${E(sn(node(id).d))}</small>${liveTag(id, true)}</button>`).join('')}</div>`).join('')}</div>`;
    }
    function gaps(dk) {
      if (!canGaps()) return head('GAPS', 'Process integrity', 'This view is for department heads and management.');
      const all = (U.data.gaps || []).filter(g => !dk || g.dept === dk || (g.depts || []).includes(dk)), open = all.filter(g => !/^(Resolved|Not a gap)/i.test(String(g.status || ''))), by = {};
      for (const g of open) (by[g.cls] = by[g.cls] || []).push(g);
      return head('GAPS & ORPHANS', 'Process integrity' + (dk ? ' – ' + E(dn(dk)) : ''), `${open.length} open · ${all.length - open.length} fixed or closed. Grouped by kind of gap; open an item to see it in its flow.`)
        + (open.length ? Object.entries(by).sort((a, b) => b[1].length - a[1].length).map(([c, L]) => `<details class="um-grp"><summary><b>${E(A.GAPCLS[c] || 'Other')}</b> <span class="um-n">${L.length}</span></summary><div class="um-list">${L.slice(0, 80).map(g => `<div class="um-gap"><span class="um-pri p${E(g.pri)}">${E(g.pri || '')}</span><span>${E(g.title)}<small>${E(g.status || '')}${g.dept ? ' · ' + E(sn(g.dept)) : ''}</small></span>${(g.nodes || []).slice(0, 3).filter(id => node(id)).map(id => `<button class="um-chip sm" data-go="${E(id)}">${E(id.startsWith('D:') ? node(id).l : id)}</button>`).join('')}</div>`).join('')}</div></details>`).join('') : '<p class="um-empty">No open gaps.</p>');
    }
    function blockers(dk) {
      const L = U.live || {}, waiting = (L.requests || []).filter(r => /decide|apply/i.test(r.status || '') && (!dk || r.dept === dk)), act = Object.entries(U.act || {}).filter(([id]) => !dk || A.deptOf(id) === dk);
      const byD = {}; for (const [id, is] of act) { const d = A.deptOf(id) || ''; (byD[d] = byD[d] || []).push([id, is]); }
      return head('BLOCKERS & ESCALATION', 'Decisions waiting and work in progress' + (dk ? ' – ' + E(dn(dk)) : ''), `${waiting.length} item${waiting.length === 1 ? '' : 's'} waiting for a decision or approval · ${act.length} documents being worked on now`)
        + (waiting.length ? `<h3 class="um-h3">Waiting for a decision or approval</h3><div class="um-list">${waiting.map(r => `<div class="um-gap"><span class="um-pri p1">${E(r.status)}</span><span>${r.conf ? 'Confidential item' : E(r.ref + ' · ' + (r.title || ''))}<small>${E(sn(r.dept))} · open ${E(A.ago(r.at))}</small></span>${(r.docs || []).slice(0, 3).map(d => `<button class="um-chip sm" data-go="${E(d)}">${E(d)}</button>`).join('')}</div>`).join('')}</div>` : '')
        + `<h3 class="um-h3">Being worked on now</h3>${Object.entries(byD).map(([d, items]) => `<h4 class="um-h4">${E(d ? dn(d) : 'Other')}</h4><div class="um-list">${items.map(([id, is]) => btnDoc(id, `<small class="um-why">${E(is[0].txt)}</small>`)).join('')}</div>`).join('') || '<p class="um-empty">Nothing in progress right now.</p>'}`;
    }

    /* ---------- render & events ---------- */
    function render() {
      const box = el(); if (!box || !active()) return;
      const id = U.sel, n = id && node(id), y0 = box.dataset.for === (id || '') + '|' + U.mode ? box.scrollTop : 0;
      let html;
      if (!n || n.k === 'company') html = U.mode === 'bridges' ? matrix() : U.mode === 'e2e' ? chain() : U.mode === 'gaps' ? gaps() : U.mode === 'blockers' ? blockers() : company();
      else if (n.k === 'dept') { const k = n.id.slice(2); html = U.mode === 'bridges' ? matrix() : U.mode === 'e2e' ? chain(k) : U.mode === 'gaps' ? gaps(k) : U.mode === 'blockers' ? blockers(k) : dept(k); }
      else if (n.k === 'cluster') html = dept(n.d, n.id);
      else if (n.k === 'process') html = process(n.id);
      else if (n.k === 'doc') html = doc(n.id);
      else if (n.k === 'pstep') html = process(n.p, n.id);
      else if (n.k === 'step') html = n.proc ? process(n.proc, n.id) : doc(n.p, n.id);
      else if (n.k === 'gate') { const st = 'S:' + n.p + ':' + n.id.split(':').pop(); html = doc(n.p, node(st) ? st : null); }
      else html = company();
      box.innerHTML = `<div class="um-in">${html}</div>`; box.dataset.for = (id || '') + '|' + U.mode; box.scrollTop = y0;
      wireBox(box);
      const s = box.querySelector('.um-ng .sel'); if (s && !y0) { const g = s.closest('.um-ng'); g && g.scrollIntoView({ block: 'center', inline: 'center' }); }
    }
    function wireBox(box) {
      box.querySelectorAll('[data-go]').forEach(b => { const go = () => { const id = b.dataset.go; if (node(id)) A.focus(id); }; b.addEventListener('click', go); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });
      box.querySelectorAll('[data-pair]').forEach(b => b.onclick = () => { U.mpair = b.dataset.pair; if (U.mode !== 'bridges') A.setMode('bridges'); else render(); });
      box.querySelectorAll('[data-mode]').forEach(a => a.onclick = e => { e.preventDefault(); A.setMode(a.dataset.mode); });
      box.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { U.mz = b.dataset.z === '1' ? 1 : Math.max(0.5, Math.min(2, (U.mz || 1) * +b.dataset.z)); render(); });
      box.querySelectorAll('[data-dir]').forEach(b => b.onclick = () => { U.mdir = b.dataset.dir; render(); });
      box.querySelectorAll('.um-flow').forEach(f => { const h = f.previousElementSibling && f.previousElementSibling.querySelector('.um-hint'); if (h) h.hidden = f.scrollWidth <= f.clientWidth + 4; });
      const ch = box.querySelector('.um-chain');
      if (ch) { const prev = {}, next = {}; for (const e of U.data.edges) if (e.k === 'handover') { (next[e.a] = next[e.a] || []).push(e.b); (prev[e.b] = prev[e.b] || []).push(e.a); }
        ch.querySelectorAll('[data-pid]').forEach(b => { b.onmouseenter = b.onfocus = () => { const id = b.dataset.pid; ch.classList.add('hov'); ch.querySelectorAll('[data-pid]').forEach(o => { const x = o.dataset.pid; o.classList.toggle('cur', x === id); o.classList.toggle('pre', (prev[id] || []).includes(x)); o.classList.toggle('nxt', (next[id] || []).includes(x)); }); };
          b.onmouseleave = b.onblur = () => { ch.classList.remove('hov'); ch.querySelectorAll('[data-pid]').forEach(o => o.classList.remove('cur', 'pre', 'nxt')); }; }); }
    }
    function active() { return U.view2 === 'map'; }
    return { render, active };
  };
})();
