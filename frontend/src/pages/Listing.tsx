import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bath, BedDouble, Check, ChevronLeft, ChevronRight, Eye, FileBadge2, Heart, MapPin, Maximize2, MessageCircle, Phone, Send, Share2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ListingCard } from "../components/ListingCard";
import { PointMap } from "../components/MapView";
import { ErrorNote, Field, Price, Spinner, Verified } from "../components/ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { monthlyPayment, price as fmtPrice, waLink } from "../lib/format";
import { usePrefs } from "../lib/prefs";
import { useToast } from "../lib/toast";
import type { Card, Channel, Detail } from "../lib/types";

const DEFAULT_DOWN_PCT = 10;
const DEFAULT_YEARS = 25;
const DEFAULT_RATE = 4.5;
const MAX_YEARS = 30;

export default function Listing() {
  const { slug = "" } = useParams();
  const { t, lang } = usePrefs();
  const { user } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const [idx, setIdx] = useState(0);
  const q = useQuery({ queryKey: ["listing", slug], queryFn: () => api<Detail>(`/listings/${slug}/`) });
  const similar = useQuery({ queryKey: ["similar", slug], queryFn: () => api<Card[]>(`/listings/${slug}/similar/`), enabled: q.isSuccess });
  const fav = useMutation({
    mutationFn: (on: boolean) => api<{ is_favorite: boolean }>(`/listings/${slug}/favorite/`, { method: on ? "POST" : "DELETE" }),
    onSuccess: (r) => {
      qc.setQueryData<Detail>(["listing", slug], (d) => (d ? { ...d, is_favorite: r.is_favorite } : d));
      qc.invalidateQueries({ queryKey: ["favorites"] });
    },
  });

  if (q.isLoading) return <Spinner />;
  if (q.error || !q.data) return <div className="container-x py-10"><ErrorNote error={q.error} /></div>;
  const d = q.data;
  const title = lang === "ar" ? d.title_ar : d.title_en;
  const desc = (lang === "ar" ? d.description_ar : d.description_en) || (lang === "ar" ? d.description_en : d.description_ar);
  const place = lang === "ar" ? `${d.district_name_ar}، ${d.city_name_ar}` : `${d.district_name_en}, ${d.city_name_en}`;
  const images = d.images;
  const Prev = lang === "ar" ? ChevronRight : ChevronLeft;
  const Next = lang === "ar" ? ChevronLeft : ChevronRight;
  const waText = `${t.detail.defaultMessage}\n${title}\n${window.location.href}`;

  const toggleFav = () => (user ? fav.mutate(!d.is_favorite) : (toast(t.detail.signInToSave, "bad"), navigate(`/login?next=/p/${slug}`)));
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title, url: window.location.href });
      else await navigator.clipboard.writeText(window.location.href);
    } catch {
      /* user dismissed the share sheet */
    }
  };

  return (
    <div className="container-x py-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-brand px-2.5 py-1 font-semibold text-brand-ink">{t.purpose[d.purpose]}</span>
            <span className="chip">{t.kinds[d.kind]}</span>
            {d.agent.verified && <Verified />}
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-1 flex items-center gap-1 text-sm text-muted"><MapPin className="size-4" /> {place}</p>
        </div>
        <div className="text-end">
          <Price value={d.price} currency={d.currency} period={d.rent_period || undefined} className="text-3xl font-bold" />
          {d.price_per_m2 > 0 && <div className="mt-1 text-xs text-muted">{t.detail.pricePerM2}: <span className="num">{fmtPrice(d.price_per_m2, d.currency, lang)}</span></div>}
        </div>
      </div>

      <div className="relative mb-6 overflow-hidden rounded-3xl bg-line">
        {images.length > 0 && <img src={images[idx]?.image} alt={title} className="aspect-[16/9] w-full object-cover sm:aspect-[21/9]" />}
        {images.length > 1 && (
          <>
            <button onClick={() => setIdx((i) => (i - 1 + images.length) % images.length)} className="absolute start-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-card/90 shadow" aria-label="Previous photo"><Prev className="size-5" /></button>
            <button onClick={() => setIdx((i) => (i + 1) % images.length)} className="absolute end-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-card/90 shadow" aria-label="Next photo"><Next className="size-5" /></button>
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
              {images.map((im, i) => <button key={im.id} onClick={() => setIdx(i)} aria-label={`Photo ${i + 1}`} className={`h-1.5 rounded-full transition-all ${i === idx ? "w-6 bg-white" : "w-1.5 bg-white/60"}`} />)}
            </div>
          </>
        )}
        <div className="absolute end-3 top-3 flex gap-2">
          <button onClick={share} className="btn bg-card/90 px-3 py-2 shadow" aria-label="Share"><Share2 className="size-4" /></button>
          <button onClick={toggleFav} disabled={fav.isPending} className="btn bg-card/90 px-3 py-2 shadow" aria-pressed={d.is_favorite}>
            <Heart className={`size-4 ${d.is_favorite ? "fill-accent text-accent" : ""}`} /> {d.is_favorite ? t.detail.saved : t.detail.save}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className="card grid grid-cols-2 gap-4 p-5 sm:grid-cols-4">
            {d.bedrooms > 0 && <Fact icon={<BedDouble />} label={t.detail.bedrooms} value={d.bedrooms} />}
            {d.bathrooms > 0 && <Fact icon={<Bath />} label={t.detail.bathrooms} value={d.bathrooms} />}
            <Fact icon={<Maximize2 />} label={t.detail.area} value={`${d.area_m2} ${t.common.m2}`} />
            <Fact icon={<Eye />} label={t.detail.views} value={d.views} />
          </section>
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">{t.detail.description}</h2>
            <p className="whitespace-pre-line leading-8 text-ink/90">{desc}</p>
          </section>
          {d.amenities.length > 0 && (
            <section className="card p-5">
              <h2 className="mb-3 font-semibold">{t.detail.amenities}</h2>
              <ul className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                {d.amenities.map((a) => <li key={a} className="flex items-center gap-2"><Check className="size-4 text-ok" /> {t.amenities[a as keyof typeof t.amenities] ?? a}</li>)}
              </ul>
            </section>
          )}
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">{t.detail.location}</h2>
            <PointMap lat={d.lat} lng={d.lng} className="h-72 w-full" />
          </section>
          {d.purpose === "sale" && <Mortgage price={Number(d.price)} currency={d.currency} />}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="card p-5">
            <div className="mb-4 flex items-center gap-3">
              <div className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-lg font-bold text-accent">{d.agent.display_name.slice(0, 1)}</div>
              <div className="min-w-0">
                <div className="flex items-center gap-1 font-semibold">{d.agent.display_name} {d.agent.verified && <Verified compact />}</div>
                <div className="truncate text-xs text-muted">{d.agent.agency_name}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <a href={`tel:${d.agent.phone}`} className="btn-dark"><Phone className="size-4" /> {t.detail.call}</a>
              {d.agent.whatsapp && <a href={waLink(d.agent.whatsapp, waText)} target="_blank" rel="noopener noreferrer" className="btn bg-[#25d366] text-white hover:brightness-95"><MessageCircle className="size-4" /> {t.detail.whatsapp}</a>}
            </div>
            <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-xs">
              <div className="flex items-center justify-between gap-2"><dt className="flex items-center gap-1 text-muted"><FileBadge2 className="size-3.5" /> {t.detail.fal}</dt><dd className="num font-medium">{d.agent.fal_license}</dd></div>
              {d.ad_license && <div className="flex items-center justify-between gap-2"><dt className="flex items-center gap-1 text-muted"><FileBadge2 className="size-3.5" /> {t.detail.adLicense}</dt><dd className="num font-medium">{d.ad_license}</dd></div>}
            </dl>
          </div>
          <InquiryForm slug={slug} />
        </aside>
      </div>

      {similar.data && similar.data.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-5 text-xl font-semibold">{t.detail.similar}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{similar.data.map((x) => <ListingCard key={x.id} item={x} />)}</div>
        </section>
      )}
      <p className="mt-10 text-center text-xs text-muted"><Link to="/search" className="underline">{t.common.back}</Link></p>
    </div>
  );
}

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string | number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent [&>svg]:size-5">{icon}</span>
      <div><div className="text-xs text-muted first-letter:uppercase">{label}</div><div className="num font-semibold">{value}</div></div>
    </div>
  );
}

