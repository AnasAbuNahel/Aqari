import { useQuery } from "@tanstack/react-query";
import { Eye, Inbox, Megaphone, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { Spinner } from "../../components/ui";
import { api } from "../../lib/api";
import { usePrefs } from "../../lib/prefs";
import type { AgentDashboard, Stage } from "../../lib/types";

const STAGES: Stage[] = ["new", "contacted", "viewing", "negotiation", "won", "lost"];

export default function Dashboard() {
  const { t, lang } = usePrefs();
  const q = useQuery({ queryKey: ["agent-dashboard"], queryFn: () => api<AgentDashboard>("/agent/dashboard/") });
  if (!q.data) return <Spinner />;
  const d = q.data;
  const totalLeads = STAGES.reduce((s, k) => s + d.leads[k], 0) || 1;
  const kpis = [
    { icon: <Megaphone />, label: t.broker.live, value: d.listings.published ?? 0, sub: `${d.listings.pending ?? 0} ${t.broker.pendingReview}` },
    { icon: <Eye />, label: t.broker.views, value: d.views.toLocaleString("en-US") },
    { icon: <Inbox />, label: t.broker.newLeads, value: d.new_this_week },
    { icon: <Trophy />, label: t.broker.winRate, value: d.win_rate === null ? "—" : `${d.win_rate}%` },
  ];
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="card p-5">
            <span className="mb-4 grid size-10 place-items-center rounded-xl bg-accent-soft text-accent [&>svg]:size-5">{k.icon}</span>
            <div className="text-xs text-muted">{k.label}</div>
            <div className="num mt-1 text-2xl font-bold">{k.value}</div>
            {k.sub && <div className="mt-1 text-xs text-muted">{k.sub}</div>}
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">{t.broker.leads}</h2>
          <ul className="space-y-3">
            {STAGES.map((s) => (
              <li key={s}>
                <Link to={`/broker/leads?stage=${s}`} className="grid grid-cols-[7rem_1fr_2rem] items-center gap-3 text-sm hover:text-accent">
                  <span>{t.broker.stages[s]}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-line"><span className={`block h-full rounded-full ${s === "won" ? "bg-ok" : s === "lost" ? "bg-muted" : "bg-accent"}`} style={{ width: `${(d.leads[s] / totalLeads) * 100}%` }} /></span>
                  <span className="num text-end font-semibold">{d.leads[s]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">{t.broker.top}</h2>
          <ol className="divide-y divide-line">
            {d.top_listings.map((x, i) => (
              <li key={x.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="num grid size-6 place-items-center rounded-full bg-line text-xs">{i + 1}</span>
                <Link to={`/p/${x.slug}`} className="min-w-0 flex-1 truncate hover:text-accent">{lang === "ar" ? x.title_ar : x.title_en}</Link>
                <span className="num text-xs text-muted"><Eye className="me-1 inline size-3.5" />{x.views}</span>
                <span className="num text-xs text-muted">{x.inquiries} {t.broker.inquiries}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
