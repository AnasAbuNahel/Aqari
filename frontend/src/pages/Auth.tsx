import { BadgeCheck, MapPinned, MessageCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { ErrorNote, Field } from "../components/ui";
import { useAuth } from "../lib/auth";
import { usePrefs } from "../lib/prefs";

const DEMO_PASSWORD = "DemoPass123!";
const DEMOS = [
  { key: "demoBuyer", email: "buyer@aqari.dev" },
  { key: "demoBroker", email: "agent@aqari.dev" },
  { key: "demoAdmin", email: "admin@aqari.dev" },
] as const;

/** Only same-site paths, so ?next= can't bounce people to another domain. */
function safeNext(raw: string | null): string {
  return raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
}

export default function Auth() {
  const { t } = usePrefs();
  const { user, login, register } = useAuth();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [form, setForm] = useState({ email: "", password: "", full_name: "" });
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const next = safeNext(params.get("next"));
  if (user) return <Navigate to={next} replace />;

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void run(() => (mode === "in" ? login(form) : register(form)));
  };

  return (
    <div className="container-x grid gap-10 py-12 lg:grid-cols-2 lg:py-20">
      <section className="hidden lg:block">
        <h1 className="text-4xl font-bold leading-tight">{t.home.title}</h1>
        <p className="mt-4 max-w-md leading-8 text-muted">{t.auth.lead}</p>
        <ul className="mt-8 space-y-4 text-sm">
          <li className="flex items-center gap-3"><BadgeCheck className="size-5 text-ok" /> {t.card.verified} · {t.detail.fal}</li>
          <li className="flex items-center gap-3"><MapPinned className="size-5 text-accent" /> {t.search.map}</li>
          <li className="flex items-center gap-3"><MessageCircle className="size-5 text-[#25d366]" /> {t.detail.whatsapp}</li>
        </ul>
      </section>
      <section className="card mx-auto w-full max-w-md p-6 sm:p-8">
        <h2 className="text-2xl font-semibold">{mode === "in" ? t.auth.signIn : t.auth.signUp}</h2>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "up" && (
            <Field label={t.auth.name}><input className="field" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} autoComplete="name" /></Field>
          )}
          <Field label={t.auth.email}><input className="field" type="email" required dir="ltr" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></Field>
          <Field label={t.auth.password}><input className="field" type="password" required dir="ltr" minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete={mode === "in" ? "current-password" : "new-password"} /></Field>
          <ErrorNote error={error} />
          <button className="btn-primary w-full" disabled={busy}>{mode === "in" ? t.auth.signIn : t.auth.signUp}</button>
        </form>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {DEMOS.map((d) => (
            <button key={d.key} className="btn-ghost px-2 text-xs" disabled={busy} onClick={() => void run(() => login({ email: d.email, password: DEMO_PASSWORD }))}>{t.auth[d.key]}</button>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-muted">
          {mode === "in" ? t.auth.noAccount : t.auth.haveAccount}{" "}
          <button className="font-semibold text-accent underline-offset-4 hover:underline" onClick={() => setMode(mode === "in" ? "up" : "in")}>{mode === "in" ? t.auth.signUp : t.auth.signIn}</button>
        </p>
      </section>
    </div>
  );
}
