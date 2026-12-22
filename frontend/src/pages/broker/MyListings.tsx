import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building, Eye, Inbox, Pencil, Send } from "lucide-react";
import { Link } from "react-router-dom";
import { Empty, ErrorNote, Price, Spinner, StatusBadge } from "../../components/ui";
import { api } from "../../lib/api";
import { usePrefs } from "../../lib/prefs";
import { useToast } from "../../lib/toast";
import type { AgentListing, Page } from "../../lib/types";

export default function MyListings() {
  const { t, lang } = usePrefs();
  const toast = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["my-listings"], queryFn: () => api<Page<AgentListing>>("/agent/listings/?page_size=100") });
  const act = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "submit" | "close" }) => api(`/agent/listings/${id}/${action}/`, { method: "POST" }),
    onSuccess: (_, v) => { qc.invalidateQueries({ queryKey: ["my-listings"] }); qc.invalidateQueries({ queryKey: ["agent-dashboard"] }); toast(v.action === "submit" ? t.broker.submitted : t.broker.closed); },
    onError: (e) => toast(e instanceof Error ? e.message : t.common.error, "bad"),
  });
  if (q.isLoading) return <Spinner />;
  if (!q.data?.results.length) return <Empty icon={<Building className="size-6" />} text={t.broker.empty} action={<Link to="/broker/listings/new" className="btn-primary">{t.broker.newListing}</Link>} />;
  return (
    <div className="space-y-3">
      <ErrorNote error={q.error} />
      {q.data.results.map((x) => (
        <article key={x.id} className="card flex flex-col gap-4 p-3 sm:flex-row sm:items-center">
          <div className="aspect-[3/2] w-full shrink-0 overflow-hidden rounded-xl bg-line sm:w-40">
            {x.images[0] && <img src={x.images[0].image} alt="" className="size-full object-cover" loading="lazy" />}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={x.status} /><span className="text-xs text-muted">{t.purpose[x.purpose]} · {t.kinds[x.kind]}</span></div>
            <h3 className="truncate font-medium">{lang === "ar" ? x.title_ar || x.title_en : x.title_en}</h3>
            <Price value={x.price} currency={x.currency} period={x.rent_period || undefined} className="text-sm font-semibold" />
            {x.status === "rejected" && x.rejection_reason && <p className="text-xs text-bad">{t.broker.rejectedBecause}: {x.rejection_reason}</p>}
            <div className="flex gap-4 text-xs text-muted">
              <span className="num"><Eye className="me-1 inline size-3.5" />{x.views}</span>
              <span className="num"><Inbox className="me-1 inline size-3.5" />{x.inquiries_count}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {x.status !== "closed" && <Link to={`/broker/listings/${x.id}`} className="btn-ghost py-2"><Pencil className="size-4" /> {t.broker.edit}</Link>}
            {(x.status === "draft" || x.status === "rejected") && <button onClick={() => act.mutate({ id: x.id, action: "submit" })} disabled={act.isPending} className="btn-primary py-2"><Send className="size-4" /> {t.broker.submit}</button>}
            {x.status === "published" && (
              <>
                <Link to={`/p/${x.slug}`} className="btn-ghost py-2">{t.broker.view}</Link>
                <button onClick={() => act.mutate({ id: x.id, action: "close" })} disabled={act.isPending} className="btn-ghost py-2">{t.broker.close}</button>
              </>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
