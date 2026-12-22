import { useQuery } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { ListingCard } from "../components/ListingCard";
import { Empty, PageHeader, Spinner } from "../components/ui";
import { api } from "../lib/api";
import { usePrefs } from "../lib/prefs";
import type { Card, Page } from "../lib/types";

export default function Saved() {
  const { t } = usePrefs();
  const q = useQuery({ queryKey: ["favorites"], queryFn: () => api<Page<Card>>("/favorites/?page_size=100") });
  return (
    <div className="container-x py-8">
      <PageHeader title={t.saved.title} />
      {q.isLoading ? <Spinner /> : !q.data?.results.length ? (
        <Empty icon={<Heart className="size-6" />} text={t.saved.empty} action={<Link to="/search" className="btn-primary">{t.home.search}</Link>} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{q.data.results.map((x) => <ListingCard key={x.id} item={x} saved />)}</div>
      )}
    </div>
  );
}
