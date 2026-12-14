import { errMessage } from "@/lib/errors";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { stream } from "@/lib/stream";
import { useAuth } from "@/stores/auth";
import type { ApiEntityShort } from "@/api/stub_new";

interface EventState {
  entity_id: string;
  state?: string;
  value?: string;
  last_updated?: string;
}

export function DashboardPage() {
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const { user, logout } = useAuth();
  const qc = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["entities", search],
    queryFn: () => api.v1.entityServiceSearchEntity({ query: search, limit: 50, offset: 0 }),
    retry: 1,
  });

  const items: ApiEntityShort[] = data?.data?.items ?? [];

  // live-обновления: при загрузке/выгрузке устройства - перечитать список
  useEffect(() => {
    const unsubs = [
      stream.subscribe("event_entity_loaded", () =>
        qc.invalidateQueries({ queryKey: ["entities"] }),
      ),
      stream.subscribe("event_entity_unloaded", () =>
        qc.invalidateQueries({ queryKey: ["entities"] }),
      ),
    ];
    return () => unsubs.forEach((u) => u());
  }, [qc]);

  // live-состояния: раскладываем последние состояния по entity_id
  const [states, setStates] = useState<Record<string, EventState>>({});
  useEffect(() => {
    return stream.subscribe("state_changed", (body) => {
      const ev = body as EventState;
      if (ev?.entity_id) {
        setStates((prev) => ({ ...prev, [ev.entity_id]: ev }));
      }
    });
  }, []);

  // при загрузке страницы запросить текущие состояния всех устройств
  useEffect(() => {
    items.forEach((e) => stream.send("event_get_last_state", { entity_id: e.id }));
  }, [items]);

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="flex items-center justify-between border-b bg-background px-6 py-3">
        <h1 className="text-lg font-semibold">Smart Home</h1>
        <div className="flex items-center gap-3">
          <Badge variant="secondary">{user?.nickname ?? user?.email ?? "user"}</Badge>
          <Button variant="outline" size="sm" onClick={() => logout()}>
            Выйти
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-4 p-6">
        <Card>
          <CardHeader>
            <CardTitle>Устройства</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setSearch(q);
              }}
            >
              <Input
                className="max-w-sm"
                placeholder="Поиск устройств..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <Button type="submit" variant="secondary">
                Найти
              </Button>
            </form>

            {isLoading && <p className="text-sm text-muted-foreground">Загрузка...</p>}
            {error && (
              <p className="text-sm text-destructive">
                Ошибка запроса: {errMessage(error)}
              </p>
            )}

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Устройство</TableHead>
                  <TableHead>Плагин</TableHead>
                  <TableHead>Зона</TableHead>
                  <TableHead>Загружено</TableHead>
                  <TableHead>Состояние</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((e) => {
                  const st = states[e.id];
                  return (
                    <TableRow key={e.id}>
                      <TableCell className="font-medium">{e.id}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{e.pluginName}</Badge>
                      </TableCell>
                      <TableCell>{e.area?.name ?? "—"}</TableCell>
                      <TableCell>{e.isLoaded ? "✅" : "—"}</TableCell>
                      <TableCell>
                        {st ? (
                          <Badge variant={st.state === "enabled" ? "default" : "secondary"}>
                            {st.value ?? st.state ?? "?"}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">…</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {!isLoading && items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      {search ? "Ничего не найдено" : "Устройства появятся после подключения плагинов"}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
