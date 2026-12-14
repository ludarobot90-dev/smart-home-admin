import { errMessage } from "@/lib/errors";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { oneDark } from "@codemirror/theme-one-dark";
import { api } from "@/lib/api";
import { stream } from "@/lib/stream";
import type { ApiScript } from "@/api/stub_new";

export function ScriptEditPage() {
  const { id } = useParams();
  const scriptId = Number(id);
  const qc = useQueryClient();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [source, setSource] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [compiled, setCompiled] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["script", scriptId],
    queryFn: () => api.v1.scriptServiceGetScriptById(scriptId),
    retry: 1,
    enabled: Number.isFinite(scriptId) && scriptId > 0,
  });

  // заполняем форму один раз при загрузке
  useEffect(() => {
    const s: ApiScript | undefined = data?.data;
    if (s && !loaded) {
      setName(s.name);
      setDescription(s.description ?? "");
      setSource(s.source ?? "");
      setLoaded(true);
    }
  }, [data, loaded]);

  // если скрипт обновили из другой сессии - обновляем исходник
  useEffect(() => {
    return stream.subscribe("event_updated_script_model", (body) => {
      const ev = body as { script_id?: number; script?: ApiScript };
      if (ev?.script_id === scriptId && ev.script) {
        setName(ev.script.name);
        setDescription(ev.script.description ?? "");
        setSource(ev.script.source ?? "");
      }
    });
  }, [scriptId]);

  const save = useMutation({
    mutationFn: () =>
      api.v1.scriptServiceUpdateScriptById(scriptId, {
        lang: script?.lang ?? "javaScript",
        name,
        source,
        description,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["script", scriptId] }),
  });

  const compile = useMutation({
    mutationFn: () => api.v1.scriptServiceGetCompiledScriptById(scriptId),
    onSuccess: (res) => setCompiled(typeof res.data === "string" ? res.data : JSON.stringify(res.data)),
    onError: (e) => setCompiled(`Ошибка компиляции:\n${(e as Error).message}`),
  });

  const script: ApiScript | undefined = data?.data;

  if (isLoading) return <p className="text-sm text-muted-foreground">Загрузка...</p>;
  if (error) return <p className="text-sm text-destructive">Ошибка: {errMessage(error)}</p>;
  if (!script) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link to="/scripts">
          <Button variant="ghost" size="sm">← Скрипты</Button>
        </Link>
        <h2 className="text-xl font-semibold">Скрипт #{script.id}</h2>
        <Badge variant="outline">{script.lang}</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Редактор</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="name">Название</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Описание</Label>
              <Input
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="source">Исходный код</Label>
            <div className="overflow-hidden rounded-md border">
              <CodeMirror
                value={source}
                theme={oneDark}
                extensions={[javascript({ typescript: true })]}
                basicSetup={{ lineNumbers: true, foldGutter: true, highlightActiveLine: true }}
                onChange={(v) => setSource(v)}
                minHeight="320px"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>
              Сохранить
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={compile.isPending}
              onClick={() => compile.mutate()}
            >
              Проверить
            </Button>
            {save.isError && (
              <span className="text-sm text-destructive">Ошибка: {errMessage(save.error)}</span>
            )}
            {save.isSuccess && (
              <span className="text-sm text-muted-foreground">Сохранено ✅</span>
            )}
          </div>

          {compiled !== null && (
            <div className="grid gap-2">
              <Label>Результат проверки</Label>
              <pre className="max-h-[240px] overflow-auto rounded-md border bg-muted/50 p-3 font-mono text-xs">
                {compiled}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
