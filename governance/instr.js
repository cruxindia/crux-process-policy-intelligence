/* CRUX – execution-ready instruments (agreements, undertakings, letters).
   One renderer for the web tool (fill-in + paged preview + print), the sign-off links and the printed books.
   render(instr, values, opts) -> { html, css }   opts: layout stamp|franking|letterhead|lhprint|plain, paper A4|Legal,
   stampMM, lhTop, lhBottom, guides (shade the stamp / letterhead areas), logo (url for lhprint), sheet (true = one page view only)  */
(function (root) {
  const CO = { name: 'Crux Risk Management Private Limited', cin: 'U74999MH2015PTC271164',
    addr: '301, Surya Sadan, Ram Maruti Road, Naupada, Thane (West) – 400 602, Maharashtra' };
  const LAYOUTS = {
    stamp: { label: 'Stamp paper', help: 'Page 1 leaves the printed stamp area blank; text starts below it.' },
    franking: { label: 'Franked paper', help: 'Leaves a band at the top of page 1 for the franking impression.' },
    letterhead: { label: 'Pre-printed letterhead', help: 'Leaves the letterhead header and footer blank on every page.' },
    lhprint: { label: 'Print our letterhead', help: 'Prints the Crux logo, name, CIN and address on plain paper.' },
    plain: { label: 'Plain paper', help: 'Normal margins.' }
  };
  const PAPER = { A4: [210, 297], Legal: [216, 356] };
  const E = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // ---- numbers, money and dates -------------------------------------------------------------
  const inr = n => { n = Math.round(Number(n)); if (!isFinite(n)) return ''; const s = String(Math.abs(n)); const last3 = s.slice(-3), rest = s.slice(0, -3);
    return (n < 0 ? '-' : '') + (rest ? rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' : '') + last3; };
  const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = n => n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
  const three = n => (n >= 100 ? ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' : '') : '') + (n % 100 ? two(n % 100) : '');
  function words(n) {
    n = Math.round(Number(n)); if (!isFinite(n) || n < 0) return ''; if (n === 0) return 'Rupees Zero only';
    const parts = []; const cr = Math.floor(n / 1e7); n %= 1e7; const lk = Math.floor(n / 1e5); n %= 1e5; const th = Math.floor(n / 1000); n %= 1000;
    if (cr) parts.push((cr > 999 ? words(cr).replace(/^Rupees | only$/g, '') : three(cr)) + ' Crore');
    if (lk) parts.push(two(lk) + ' Lakh'); if (th) parts.push(two(th) + ' Thousand'); if (n) parts.push(three(n));
    return 'Rupees ' + parts.join(' ') + ' only';
  }
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const fdate = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` : v; };

  // ---- source parsing (instruments.json carries fields + raw body) ----------------------------
  function fieldMap(instr) { const m = {}; (instr.fields || []).forEach(f => m[f.k] = f); return m; }
  function value(instr, values, key, blanks) {
    const [k, mod] = key.split('.');
    if (k === 'co') return E(CO[mod] || '');
    const f = fieldMap(instr)[k] || { label: k, type: 'text' };
    let v = values[k]; if (v === undefined || v === null || v === '') v = f.def || '';
    if (v === '' || v === undefined) return blanks ? `<span class="blank" title="${E(f.label)}"><i>${E(f.label)}</i></span>` : '<span class="blank"></span>';
    if (mod === 'words') return E(words(String(v).replace(/[^\d.]/g, '')));
    if (mod === 'x12') return E(inr(Number(String(v).replace(/[^\d.]/g, '')) * 12));
    if (f.type === 'money') return E(inr(String(v).replace(/[^\d.]/g, '')));
    if (f.type === 'date') return E(fdate(v));
    return E(v).replace(/\n/g, '<br>');
  }
  function inline(instr, values, s, blanks) {
    return E(s).replace(/\{\{([\w.]+)\}\}/g, (_, k) => value(instr, values, k, blanks)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  }
  // a paragraph that is only one textarea placeholder prints one line per entry
  function listField(instr, values, line, blanks) {
    const m = /^\{\{(\w+)\}\}$/.exec(line.trim()); if (!m) return null;
    const f = fieldMap(instr)[m[1]]; if (!f || f.type !== 'textarea') return null;
    const v = values[m[1]] || f.def || '';
    if (!v) return `<div class="fill">${value(instr, values, m[1], blanks)}<br><span class="blank wide"></span><br><span class="blank wide"></span></div>`;
    const rows = String(v).split(/\n+/).map(x => x.trim()).filter(Boolean);
    return rows.length > 1 ? `<ol class="lines">${rows.map(r => `<li>${E(r)}</li>`).join('')}</ol>` : `<p>${E(rows[0])}</p>`;
  }

  const PARTY = {
    co: (i, v, b) => ({ head: 'For and on behalf of <b>' + E(CO.name) + '</b>', name: value(i, v, 'co_rep', b), role: value(i, v, 'co_rep_role', b) + ' (Authorised Signatory)' }),
    'co-received': () => ({ head: 'Received for <b>' + E(CO.name) + '</b>', name: '<span class="blank"></span>', role: '<span class="blank"></span>' }),
    ba: (i, v, b) => ({ head: 'For and on behalf of <b>' + value(i, v, 'ba_name', b) + '</b>', name: value(i, v, 'ba_rep', b), role: value(i, v, 'ba_rep_role', b) }),
    emp: (i, v, b) => ({ head: '<b>Employee</b>', name: value(i, v, 'emp_name', b), role: fieldMap(i).designation ? value(i, v, 'designation', b) : '' })
  };
  const INIT = { co: 'Crux', ba: 'Business Associate', emp: 'Employee' };
  function sigBlock(instr, values, who, blanks) {
    const list = who.split(',').map(s => s.trim()).filter(Boolean);
    const boxes = list.filter(x => PARTY[x]).map(x => { const p = PARTY[x](instr, values, blanks);
      return `<div class="sig"><div class="sh">${p.head}</div><div class="sl"></div><div>Signature</div><div class="sn">Name: ${p.name}</div>${p.role ? `<div class="sn">Designation / capacity: ${p.role}</div>` : ''}<div class="sn">Date: <span class="blank"></span> &nbsp; Place: <span class="blank"></span></div>${x === 'co' && instr.layout !== 'letterhead' && instr.layout !== 'lhprint' ? '<div class="seal">Company seal (if used)</div>' : ''}</div>`; }).join('');
    const wit = list.includes('witnesses') ? `<div class="wits"><div class="wt">Witnesses</div>${[1, 2].map(n => `<div class="sig w"><div class="sh">${n}.</div><div class="sl"></div><div>Signature</div><div class="sn">Name: <span class="blank"></span></div><div class="sn">Address: <span class="blank wide"></span></div></div>`).join('')}</div>` : '';
    return `<div class="sigs">${boxes}</div>${wit}`;
  }

  function body(instr, values, blanks) {
    const L = String(instr.body || '').replace(/\r/g, '').split('\n'); const out = []; let i = 0;
    const para = [];
    const flush = () => { if (!para.length) return; const lf = para.length === 1 && listField(instr, values, para[0], blanks);
      out.push(lf || `<p>${para.map(x => inline(instr, values, x, blanks)).join('<br>')}</p>`); para.length = 0; };
    while (i < L.length) {
      const l = L[i];
      if (!l.trim()) { flush(); i++; continue; }
      let m;
      if (l.startsWith('=. ')) { flush(); out.push(`<div class="sub">${inline(instr, values, l.slice(3), blanks)}</div>`); i++; continue; }
      if (l.startsWith('= ')) { flush(); out.push(`<h1>${inline(instr, values, l.slice(2), blanks)}</h1>`); i++; continue; }
      if (l.startsWith('## ')) { flush(); out.push(`<h2>${inline(instr, values, l.slice(3), blanks)}</h2>`); i++; continue; }
      if (l.startsWith('|')) { flush(); const rows = []; while (i < L.length && L[i].startsWith('|')) { rows.push(L[i].replace(/^\||\|$/g, '').split('|').map(c => c.trim())); i++; }
        const head = rows.length > 2 && /^[A-Z][a-z]+( [a-z(₹)]+)*$/.test(rows[0][0]) && rows[0].length > 2;
        out.push(`<table class="tb">${rows.map((r, n) => `<tr>${r.map((c, j) => (head && n === 0) || (!head && j === 0 && r.length === 2) ? `<th>${inline(instr, values, c, blanks)}</th>` : `<td>${inline(instr, values, c, blanks)}</td>`).join('')}</tr>`).join('')}</table>`); continue; }
      if (l.startsWith('- ')) { flush(); const items = []; while (i < L.length && L[i].startsWith('- ')) { items.push(L[i].slice(2)); i++; }
        out.push(`<ul class="${/^\([a-z]\)/.test(items[0]) ? 'alpha' : 'dots'}">${items.map(x => { const mm = /^(\([a-z]\))\s*(.*)$/.exec(x); return mm ? `<li><span class="n">${mm[1]}</span>${inline(instr, values, mm[2], blanks)}</li>` : `<li>${inline(instr, values, x, blanks)}</li>`; }).join('')}</ul>`); continue; }
      if ((m = /^\[(sign|accept|receipt|initials|pagebreak)(?::\s*(.*))?\]$/.exec(l.trim()))) { flush(); i++;
        if (m[1] === 'pagebreak') out.push('<div class="pb"></div>');
        else if (m[1] === 'sign') out.push(sigBlock(instr, values, m[2] || '', blanks));
        else if (m[1] === 'initials') out.push(`<div class="inits">${(m[2] || '').split(',').map(x => `<span>Initials (${E(INIT[x.trim()] || x.trim())}): <span class="blank"></span></span>`).join('')}</div>`);
        else out.push(`<div class="accept"><div class="ah">${m[1] === 'accept' ? 'Acceptance' : 'Receipt'}</div><p>${inline(instr, values, m[2] || '', blanks)}</p><div class="sigs"><div class="sig"><div class="sl"></div><div>Signature</div><div class="sn">Name: ${m[1] === 'accept' ? value(instr, values, 'emp_name', blanks) : '<span class="blank"></span>'}</div><div class="sn">Date: <span class="blank"></span></div></div></div></div>`);
        continue; }
      if ((m = /^(\d+(?:\.\d+)*\.?|[A-Z]\.)\s+(.*)$/.exec(l))) { flush(); out.push(`<p class="np"><span class="n">${E(m[1])}</span><span>${inline(instr, values, m[2], blanks)}</span></p>`); i++; continue; }
      para.push(l); i++;
    }
    flush();
    return out.join('\n');
  }

  function css(instr, o) {
    const [w, h] = PAPER[o.paper] || PAPER.A4; const lay = o.layout;
    const top = lay === 'letterhead' ? o.lhTop : lay === 'lhprint' ? 38 : 22, bot = lay === 'letterhead' ? o.lhBottom : lay === 'lhprint' ? 24 : 20;
    const parties = (instr.parties || []).filter(p => INIT[p]);
    const initials = parties.length && (lay === 'stamp' || lay === 'franking' || parties.length > 1) ? parties.map(p => `"${INIT[p]}: ____  "`).join(' ') : '""';
    const band = o.guides && lay === 'letterhead' ? `background: linear-gradient(to bottom, #eef2fb 0, #eef2fb ${top}mm, transparent ${top}mm, transparent ${h - bot}mm, #eef2fb ${h - bot}mm);` : '';
    const pg = `@page { size: ${w}mm ${h}mm; margin: ${top}mm 20mm ${bot}mm 25mm; ${band}
  @bottom-left { content: "${E(instr.id)} · Page " counter(page) " of " counter(pages); font: 7.5pt Inter, Arial, sans-serif; color: #555; }
  @bottom-right { content: ${initials}; font: 7.5pt Inter, Arial, sans-serif; color: #555; }
  ${lay === 'lhprint' ? '@top-center { content: element(lh); width: 100%; vertical-align: bottom; }' : ''} }`;
    return { pg, bd: `.ix { font: 10.5pt/1.5 "Times New Roman", "Noto Serif", Georgia, serif; color: #111; }
.ix h1 { font-size: 13pt; text-align: center; letter-spacing: .4px; margin: 0 0 1mm; text-transform: uppercase; }
.ix .sub { text-align: center; font-weight: 600; margin-bottom: 5mm; }
.ix h1 + p, .ix .sub + p { margin-top: 5mm; }
.ix h2 { font-size: 10.5pt; margin: 5mm 0 2mm; text-transform: uppercase; letter-spacing: .3px; break-after: avoid; }
.ix p { margin: 0 0 2.6mm; text-align: justify; orphans: 2; widows: 2; }
.ix p.np { display: flex; gap: 3mm; } .ix p.np .n { flex: 0 0 9mm; font-weight: 600; }
.ix ul { margin: 0 0 2.6mm 12mm; padding: 0; } .ix ul.alpha { list-style: none; } .ix ul.alpha li { display: flex; gap: 2mm; } .ix ul.alpha .n { flex: 0 0 7mm; }
.ix li { margin-bottom: 1.4mm; text-align: justify; } .ix ol.lines { margin: 0 0 3mm 12mm; padding: 0; } .ix ol.lines li { border-bottom: .3pt dotted #999; padding: .6mm 0; }
.ix table.tb { width: 100%; border-collapse: collapse; margin: 2mm 0 4mm; font-size: 9.8pt; break-inside: auto; }
.ix table.tb th, .ix table.tb td { border: .5pt solid #444; padding: 1.4mm 2.2mm; text-align: left; vertical-align: top; } .ix table.tb th { background: #f1f1f1; width: 34%; }
.ix .blank { display: inline-block; min-width: 38mm; border-bottom: .6pt solid #333; height: 1.05em; vertical-align: baseline; position: relative; }
.ix .blank.wide { min-width: 85mm; } .ix .blank i { display: ${o.guides ? 'inline' : 'none'}; font: italic 7pt Inter, Arial, sans-serif; color: #2643a8; position: relative; top: 2.2mm; white-space: nowrap; }
.ix .fill { margin: 0 0 3mm 12mm; line-height: 2.1; }
.ix .sigs { display: flex; gap: 10mm; margin-top: 9mm; break-inside: avoid; } .ix .sig { flex: 1; font-size: 9.6pt; line-height: 1.6; }
.ix .sig .sh { min-height: 9mm; } .ix .sig .sl { border-bottom: .6pt solid #111; height: 16mm; margin-bottom: 1mm; } .ix .sig .sn { margin-top: .8mm; }
.ix .seal { margin-top: 3mm; width: 26mm; height: 26mm; border: .5pt dashed #999; border-radius: 50%; font-size: 7pt; color: #888; display: flex; align-items: center; justify-content: center; text-align: center; }
.ix .wits { margin-top: 8mm; break-inside: avoid; } .ix .wits .wt { font-weight: 700; margin-bottom: 1mm; } .ix .wits { display: flex; flex-wrap: wrap; gap: 0 10mm; } .ix .wits .wt { flex: 0 0 100%; } .ix .sig.w { flex: 1; }
.ix .accept { margin-top: 10mm; border-top: 1pt solid #111; padding-top: 3mm; break-inside: avoid; } .ix .accept .ah { font-weight: 700; text-transform: uppercase; font-size: 10pt; margin-bottom: 2mm; }
.ix .inits { display: flex; justify-content: flex-end; gap: 10mm; margin-top: 8mm; font-size: 9pt; } .ix .inits .blank { min-width: 22mm; }
.ix .pb { break-after: page; height: 0; }
.ix .zone { height: ${Math.max(10, o.zone - top)}mm; margin: 0 0 5mm; position: relative; ${o.guides ? 'background: #eef2fb; border: .6pt solid #c9d3ee; border-bottom: 1.4pt dashed #2643a8;' : ''} }
.ix .zone span { display: ${o.guides ? 'block' : 'none'}; position: absolute; left: 0; right: 0; bottom: 3mm; text-align: center; font: 600 8pt Inter, Arial, sans-serif; color: #2643a8; }
.ix .zone small { display: ${o.guides ? 'block' : 'none'}; position: absolute; left: 0; right: 0; top: 42%; text-align: center; font: 8pt Inter, Arial, sans-serif; color: #6b7280; padding: 0 12mm; }
.ixlh { position: running(lh); display: flex; align-items: center; gap: 4mm; border-bottom: 1.2pt solid #1B2A72; padding-bottom: 2mm; font: 7.6pt/1.35 Inter, Arial, sans-serif; color: #333; }
.ixlh img { height: 13mm; width: auto; } .ixlh b { font-size: 10pt; color: #1B2A72; display: block; }` };
  }

  function render(instr, values, opts) {
    const o = Object.assign({ layout: instr.layout || 'plain', paper: 'A4', stampMM: 125, frankMM: 60, lhTop: 38, lhBottom: 22, guides: false, blanks: true, logo: 'logo.png' }, opts || {});
    o.zone = o.layout === 'stamp' ? o.stampMM : o.layout === 'franking' ? o.frankMM : 0;
    const lh = o.layout === 'lhprint' ? `<div class="ixlh"><img src="${E(o.logo)}" alt=""><div><b>${E(CO.name)}</b>CIN ${E(CO.cin)}<br>Registered office: ${E(CO.addr)}</div></div>` : '';
    const zone = o.zone ? `<div class="zone"><small>${o.layout === 'stamp' ? 'Printed area of the stamp paper / e-SBTR. Keep blank – the agreement starts below this line. A substantial part of the instrument must be on the stamped sheet.' : 'Franking impression area – keep blank.'}${instr.note ? '<br><br>' + E(instr.note) : ''}</small><span>▼ Text starts here (${o.zone} mm from the top edge)</span></div>` : '';
    const c = css(instr, o);
    return { css: c.pg + '\n' + c.bd, bodyCss: c.bd, html: `${lh}<div class="ix">${zone}${body(instr, values || {}, o.blanks)}</div>` };
  }
  // a full printable / previewable HTML document
  function page(instr, values, opts, extraHead) {
    const r = render(instr, values, opts);
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${E(instr.title)}</title><style>${r.css}\nhtml,body{margin:0}</style>${extraHead || ''}</head><body>${r.html}</body></html>`;
  }
  const api = { CO, LAYOUTS, PAPER, render, page, words, inr, fdate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CRUX_INSTR = api;
})(typeof window !== 'undefined' ? window : globalThis);
