import { errMessage } from "@/lib/errors";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import type { ApiScript } from "@/api/stub_new";

export function ScriptsPage() {
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const qc = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["scripts", search],
    queryFn: () => api.v1.scriptServiceSearchScript({ query: search, limit: 100, offset: 0 }),
    retry: 1,
  });

  const runScript = useMutation({
    mutationFn: (id: number) => api.v1.scriptServiceExecScriptById(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["scripts"] }),
  });

  const items: ApiScript[] = data?.data?.items ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Скрипты</CardTitle>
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
            placeholder="Поиск скриптов..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <Button type="submit" variant="secondary">
            Найти
          </Button>
        </form>

        {isLoading && <p className="text-sm text-muted-foreground">Загрузка...</p>}
        {error && <p className="text-sm text-destructive">Ошибка: {errMessage(error)}</p>}
        {runScript.isError && (
          <p className="text-sm text-destructive">
            Запуск не удался: {errMessage(runScript.error)}
          </p>
        )}
        {runScript.isSuccess && <p className="text-sm text-muted-foreground">Скрипт запущен ✅</p>}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Название</TableHead>
              <TableHead>Язык</TableHead>
              <TableHead>Описание</TableHead>
              <TableHead className="text-right">Действия</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium">
                  <Link className="hover:underline" to={`/scripts/${s.id}`}>
                    {s.name}
                  </Link>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{s.lang}</Badge>
                </TableCell>
                <TableCell className="max-w-md truncate text-muted-foreground">
                  {s.description || "—"}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={runScript.isPending}
                    onClick={() => runScript.mutate(s.id)}
                  >
                    ▶ Запустить
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {!isLoading && items.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  Скриптов не найдено
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
