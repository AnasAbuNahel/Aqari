import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Info, Star, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PointMap } from "../../components/MapView";
import { ErrorNote, Field, PageHeader, Spinner, StatusBadge } from "../../components/ui";
import { api } from "../../lib/api";
import { usePrefs } from "../../lib/prefs";
import { useCities } from "../../lib/queries";
import { useToast } from "../../lib/toast";
import type { AgentListing, Image, Kind, Purpose } from "../../lib/types";
import { uploadImage } from "../../lib/upload";

const KINDS: Kind[] = ["apartment", "villa", "townhouse", "land", "office", "shop"];
const AMENITIES = ["parking", "pool", "gym", "elevator", "security", "maid_room", "driver_room", "garden", "balcony", "central_ac", "kitchen", "majlis", "roof", "basement", "sea_view", "smart_home"] as const;
const MAX_PHOTOS = 12;
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

type Form = Omit<AgentListing, "id" | "slug" | "status" | "rejection_reason" | "views" | "images" | "inquiries_count" | "published_at" | "updated_at" | "currency">;

const EMPTY: Form = {
  purpose: "sale", kind: "apartment", title_en: "", title_ar: "", description_en: "", description_ar: "", price: "", rent_period: "",
  city: 0, district: 0, lat: 24.7136, lng: 46.6753, bedrooms: 2, bathrooms: 2, area_m2: 120, furnished: false, amenities: [], ad_license: "",
};

