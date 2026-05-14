import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import type {
  Profile,
  Lead,
  LeadEvent,
  CreateLeadRequest,
  Payout,
  AppNotification,
  Ticker,
  Stats,
  Conversation,
  ConversationMessage,
  ChatMessage,
  LearningModule,
  LearningModuleContent,
  LearningProgress,
  MarketingAsset,
  ReferralData,
  Announcement,
  AnnouncementComment,
  AnnouncementReactions,
  AgentContract,
  Vacancy,
  VacancyApplyRequest,
  TelegramStatus,
  TelegramLinkResponse,
  LoginRequest,
  RegisterRequest,
  AuthSession,
  UpdateProfileRequest,
  SocialProofData,
  MaxStatus,
  MaxLinkResponse,
  AgentSummary,
  ManagerAnalytics,
  ConversationDetail,
  LeadStatusUpdateRequest,
  ConversationDraftResponse,
} from "@/types";

const API_BASE = "https://agentum.club/api";
const TOKEN_KEY = "agentum_jwt_token";

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

async function getToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setToken(token: string): Promise<void> {
  console.log("[API] Saving token to storage, length:", token.length);
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  console.log("[API] Clearing token from storage");
  await AsyncStorage.removeItem(TOKEN_KEY);
}

function extractTokenFromCookies(response: Response): string | null {
  try {
    const candidates: string[] = [];
    const direct = response.headers.get("set-cookie") ?? response.headers.get("Set-Cookie");
    if (direct) candidates.push(direct);

    const headersAny = response.headers as unknown as { map?: Record<string, string>; raw?: () => Record<string, string[]> };
    if (headersAny.map) {
      for (const key of Object.keys(headersAny.map)) {
        if (key.toLowerCase() === "set-cookie") candidates.push(String(headersAny.map[key]));
      }
    }
    if (typeof headersAny.raw === "function") {
      const raw = headersAny.raw();
      const setCookieRaw = raw["set-cookie"] || raw["Set-Cookie"];
      if (Array.isArray(setCookieRaw)) candidates.push(...setCookieRaw);
    }

    for (const cookieHeader of candidates) {
      const match = cookieHeader.match(/token=([^;,\s]+)/);
      if (match && match[1]) {
        console.log("[API] Extracted token from set-cookie header");
        return match[1];
      }
    }
  } catch (e) {
    console.log("[API] Could not read set-cookie header:", e);
  }
  return null;
}

function buildHeaders(token: string | null, extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...extra,
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

async function apiFetch(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = await getToken();
  const headers = buildHeaders(token, options.headers as Record<string, string>);
  const url = `${API_BASE}${endpoint}`;

  console.log(`[API] ${options.method || "GET"} ${endpoint}`);

  const fetchOpts: RequestInit = {
    ...options,
    headers,
  };

  if (Platform.OS === "web") {
    fetchOpts.credentials = "include";
  } else {
    fetchOpts.credentials = "omit";
  }

  const response = await fetch(url, fetchOpts);

  const cookieToken = extractTokenFromCookies(response);
  if (cookieToken) {
    await setToken(cookieToken);
  }

  return response;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await apiFetch(endpoint, options);

  if (!response.ok) {
    let errorMessage = "Произошла ошибка";
    try {
      const errorData = await response.json();
      console.log(`[API] Error ${response.status} body:`, JSON.stringify(errorData));
      errorMessage = errorData.message || errorData.error || errorMessage;
    } catch {
      errorMessage = `Ошибка сервера (${response.status})`;
    }
    console.log(`[API] Error ${response.status}: ${errorMessage}`);

    if (response.status === 401) {
      console.log("[API] 401 Unauthorized — clearing token and notifying handler");
      await clearToken();
      if (unauthorizedHandler) {
        try {
          unauthorizedHandler();
        } catch (e) {
          console.log("[API] Unauthorized handler error:", e);
        }
      }
    }

    const error = new Error(errorMessage) as Error & { statusCode: number };
    error.statusCode = response.status;
    throw error;
  }

  if (response.status === 204) {
    return {} as T;
  }

  const data = await response.json();
  console.log(`[API] OK ${endpoint}:`, JSON.stringify(data).substring(0, 200));
  return data as T;
}

export async function requestRaw(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  return apiFetch(endpoint, options);
}

interface LoginResponse {
  user?: Record<string, unknown>;
  token?: string;
  session?: Record<string, unknown>;
  id?: string;
  email?: string;
  [key: string]: unknown;
}

function findTokenInObject(obj: Record<string, unknown>): string | undefined {
  const keys = ["token", "accessToken", "access_token", "jwt", "authToken", "id_token", "idToken"];
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === "string" && value.length > 10) return value;
  }
  return undefined;
}

