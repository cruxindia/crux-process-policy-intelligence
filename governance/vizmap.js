/* CRUX Policy – draws a process map from its data, in the same style as the books (port of the book pipeline's viz.py).
   Used for charts that were changed live, so the chart always matches the text. Graphviz runs in the browser (viz-js). */
(function () {
  const NAVY = '#1B2A72', RED = '#C8102E', PALE = '#EEF1F8', INK = '#1a1c24';
  const q = s => '"' + String(s).replace(/\\n/g, ' ').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
  function wrap(s, n = 22) {
    const w = String(s).replace(/\\n/g, ' ').split(/\s+/).filter(Boolean); let line = ''; const out = [];
    for (const x of w) { if (line.length + x.length + 1 > n && line) { out.push(line); line = x; } else line = (line + ' ' + x).trim(); }
    if (line) out.push(line); return out.slice(0, 4).join('\n');
  }
  const STY = {
    start: `shape=box style="rounded,filled" fillcolor="${NAVY}" fontcolor=white color="${NAVY}"`,
    end: `shape=box style="rounded,filled" fillcolor="${RED}" fontcolor=white color="${RED}"`,
    decision: 'shape=diamond style=filled fillcolor="#FFF4E0" color="#B26A00" fontsize=9',
    document: `shape=note style=filled fillcolor="${PALE}" color="${NAVY}"`,
    external: 'shape=box style="dashed,rounded" color="#5b6074"',
    task: `shape=box style="rounded,filled" fillcolor="white" color="${NAVY}"`
  };
  function dot(v) {
    const t = String(v.type || 'flowchart').toLowerCase(); const nodes = (v.nodes || []).filter(n => n && n.id); const ids = new Set(nodes.map(n => n.id));
    let rank = ['hierarchy', 'decision_tree', 'swimlane'].includes(t) ? 'TB' : 'LR'; if (nodes.length > 5) rank = 'TB';
    const L = [`digraph G { newrank=true; rankdir=${rank}; size="9,12"; bgcolor="white"; pad=0.2; nodesep=0.35; ranksep=0.45; splines=${t === 'lifecycle' ? 'spline' : 'ortho'};`,
      `node [fontname="Inter" fontsize=11 margin="0.12,0.06" fontcolor="${INK}"]; edge [fontname="Inter" fontsize=8.5 color="#5b6074" arrowsize=0.7];`];
    const nd = n => `${q(n.id)} [label=${q(wrap(n.label || n.id))} ${STY[String(n.kind || 'task').toLowerCase()] || STY.task}];`;
    const lanes = t === 'swimlane' ? (v.lanes || []).filter(Boolean) : [];
    if (lanes.length) {
      lanes.forEach((ln, i) => { L.push(`subgraph cluster_${i} { label=${q(ln)}; labeljust=l; fontname="Inter"; fontsize=10; fontcolor="${NAVY}"; style=filled; fillcolor="${i % 2 ? '#F6F7FB' : '#FFFFFF'}"; color="#D5D9E6";`); nodes.filter(n => n.lane === ln).forEach(n => L.push(nd(n))); L.push('}'); });
      nodes.filter(n => !lanes.includes(n.lane)).forEach(n => L.push(nd(n)));
    } else nodes.forEach(n => L.push(nd(n)));
    for (const e of v.edges || []) if (e && ids.has(e.from) && ids.has(e.to)) L.push(`${q(e.from)} -> ${q(e.to)} [${e.label ? ' xlabel=' + q(e.label) : ''}];`);
    const lk = v.links || {};
    if (nodes.length && ((lk.up || []).length || (lk.down || []).length)) {
      const first = (nodes.find(n => String(n.kind).toLowerCase() === 'start') || nodes[0]).id;
      const ends = nodes.filter(n => String(n.kind).toLowerCase() === 'end');
      const main = ends.filter(n => !/reject|declin|no-bid|\bnot\b|\bclose|terminat|return|abandon|drop|record reasons/i.test(String(n.label || '')));
      const last = main.length ? main[0].id : ends.length ? ends[ends.length - 1].id : nodes[nodes.length - 1].id;
      const LS = 'shape=note style="filled,dashed" fillcolor="#FFF8EC" color="#B26A00" fontsize=9 fontcolor="#5a3d00"';
      (lk.up || []).slice(0, 3).forEach(([did, tt], k) => { L.push(`${q('up' + k)} [label=${q(wrap(did + ' · ' + tt, 24))} ${LS}];`); L.push(`${q('up' + k)} -> ${q(first)} [style=dashed color="#B26A00" xlabel="input"];`); });
      (lk.down || []).slice(0, 3).forEach(([did, tt], k) => { L.push(`${q('dn' + k)} [label=${q(wrap(did + ' · ' + tt, 24))} ${LS}];`); L.push(`${q(last)} -> ${q('dn' + k)} [style=dashed color="#B26A00" xlabel="feeds"];`); });
    }
    L.push('}'); return L.join('\n');
  }
  let viz = null;
  async function svg(v) {
    if (!viz) viz = import('https://cdn.jsdelivr.net/npm/@viz-js/viz@3.11.0/+esm').then(m => m.instance());
    const inst = await viz; const src = dot(v);
    let out; try { out = inst.renderString(src, { format: 'svg' }); }
    catch (e) { out = inst.renderString(src.replace('splines=ortho', 'splines=polyline'), { format: 'svg' }); }
    return out.replace(/<\?xml[^>]*\?>|<!DOCTYPE[^>]*>|<!--[\s\S]*?-->/g, '').trim();
  }
  window.VIZMAP = { dot, svg };
})();
