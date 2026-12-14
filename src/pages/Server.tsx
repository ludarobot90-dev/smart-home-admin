import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { errMessage } from "@/lib/errors";
import { stream } from "@/lib/stream";
import type { ApiLog } from "@/api/stub_new";

export function ServerPage() {
  const [version, setVersion] = useState<string | null>(null);

  // версия сервера приходит через websocket
  useEffect(() => {
    const unsub = stream.subscribe("event_server_version", (body) => {
      const v = body as { version?: string };
      if (v?.version) setVersion(v.version);
    });
    // запросить версию
    stream.send("event_get_server_version", { body: btoa("init") } as never);
    // повторный запрос через секунду (если ws ещё не открыт)
    const t = setTimeout(() => stream.send("event_get_server_version"), 1500);
    return () => {
      unsub();
      clearTimeout(t);
    };
  }, []);

  const bus = useQuery({
    queryKey: ["bus-state"],
    queryFn: () => api.v1.developerToolsServiceGetEventBusStateList({ limit: 50 }),
    retry: 1,
  });

  const mqtt = useQuery({
    queryKey: ["mqtt-clients"],
    queryFn: () => api.v1.mqttServiceGetClientList({ page: 1, limit: 100 }),
    retry: 1,
  });

  const logs = useQuery({
    queryKey: ["recent-logs"],
    queryFn: () => api.v1.logServiceGetLogList({ page: 1, limit: 15, sort: "-id" }),
    retry: 1,
  });

  const busItems = bus.data?.data?.items ?? [];
  const mqttItems = mqtt.data?.data?.items ?? [];
  const logItems: ApiLog[] = logs.data?.data?.items ?? [];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Сервер</CardTitle>
          <CardDescription>Версия и состояние подсистем</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Badge variant="secondary">
            версия: {version ?? "запрашивается..."}
          </Badge>
          <Badge variant={busItems.length > 0 ? "default" : "secondary"}>
            шина: {busItems.length > 0 ? `${busItems.length} топиков` : "нет данных"}
          </Badge>
          <Badge variant={mqttItems.length > 0 ? "default" : "secondary"}>
            mqtt: {mqttItems.length > 0 ? `${mqttItems.length} клиентов` : "нет данных"}
          </Badge>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">MQTT клиенты</CardTitle>
          </CardHeader>
          <CardContent>
            {mqtt.error && <p className="text-sm text-destructive">{errMessage(mqtt.error)}</p>}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Клиент</TableHead>
                  <TableHead>Адрес</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mqttItems.map((c) => (
                  <TableRow key={c.clientId}>
                    <TableCell className="font-mono text-sm">
                      {c.username || c.clientId}
                    </TableCell>
                    <TableCell>{c.remoteAddr ?? "—"}</TableCell>
                  </TableRow>
                ))}
                {!mqtt.isLoading && mqttItems.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={2} className="text-center text-muted-foreground">
                      Клиентов нет
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Шина событий (топ-50)</CardTitle>
          </CardHeader>
          <CardContent>
            {bus.error && <p className="text-sm text-destructive">{errMessage(bus.error)}</p>}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Топик</TableHead>
                  <TableHead>Подписчики</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {busItems.map((b) => (
                  <TableRow key={b.topic}>
                    <TableCell className="max-w-[240px] truncate font-mono text-sm">
                      {b.topic}
                    </TableCell>
                    <TableCell>{b.subscribers}</TableCell>
                  </TableRow>
                ))}
                {!bus.isLoading && busItems.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={2} className="text-center text-muted-foreground">
                      Пусто
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Последние события лога</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {logs.error && <p className="text-sm text-destructive">{errMessage(logs.error)}</p>}
          {logItems.map((l) => (
            <div key={l.id} className="flex items-start gap-2 text-sm">
              <Badge variant={l.level === "Error" ? "destructive" : "secondary"}>
                {l.level}
              </Badge>
              <span className="text-muted-foreground">
                {l.createdAt ? new Date(l.createdAt).toLocaleTimeString() : ""}
              </span>
              <span className="min-w-0 flex-1 break-words">{l.body}</span>
            </div>
          ))}
          {!logs.isLoading && logItems.length === 0 && (
            <p className="text-sm text-muted-foreground">Логов нет</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
