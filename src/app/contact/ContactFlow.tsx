"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { NEEDS, needLabel, questionsFor, type Need, type Question } from "@/lib/contact-flow";

type Saved = { token: string; need: Need; answers: Record<string, string>; step: number };
const KEY = "droplr-contact";

function load(): Saved | null {
  try { const s = JSON.parse(sessionStorage.getItem(KEY) ?? "null"); return s?.token && s?.need ? s : null; } catch { return null; }
}
function keep(s: Saved | null) {
  try { if (s) sessionStorage.setItem(KEY, JSON.stringify(s)); else sessionStorage.removeItem(KEY); } catch { /* private mode */ }
}

/** One question at a time. Every answer is saved as it's given, so nothing is lost if they stop. */
export default function ContactFlow() {
  const params = useSearchParams();
  const [s, setS] = useState<Saved | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [dir, setDir] = useState<1 | -1>(1);
  const field = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const started = useRef(false);

  const qs = useMemo(() => (s ? questionsFor(s.need) : []), [s]);
  const q: Question | null = s && s.step < qs.length ? qs[s.step] : null;
  const total = qs.length + 1; // + "what you need"
  const saved = s ? 1 + qs.filter((x) => s.answers[x.key]).length : 0;

  // Pick up where they left off (this tab), or start from a link like /contact?need=demo.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const prev = load();
    const want = params.get("need") as Need | null;
    if (prev && (!want || want === prev.need)) { queueMicrotask(() => setS(prev)); return; }
    if (want && NEEDS.some((n) => n.id === want)) queueMicrotask(() => void start(want));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!s || !q) return;
    queueMicrotask(() => setDraft(s.answers[q.key] ?? ""));
    const id = setTimeout(() => field.current?.focus({ preventScroll: true }), 60);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s?.step, s?.need]);

  function go(next: Saved, d: 1 | -1) { setDir(d); setError(""); setS(next); keep(next); }

  async function start(need: Need) {
    setBusy(true); setError("");
    const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ need, page: document.referrer ? new URL(document.referrer).pathname.slice(0, 200) : undefined }) }).catch(() => null);
    const b = await r?.json().catch(() => ({}));
    setBusy(false);
    if (!r?.ok) return setError(b?.error ?? "That didn't go through. Try again.");
    go({ token: b.token, need, answers: {}, step: 0 }, 1);
  }

  async function answer(value: string) {
    if (!s || !q) return;
    const v = value.trim();
    if (!v && !("optional" in q && q.optional)) return setError(q.kind === "choice" ? "Pick one." : "Add an answer to keep going.");
    setBusy(true); setError("");
    const r = await fetch("/api/contact", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: s.token, key: q.key, value: v }) }).catch(() => null);
    const b = await r?.json().catch(() => ({}));
    setBusy(false);
    if (!r?.ok) {
      if (r?.status === 404) { keep(null); setS(null); }
      return setError(b?.error ?? "That didn't save. Check your connection and try again.");
    }
    const answers = { ...s.answers, [q.key]: v };
    if (!v) delete answers[q.key];
    go({ ...s, answers, step: s.step + 1 }, 1);
  }

  async function send() {
    if (!s) return;
    setBusy(true); setError("");
    const r = await fetch("/api/contact", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: s.token }) }).catch(() => null);
    const b = await r?.json().catch(() => ({}));
    setBusy(false);
    if (!r?.ok) {
      const i = b?.key ? qs.findIndex((x) => x.key === b.key) : -1;
      if (i >= 0) go({ ...s, step: i }, -1);
      return setError(b?.error ?? "That didn't send. Try again.");
    }
    keep(null);
    setDone(true);
  }

  const back = () => { if (!s) return; if (s.step === 0) { keep(null); setDir(-1); setS(null); setError(""); } else go({ ...s, step: s.step - 1 }, -1); };

  /* ── Done ── */
  if (done && s) {
    const first = (s.answers.name ?? "").split(" ")[0];
    return (
      <section className="cx-stage" aria-live="polite">
        <p className="cx-pill">Sent</p>
        <div className="cx-card cx-in">
          <div className="cx-check" aria-hidden><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></div>
          <h1 className="cx-q">Thanks{first ? `, ${first}` : ""}. We&apos;ve got it.</h1>
          <p className="cx-sub">We&apos;ll reply to {s.answers.email} within one business day. A copy is on its way to you now.</p>
          {(s.need === "start" || s.need === "label") && <a className="cx-btn cx-btn--main" href="/demo/demo-track">See a demo release page</a>}
          {s.need === "fan" && <p className="cx-sub">If it&apos;s about the music itself, the artist runs their own page and can help directly.</p>}
        </div>
      </section>
    );
  }

  /* ── Step 1: what they need ── */
  if (!s) {
    return (
      <section className="cx-stage">
        <p className="cx-pill">Step 1 <span aria-hidden>/</span> What you need</p>
        <div className={`cx-card ${dir === 1 ? "cx-in" : "cx-back"}`}>
          <Dots at={0} total={5} />
          <h1 className="cx-q">What can we help with?</h1>
          <ul className="cx-options" role="list">
            {NEEDS.map((n) => (
              <li key={n.id}>
                <button className="cx-option" disabled={busy} onClick={() => start(n.id)}>
                  <span>{n.label}</span>
                  {n.hint && <small>{n.hint}</small>}
                </button>
              </li>
            ))}
          </ul>
          {error && <p className="cx-error" role="alert">{error}</p>}
        </div>
        <p className="cx-saved">Each answer saves as you go</p>
      </section>
    );
  }

  /* ── Review and send ── */
  if (!q) {
    return (
      <section className="cx-stage">
        <p className="cx-pill">Last step <span aria-hidden>/</span> Send</p>
        <div className={`cx-card ${dir === 1 ? "cx-in" : "cx-back"}`}>
          <Dots at={total - 1} total={total} />
          <h1 className="cx-q">All good to send?</h1>
          <dl className="cx-review">
            <div><dt>You need</dt><dd>{needLabel(s.need)}</dd></div>
            {qs.filter((x) => s.answers[x.key]).map((x) => (
              <div key={x.key}>
                <dt>{x.ask}</dt>
                <dd>{s.answers[x.key]} <button className="cx-edit" onClick={() => go({ ...s, step: qs.indexOf(x) }, -1)} aria-label={`Change: ${x.ask}`}>Change</button></dd>
              </div>
            ))}
          </dl>
          {error && <p className="cx-error" role="alert">{error}</p>}
          <div className="cx-row">
            <button className="cx-btn" onClick={back}>Back</button>
            <button className="cx-btn cx-btn--main" disabled={busy} onClick={send}>{busy ? "Sending…" : "Send"}</button>
          </div>
        </div>
        <p className="cx-saved"><Can /> {saved} {saved === 1 ? "answer" : "answers"} saved</p>
      </section>
    );
  }

  /* ── One question ── */
  const optional = "optional" in q && q.optional;
  return (
    <section className="cx-stage">
      <p className="cx-pill">Step {s.step + 2} <span aria-hidden>/</span> {q.kind === "email" || q.key === "name" || q.kind === "tel" ? "Your details" : q.kind === "long" ? "Your message" : needLabel(s.need)}</p>
      <div key={`${s.need}-${s.step}`} className={`cx-card ${dir === 1 ? "cx-in" : "cx-back"}`}>
        <Dots at={s.step + 1} total={total} />
        <h1 className="cx-q" id="cx-ask">{q.ask}</h1>
        {"hint" in q && q.hint && <p className="cx-sub">{q.hint}</p>}

        {q.kind === "choice" ? (
          <ul className="cx-options" role="list" aria-labelledby="cx-ask">
            {q.options.map((o) => (
              <li key={o}><button className={`cx-option${s.answers[q.key] === o ? " is-on" : ""}`} disabled={busy} onClick={() => answer(o)}><span>{o}</span></button></li>
            ))}
          </ul>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); void answer(draft); }}>
            {q.kind === "long" ? (
              <textarea ref={field} className="cx-field" rows={5} maxLength={3000} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={q.placeholder} aria-labelledby="cx-ask"
                onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void answer(draft); } }} />
            ) : (
              <input ref={field} className="cx-field" type={q.kind} inputMode={q.kind === "tel" ? "tel" : undefined} value={draft} onChange={(e) => setDraft(e.target.value)}
                placeholder={q.placeholder} autoComplete={q.autoComplete} maxLength={q.kind === "email" ? 120 : 200} aria-labelledby="cx-ask" enterKeyHint="next" />
            )}
            {error && <p className="cx-error" role="alert">{error}</p>}
            <div className="cx-row">
              <button type="button" className="cx-btn" onClick={back}>Back</button>
              {optional && !draft.trim() ? <button className="cx-btn cx-btn--main" disabled={busy}>Skip</button>
                : <button className="cx-btn cx-btn--main" disabled={busy}>{busy ? "Saving…" : "Next"}</button>}
            </div>
          </form>
        )}
        {q.kind === "choice" && (
          <>
            {error && <p className="cx-error" role="alert">{error}</p>}
            <div className="cx-row"><button className="cx-btn" onClick={back}>Back</button></div>
          </>
        )}
      </div>
      <p className="cx-saved" aria-live="polite"><Can /> {saved} {saved === 1 ? "answer" : "answers"} saved</p>
    </section>
  );
}

function Dots({ at, total }: { at: number; total: number }) {
  return (
    <div className="cx-dots" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={at + 1} aria-label={`Question ${at + 1} of ${total}`}>
      {Array.from({ length: total }, (_, i) => <span key={i} className={i < at ? "is-done" : i === at ? "is-now" : ""} />)}
    </div>
  );
}

/** The little database can from the reel: answers are stored. */
function Can() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="cx-can">
      <ellipse cx="12" cy="6" rx="7" ry="2.6" /><path d="M5 6v12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6" /><path d="M5 12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6" />
    </svg>
  );
}