function normalizeAuthSession(raw: LoginResponse, cookieToken: string | null): AuthSession {
  let user: Profile | null = null;
  let token: string | undefined;

  if (raw.user && typeof raw.user === "object") {
    user = raw.user as unknown as Profile;
    token = findTokenInObject(raw as Record<string, unknown>) ?? findTokenInObject(raw.user as Record<string, unknown>);
  } else if (raw.session && typeof raw.session === "object") {
    const s = raw.session as Record<string, unknown>;
    user = (s.user ?? s) as unknown as Profile;
    token = findTokenInObject(s) ?? findTokenInObject(raw as Record<string, unknown>);
  } else if (raw.id && raw.email) {
    user = raw as unknown as Profile;
    token = findTokenInObject(raw as Record<string, unknown>);
  } else {
    token = findTokenInObject(raw as Record<string, unknown>);
    const data = (raw as Record<string, unknown>).data;
    if (data && typeof data === "object") {
      const dataObj = data as Record<string, unknown>;
      if (!token) token = findTokenInObject(dataObj);
      if (dataObj.user && typeof dataObj.user === "object") user = dataObj.user as unknown as Profile;
    }
  }

  if (!token && cookieToken) {
    token = cookieToken;
  }

  if (!user) {
    console.log("[Auth] Unknown response format, raw keys:", Object.keys(raw));
    user = raw as unknown as Profile;
  }

  console.log("[Auth] Normalized session - user:", !!(user as unknown), "token:", !!token);
  return { user: user as Profile, token };
}

