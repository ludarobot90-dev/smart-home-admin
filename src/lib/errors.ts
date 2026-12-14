// извлечение человекочитаемого сообщения из ошибок axios/сети
export function errMessage(e: unknown): string {
  const err = e as {
    message?: string;
    code?: string;
    response?: { status?: number; data?: { message?: string; error?: { message?: string } } };
  };
  const data = err?.response?.data;
  if (data?.message) return data.message;
  if (data?.error?.message) return data.error.message;
  if (err?.code === "ERR_NETWORK" || err?.message?.includes("Network Error")) {
    return "Сервер недоступен — проверьте, что smart-home запущен";
  }
  return err?.message ?? "Неизвестная ошибка";
}
