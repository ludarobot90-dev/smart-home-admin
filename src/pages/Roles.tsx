import { errMessage } from "@/lib/errors";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import type { ApiRole } from "@/api/stub_new";

export function RolesPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["roles"],
    queryFn: () => api.v1.roleServiceGetRoleList({ page: 1, limit: 200 }),
    retry: 1,
  });

  const items: ApiRole[] = data?.data?.items ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Роли</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <p className="text-sm text-muted-foreground">Загрузка...</p>}
        {error && <p className="text-sm text-destructive">Ошибка: {errMessage(error)}</p>}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Роль</TableHead>
              <TableHead>Описание</TableHead>
              <TableHead>Родитель</TableHead>
              <TableHead>Дочерние</TableHead>
              <TableHead>Создана</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((r) => (
              <TableRow key={r.name}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell className="max-w-md truncate text-muted-foreground">
                  {r.description || "—"}
                </TableCell>
                <TableCell>
                  {r.parent ? <Badge variant="outline">{r.parent.name}</Badge> : "—"}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {r.children?.map((c) => (
                      <Badge key={c.name} variant="secondary">
                        {c.name}
                      </Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—"}
                </TableCell>
              </TableRow>
            ))}
            {!isLoading && items.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground">
                  Ролей нет
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
