import { NavLink, Outlet } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useAuth } from "@/stores/auth";
import { useStreamStatus } from "@/lib/stream";
import { ThemeToggle } from "@/components/ThemeToggle";

const NAV = [
  { to: "/", label: "Устройства" },
  { to: "/scripts", label: "Скрипты" },
  { to: "/areas", label: "Зоны" },
  { to: "/dashboards", label: "Дашборды" },
  { to: "/plugins", label: "Плагины" },
  { to: "/variables", label: "Переменные" },
  { to: "/backups", label: "Бэкапы" },
  { to: "/server", label: "Сервер" },
  { to: "/users", label: "Люди" },
];

function StreamBadge() {
  const status = useStreamStatus((s) => s.status);
  return (
    <Badge variant={status === "online" ? "default" : "secondary"}>
      <span
        className={cn(
          "mr-1.5 inline-block h-2 w-2 rounded-full",
          status === "online" && "bg-emerald-400",
          status === "connecting" && "bg-yellow-400 animate-pulse",
          status === "offline" && "bg-red-400",
        )}
      />
      {status === "online" ? "live" : status === "connecting" ? "подключение" : "оффлайн"}
    </Badge>
  );
}

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="sticky top-0 z-10 border-b bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-6">
            <h1 className="text-lg font-semibold">Smart Home</h1>
            <nav className="flex gap-1">
              {NAV.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  className={({ isActive }) =>
                    cn(
                      "rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
                      isActive && "bg-accent text-accent-foreground font-medium",
                    )
                  }
                >
                  {n.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <StreamBadge />
            <ThemeToggle />
            <Badge variant="secondary">{user?.nickname ?? user?.email ?? "user"}</Badge>
            <Button variant="outline" size="sm" onClick={() => logout()}>
              Выйти
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-6">
        <Outlet />
      </main>
    </div>
  );
}
