import { errMessage } from "@/lib/errors";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { stream } from "@/lib/stream";
import type { ApiVariable } from "@/api/stub_new";
import { useEffect } from "react";

export function VariablesPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["variables"],
    queryFn: () => api.v1.variableServiceGetVariableList({ page: 1, limit: 200 }),
    retry: 1,
  });

  // live-обновление переменных
  useEffect(() => {
    const unsubs = [
      stream.subscribe("event_updated_variable_model", () =>
        qc.invalidateQueries({ queryKey: ["variables"] }),
      ),
      stream.subscribe("event_removed_variable_model", () =>
        qc.invalidateQueries({ queryKey: ["variables"] }),
      ),
    ];
    return () => unsubs.forEach((u) => u());
  }, [qc]);

  const save = useMutation({
    mutationFn: (v: ApiVariable) =>
      api.v1.variableServiceUpdateVariable(v.name, { value: editValue, tags: v.tags }),
    onSuccess: () => {
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["variables"] });
    },
  });

  const items: ApiVariable[] = data?.data?.items ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Переменные</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <p className="text-sm text-muted-foreground">Загрузка...</p>}
        {error && <p className="text-sm text-destructive">Ошибка: {errMessage(error)}</p>}
        {save.isError && (
          <p className="text-sm text-destructive">Ошибка: {errMessage(save.error)}</p>
        )}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Имя</TableHead>
              <TableHead>Значение</TableHead>
              <TableHead>Теги</TableHead>
              <TableHead className="text-right">Действия</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((v) => {
              const isEditing = editing === v.name;
              return (
                <TableRow key={v.name}>
                  <TableCell className="font-medium">
                    {v.name}
                    {v.system && (
                      <Badge variant="outline" className="ml-2">
                        system
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {isEditing ? (
                      <Input
                        autoFocus
                        className="max-w-xs"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") save.mutate(v);
                          if (e.key === "Escape") setEditing(null);
                        }}
                      />
                    ) : (
                      <span className="font-mono text-sm">{v.value}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {v.tags?.map((t) => (
                        <Badge key={t} variant="secondary">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    {isEditing ? (
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          disabled={save.isPending}
                          onClick={() => save.mutate(v)}
                        >
                          Сохранить
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                          Отмена
                        </Button>
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={v.system}
                        onClick={() => {
                          setEditing(v.name);
                          setEditValue(v.value);
                        }}
                      >
                        Изменить
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
            {!isLoading && items.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  Переменных нет
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
