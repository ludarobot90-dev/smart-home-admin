import { errMessage } from "@/lib/errors";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import type { ApiDashboardShort } from "@/api/stub_new";

export function DashboardsPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboards"],
    queryFn: () => api.v1.dashboardServiceGetDashboardList({ page: 1, limit: 100 }),
    retry: 1,
  });

  const items: ApiDashboardShort[] = data?.data?.items ?? [];

  return (
    <div className="space-y-4">
      {isLoading && <p className="text-sm text-muted-foreground">Загрузка...</p>}
      {error && <p className="text-sm text-destructive">Ошибка: {errMessage(error)}</p>}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((d) => (
          <Link key={d.id} to={`/dashboards/${d.id}`}>
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  {d.name}
                  {d.enabled ? (
                    <Badge>включён</Badge>
                  ) : (
                    <Badge variant="secondary">выключен</Badge>
                  )}
                </CardTitle>
                <CardDescription>{d.description || "—"}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {d.area?.name ? `Зона: ${d.area.name}` : "Зона не задана"}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {!isLoading && items.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Дашбордов пока нет
          </CardContent>
        </Card>
      )}
    </div>
  );
}
