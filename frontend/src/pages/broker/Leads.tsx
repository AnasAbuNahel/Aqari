import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Phone, Users } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Empty, Spinner } from "../../components/ui";
import { api } from "../../lib/api";
import { date, waLink } from "../../lib/format";
import { usePrefs } from "../../lib/prefs";
import type { Inquiry, Page, Stage } from "../../lib/types";

const STAGES: Stage[] = ["new", "contacted", "viewing", "negotiation", "won", "lost"];

export default function Leads() {
  const { t } = usePrefs();
  const [params, setParams] = useSearchParams();
  const stage = (params.get("stage") as Stage | null) ?? "";
  const q = useQuery({ queryKey: ["leads", stage], queryFn: () => api<Page<Inquiry>>(`/agent/inquiries/?page_size=100${stage ? `&stage=${stage}` : ""}`) });
  const [openId, setOpenId] = useState<number | null>(null);
  return (
    <div>
      <div className="mb-5 flex gap-1.5 overflow-x-auto pb-1">
        {(["", ...STAGES] as const).map((s) => (
          <button key={s} onClick={() => setParams(s ? { stage: s } : {})} className={`chip shrink-0 ${stage === s ? "border-accent bg-accent-soft text-accent" : ""}`}>{s ? t.broker.stages[s] : t.home.any}</button>
        ))}
      </div>
      {q.isLoading ? <Spinner /> : !q.data?.results.length ? (
        <Empty icon={<Users className="size-6" />} text={t.broker.leadsEmpty} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {q.data.results.map((x) => <LeadCard key={x.id} lead={x} open={openId === x.id} onToggle={() => setOpenId(openId === x.id ? null : x.id)} />)}
        </div>
      )}
    </div>
  );
}

function LeadCard({ lead, open, onToggle }: { lead: Inquiry; open: boolean; onToggle: () => void }) {
  const { t, lang } = usePrefs();
  const qc = useQueryClient();
  const [note, setNote] = useState("");
  const refresh = () => { qc.invalidateQueries({ queryKey: ["leads"] }); qc.invalidateQueries({ queryKey: ["agent-dashboard"] }); };
  const move = useMutation({ mutationFn: (stage: Stage) => api(`/agent/inquiries/${lead.id}/`, { method: "PATCH", body: { stage } }), onSuccess: refresh });
  const addNote = useMutation({ mutationFn: () => api(`/agent/inquiries/${lead.id}/notes/`, { method: "POST", body: { text: note } }), onSuccess: () => { setNote(""); refresh(); } });
  const title = lang === "ar" ? lead.listing_title_ar : lead.listing_title_en;
  const reply = `${lang === "ar" ? "مرحباً" : "Hello"} ${lead.name}, ${title}`;
  return (
    <article className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold">{lead.name}</h3>
          <Link to={`/p/${lead.listing_slug}`} className="block truncate text-xs text-muted hover:text-accent">{title}</Link>
        </div>
        <select value={lead.stage} onChange={(e) => move.mutate(e.target.value as Stage)} className="field w-auto py-1.5 text-xs" aria-label={t.broker.moveTo}>
          {STAGES.map((s) => <option key={s} value={s}>{t.broker.stages[s]}</option>)}
        </select>
      </div>
      {lead.message && <p className="mt-3 rounded-xl bg-bg p-3 text-sm leading-7">{lead.message}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <a href={`tel:${lead.phone}`} className="btn-ghost px-3 py-1.5"><Phone className="size-3.5" /> <span className="num">{lead.phone}</span></a>
        <a href={waLink(lead.phone, reply)} target="_blank" rel="noopener noreferrer" className="btn bg-[#25d366] px-3 py-1.5 text-white"><MessageCircle className="size-3.5" /> {t.broker.openWhatsapp}</a>
        <span className="ms-auto text-muted">{t.channels[lead.preferred_channel]} · {date(lead.created_at, lang)}</span>
      </div>
      <button onClick={onToggle} className="mt-3 text-xs font-medium text-accent">{t.broker.notes} ({lead.notes.length})</button>
      {open && (
        <div className="mt-2 space-y-2">
          {lead.notes.map((n) => <p key={n.id} className="border-s-2 border-accent ps-3 text-sm">{n.text} <span className="block text-xs text-muted">{date(n.created_at, lang)}</span></p>)}
          <form onSubmit={(e) => { e.preventDefault(); if (note.trim()) addNote.mutate(); }} className="flex gap-2">
            <input value={note} onChange={(e) => setNote(e.target.value)} className="field py-2" placeholder={t.broker.addNote} maxLength={1000} />
            <button className="btn-dark py-2" disabled={addNote.isPending}>{t.common.save}</button>
          </form>
        </div>
      )}
    </article>
  );
}
