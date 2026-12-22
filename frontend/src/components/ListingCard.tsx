import { Bath, BedDouble, Heart, MapPin, Maximize2, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { usePrefs } from "../lib/prefs";
import type { Card } from "../lib/types";
import { Price, Verified } from "./ui";

export function ListingCard({ item, active, onHover, saved }: { item: Card; active?: boolean; onHover?: (id: number | null) => void; saved?: boolean }) {
  const { lang, t } = usePrefs();
  const title = lang === "ar" ? item.title_ar : item.title_en;
  const place = lang === "ar" ? `${item.district_name_ar}، ${item.city_name_ar}` : `${item.district_name_en}, ${item.city_name_en}`;
  return (
    <Link
      to={`/p/${item.slug}`}
      onMouseEnter={() => onHover?.(item.id)}
      onMouseLeave={() => onHover?.(null)}
      className={`card group block overflow-hidden transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-ink/5 ${active ? "ring-2 ring-accent" : ""}`}
    >
      <div className="relative aspect-[3/2] overflow-hidden bg-line">
        {item.cover && <img src={item.cover} alt="" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />}
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span className="rounded-full bg-brand px-2.5 py-1 text-[11px] font-semibold text-brand-ink">{t.purpose[item.purpose]}</span>
          <div className="flex gap-1.5">
            {item.featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[11px] font-semibold text-white">
                <Sparkles className="size-3" /> {t.card.featured}
              </span>
            )}
            {saved && <span className="grid size-7 place-items-center rounded-full bg-card/90 text-accent"><Heart className="size-3.5 fill-current" /></span>}
          </div>
        </div>
      </div>
      <div className="space-y-2 p-4">
        <div className="flex items-baseline justify-between gap-2">
          <Price value={item.price} currency={item.currency} period={item.rent_period || undefined} className="text-lg font-bold" />
          {item.agent_verified && <Verified compact />}
        </div>
        <h3 className="line-clamp-1 text-sm font-medium">{title}</h3>
        <p className="flex items-center gap-1 text-xs text-muted"><MapPin className="size-3.5 shrink-0" /> <span className="line-clamp-1">{place}</span></p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-2.5 text-xs text-muted">
          <span className="font-medium text-ink">{t.kinds[item.kind]}</span>
          {item.bedrooms > 0 && <span className="inline-flex items-center gap-1"><BedDouble className="size-3.5" /> <span className="num">{item.bedrooms}</span></span>}
          {item.bathrooms > 0 && <span className="inline-flex items-center gap-1"><Bath className="size-3.5" /> <span className="num">{item.bathrooms}</span></span>}
          <span className="inline-flex items-center gap-1"><Maximize2 className="size-3.5" /> <span className="num">{item.area_m2}</span> {t.common.m2}</span>
        </div>
      </div>
    </Link>
  );
}

export function CardSkeleton() {
  return (
    <div className="card overflow-hidden" aria-hidden>
      <div className="aspect-[3/2] animate-pulse bg-line" />
      <div className="space-y-2 p-4">
        <div className="h-5 w-1/2 animate-pulse rounded bg-line" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-line" />
        <div className="h-3 w-1/3 animate-pulse rounded bg-line" />
      </div>
    </div>
  );
}