export const authApi = {
  login: async (body: LoginRequest): Promise<AuthSession> => {
    const token = await getToken();
    const headers = buildHeaders(token);
    const url = `${API_BASE}/auth/login`;

    console.log("[Auth] POST /auth/login for:", body.email);

    const fetchOpts: RequestInit = {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    };

    if (Platform.OS !== "web") {
      fetchOpts.credentials = "include";
    }

    const response = await fetch(url, fetchOpts);
    console.log("[Auth] Login response status:", response.status);

    const cookieToken = extractTokenFromCookies(response);

    if (!response.ok) {
      let errorMessage = "Ошибка входа";
      try {
        const errorData = await response.json();
        console.log("[Auth] Login error body:", JSON.stringify(errorData));
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        errorMessage = `Ошибка сервера (${response.status})`;
      }
      throw new Error(errorMessage);
    }

    const raw = await response.json() as LoginResponse;
    console.log("[Auth] Login raw keys:", Object.keys(raw), "cookieToken:", !!cookieToken);

    const session = normalizeAuthSession(raw, cookieToken);

    if (session.token) {
      await setToken(session.token);
      console.log("[Auth] Token saved after login");
    } else if (cookieToken) {
      await setToken(cookieToken);
      console.log("[Auth] Cookie token saved after login");
    } else {
      console.log("[Auth] WARNING: No token in body or cookies");
    }

    return session;
  },

  register: async (body: RegisterRequest): Promise<AuthSession> => {
    const url = `${API_BASE}/auth/register`;
    console.log("[Auth] POST /auth/register for:", body.email);

    const fetchOpts: RequestInit = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    };
    if (Platform.OS !== "web") {
      fetchOpts.credentials = "include";
    }

    const response = await fetch(url, fetchOpts);
    const cookieToken = extractTokenFromCookies(response);

    if (!response.ok) {
      let errorMessage = "Ошибка регистрации";
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        errorMessage = `Ошибка сервера (${response.status})`;
      }
      throw new Error(errorMessage);
    }

    const raw = await response.json() as LoginResponse;
    console.log("[Auth] Register raw keys:", Object.keys(raw), "cookieToken:", !!cookieToken);

    const session = normalizeAuthSession(raw, cookieToken);

    if (session.token) {
      await setToken(session.token);
    } else if (cookieToken) {
      await setToken(cookieToken);
    }

    return session;
  },

  session: async (): Promise<AuthSession> => {
    const token = await getToken();
    const headers = buildHeaders(token);
    const url = `${API_BASE}/auth/session`;

    console.log("[Auth] GET /auth/session, hasToken:", !!token);

    const fetchOpts: RequestInit = { headers };
    if (Platform.OS !== "web") {
      fetchOpts.credentials = "include";
    }

    const response = await fetch(url, fetchOpts);
    const cookieToken = extractTokenFromCookies(response);

    if (!response.ok) {
      console.log("[Auth] Session check failed:", response.status);
      const error = new Error("Сессия недействительна") as Error & { statusCode: number };
      error.statusCode = response.status;
      throw error;
    }

    const raw = await response.json() as LoginResponse;
    console.log("[Auth] Session raw keys:", Object.keys(raw));

    const session = normalizeAuthSession(raw, cookieToken);

    if (session.token && !token) {
      await setToken(session.token);
    }

    return session;
  },

  logout: () =>
    request<{ success: boolean }>("/auth/logout", { method: "POST" }),
  forgotPassword: (email: string) =>
    request<{ sent: boolean; channel: string }>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
};

