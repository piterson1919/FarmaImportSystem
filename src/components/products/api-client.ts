export type ApiPayload = {
  code?: string;
  error?: string;
  id?: string;
  message?: string;
};

export async function requestDashboardApi<T extends ApiPayload = ApiPayload>(
  url: string,
  init: RequestInit,
) {
  const response = await fetch(url, {
    ...init,
    headers: { Accept: "application/json", ...init.headers },
  });
  let payload: T | undefined;
  try {
    payload = await response.json() as T;
  } catch {
    payload = undefined;
  }
  return { response, payload };
}
