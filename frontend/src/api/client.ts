import { ApiError } from "./ApiError";
import type { User } from "../types/user";

let csrf: CsrfToken | undefined;

interface CsrfToken {
  headerName: string;
  parameterName: string;
  token: string;
}

interface ApiOptions {
  method?: string;
  headers?: HeadersInit;
  body?: unknown;
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T | null> {
  const method: string = options.method || "GET";
  const headers: HeadersInit = new Headers(options.headers || {});
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    if (!csrf) {
      const response: Response = await fetch("/api/csrf", { credentials: "same-origin" });
      if (!response.ok) throw new Error("Kunde inte ansluta till servern.");
      csrf = await response.json();
    }
    if(csrf === undefined){
      throw new Error("CSRF-token saknas.");
    }
      headers.set(csrf.headerName, csrf.token);
  }
  const inputBody: unknown = options.body;

  let body: BodyInit | undefined;
  if (inputBody instanceof URLSearchParams) {
    body = inputBody;
  }
  else if (inputBody !== null && inputBody !== undefined){
    body = JSON.stringify(inputBody);
    headers.set("Content-Type", "application/json");
  }
  const response: Response = await fetch("/api" + path, {
    ...options,
    method,
    headers,
    body,
    credentials: "same-origin",
  });
  if (response.status === 403 || path === "/login" || path === "/logout")
    csrf = undefined;
  if (!response.ok) {
    const data: { message?: string } = await response.json().catch(() => ({}));
    const fallback: string =
      response.status === 401
        ? "Du behöver logga in."
        : response.status === 403
          ? "Sessionen har upphört. Försök igen."
          : "Begäran misslyckades (" + response.status + ").";
    throw new ApiError(data.message || fallback, response.status);
  }
  return response.status === 204 ||
    response.headers.get("content-length") === "0"
    ? null
    : response.headers.get("content-type")?.includes("application/json")
      ? response.json()
      : null;
}

export async function login(username: string, password: string) {
  await api("/login", {
    method: "POST",
    body: new URLSearchParams({ username, password }),
  });
  return api<User>("/me");
}
