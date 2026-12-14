import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { errMessage } from "@/lib/errors";
import { stream } from "@/lib/stream";
import { useEffect } from "react";

export function BackupsPage() {
  const qc = useQueryClient();
  const [confirm, setConfirm] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["backups"],
    queryFn: () => api.v1.backupServiceGetBackupList({ page: 1, limit: 100, sort: "-created_at" }),
    retry: 1,
  });

  // live: события бэкапов
  useEffect(() => {
    const unsubs = [
      stream.subscribe("event_uploaded_backup", () =>
        qc.invalidateQueries({ queryKey: ["backups"] }),
      ),
      stream.subscribe("event_removed_backup", () =>
        qc.invalidateQueries({ queryKey: ["backups"] }),
      ),
      stream.subscribe("event_started_restore", () =>
        qc.invalidateQueries({ queryKey: ["backups"] }),
      ),
    ];
    return () => unsubs.forEach((u) => u());
  }, [qc]);

  const create = useMutation({
    mutationFn: () => api.v1.backupServiceNewBackup({}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["backups"] }),
  });

  const restore = useMutation({
    mutationFn: (name: string) => api.v1.backupServiceRestoreBackup(name),
    onSuccess: () => setConfirm(null),
  });

  const remove = useMutation({
    mutationFn: (name: string) => api.v1.backupServiceDeleteBackup(name),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["backups"] }),
  });

  const items: string[] = data?.data?.items ?? [];
  const busy = create.isPending || restore.isPending || remove.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Бэкапы
          <Button size="sm" disabled={busy} onClick={() => create.mutate()}>
            {create.isPending ? "Создаётся..." : "+ Создать бэкап"}
          </Button>
        </CardTitle>
        <CardDescription>
          Полные снимки конфигурации. Восстановление перезапустит сервер.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <p className="text-sm text-muted-foreground">Загрузка...</p>}
        {error && <p className="text-sm text-destructive">Ошибка: {errMessage(error)}</p>}
        {create.isError && (
          <p className="text-sm text-destructive">Ошибка: {errMessage(create.error)}</p>
        )}
        {restore.isError && (
          <p className="text-sm text-destructive">Ошибка: {errMessage(restore.error)}</p>
        )}
        {remove.isError && (
          <p className="text-sm text-destructive">Ошибка: {errMessage(remove.error)}</p>
        )}
        {restore.isSuccess && (
          <p className="text-sm text-muted-foreground">
            Восстановление запущено — сервер перезагрузится ✅
          </p>
        )}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Бэкап</TableHead>
              <TableHead className="text-right">Действия</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((name) => (
              <TableRow key={name}>
                <TableCell className="font-mono text-sm">{name}</TableCell>
                <TableCell className="text-right">
                  {confirm === name ? (
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={restore.isPending}
                        onClick={() => restore.mutate(name)}
                      >
                        Точно восстановить
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setConfirm(null)}>
                        Отмена
                      </Button>
                    </div>
                  ) : (
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => setConfirm(name)}
                      >
                        Восстановить
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => remove.mutate(name)}
                      >
                        Удалить
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {!isLoading && items.length === 0 && (
              <TableRow>
                <TableCell colSpan={2} className="text-center text-muted-foreground">
                  Бэкапов нет — создайте первый
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
