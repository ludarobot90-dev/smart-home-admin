import { errMessage } from "@/lib/errors";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import type { ApiDashboard } from "@/api/stub_new";

export function DashboardDetailPage() {
  const { id } = useParams();
  const dashboardId = Number(id);
  const [tabId, setTabId] = useState<number | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard", dashboardId],
    queryFn: () => api.v1.dashboardServiceGetDashboardById(dashboardId),
    retry: 1,
    enabled: Number.isFinite(dashboardId) && dashboardId > 0,
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Загрузка...</p>;
  if (error)
    return <p className="text-sm text-destructive">Ошибка: {errMessage(error)}</p>;

  const d: ApiDashboard | undefined = data?.data;
  if (!d) return null;

  const tabs = d.tabs ?? [];
  const activeTab = tabs.find((t) => t.id === tabId) ?? tabs[0];
  const cards = activeTab?.cards ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link to="/dashboards">
          <Button variant="ghost" size="sm">← Дашборды</Button>
        </Link>
        <h2 className="text-xl font-semibold">{d.name}</h2>
        {d.enabled ? <Badge>включён</Badge> : <Badge variant="secondary">выключен</Badge>}
      </div>
      {d.description && (
        <p className="text-sm text-muted-foreground">{d.description}</p>
      )}

      {tabs.length > 1 && (
        <div className="flex gap-1 border-b pb-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTabId(t.id)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
                activeTab?.id === t.id && "bg-accent font-medium text-accent-foreground",
              )}
            >
              {t.name}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((c) => (
          <Card key={c.id}>
            <CardHeader>
              <CardTitle className="text-base">{c.title}</CardTitle>
              <CardDescription>
                {c.width}×{c.height}
                {!c.enabled && " · скрыта"}
              </CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      {cards.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            На этой вкладке карточек нет
          </CardContent>
        </Card>
      )}
    </div>
  );
}