export default function Editor() {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const { t, lang } = usePrefs();
  const toast = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const cities = useCities();
  const existing = useQuery({ queryKey: ["my-listing", id], queryFn: () => api<AgentListing>(`/agent/listings/${id}/`), enabled: !isNew });
  const [form, setForm] = useState<Form>(EMPTY);
  const loaded = useRef(false);

  useEffect(() => {
    if (existing.data && !loaded.current) {
      loaded.current = true;
      const d = existing.data;
      const rest = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, d[k as keyof Form]])) as Form;
      setForm(rest);
    }
  }, [existing.data]);
  useEffect(() => {
    // New listing: start on the first city once cities load.
    if (isNew && cities.data?.length && !form.city) {
      const c = cities.data[0];
      setForm((f) => ({ ...f, city: c.id, district: c.districts[0]?.id ?? 0, lat: c.lat, lng: c.lng }));
    }
  }, [cities.data, isNew, form.city]);

  const save = useMutation({
    mutationFn: () => api<AgentListing>(isNew ? "/agent/listings/" : `/agent/listings/${id}/`, { method: isNew ? "POST" : "PUT", body: form }),
    onSuccess: (saved) => {
      qc.invalidateQueries({ queryKey: ["my-listings"] });
      qc.setQueryData(["my-listing", String(saved.id)], saved);
      toast(t.editor.saved);
      if (isNew) navigate(`/broker/listings/${saved.id}`, { replace: true });
    },
  });

  if (!isNew && existing.isLoading) return <Spinner />;
  const city = cities.data?.find((c) => c.id === form.city);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const num = (k: "bedrooms" | "bathrooms" | "area_m2") => (e: React.ChangeEvent<HTMLInputElement>) => set(k, Number(e.target.value));
  const toggleAmenity = (a: string) => set("amenities", form.amenities.includes(a) ? form.amenities.filter((x) => x !== a) : [...form.amenities, a]);
  const pickCity = (cid: number) => {
    const c = cities.data?.find((x) => x.id === cid);
    if (c) setForm((f) => ({ ...f, city: c.id, district: c.districts[0]?.id ?? 0, lat: c.lat, lng: c.lng }));
  };
  const setPurpose = (p: Purpose) => setForm((f) => ({ ...f, purpose: p, rent_period: p === "rent" ? f.rent_period || "yearly" : "" }));

  return (
    <div>
      <PageHeader title={isNew ? t.broker.newListing : t.editor.title} actions={existing.data && <StatusBadge status={existing.data.status} />} />
      {existing.data?.status === "published" && <p className="mb-4 flex items-center gap-2 rounded-xl bg-gold/10 px-3 py-2 text-sm text-gold"><Info className="size-4" /> {t.editor.reviewNote}</p>}
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className="card grid gap-4 p-5 sm:grid-cols-2">
            <h2 className="font-semibold sm:col-span-2">{t.editor.basics}</h2>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-line/60 p-1 text-sm sm:col-span-2">
              {(["sale", "rent"] as const).map((p) => (
                <button type="button" key={p} onClick={() => setPurpose(p)} className={`rounded-lg py-2 font-medium ${form.purpose === p ? "bg-card shadow-sm" : "text-muted"}`}>{t.purpose[p]}</button>
              ))}
            </div>
            <Field label={t.home.what}>
              <select className="field" value={form.kind} onChange={(e) => set("kind", e.target.value as Kind)}>{KINDS.map((k) => <option key={k} value={k}>{t.kinds[k]}</option>)}</select>
            </Field>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Field label={`${t.editor.price} (${city?.currency ?? ""})`}><input required inputMode="decimal" dir="ltr" className="field num" value={form.price} onChange={(e) => set("price", e.target.value.replace(/[^\d.]/g, ""))} /></Field>
              {form.purpose === "rent" && (
                <Field label={t.editor.rentPeriod}>
                  <select className="field" value={form.rent_period} onChange={(e) => set("rent_period", e.target.value as "yearly" | "monthly")}>
                    <option value="yearly">{t.period.yearly}</option><option value="monthly">{t.period.monthly}</option>
                  </select>
                </Field>
              )}
            </div>
            <Field label={t.editor.titleAr}><input required dir="rtl" className="field" value={form.title_ar} onChange={(e) => set("title_ar", e.target.value)} maxLength={140} /></Field>
            <Field label={t.editor.titleEn}><input required dir="ltr" className="field" value={form.title_en} onChange={(e) => set("title_en", e.target.value)} maxLength={140} /></Field>
            <Field label={t.editor.descAr}><textarea rows={5} dir="rtl" className="field" value={form.description_ar} onChange={(e) => set("description_ar", e.target.value)} /></Field>
            <Field label={t.editor.descEn}><textarea rows={5} dir="ltr" className="field" value={form.description_en} onChange={(e) => set("description_en", e.target.value)} /></Field>
            <div className="grid grid-cols-3 gap-2 sm:col-span-2">
              {form.kind !== "land" && <Field label={t.detail.bedrooms}><input type="number" min={0} max={30} className="field num" value={form.bedrooms} onChange={num("bedrooms")} /></Field>}
              {form.kind !== "land" && <Field label={t.detail.bathrooms}><input type="number" min={0} max={30} className="field num" value={form.bathrooms} onChange={num("bathrooms")} /></Field>}
              <Field label={`${t.detail.area} (${t.common.m2})`}><input type="number" min={1} className="field num" value={form.area_m2} onChange={num("area_m2")} /></Field>
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={form.furnished} onChange={(e) => set("furnished", e.target.checked)} className="size-4 accent-[var(--accent)]" /> {t.detail.furnished}</label>
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold">{t.detail.amenities}</h2>
            <div className="flex flex-wrap gap-1.5">
              {AMENITIES.map((a) => <button type="button" key={a} onClick={() => toggleAmenity(a)} aria-pressed={form.amenities.includes(a)} className={`chip ${form.amenities.includes(a) ? "border-accent bg-accent-soft text-accent" : ""}`}>{t.amenities[a]}</button>)}
            </div>
          </section>

          <section className="card space-y-4 p-5">
            <h2 className="font-semibold">{t.editor.pin}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t.editor.city}>
                <select className="field" value={form.city} onChange={(e) => pickCity(Number(e.target.value))}>{cities.data?.map((c) => <option key={c.id} value={c.id}>{lang === "ar" ? c.name_ar : c.name_en}</option>)}</select>
              </Field>
              <Field label={t.editor.district}>
                <select className="field" value={form.district} onChange={(e) => set("district", Number(e.target.value))}>{city?.districts.map((d) => <option key={d.id} value={d.id}>{lang === "ar" ? d.name_ar : d.name_en}</option>)}</select>
              </Field>
            </div>
            <PointMap lat={form.lat} lng={form.lng} zoom={12} className="h-72 w-full" onPick={(lat, lng) => setForm((f) => ({ ...f, lat, lng }))} />
            <p className="num text-xs text-muted">{t.editor.pinHint} · {form.lat}, {form.lng}</p>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <section className="card space-y-3 p-5">
            <Field label={t.editor.adLicense} hint={t.editor.adHint}><input dir="ltr" inputMode="numeric" className="field num" value={form.ad_license} onChange={(e) => set("ad_license", e.target.value.replace(/\D/g, ""))} /></Field>
            <ErrorNote error={save.error} />
            <button className="btn-primary w-full" disabled={save.isPending}>{t.editor.save}</button>
          </section>
          {isNew ? <p className="card p-5 text-sm text-muted">{t.editor.saveFirst}</p> : existing.data && <Photos listing={existing.data} />}
        </aside>
      </form>
    </div>
  );
}

