// stream.ts — websocket-подключение к серверу smart-home
// протокол: /v1/ws?access_token=<jwt>, события {id, query, body(base64 JSON)}

import { create } from "zustand";

export interface StreamResponse {
  id: string;
  query: string;
  body: unknown;
}

type Handler = (body: unknown) => void;

interface StreamState {
  status: "offline" | "online" | "connecting";
}

export const useStreamStatus = create<StreamState>(() => ({
  status: "offline",
}));

// crypto.randomUUID требует secure context (https/localhost);
// на http://192.168.x.x его нет - поэтому свой простой генератор
let seq = 0;
function uuid(): string {
  seq += 1;
  return `${Date.now().toString(36)}-${seq}-${Math.random().toString(36).slice(2, 10)}`;
}

class Stream {
  private ws: WebSocket | null = null;
  private subscribers: Map<string, Set<Handler>> = new Map();
  private token: string | null = null;
  private base: string;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(base = "") {
    // в dev-режиме прокси vite перенаправит /v1 на сервер
    this.base = base || window.location.origin;
  }

  connect(token: string) {
    this.token = token;
    this.open();
  }

  private open() {
    if (!this.token) return;
    useStreamStatus.setState({ status: "connecting" });

    let url = this.base.replace("https", "wss").replace("http", "ws");
    url += `/v1/ws?access_token=${this.token}`;
    let ws: WebSocket;
    try {
      ws = new WebSocket(url);
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      useStreamStatus.setState({ status: "online" });
      ws.send(JSON.stringify({ body: btoa("init"), access_token: this.token }));
    };
    ws.onclose = () => {
      useStreamStatus.setState({ status: "offline" });
      this.ws = null;
      this.scheduleReconnect();
    };
    ws.onerror = () => {
      useStreamStatus.setState({ status: "offline" });
    };
    ws.onmessage = (ev: MessageEvent) => {
      this.dispatch(ev.data);
    };
  }

  private scheduleReconnect() {
    if (!this.token || this.retryTimer) return;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.open();
    }, 3000);
  }

  private dispatch(raw: string) {
    let m: StreamResponse;
    try {
      const parsed = JSON.parse(raw);
      // body приходит в base64
      if (typeof parsed.body === "string" && parsed.body.length > 0) {
        try {
          parsed.body = JSON.parse(atob(parsed.body));
        } catch {
          // body не json - оставляем как есть
        }
      }
      m = parsed;
    } catch {
      return;
    }
    const handlers = this.subscribers.get(m.query);
    if (handlers) {
      handlers.forEach((h) => h(m.body));
    }
  }

  send(query: string, payload?: unknown) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        id: uuid(),
        query,
        body: payload !== undefined ? btoa(JSON.stringify(payload)) : undefined,
      }),
    );
  }

  subscribe(query: string, handler: Handler): () => void {
    let set = this.subscribers.get(query);
    if (!set) {
      set = new Set();
      this.subscribers.set(query, set);
    }
    set.add(handler);
    return () => set!.delete(handler);
  }

  disconnect() {
    this.token = null;
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    if (this.ws) {
      this.ws.onclose = null; // не переподключаться
      this.ws.close();
      this.ws = null;
    }
    useStreamStatus.setState({ status: "offline" });
  }
}

export const stream = new Stream();
