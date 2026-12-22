import { Building, Gauge, Plus, UserRound, Users } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Spinner } from "../../components/ui";
import { usePrefs } from "../../lib/prefs";
import { useBroker } from "../../lib/queries";
import Profile from "./Profile";

export default function BrokerLayout() {
  const { t } = usePrefs();
  const broker = useBroker();
  if (broker.isLoading) return <Spinner />;
  if (!broker.data) return <div className="container-x py-10"><Profile onboarding /></div>;
  const link = ({ isActive }: { isActive: boolean }) =>
    `inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${isActive ? "bg-brand text-brand-ink" : "text-muted hover:bg-card hover:text-ink"}`;
  return (
    <div className="container-x py-6">
      <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1">
        <NavLink end to="/broker" className={link}><Gauge className="size-4" /> {t.broker.dashboard}</NavLink>
        <NavLink to="/broker/listings" className={link}><Building className="size-4" /> {t.broker.listings}</NavLink>
        <NavLink to="/broker/leads" className={link}><Users className="size-4" /> {t.broker.leads}</NavLink>
        <NavLink to="/broker/profile" className={link}><UserRound className="size-4" /> {t.broker.profile}</NavLink>
        <Link to="/broker/listings/new" className="btn-primary ms-auto shrink-0 py-2"><Plus className="size-4" /> {t.broker.newListing}</Link>
      </div>
      <Outlet />
    </div>
  );
}
