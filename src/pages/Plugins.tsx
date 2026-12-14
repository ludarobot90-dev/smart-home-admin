import { errMessage } from "@/lib/errors";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { stream } from "@/lib/stream";
import type { ApiPluginShort } from "@/api/stub_new";

export function PluginsPage() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["plugins"],
    // важно: без sort сервер по умолчанию сортирует по created_at,
    // которого нет в таблице plugins -> 500 PLUGIN_LIST_ERROR
    queryFn: () => api.v1.pluginServiceGetPluginList({ page: 1, limit: 200, sort: "+name" }),
    retry: 1,
  });

  // live: плагин загрузили/выгрузили - перечитать список
  useEffect(() => {
    const unsubs = [
      stream.subscribe("event_plugin_loaded", () =>
        qc.invalidateQueries({ queryKey: ["plugins"] }),
      ),
      stream.subscribe("event_plugin_unloaded", () =>
        qc.invalidateQueries({ queryKey: ["plugins"] }),
      ),
    ];
    return () => unsubs.forEach((u) => u());
  }, [qc]);

  const toggle = useMutation({
    mutationFn: async (p: ApiPluginShort) => {
      setBusy(p.name);
      try {
        return p.enabled
          ? await api.v1.pluginServiceDisablePlugin(p.name)
          : await api.v1.pluginServiceEnablePlugin(p.name);
      } finally {
        setBusy(null);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["plugins"] }),
  });

  const items: ApiPluginShort[] = data?.data?.items ?? [];
  const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Плагины</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <p className="text-sm text-muted-foreground">Загрузка...</p>}
        {error && <p className="text-sm text-destructive">Ошибка: {errMessage(error)}</p>}
        {toggle.isError && (
          <p className="text-sm text-destructive">Ошибка: {errMessage(toggle.error)}</p>
        )}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Плагин</TableHead>
              <TableHead>Версия</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead className="text-right">Действия</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.map((p) => (
              <TableRow key={p.name}>
                <TableCell className="font-medium">
                  {p.name}
                  {p.system && (
                    <Badge variant="outline" className="ml-2">
                      system
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">{p.version}</TableCell>
                <TableCell>
                  {p.isLoaded ? (
                    <Badge>загружен</Badge>
                  ) : p.enabled ? (
                    <Badge variant="secondary">включён, не загружен</Badge>
                  ) : (
                    <Badge variant="secondary">выключен</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant={p.enabled ? "outline" : "secondary"}
                    disabled={busy === p.name || p.system}
                    onClick={() => toggle.mutate(p)}
                  >
                    {busy === p.name ? "..." : p.enabled ? "Выключить" : "Включить"}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {!isLoading && sorted.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  Плагинов не найдено
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
