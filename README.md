# Smart Home Admin

Современный веб-интерфейс (админка) для [Smart Home](https://github.com/e154/smart-home) —
 форк-совместимый фронтенд на **React + TypeScript + Vite**.

> ⚠️ Проект в ранней стадии: это растущий каркас, пока не заменяющий полнофункциональную
> админку из upstream-репозитория.

## Стек

- **React 19 + TypeScript + Vite 8**
- **Tailwind CSS v4** + UI-компоненты в стиле shadcn/ui (button, card, input, label, table, badge)
- **zustand** — состояние (авторизация)
- **TanStack Query** — серверные данные
- **react-router-dom** v7 — маршрутизация
- **WebSocket** — live-события сервера (состояния устройств, события плагинов/скриптов)

## Возможности

| Экран | Маршрут | Что умеет |
|---|---|---|
| Вход | `/login` | Basic → JWT, токен в localStorage |
| Устройства | `/` | список, поиск, live-состояния через `state_changed` |
| Скрипты | `/scripts` | список, поиск, запуск ▶ |
| Редактор скрипта | `/scripts/:id` | правка, сохранение, компиляция, live-обновление |
| Зоны | `/areas` | список зон |
| Дашборды | `/dashboards`, `/dashboards/:id` | список, вкладки, карточки |
| Плагины | `/plugins` | включение/выключение, live-статусы |

## API-клиент

`src/api/stub_new.ts` генерируется из OpenAPI-спеки сервера:

```bash
npx swagger-typescript-api@12.0.4 --axios \
  -p <путь к api.swagger.yaml> -o src/api -n stub_new.ts
```

## Запуск (dev)

```bash
npm i
npm run dev          # http://localhost:5173, наружу: npm run dev -- --host
```

Прокси API в `vite.config.ts` указывает на работающий сервер Smart Home
(`server.proxy` → `http://<host>:<порт>`).

## Сборка (prod)

```bash
npm run build        # dist/ → положить в build/public сервера Smart Home
```

Сервер Smart Home вшивает `build/public` в Go-бинарник (`//go:embed`),
после пересборки docker-образа фронтенд раздаётся самим сервером.

## Лицензия

GPL-3.0-only. Проект использует API и является производным от
[e154/smart-home](https://github.com/e154/smart-home) (GPLv3).
