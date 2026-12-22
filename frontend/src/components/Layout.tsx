import { Heart, Languages, LayoutDashboard, LogIn, LogOut, Moon, ShieldCheck, Sun } from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { usePrefs } from "../lib/prefs";

export function Logo() {
  const { t } = usePrefs();
  return (
    <Link to="/" className="flex items-center gap-2 font-bold tracking-tight">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="9" className="fill-brand" />
        <path d="M7 24V14l9-7 9 7v10h-6v-6h-6v6z" fill="#e9a36b" className="dark:fill-[#1b1306]" />
      </svg>
      <span className="text-lg">{t.brand}</span>
    </Link>
  );
}

export function Layout() {
  const { t, toggleLang, toggleTheme, theme } = usePrefs();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? "bg-accent-soft text-accent" : "text-muted hover:text-ink"}`;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-[1100] border-b border-line bg-bg/85 backdrop-blur">
        <div className="container-x flex h-16 items-center gap-2">
          <Logo />
          <nav className="ms-4 hidden items-center gap-1 md:flex">
            <NavLink to="/search?purpose=sale" className={link}>{t.nav.buy}</NavLink>
            <NavLink to="/search?purpose=rent" className={link}>{t.nav.rent}</NavLink>
          </nav>
          <div className="ms-auto flex items-center gap-1">
            <button onClick={toggleLang} className="btn-ghost px-3 py-2" aria-label={t.common.lang}><Languages className="size-4" /><span className="hidden sm:inline">{t.common.lang}</span></button>
            <button onClick={toggleTheme} className="btn-ghost px-3 py-2" aria-label={t.common.theme}>{theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}</button>
            {user ? (
              <>
                <Link to="/saved" className="btn-ghost px-3 py-2" aria-label={t.nav.saved}><Heart className="size-4" /></Link>
                {user.is_staff && <Link to="/moderation" className="btn-ghost px-3 py-2" aria-label={t.nav.moderation}><ShieldCheck className="size-4" /></Link>}
                <Link to="/broker" className="btn-dark px-3 py-2"><LayoutDashboard className="size-4" /><span className="hidden sm:inline">{t.nav.broker}</span></Link>
                <button onClick={async () => { await logout(); navigate("/"); }} className="btn-ghost px-3 py-2" aria-label={t.nav.signOut}><LogOut className="size-4" /></button>
              </>
            ) : (
              <Link to="/login" className="btn-dark px-3 py-2"><LogIn className="size-4" />{t.nav.signIn}</Link>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-line py-8 text-xs text-muted">
        <div className="container-x flex flex-wrap items-center justify-between gap-3">
          <span>© {new Date().getFullYear()} {t.brand} · {t.tagline}</span>
          <span>Map data © OpenStreetMap contributors</span>
        </div>
      </footer>
    </div>
  );
}
