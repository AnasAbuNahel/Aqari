import { useInfiniteQuery } from "@tanstack/react-query";
import { List, Map as MapIcon, SearchX, SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CardSkeleton, ListingCard } from "../components/ListingCard";
import { ResultsMap, type Bbox } from "../components/MapView";
import { Empty } from "../components/ui";
import { api } from "../lib/api";
import { fill } from "../lib/i18n";
import { usePrefs } from "../lib/prefs";
import { useCities } from "../lib/queries";
import type { Card, Kind, Page } from "../lib/types";

const KINDS: Kind[] = ["apartment", "villa", "townhouse", "land", "office", "shop"];
const BEDS = ["1", "2", "3", "4", "5"];
const PAGE_SIZE = 24;
const FILTER_KEYS = ["purpose", "city", "district", "kind", "min_price", "max_price", "min_beds", "min_area", "furnished", "search", "ordering"] as const;
const BBOX_DECIMALS = 4;

export default function Search() {
  const { t, lang } = usePrefs();
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<"list" | "map">("list");
  const [showFilters, setShowFilters] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [bbox, setBbox] = useState<Bbox | null>(null);
  const cities = useCities();

  const filterQs = useMemo(() => {
    const q = new URLSearchParams();
    for (const k of FILTER_KEYS) {
      const v = params.getAll(k).filter(Boolean);
      v.forEach((x) => q.append(k, x));
    }
    return q.toString();
  }, [params]);
  const bboxQs = view === "map" && bbox ? `&bbox=${bbox.map((n) => n.toFixed(BBOX_DECIMALS)).join(",")}` : "";

  const results = useInfiniteQuery({
    queryKey: ["search", filterQs, bboxQs],
    queryFn: ({ pageParam }) => api<Page<Card>>(`/listings/?${filterQs}${bboxQs}&page=${pageParam}&page_size=${PAGE_SIZE}`),
    initialPageParam: 1,
    getNextPageParam: (last, all) => (last.next ? all.length + 1 : undefined),
    placeholderData: (prev) => prev,
  });
  const items = results.data?.pages.flatMap((p) => p.results) ?? [];
  const count = results.data?.pages[0]?.count ?? 0;

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === "city") next.delete("district");
    setParams(next, { replace: true });
  };
  const toggleKind = (k: Kind) => {
    const next = new URLSearchParams(params);
    const kinds = next.getAll("kind");
    next.delete("kind");
    (kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k]).forEach((x) => next.append("kind", x));
    setParams(next, { replace: true });
  };
  const city = cities.data?.find((c) => String(c.id) === params.get("city"));
  const kinds = params.getAll("kind");
  const purpose = params.get("purpose") ?? "";

  const filters = (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-line/60 p-1 text-sm">
        {(["", "sale", "rent"] as const).map((p) => (
          <button key={p} onClick={() => set("purpose", p)} className={`rounded-lg py-1.5 font-medium ${purpose === p ? "bg-card shadow-sm" : "text-muted"}`}>
            {p ? t.purpose[p] : t.home.any}
          </button>
        ))}
      </div>
      <label className="block">
        <span className="label">{t.search.keyword}</span>
        <input defaultValue={params.get("search") ?? ""} onKeyDown={(e) => e.key === "Enter" && set("search", e.currentTarget.value)} onBlur={(e) => set("search", e.target.value)} className="field" />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="label">{t.home.where}</span>
          <select value={params.get("city") ?? ""} onChange={(e) => set("city", e.target.value)} className="field">
            <option value="">{t.home.any}</option>
            {cities.data?.map((c) => <option key={c.id} value={c.id}>{lang === "ar" ? c.name_ar : c.name_en}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="label">{t.search.district}</span>
          <select value={params.get("district") ?? ""} onChange={(e) => set("district", e.target.value)} className="field" disabled={!city}>
            <option value="">{t.home.any}</option>
            {city?.districts.map((d) => <option key={d.id} value={d.id}>{lang === "ar" ? d.name_ar : d.name_en}</option>)}
          </select>
        </label>
      </div>
      <div>
        <span className="label">{t.home.what}</span>
        <div className="flex flex-wrap gap-1.5">
          {KINDS.map((k) => (
            <button key={k} onClick={() => toggleKind(k)} aria-pressed={kinds.includes(k)} className={`chip ${kinds.includes(k) ? "border-accent bg-accent-soft text-accent" : ""}`}>{t.kinds[k]}</button>
          ))}
        </div>
      </div>
      <div>
        <span className="label">{t.search.price} ({city?.currency ?? "SAR / AED"})</span>
        <div className="grid grid-cols-2 gap-2">
          <input inputMode="numeric" placeholder={t.search.min} defaultValue={params.get("min_price") ?? ""} onBlur={(e) => set("min_price", e.target.value.replace(/\D/g, ""))} className="field" aria-label={`${t.search.price} ${t.search.min}`} />
          <input inputMode="numeric" placeholder={t.search.max} defaultValue={params.get("max_price") ?? ""} onBlur={(e) => set("max_price", e.target.value.replace(/\D/g, ""))} className="field" aria-label={`${t.search.price} ${t.search.max}`} />
        </div>
      </div>
      <div>
        <span className="label">{t.search.beds}</span>
        <div className="flex flex-wrap gap-1.5">
          {["", ...BEDS].map((b) => (
            <button key={b} onClick={() => set("min_beds", b)} className={`chip min-w-10 justify-center ${(params.get("min_beds") ?? "") === b ? "border-accent bg-accent-soft text-accent" : ""}`}>{b ? `${b}+` : t.home.any}</button>
          ))}
        </div>
      </div>
      <label className="block">
        <span className="label">{t.search.area}</span>
        <input inputMode="numeric" placeholder={t.search.min} defaultValue={params.get("min_area") ?? ""} onBlur={(e) => set("min_area", e.target.value.replace(/\D/g, ""))} className="field" />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={params.get("furnished") === "true"} onChange={(e) => set("furnished", e.target.checked ? "true" : "")} className="size-4 accent-[var(--accent)]" />
        {t.search.furnished}
      </label>
      <button onClick={() => setParams(new URLSearchParams(), { replace: true })} className="btn-ghost w-full">{t.search.clear}</button>
    </div>
  );

  return (
    <div className="container-x py-6">
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <h1 className="me-auto text-xl font-semibold"><span className="num">{fill(t.search.results, { n: count })}</span></h1>
        <button onClick={() => setShowFilters(true)} className="btn-ghost lg:hidden"><SlidersHorizontal className="size-4" /> {t.search.filters}</button>
        <select value={params.get("ordering") ?? ""} onChange={(e) => set("ordering", e.target.value)} className="field w-auto py-2" aria-label={t.search.sort}>
          <option value="">{t.search.newest}</option>
          <option value="price">{t.search.cheapest}</option>
          <option value="-price">{t.search.priciest}</option>
          <option value="-area_m2">{t.search.biggest}</option>
        </select>
        <div className="flex rounded-xl border border-line bg-card p-1">
          <button onClick={() => setView("list")} aria-pressed={view === "list"} className={`btn px-3 py-1.5 ${view === "list" ? "bg-brand text-brand-ink" : ""}`}><List className="size-4" /> {t.search.list}</button>
          <button onClick={() => setView("map")} aria-pressed={view === "map"} className={`btn px-3 py-1.5 ${view === "map" ? "bg-brand text-brand-ink" : ""}`}><MapIcon className="size-4" /> {t.search.map}</button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[17rem_1fr]">
        <aside className="hidden lg:block"><div className="card sticky top-20 p-4">{filters}</div></aside>
        {showFilters && (
          <div className="fixed inset-0 z-[1200] bg-ink/40 lg:hidden" onClick={() => setShowFilters(false)}>
            <div className="absolute inset-y-0 start-0 w-[min(22rem,90vw)] overflow-y-auto bg-bg p-5" onClick={(e) => e.stopPropagation()}>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold">{t.search.filters}</h2>
                <button onClick={() => setShowFilters(false)} aria-label={t.common.close}><X className="size-5" /></button>
              </div>
              {filters}
            </div>
          </div>
        )}

        <div>
          {view === "map" && (
            <div className="mb-5">
              <ResultsMap items={items} activeId={hover} onHover={setHover} fitKey={filterQs} onMove={setBbox} className="h-[26rem] w-full sm:h-[32rem]" />
              <p className="mt-2 text-xs text-muted">{t.search.searchArea}</p>
            </div>
          )}
          {results.isLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}</div>
          ) : items.length === 0 ? (
            <Empty icon={<SearchX className="size-6" />} text={t.search.empty} action={<button onClick={() => setParams(new URLSearchParams())} className="btn-ghost">{t.search.clear}</button>} />
          ) : (
            <div className={`grid gap-5 sm:grid-cols-2 xl:grid-cols-3 transition ${results.isFetching && !results.isFetchingNextPage ? "opacity-60" : ""}`}>
              {items.map((x) => <ListingCard key={x.id} item={x} active={hover === x.id} onHover={setHover} />)}
            </div>
          )}
          {results.hasNextPage && (
            <div className="mt-8 text-center">
              <button onClick={() => results.fetchNextPage()} disabled={results.isFetchingNextPage} className="btn-ghost">{t.common.more}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
