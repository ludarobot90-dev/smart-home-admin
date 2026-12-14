import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { errMessage } from "@/lib/errors";
import type { ApiUserShot } from "@/api/stub_new";

function UserEditor({ user, onDone }: { user: ApiUserShot; onDone: () => void }) {
  const qc = useQueryClient();
  const [nickname, setNickname] = useState(user.nickname);
  const [email, setEmail] = useState(user.email);
  const [status, setStatus] = useState(user.status ?? "active");
  const [roleName, setRoleName] = useState(user.roleName ?? "admin");
  const [password, setPassword] = useState("");
  const [passwordRepeat, setPasswordRepeat] = useState("");

  const save = useMutation({
    mutationFn: () =>
      api.v1.userServiceUpdateUserById(user.id, {
        nickname,
        firstName: user.firstName ?? "",
        lastName: user.lastName ?? "",
        password,
        passwordRepeat,
        email,
        status,
        lang: user.lang ?? "en",
        roleName,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
  });

  const passOk = password === passwordRepeat;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Редактирование: {user.nickname}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-2">
            <Label>Ник</Label>
            <Input value={nickname} onChange={(e) => setNickname(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>Email</Label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>Статус</Label>
            <Input value={status} onChange={(e) => setStatus(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>Роль</Label>
            <Input value={roleName} onChange={(e) => setRoleName(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>Новый пароль</Label>
            <Input
              type="password"
              placeholder="оставьте пустым, чтобы не менять"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label>Повтор пароля</Label>
            <Input
              type="password"
              value={passwordRepeat}
              onChange={(e) => setPasswordRepeat(e.target.value)}
            />
          </div>
        </div>

        {password.length > 0 && !passOk && (
          <p className="text-sm text-destructive">Пароли не совпадают</p>
        )}
        {save.isError && <p className="text-sm text-destructive">Ошибка: {errMessage(save.error)}</p>}
        {save.isSuccess && <p className="text-sm text-muted-foreground">Сохранено ✅</p>}

        <div className="flex gap-2">
          <Button
            size="sm"
            disabled={save.isPending || (password.length > 0 && !passOk)}
            onClick={() => save.mutate()}
          >
            Сохранить
          </Button>
          <Button size="sm" variant="ghost" onClick={onDone}>
            Закрыть
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function UsersPage() {
  const [editing, setEditing] = useState<ApiUserShot | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["users"],
    queryFn: () => api.v1.userServiceGetUserList({ page: 1, limit: 200 }),
    retry: 1,
  });

  const items: ApiUserShot[] = data?.data?.items ?? [];

  return (
    <div className="space-y-4">
      {editing && <UserEditor user={editing} onDone={() => setEditing(null)} />}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Пользователи
            <Link to="/users/roles">
              <Button variant="outline" size="sm">
                Роли →
              </Button>
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading && <p className="text-sm text-muted-foreground">Загрузка...</p>}
          {error && <p className="text-sm text-destructive">Ошибка: {errMessage(error)}</p>}

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Пользователь</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Роль</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>Создан</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.nickname}</TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{u.roleName}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.status === "active" ? "default" : "secondary"}>
                      {u.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => setEditing(u)}>
                      Изменить
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    Пользователей нет
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
