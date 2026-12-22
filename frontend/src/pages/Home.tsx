import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, BadgeCheck, Building2, Search, TrendingUp } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CardSkeleton, ListingCard } from "../components/ListingCard";
import { Price } from "../components/ui";
import { api } from "../lib/api";
import { usePrefs } from "../lib/prefs";
import { useCities } from "../lib/queries";
import type { Card, Kind, MarketRow, Page, Purpose } from "../lib/types";

const KINDS: Kind[] = ["apartment", "villa", "townhouse", "land", "office", "shop"];
const SKELETONS = 6;

export default function Home() {
  const { t, lang } = usePrefs();
  const navigate = useNavigate();
  const [purpose, setPurpose] = useState<Purpose>("sale");
  const [city, setCity] = useState("");
  const [kind, setKind] = useState("");
  const cities = useCities();
  const featured = useQuery({ queryKey: ["featured"], queryFn: () => api<Page<Card>>("/listings/?featured=true&page_size=6") });
  const latest = useQuery({ queryKey: ["latest"], queryFn: () => api<Page<Card>>("/listings/?ordering=-published_at&page_size=6") });
  const market = useQuery({ queryKey: ["market"], queryFn: () => api<MarketRow[]>("/market/") });
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;
  const showcase = featured.data?.results.length ? featured.data.results : latest.data?.results;

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams({ purpose });
    if (city) q.set("city", city);
    if (kind) q.set("kind", kind);
    navigate(`/search?${q}`);
  };

  const saleRows = (market.data ?? []).filter((r) => r.purpose === "sale");

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_80%_-10%,var(--accent-soft),transparent),radial-gradient(40rem_24rem_at_0%_110%,color-mix(in_oklab,var(--gold)_14%,transparent),transparent)]" />
        <div className="container-x relative py-16 sm:py-24">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs text-muted">
            <BadgeCheck className="size-3.5 text-ok" /> {t.tagline}
          </p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">{t.home.title}</h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-muted sm:text-lg">{t.home.lead}</p>

          <form onSubmit={go} className="card mt-10 max-w-4xl p-2 shadow-2xl shadow-ink/5">
            <div className="flex gap-1 p-1" role="tablist">
              {(["sale", "rent"] as const).map((p) => (
                <button key={p} type="button" role="tab" aria-selected={purpose === p} onClick={() => setPurpose(p)}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${purpose === p ? "bg-brand text-brand-ink" : "text-muted hover:text-ink"}`}>
                  {t.purpose[p]}
                </button>
              ))}
            </div>
            <div className="grid gap-2 p-1 sm:grid-cols-[1fr_1fr_auto]">
              <label className="block">
                <span className="sr-only">{t.home.where}</span>
                <select value={city} onChange={(e) => setCity(e.target.value)} className="field h-12" aria-label={t.home.where}>
                  <option value="">{t.home.where}: {t.home.any}</option>
                  {cities.data?.map((c) => <option key={c.id} value={c.id}>{lang === "ar" ? c.name_ar : c.name_en}</option>)}
                </select>
              </label>
              <select value={kind} onChange={(e) => setKind(e.target.value)} className="field h-12" aria-label={t.home.what}>
                <option value="">{t.home.what}: {t.home.any}</option>
                {KINDS.map((k) => <option key={k} value={k}>{t.kinds[k]}</option>)}
              </select>
              <button className="btn-primary h-12 px-8"><Search className="size-4" /> {t.home.search}</button>
            </div>
          </form>
        </div>
      </section>

      <section className="container-x py-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-semibold">{t.home.featured}</h2>
          <Link to="/search" className="inline-flex items-center gap-1 text-sm font-medium text-accent">{t.home.search} <Arrow className="size-4" /></Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {showcase ? showcase.map((x) => <ListingCard key={x.id} item={x} />) : Array.from({ length: SKELETONS }, (_, i) => <CardSkeleton key={i} />)}
        </div>
      </section>

      <section className="container-x pb-14">
        <h2 className="mb-6 text-2xl font-semibold">{t.home.cities}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {cities.data?.map((c) => (
            <Link key={c.id} to={`/search?city=${c.id}`} className="card group p-4 transition hover:border-accent">
              <Building2 className="mb-6 size-5 text-accent" />
              <div className="font-semibold">{lang === "ar" ? c.name_ar : c.name_en}</div>
              <div className="text-xs text-muted"><span className="num">{c.listings_count}</span> {t.home.listings} · {c.country === "SA" ? "🇸🇦" : "🇦🇪"}</div>
            </Link>
          ))}
        </div>
      </section>

      {saleRows.length > 0 && (
        <section className="container-x pb-14">
          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 border-b border-line p-5">
              <TrendingUp className="size-5 text-accent" />
              <div>
                <h2 className="font-semibold">{t.home.market} · {t.purpose.sale}</h2>
                <p className="text-xs text-muted">{t.home.marketLead}</p>
              </div>
            </div>
            <ul className="divide-y divide-line">
              {saleRows.map((r) => {
                const max = Math.max(...saleRows.map((x) => x.avg_price_per_m2));
                return (
                  <li key={r.city} className="grid grid-cols-[7rem_1fr_auto] items-center gap-4 px-5 py-3 text-sm sm:grid-cols-[10rem_1fr_auto]">
                    <span className="font-medium">{lang === "ar" ? r.name_ar : r.name_en}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-accent" style={{ width: `${(r.avg_price_per_m2 / max) * 100}%` }} /></span>
                    <span className="text-end"><Price value={r.avg_price_per_m2} currency={r.currency} className="font-semibold" /> <span className="text-xs text-muted">{t.home.perM2}</span></span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      <section className="container-x pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-brand p-8 text-brand-ink sm:p-12">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold sm:text-3xl">{t.home.brokerCta}</h2>
            <p className="mt-3 leading-7 opacity-80">{t.home.brokerLead}</p>
            <Link to="/broker" className="btn mt-6 bg-accent text-white hover:brightness-95">{t.home.brokerBtn} <Arrow className="size-4" /></Link>
          </div>
          <svg viewBox="0 0 200 120" className="pointer-events-none absolute -bottom-2 end-4 hidden w-72 opacity-25 sm:block" aria-hidden>
            <path d="M0 120V70h30V40h25v30h20V20h35v50h20V50h30v70z" fill="currentColor" />
          </svg>
        </div>
      </section>
    </>
  );
}