export const profileApi = {
  get: () => request<Profile>("/profile"),
  update: (id: string, data: UpdateProfileRequest) =>
    request<Profile>(`/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deleteAccount: () =>
    request<{ success: boolean }>("/profile", {
      method: "DELETE",
    }),
};

export const leadsApi = {
  list: () => request<Lead[]>("/leads"),
  get: (id: string) => request<Lead>(`/leads/${id}`),
  create: (data: CreateLeadRequest) =>
    request<Lead>("/leads", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  events: (id: string) => request<LeadEvent[]>(`/leads/${id}/events`),
  updateStatus: (id: string, data: LeadStatusUpdateRequest) =>
    request<Lead>(`/leads/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};

export const agentsApi = {
  list: () => request<AgentSummary[]>("/agents"),
  get: (id: string) => request<AgentSummary>(`/agents/${id}`),
};

export const analyticsApi = {
  get: () => request<ManagerAnalytics>("/analytics"),
};

export const payoutsApi = {
  list: () => request<Payout[]>("/payouts"),
};

export const notificationsApi = {
  list: () => request<AppNotification[]>("/notifications"),
  markRead: (id: string) =>
    request<{ ok: boolean }>("/notifications", {
      method: "PATCH",
      body: JSON.stringify({ id }),
    }),
  markAllRead: () =>
    request<{ ok: boolean }>("/notifications", {
      method: "PATCH",
      body: JSON.stringify({ id: "all" }),
    }),
};

export const tickersApi = {
  list: () => request<Ticker[]>("/tickers"),
};

export const statsApi = {
  get: () => request<Stats>("/stats"),
};

export const conversationsApi = {
  list: () => request<Conversation[]>("/conversations"),
  listDetailed: () => request<ConversationDetail[]>("/conversations"),
  create: () => request<Conversation>("/conversations", { method: "POST" }),
  messages: (id: string) => request<ConversationMessage[]>(`/conversations/${id}`),
  send: (id: string, text: string) =>
    request<ConversationMessage>(`/conversations/${id}`, {
      method: "POST",
      body: JSON.stringify({ text }),
    }),
  generateDraft: (id: string) =>
    request<ConversationDraftResponse>(`/conversations/${id}/draft`, {
      method: "POST",
      body: JSON.stringify({}),
    }),
};

export const chatApi = {
  send: (messages: ChatMessage[]) =>
    requestRaw("/chat", {
      method: "POST",
      body: JSON.stringify({ messages, stream: false }),
      headers: {
        Accept: "text/event-stream",
      },
    }),
  sendSync: (messages: ChatMessage[]) =>
    request<{ content: string }>("/chat/sync", {
      method: "POST",
      body: JSON.stringify({ messages }),
    }),
  history: () => request<ChatMessage[]>("/chat/history"),
  saveMessage: (message: ChatMessage) =>
    request<{ success: boolean }>("/chat/history", {
      method: "POST",
      body: JSON.stringify(message),
    }),
  clearHistory: () =>
    request<{ success: boolean }>("/chat/history", {
      method: "DELETE",
    }),
};

export const feedbackApi = {
  send: (data: { type: string; message: string }) =>
    request<{ success: boolean }>("/feedback", {
      method: "POST",
      body: JSON.stringify(data),
    }),
};

export const learningApi = {
  list: () => request<LearningModule[]>("/learning"),
  get: (slug: string) => request<LearningModuleContent>(`/learning/${slug}`),
  progress: () => request<LearningProgress>("/learning/progress"),
  complete: (moduleId: string) =>
    request<{ success: boolean }>("/learning/progress", {
      method: "POST",
      body: JSON.stringify({ moduleId }),
    }),
};

export const marketingApi = {
  list: () => request<MarketingAsset[]>("/marketing/assets"),
};

export const referralApi = {
  get: () => request<ReferralData>("/referral"),
};

export const announcementsApi = {
  list: () => request<Announcement[]>("/announcements"),
  comments: (id: string) => request<AnnouncementComment[]>(`/announcements/${id}/comments`),
  addComment: (id: string, text: string) =>
    request<AnnouncementComment>(`/announcements/${id}/comments`, {
      method: "POST",
      body: JSON.stringify({ text }),
    }),
  reactions: (id: string) => request<AnnouncementReactions>(`/announcements/${id}/reactions`),
  toggleReaction: (id: string, emoji: string) =>
    request<{ action: string }>(`/announcements/${id}/reactions`, {
      method: "POST",
      body: JSON.stringify({ emoji }),
    }),
};

export const contractsApi = {
  get: () => request<AgentContract>("/contracts"),
};

export const vacanciesApi = {
  list: () => request<Vacancy[]>("/vacancies"),
  apply: (id: string, data: VacancyApplyRequest) =>
    request<{ success: boolean }>(`/vacancies/${id}/apply`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
};

export const pushApi = {
  registerToken: (token: string, platform: string) =>
    request<{ success: boolean }>("/push-token", {
      method: "POST",
      body: JSON.stringify({ token, platform }),
    }),
};

export const socialProofApi = {
  get: () => request<SocialProofData>("/social-proof"),
};

export const maxApi = {
  status: () => request<MaxStatus>("/max/status"),
  link: () =>
    request<MaxLinkResponse>("/max/link", { method: "POST" }),
  unlink: () =>
    request<{ success: boolean }>("/max/link", { method: "DELETE" }),
};

export const telegramApi = {
  status: () => request<TelegramStatus>("/telegram/status"),
  link: () =>
    request<TelegramLinkResponse>("/telegram/link", { method: "POST" }),
  unlink: () =>
    request<{ success: boolean }>("/telegram/link", { method: "DELETE" }),
};
