/* CRUX Policy – comments on specific lines of documents, agreements and letters, and the change requests they start.
   Select words (or tap a line while the comments panel is open), write a comment, a change needed or a question.
   One or more comments become a change request: management analyses it against every linked document, drafts the
   changes and applies them; the comments follow the request to "done".  Uses the globals of app.js ($, E, S, rpc, toast, when). */
(function () {
  const KIND = { comment: ['', 'Comment'], change: ['bad', 'Change needed'], question: ['live', 'Question'] };
  const ST = { open: ['live', 'Open'], resolved: ['ok', 'Resolved'], in_request: ['live', 'In change request'], done: ['ok', 'Changed'], closed: ['', 'Closed'] };
  const C = { target: null, list: [], root: null, frame: null, filter: 'open', draft: null, pick: new Set(), counts: null };

  const lineText = el => (el ? el.innerText || el.textContent || '' : '').replace(/\s+/g, ' ').replace(/^\s*💬 \d+\s*/, '').trim();
  function headingFor(el) {   // the section heading above an element (documents: h2[data-s]; printed templates: h1/h2)
    if (!el) return '';
    let n = el; while (n && n !== document.body) { let p = n.previousElementSibling; while (p) { if (/^H[12]$/.test(p.tagName)) return lineText(p).replace(/^\d+\.\s*/, ''); p = p.previousElementSibling; } n = n.parentElement; }
    return '';
  }
  function anchorOf(el, quote) {
    const a = el && el.closest('[data-a]'); const parts = a ? a.dataset.a.split('.').map(Number) : [];
    const h2 = a && C.root && parts.length ? C.root.querySelector(`h2[data-s="${parts[0]}"]`) : null;
    return { s: parts[0], b: parts[1], i: parts[2], h: h2 ? lineText(h2).replace(/^\d+\.\s*/, '') : headingFor(el), q: (quote || lineText(a || el)).slice(0, 600) };
  }

  async function load() {
    try { C.list = await rpc('gq_comments_list', { p_k: S.k, p_target: C.target }) || []; } catch (e) { C.list = []; toast(e.message, 4000); }
    if (C.filter === 'open' && !C.list.some(c => !c.parent && c.status === 'open') && C.list.length) C.filter = 'all';   // nothing open: show the rest
    if (C.counts) C.counts[C.target] = C.list.filter(c => !c.parent && ['open', 'in_request'].includes(c.status)).length;
    decorate(); draw();
  }
  const threads = () => C.list.filter(c => !c.parent);
  const replies = id => C.list.filter(c => c.parent === id);
  const openN = () => threads().filter(c => ['open', 'in_request'].includes(c.status)).length;

  // mark the commented lines in the document and keep the button count current
  function findLine(c) {
    const doc = C.frame ? C.frame.contentDocument : C.root; if (!doc) return null;
    const a = c.a || {};
    if (!C.frame && a.s != null && a.b != null) {
      const key = [a.s, a.b, a.i].filter(x => x != null).join('.');
      const el = doc.querySelector(`[data-a="${key}"]`) || doc.querySelector(`[data-a="${a.s}.${a.b}"]`);
      if (el && (!a.q || lineText(el).includes(a.q.slice(0, 40)))) return el;
    }
    if (a.q) { const want = a.q.slice(0, 60); const els = doc.querySelectorAll(C.frame ? 'p, li, td, h1, h2, .np, .sub' : '[data-a]');
      for (const el of els) if (lineText(el).includes(want)) return el; }
    return null;
  }
  function decorate() {
    const doc = C.frame ? C.frame.contentDocument : C.root; if (!doc) return;
    doc.querySelectorAll('.cmark').forEach(x => x.remove()); doc.querySelectorAll('.has-c').forEach(x => x.classList.remove('has-c'));
    const by = new Map();
    for (const c of threads()) { if (!['open', 'in_request'].includes(c.status)) continue; const el = findLine(c); c._lost = !el; if (!el) continue; if (!by.has(el)) by.set(el, []); by.get(el).push(c); }
    for (const [el, cs] of by) {
      el.classList.add('has-c');
      const b = (el.ownerDocument).createElement('button'); b.className = 'cmark noprint'; b.type = 'button'; b.textContent = '💬 ' + cs.length; b.title = 'Open the comments on this line';
      b.style.cssText = C.frame ? 'float:right;font:600 11px Arial;background:#ffe9a8;border:1px solid #e0b84a;border-radius:10px;padding:0 6px;margin-left:6px;cursor:pointer' : '';
      b.onclick = e => { e.stopPropagation(); open(); const t = document.querySelector(`#cpanel [data-th="${cs[0].id}"]`); if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 1400); } };
      el.prepend(b);
    }
    const btn = document.getElementById('cbtn'); if (btn) btn.innerHTML = `💬 Comments${openN() ? ` <span class="badge">${openN()}</span>` : ''}`;
  }

  // ---------- the panel ----------
  function open() { document.body.classList.add('c-open'); draw(); }
  function close() { document.body.classList.remove('c-open'); C.draft = null; draw(); }
  function draw() {
    let p = document.getElementById('cpanel');
    if (!p) { p = document.createElement('aside'); p.id = 'cpanel'; p.className = 'noprint'; document.body.appendChild(p); }
    if (!C.target) { p.innerHTML = ''; return; }
    const T = threads().filter(c => C.filter === 'all' || (C.filter === 'open' ? c.status === 'open' : C.filter === 'req' ? ['in_request', 'done', 'closed'].includes(c.status) : c.status === 'resolved'));
    const n = { open: threads().filter(c => c.status === 'open').length, req: threads().filter(c => ['in_request', 'done', 'closed'].includes(c.status)).length, resolved: threads().filter(c => c.status === 'resolved').length, all: threads().length };
    const pickable = c => ['open', 'resolved'].includes(c.status);
    const sel = [...C.pick].filter(id => threads().some(c => c.id === id && pickable(c)));
    p.innerHTML = `<div class="ch"><b>Comments · ${E(C.target)}</b><span class="sp"></span><button class="btn link" id="cclose" title="Close">✕</button></div>
      <div class="small mut" style="margin:2px 0 8px">${C.frame ? 'Select words in the preview, then press “Comment on selected words”.' : 'Select words in the document – or tap a line – to comment on it.'} Turn comments into a change request when something must change.</div>
      ${C.frame ? '<button class="btn ghost sm" id="cfsel" style="width:100%;margin-bottom:8px">💬 Comment on selected words</button>' : ''}
      ${C.draft ? composer() : ''}
      <div class="chips sm">${[['open', 'Open'], ['req', 'In requests'], ['resolved', 'Resolved'], ['all', 'All']].map(([k, l]) => `<button class="chip${C.filter === k ? ' on' : ''}" data-cf="${k}">${l} <span class="n">${n[k]}</span></button>`).join('')}</div>
      <div class="clist">${T.map(c => thread(c, pickable(c))).join('') || `<div class="empty mut small">${C.filter === 'open' ? 'No open comments.' : 'Nothing here.'}</div>`}</div>
      ${sel.length ? `<div class="creq"><b>Start a change request from ${sel.length} comment${sel.length > 1 ? 's' : ''}</b>
        <textarea id="cnote" rows="2" placeholder="Optional note for management (what outcome you want)"></textarea>
        <button class="btn" id="cgo" style="width:100%">Start change request ▶</button>
        <div class="small mut">Management analyses it against every linked document, drafts the changes and applies them. You can follow it in Requests.</div></div>` : ''}`;
    $('#cclose', p).onclick = close;
    p.querySelectorAll('[data-cf]').forEach(b => b.onclick = () => { C.filter = b.dataset.cf; draw(); });
    const fs = $('#cfsel', p); if (fs) fs.onclick = fromFrameSelection;
    p.querySelectorAll('[data-pick]').forEach(b => b.onchange = () => { b.checked ? C.pick.add(+b.dataset.pick) : C.pick.delete(+b.dataset.pick); draw(); });
    p.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const c = threads().find(x => x.id === +b.dataset.q); const el = c && findLine(c); if (!el) { toast('That line has changed since the comment was made.'); return; }
      el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1400); });
    p.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => { const box = p.querySelector(`[data-rbox="${b.dataset.rep}"]`); box.hidden = !box.hidden; if (!box.hidden) box.querySelector('textarea').focus(); });
    p.querySelectorAll('[data-rsend]').forEach(b => b.onclick = () => act({ action: 'reply', id: +b.dataset.rsend, body: p.querySelector(`[data-rbox="${b.dataset.rsend}"] textarea`).value }, b));
    p.querySelectorAll('[data-res]').forEach(b => b.onclick = () => act({ action: 'resolve', id: +b.dataset.res, body: '' }, b));
    p.querySelectorAll('[data-reo]').forEach(b => b.onclick = () => act({ action: 'reopen', id: +b.dataset.reo }, b));
    const go = $('#cgo', p); if (go) go.onclick = async () => {
      go.disabled = true; go.textContent = 'Starting…';
      try { const r = await rpc('gq_comment_request', { p_k: S.k, p_target: C.target, p_ids: sel, p_note: ($('#cnote', p) || {}).value || '' });
        C.pick.clear(); toast(`${r.ref} started – management will analyse it. Follow it under Requests.`, 6000); await load(); }
      catch (e) { toast(e.message, 5000); go.disabled = false; go.textContent = 'Start change request ▶'; } };
    wireComposer(p);
  }
  function thread(c, pickable) {
    const k = KIND[c.kind] || KIND.comment, st = ST[c.status] || ST.open;
    const req = c.req ? ` · <a href="#requests/${c.req}">${E(c.req_ref || 'request')}</a>${c.req_status ? ' – ' + E(c.req_status) : ''}` : '';
    return `<div class="cth${c._lost ? ' lost' : ''}" data-th="${c.id}">
      <div class="row" style="gap:6px">${pickable ? `<input type="checkbox" data-pick="${c.id}" ${C.pick.has(c.id) ? 'checked' : ''} title="Include in a change request" style="width:auto">` : ''}
        <span class="tag ${k[0]}">${k[1]}</span><span class="tag ${st[0]}">${st[1]}</span><span class="sp"></span><span class="small mut">${when(c.at)}</span></div>
      ${c.a && (c.a.q || c.a.h) ? `<a class="cq" data-q="${c.id}">${c.a.h ? `<span class="mut">${E(c.a.h)}${c.a.q ? ' · ' : ''}</span>` : ''}${c.a.q ? '“' + E(c.a.q.length > 160 ? c.a.q.slice(0, 160) + '…' : c.a.q) + '”' : ''}</a>` : ''}
      ${c._lost && ['open', 'in_request'].includes(c.status) ? '<div class="small mut">This line has changed since the comment was made.</div>' : ''}
      <div class="cb">${E(c.body).replace(/\n/g, '<br>')}</div>
      <div class="small mut">${E(c.by || '')}${c.v ? ` · on v1.${c.v - 1}` : ''}${req}${c.status === 'resolved' && c.rby ? ` · resolved by ${E(c.rby)}` : ''}${c.note && c.status !== 'resolved' ? ' · ' + E(c.note) : ''}</div>
      ${replies(c.id).map(r => `<div class="crep"><div class="cb">${E(r.body).replace(/\n/g, '<br>')}</div><div class="small mut">${E(r.by || '')} · ${when(r.at)}</div></div>`).join('')}
      <div class="row" style="gap:4px;margin-top:4px"><button class="btn link sm" data-rep="${c.id}">Reply</button>
        ${c.status === 'open' ? `<button class="btn link sm" data-res="${c.id}">Resolve</button>` : ''}${['resolved', 'closed'].includes(c.status) ? `<button class="btn link sm" data-reo="${c.id}">Reopen</button>` : ''}</div>
      <div data-rbox="${c.id}" hidden><textarea rows="2" placeholder="Your reply"></textarea><button class="btn sm" data-rsend="${c.id}">Send reply</button></div></div>`;
  }
  async function act(data, b) {
    if (data.action === 'reply' && !(data.body || '').trim()) { toast('Write your reply first'); return; }
    b.disabled = true; try { await rpc('gq_comment_save', { p_k: S.k, p_data: data }); await load(); } catch (e) { toast(e.message, 5000); b.disabled = false; }
  }

  // ---------- writing a comment ----------
  function composer() {
    const d = C.draft, k = d.kind || 'comment';
    return `<div class="ccomp"><div class="small"><b>New comment</b>${d.a.h ? ` · <span class="mut">${E(d.a.h)}</span>` : ''}</div>
      ${d.a.q ? `<div class="cq">“${E(d.a.q.length > 220 ? d.a.q.slice(0, 220) + '…' : d.a.q)}”</div>` : '<div class="small mut">Whole document</div>'}
      <div class="opts sm" id="ckind">${Object.entries(KIND).map(([key, [, l]]) => `<button class="opt${key === k ? ' sel' : ''}" data-k="${key}">${l}</button>`).join('')}</div>
      <textarea id="cbody" rows="3" placeholder="${k === 'change' ? 'What should it say instead? e.g. “Approval is by the Branch Manager, not the Zonal Head”' : k === 'question' ? 'Your question about this line' : 'Your comment on this line'}">${E(d.body || '')}</textarea>
      ${k === 'change' ? `<label class="small" style="display:block;margin:4px 0"><input type="checkbox" id="creqnow" style="width:auto" ${d.now === false ? '' : 'checked'}> Start a change request now (or tick several comments later and start one request)</label>` : ''}
      <div class="row"><button class="btn link" id="ccancel">Cancel</button><span class="sp"></span><button class="btn" id="csave">Save</button></div></div>`;
  }
  function wireComposer(p) {
    if (!C.draft) return;
    p.querySelectorAll('#ckind [data-k]').forEach(b => b.onclick = () => { C.draft.body = $('#cbody', p).value; C.draft.kind = b.dataset.k; draw(); $('#cbody').focus(); });
    $('#ccancel', p).onclick = () => { C.draft = null; draw(); };
    const rn = $('#creqnow', p); if (rn) rn.onchange = () => C.draft.now = rn.checked;
    $('#csave', p).onclick = async () => {
      const body = $('#cbody', p).value.trim(); if (body.length < 2) { toast('Write your comment first'); $('#cbody', p).focus(); return; }
      const b = $('#csave', p); b.disabled = true; b.textContent = 'Saving…';
      const now = C.draft.kind === 'change' && (rn ? rn.checked : true);
      try { const r = await rpc('gq_comment_save', { p_k: S.k, p_data: { action: 'new', target: C.target, anchor: C.draft.a, body, kind: C.draft.kind || 'comment', request: now } });
        C.draft = null; toast(r.request ? `Saved – ${r.request.ref} started. Management will analyse it; follow it under Requests.` : 'Comment saved', r.request ? 6000 : 2600); C.filter = now ? 'req' : 'open'; await load(); }
      catch (e) { toast(e.message, 5000); b.disabled = false; b.textContent = 'Save'; }
    };
    setTimeout(() => { const t = $('#cbody', p); if (t && document.activeElement !== t) t.focus(); }, 30);
  }
  function startDraft(a) { C.draft = { a, kind: 'comment', body: '' }; open(); }

  // ---------- documents: select words or tap a line ----------
  function selectionIn(root) {
    const s = window.getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return null;
    const r = s.getRangeAt(0); if (!root.contains(r.commonAncestorContainer)) return null;
    const t = s.toString().replace(/\s+/g, ' ').trim(); if (t.length < 2) return null;
    const el = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement;
    return { el, text: t, rect: r.getBoundingClientRect() };
  }
  function floatBtn(sel) {
    let f = document.getElementById('cfloat');
    if (!f) { f = document.createElement('button'); f.id = 'cfloat'; f.className = 'btn sm noprint'; f.type = 'button'; f.textContent = '💬 Comment'; document.body.appendChild(f); }
    if (!sel) { f.style.display = 'none'; return; }
    f.style.display = 'block'; f.style.top = (window.scrollY + sel.rect.bottom + 6) + 'px'; f.style.left = Math.max(8, window.scrollX + sel.rect.left) + 'px';
    f.onmousedown = e => e.preventDefault();
    f.onclick = () => { f.style.display = 'none'; startDraft(anchorOf(sel.el, sel.text)); window.getSelection().removeAllRanges(); };
  }
  function attach(root, target) {
    C.target = target; C.root = root; C.frame = null; C.list = []; C.pick.clear(); C.draft = null; C.filter = 'open';
    const up = () => setTimeout(() => floatBtn(selectionIn(root)), 10);
    root.addEventListener('mouseup', up); root.addEventListener('keyup', up); root.addEventListener('touchend', up);
    root.addEventListener('click', e => {   // tap a line while the panel is open
      if (!document.body.classList.contains('c-open') || e.target.closest('a, button, .cmark') || selectionIn(root)) return;
      const el = e.target.closest('[data-a]'); if (!el) return; startDraft(anchorOf(el));
    });
    load();
  }
  // ---------- printed templates (preview iframe) ----------
  function attachFrame(frame, target) {
    C.target = target; C.root = null; C.frame = frame; C.list = []; C.pick.clear(); C.draft = null; C.filter = 'open';
    load();
  }
  function frameLoaded() { if (C.frame) { decorate();
    try { C.frame.contentDocument.addEventListener('mouseup', () => { const s = C.frame.contentWindow.getSelection(); if (s && !s.isCollapsed && s.toString().trim().length > 1 && document.body.classList.contains('c-open') && !C.draft) fromFrameSelection(); }); } catch (e) { /* preview not ready */ } } }
  function fromFrameSelection() {
    if (!C.frame) return; let s; try { s = C.frame.contentWindow.getSelection(); } catch (e) { s = null; }
    const t = s && !s.isCollapsed ? s.toString().replace(/\s+/g, ' ').trim() : '';
    if (t.length < 2) { toast('First select the words in the preview'); return; }
    const el = s.getRangeAt(0).startContainer.parentElement;
    startDraft({ h: headingFor(el), q: t.slice(0, 600) });
  }
  function detach() { C.target = null; C.root = null; C.frame = null; document.body.classList.remove('c-open'); floatBtn(null); draw(); }
  // toolbar button for a view
  const button = () => `<button class="btn ghost sm" id="cbtn" type="button">💬 Comments</button>`;
  function wireButton() { const b = document.getElementById('cbtn'); if (b) b.onclick = () => document.body.classList.contains('c-open') ? close() : open(); }
  // open-comment counts for list badges
  async function counts(force) { if (C.counts && !force) return C.counts; try { C.counts = await rpc('gq_comment_counts', { p_k: S.k }) || {}; } catch (e) { C.counts = {}; } return C.counts; }
  const badge = id => C.counts && C.counts[id] ? `<span class="tag live" title="Open comments">💬 ${C.counts[id]}</span>` : '';

  const toggle = () => document.body.classList.contains('c-open') ? close() : open();
  window.COMMENTS = { attach, attachFrame, frameLoaded, detach, button, wireButton, counts, badge, toggle };
})();
