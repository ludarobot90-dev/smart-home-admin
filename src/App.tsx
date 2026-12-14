import { Navigate, Route, Routes } from "react-router-dom";
import { LoginPage } from "@/pages/Login";
import { DashboardPage } from "@/pages/Dashboard";
import { ScriptsPage } from "@/pages/Scripts";
import { ScriptEditPage } from "@/pages/ScriptEdit";
import { AreasPage } from "@/pages/Areas";
import { PluginsPage } from "@/pages/Plugins";
import { DashboardDetailPage } from "@/pages/DashboardDetail";
import { DashboardsPage } from "@/pages/Dashboards";
import { Layout } from "@/components/Layout";
import { useAuth } from "@/stores/auth";

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = useAuth((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<DashboardPage />} />
        <Route path="/scripts" element={<ScriptsPage />} />
        <Route path="/scripts/:id" element={<ScriptEditPage />} />
        <Route path="/areas" element={<AreasPage />} />
        <Route path="/plugins" element={<PluginsPage />} />
        <Route path="/dashboards" element={<DashboardsPage />} />
        <Route path="/dashboards/:id" element={<DashboardDetailPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
