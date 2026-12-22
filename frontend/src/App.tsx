import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Spinner } from "./components/ui";
import { useAuth } from "./lib/auth";
import Home from "./pages/Home";

const Search = lazy(() => import("./pages/Search"));
const Listing = lazy(() => import("./pages/Listing"));
const Saved = lazy(() => import("./pages/Saved"));
const Auth = lazy(() => import("./pages/Auth"));
const Moderation = lazy(() => import("./pages/Moderation"));
const BrokerLayout = lazy(() => import("./pages/broker/BrokerLayout"));
const Dashboard = lazy(() => import("./pages/broker/Dashboard"));
const MyListings = lazy(() => import("./pages/broker/MyListings"));
const Editor = lazy(() => import("./pages/broker/Editor"));
const Leads = lazy(() => import("./pages/broker/Leads"));
const Profile = lazy(() => import("./pages/broker/Profile"));

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner />;
  return user ? children : <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
}

export default function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="search" element={<Search />} />
          <Route path="p/:slug" element={<Listing />} />
          <Route path="login" element={<Auth />} />
          <Route path="saved" element={<RequireAuth><Saved /></RequireAuth>} />
          <Route path="moderation" element={<RequireAuth><Moderation /></RequireAuth>} />
          <Route path="broker" element={<RequireAuth><BrokerLayout /></RequireAuth>}>
            <Route index element={<Dashboard />} />
            <Route path="listings" element={<MyListings />} />
            <Route path="listings/:id" element={<Editor />} />
            <Route path="leads" element={<Leads />} />
            <Route path="profile" element={<Profile />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