function Mortgage({ price, currency }: { price: number; currency: string }) {
  const { t, lang } = usePrefs();
  const [down, setDown] = useState(DEFAULT_DOWN_PCT);
  const [years, setYears] = useState(DEFAULT_YEARS);
  const [rate, setRate] = useState(DEFAULT_RATE);
  const loan = price * (1 - down / 100);
  const monthly = monthlyPayment(loan, rate, years);
  return (
    <section className="card p-5">
      <h2 className="mb-4 font-semibold">{t.detail.mortgage}</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <Slider label={`${t.detail.downPayment} · ${down}%`} min={10} max={50} step={5} value={down} onChange={setDown} />
        <Slider label={`${t.detail.years} · ${years}`} min={5} max={MAX_YEARS} step={1} value={years} onChange={setYears} />
        <Slider label={`${t.detail.rate} · ${rate}%`} min={2} max={8} step={0.25} value={rate} onChange={setRate} />
      </div>
      <div className="mt-5 grid gap-3 rounded-2xl bg-accent-soft p-4 sm:grid-cols-2">
        <div><div className="text-xs text-muted">{t.detail.monthly}</div><div className="num text-2xl font-bold text-accent">{fmtPrice(Math.round(monthly), currency, lang)}</div></div>
        <div><div className="text-xs text-muted">{t.detail.loan}</div><div className="num text-lg font-semibold">{fmtPrice(Math.round(loan), currency, lang)}</div></div>
      </div>
      <p className="mt-3 text-xs text-muted">{t.detail.mortgageNote}</p>
    </section>
  );
}

