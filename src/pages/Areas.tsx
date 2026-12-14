import { errMessage } from "@/lib/errors";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import type { ApiArea } from "@/api/stub_new";

export function AreasPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["areas"],
    queryFn: () => api.v1.areaServiceGetAreaList({ limit: 100 }),
    retry: 1,
  });

  const items: ApiArea[] = data?.data?.items ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Зоны</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <p className="text-sm text-muted-foreground">Загрузка...</p>}
        {error && <p className="text-sm text-destructive">Ошибка: {errMessage(error)}</p>}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Название</TableHead>
              <TableHead>Описание</TableHead>
              <TableHead>Точек полигона</TableHead>
              <TableHead>Zoom</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="font-medium">{a.name}</TableCell>
                <TableCell className="max-w-md truncate text-muted-foreground">
                  {a.description || "—"}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{a.polygon?.length ?? 0}</Badge>
                </TableCell>
                <TableCell>{a.zoom}</TableCell>
              </TableRow>
            ))}
            {!isLoading && items.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground">
                  Зон пока нет
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