function Photos({ listing }: { listing: AgentListing }) {
  const { t } = usePrefs();
  const toast = useToast();
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["my-listing", String(listing.id)] }); qc.invalidateQueries({ queryKey: ["my-listings"] }); };
  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    setBusy(true);
    try {
      for (const file of Array.from(files).slice(0, MAX_PHOTOS - listing.images.length)) {
        if (file.size > MAX_UPLOAD_BYTES) { toast(`${file.name}: > 8 MB`, "bad"); continue; }
        await uploadImage<Image>(`/agent/listings/${listing.id}/images/`, file);
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : t.common.error, "bad");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
      refresh();
    }
  };
  const remove = useMutation({ mutationFn: (imgId: number) => api(`/agent/listings/${listing.id}/images/${imgId}/`, { method: "DELETE" }), onSuccess: refresh });
  const cover = useMutation({ mutationFn: (imgId: number) => api(`/agent/listings/${listing.id}/images/${imgId}/cover/`, { method: "POST" }), onSuccess: refresh });
  return (
    <section className="card space-y-3 p-5">
      <div className="flex items-center justify-between"><h2 className="font-semibold">{t.editor.photos}</h2><span className="num text-xs text-muted">{listing.images.length}/{MAX_PHOTOS}</span></div>
      <div className="grid grid-cols-3 gap-2">
        {listing.images.map((im, i) => (
          <figure key={im.id} className="group relative aspect-square overflow-hidden rounded-lg bg-line">
            <img src={im.image} alt="" className="size-full object-cover" loading="lazy" />
            {i === 0 && <span className="absolute start-1 top-1 rounded bg-brand px-1.5 text-[10px] font-semibold text-brand-ink">{t.editor.cover}</span>}
            <div className="absolute inset-x-1 bottom-1 flex justify-between opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
              {i > 0 && <button type="button" onClick={() => cover.mutate(im.id)} className="grid size-6 place-items-center rounded bg-card/90" aria-label={t.editor.makeCover}><Star className="size-3.5" /></button>}
              <button type="button" onClick={() => remove.mutate(im.id)} className="ms-auto grid size-6 place-items-center rounded bg-card/90 text-bad" aria-label={t.common.delete}><Trash2 className="size-3.5" /></button>
            </div>
          </figure>
        ))}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => onFiles(e.target.files)} />
      <button type="button" disabled={busy || listing.images.length >= MAX_PHOTOS} onClick={() => input.current?.click()} className="btn-ghost w-full"><ImagePlus className="size-4" /> {busy ? t.common.loading : t.editor.upload}</button>
      <p className="text-xs text-muted">{t.editor.photosHint}</p>
    </section>
  );
}