function Slider({ label, ...props }: { label: string; min: number; max: number; step: number; value: number; onChange: (n: number) => void }) {
  return (
    <label className="block text-sm">
      <span className="label num">{label}</span>
      <input type="range" min={props.min} max={props.max} step={props.step} value={props.value} onChange={(e) => props.onChange(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
    </label>
  );
}

function InquiryForm({ slug }: { slug: string }) {
  const { t } = usePrefs();
  const { user } = useAuth();
  const [form, setForm] = useState({ name: user?.full_name ?? "", phone: "", email: user?.email ?? "", message: t.detail.defaultMessage, preferred_channel: "whatsapp" as Channel, website: "" });
  const send = useMutation({ mutationFn: () => api(`/listings/${slug}/inquire/`, { method: "POST", body: form }) });
  if (send.isSuccess) {
    return <div className="card flex items-center gap-3 p-5 text-sm text-ok"><Check className="size-5" /> {t.detail.sent}</div>;
  }
  const up = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });
  return (
    <form onSubmit={(e) => { e.preventDefault(); send.mutate(); }} className="card space-y-3 p-5">
      <h2 className="font-semibold">{t.detail.contact}</h2>
      <Field label={t.detail.name}><input required value={form.name} onChange={up("name")} className="field" autoComplete="name" /></Field>
      <Field label={t.detail.phone}><input required type="tel" dir="ltr" value={form.phone} onChange={up("phone")} className="field" placeholder="+966 5X XXX XXXX" autoComplete="tel" /></Field>
      <Field label={t.detail.email}><input type="email" dir="ltr" value={form.email} onChange={up("email")} className="field" autoComplete="email" /></Field>
      <Field label={t.detail.message}><textarea rows={3} value={form.message} onChange={up("message")} className="field" maxLength={1000} /></Field>
      <Field label={t.detail.channel}>
        <select value={form.preferred_channel} onChange={up("preferred_channel")} className="field">
          {(["whatsapp", "call", "email"] as const).map((c) => <option key={c} value={c}>{t.channels[c]}</option>)}
        </select>
      </Field>
      {/* Honeypot: hidden from people, irresistible to bots. */}
      <input tabIndex={-1} autoComplete="off" value={form.website} onChange={up("website")} className="absolute -start-[9999px] h-0 w-0 opacity-0" aria-hidden name="website" />
      <ErrorNote error={send.error} />
      <button disabled={send.isPending} className="btn-primary w-full"><Send className="size-4" /> {t.detail.send}</button>
    </form>
  );
}
