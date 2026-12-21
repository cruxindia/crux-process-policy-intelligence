// CRUX Policy – Ask a question: finds the sections (scoped by the person's link) and writes an answer grounded only in them.
const URL_ = Deno.env.get("SUPABASE_URL")!, SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, KEYS = [Deno.env.get("GEMINI_API_KEY"), Deno.env.get("GEMINI_API_KEY_2")].filter(Boolean) as string[];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const MODELS = ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-flash-latest"];
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const { k, q } = await req.json();
    if (!k || !q || String(q).trim().length < 3) return J({ error: "Ask a question" }, 400);
    const r = await fetch(`${URL_}/rest/v1/rpc/gq_ask_ctx`, { method: "POST", headers: { apikey: SRK, Authorization: `Bearer ${SRK}`, "Content-Type": "application/json" }, body: JSON.stringify({ p_k: k, p_q: String(q).slice(0, 400) }) });
    const ctx = await r.json();
    if (!r.ok || ctx.denied) return J({ error: ctx.error || ctx.message || "Not allowed" }, 403);
    const res = (ctx.r || []).slice(0, 8);
    if (!res.length) return J({ results: [], answer: null });
    const src = res.map((x: any, i: number) => `[S${i + 1}] ${x.doc} – ${x.title} – section ${x.sec + 1} “${x.h}”\n${String(x.text).replace(/⟦p:[^|⟧]*\|([^⟧]*)⟧/g, "$1")}`).join("\n\n");
    const prompt = `You answer employees' questions about Crux Risk Management's own policies. Use ONLY the sources below; never invent rules, numbers, laws or people. Plain, simple English.
Question: ${q}
Rules:
- Cite sources as [S1], [S2]… after each statement.
- Do not guess who the person is (grade, role, probation); where rules differ by case, give each case.
- Laws: mention a law or section only where a source states the company follows it. Never mention legal checks, open points, gaps, conflicts, things marked proposed or not yet followed${ctx.hod ? "" : ", or anything suggesting a rule is not being followed"}.
- If the answer spans several documents, explain how they connect (which one sets the rule, which one gives the procedure, which form/record is used).
- If the sources do not answer the question, say so in one line.
${ctx.hod ? "- The person is a department head: in 'gaps', list (max 4) any open points, legal checks, conflicts or practices not yet followed that the sources reveal; else empty." : "- 'gaps' must be an empty list."}
Return JSON: {"summary": "2-3 sentence direct answer", "answer": "detailed answer, 1-3 short paragraphs", "steps": ["what to do, in order"], "connections": "how the documents fit together, or empty", "refs": [{"s": "S1", "why": "what this source covers"}], "gaps": []}
Sources:
${src}`;
    const call = async (m: string, key: string) => {
      const g = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: "POST", signal: AbortSignal.timeout(30000), headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.15, responseMimeType: "application/json", maxOutputTokens: 2500, thinkingConfig: { thinkingLevel: "low" } } }) });
      const gj = await g.json().catch(() => ({}));
      const t = gj?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "";
      try { return JSON.parse(t); } catch { throw new Error(`${m}: ${gj?.error?.message || "no answer"}`); }
    };
    // Two keys: start on one (picked at random to spread load); if it has not answered in 5 s or fails, the other key joins and the first answer wins.
    const hedged = (m: string) => { const ks = [...KEYS].sort(() => Math.random() - 0.5); if (ks.length < 2) return call(m, ks[0]);
      return new Promise<any>((ok, no) => { let fails = 0, second = false; const errs: string[] = [];
        const go = (k: string) => call(m, k).then(ok, (e) => { errs.push(String(e.message)); if (++fails === 2) no(new Error(errs.join("; "))); else startB(); });
        const startB = () => { if (!second) { second = true; go(ks[1]); } };
        go(ks[0]); setTimeout(startB, 5000); }); };
    let out: any = null, err = "";
    for (const m of MODELS) { try { out = await hedged(m); break; } catch (e) { err += String((e as Error).message) + "; "; } }
    const results = res.map((x: any) => ({ doc: x.doc, title: x.title, sec: x.sec, h: x.h, snip: x.snip, book: x.book }));
    if (!out) return J({ results, answer: null, error: err });
    out.refs = (out.refs || []).map((f: any) => { const i = parseInt(String(f.s).replace(/\D/g, "")) - 1; return res[i] ? { ...results[i], why: f.why } : null; }).filter(Boolean);
    if (!ctx.hod) out.gaps = [];
    return J({ results, answer: out, hod: !!ctx.hod });
  } catch (e) { return J({ error: String(e) }, 500); }
});
