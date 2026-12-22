import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ErrorNote, Field, PageHeader, Verified } from "../../components/ui";
import { api } from "../../lib/api";
import { usePrefs } from "../../lib/prefs";
import { useBroker } from "../../lib/queries";
import { useToast } from "../../lib/toast";

export default function Profile({ onboarding = false }: { onboarding?: boolean }) {
  const { t } = usePrefs();
  const toast = useToast();
  const qc = useQueryClient();
  const broker = useBroker();
  const [form, setForm] = useState({
    display_name: broker.data?.display_name ?? "", agency_name: broker.data?.agency_name ?? "", fal_license: broker.data?.fal_license ?? "",
    phone: broker.data?.phone ?? "", whatsapp: broker.data?.whatsapp ?? "", bio: broker.data?.bio ?? "",
  });
  const save = useMutation({
    mutationFn: () => api("/agent/profile/", { method: "PUT", body: form }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["broker"] }); toast(t.broker.saved); },
  });
  const up = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });
  return (
    <div className="max-w-2xl">
      <PageHeader title={onboarding ? t.broker.setupTitle : t.broker.profile} lead={t.broker.setupLead} actions={broker.data?.verified ? <Verified /> : undefined} />
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="card grid gap-4 p-5 sm:grid-cols-2">
        <Field label={t.broker.display_name}><input required className="field" value={form.display_name} onChange={up("display_name")} /></Field>
        <Field label={t.broker.agency_name}><input className="field" value={form.agency_name} onChange={up("agency_name")} /></Field>
        <Field label={t.broker.fal_license} hint={t.broker.falHint}><input required className="field num" dir="ltr" inputMode="numeric" pattern="\d{10}" value={form.fal_license} onChange={up("fal_license")} /></Field>
        <Field label={t.broker.phone}><input required className="field" dir="ltr" type="tel" value={form.phone} onChange={up("phone")} placeholder="+966501234567" /></Field>
        <div className="sm:col-span-2"><Field label={t.broker.whatsapp} hint={t.broker.whatsappHint}><input className="field" dir="ltr" inputMode="numeric" value={form.whatsapp} onChange={up("whatsapp")} /></Field></div>
        <div className="sm:col-span-2"><Field label={t.broker.bio}><textarea rows={3} className="field" value={form.bio} onChange={up("bio")} /></Field></div>
        <div className="sm:col-span-2"><ErrorNote error={save.error} /></div>
        <div className="sm:col-span-2"><button className="btn-primary" disabled={save.isPending}>{t.common.save}</button></div>
      </form>
    </div>
  );
}
