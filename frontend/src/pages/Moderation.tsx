import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ShieldCheck, X } from "lucide-react";
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { Empty, PageHeader, Price, Spinner } from "../components/ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { usePrefs } from "../lib/prefs";
import { useToast } from "../lib/toast";
import type { AgentListing, Page } from "../lib/types";

export default function Moderation() {
  const { t, lang } = usePrefs();
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [rejecting, setRejecting] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  const q = useQuery({ queryKey: ["moderation"], queryFn: () => api<Page<AgentListing>>("/moderation/?page_size=100"), enabled: !!user?.is_staff });
  const decide = useMutation({
    mutationFn: ({ id, ok }: { id: number; ok: boolean }) => api(`/moderation/${id}/${ok ? "approve" : "reject"}/`, { method: "POST", body: ok ? {} : { reason } }),
    onSuccess: (_, v) => { qc.invalidateQueries({ queryKey: ["moderation"] }); setRejecting(null); setReason(""); toast(v.ok ? t.mod.approved : t.mod.rejected); },
    onError: (e) => toast(e instanceof Error ? e.message : t.common.error, "bad"),
  });
  if (!user?.is_staff) return <Navigate to="/" replace />;
  return (
    <div className="container-x py-8">
      <PageHeader title={t.mod.title} />
      {q.isLoading ? <Spinner /> : !q.data?.results.length ? <Empty icon={<ShieldCheck className="size-6" />} text={t.mod.empty} /> : (
        <div className="space-y-4">
          {q.data.results.map((x) => (
            <article key={x.id} className="card grid gap-4 p-4 md:grid-cols-[14rem_1fr]">
              <div className="grid grid-cols-3 gap-1">{x.images.slice(0, 3).map((im) => <img key={im.id} src={im.image} alt="" className="aspect-square rounded-lg object-cover" />)}</div>
              <div className="space-y-2">
                <div className="text-xs text-muted">{t.purpose[x.purpose]} · {t.kinds[x.kind]} · <span className="num">{x.area_m2} {t.common.m2}</span></div>
                <h3 className="font-semibold">{lang === "ar" ? x.title_ar : x.title_en}</h3>
                <p className="line-clamp-2 text-sm text-muted">{lang === "ar" ? x.description_ar : x.description_en}</p>
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <Price value={x.price} currency={x.currency} period={x.rent_period || undefined} className="font-semibold" />
                  <span className="text-xs text-muted">{t.detail.adLicense}: <span className="num">{x.ad_license || "—"}</span></span>
                </div>
                {rejecting === x.id ? (
                  <form onSubmit={(e) => { e.preventDefault(); decide.mutate({ id: x.id, ok: false }); }} className="flex flex-wrap gap-2">
                    <input autoFocus required value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t.mod.reason} className="field min-w-0 flex-1 py-2" maxLength={255} />
                    <button className="btn bg-bad py-2 text-white">{t.mod.reject}</button>
                    <button type="button" onClick={() => setRejecting(null)} className="btn-ghost py-2">{t.common.cancel}</button>
                  </form>
                ) : (
                  <div className="flex gap-2">
                    <button onClick={() => decide.mutate({ id: x.id, ok: true })} disabled={decide.isPending} className="btn bg-ok py-2 text-white"><Check className="size-4" /> {t.mod.approve}</button>
                    <button onClick={() => setRejecting(x.id)} className="btn-ghost py-2 text-bad"><X className="size-4" /> {t.mod.reject}</button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
