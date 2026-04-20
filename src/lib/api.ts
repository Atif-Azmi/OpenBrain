import { useQuery, useMutation } from "@tanstack/react-query";

export type Engine = "gpt-4o" | "claude-3-5" | "gemini-2-0" | "perplexity";

export interface Chat {
  id: number;
  userId: string;
  title: string;
  engine: Engine;
  searchMode: boolean;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
}

export interface Message {
  id: number;
  chatId: number;
  role: "user" | "assistant";
  content: string;
  engine: Engine | null;
  createdAt: string;
}

export interface UserSettings {
  id: number;
  userId: string;
  preferredEngine: Engine;
  searchModeDefault: boolean;
  openrouterApiKey: string | null;
}

export interface ChatStats {
  totalChats: number;
  totalMessages: number;
  engineBreakdown: Record<string, number>;
  recentActivity: Chat[];
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
    ...options,
  });
  if (res.status === 204) return null as T;
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `API error ${res.status}`);
  }
  return res.json();
}

export const getListChatsQueryKey = () => ["/api/chats"];
export const getListMessagesQueryKey = (id: number) => [`/api/chats/${id}/messages`];
export const getGetUserSettingsQueryKey = () => ["/api/user/settings"];
export const getGetChatStatsQueryKey = () => ["/api/chats/stats"];

export function useListChats() {
  return useQuery<Chat[]>({
    queryKey: getListChatsQueryKey(),
    queryFn: () => apiFetch("/api/chats"),
  });
}

export function useGetChatStats() {
  return useQuery<ChatStats>({
    queryKey: getGetChatStatsQueryKey(),
    queryFn: () => apiFetch("/api/chats/stats"),
  });
}

export function useListMessages(chatId: number, opts?: { query?: { enabled?: boolean } }) {
  return useQuery<Message[]>({
    queryKey: getListMessagesQueryKey(chatId),
    queryFn: () => apiFetch(`/api/chats/${chatId}/messages`),
    enabled: opts?.query?.enabled ?? true,
  });
}

export function useCreateChat() {
  return useMutation<Chat, Error, { data: { engine: Engine; searchMode?: boolean; title?: string } }>({
    mutationFn: ({ data }) =>
      apiFetch("/api/chats", { method: "POST", body: JSON.stringify(data) }),
  });
}

export function useDeleteChat() {
  return useMutation<void, Error, { id: number }>({
    mutationFn: ({ id }) => apiFetch(`/api/chats/${id}`, { method: "DELETE" }),
  });
}

export function useSendMessage() {
  return useMutation<Message, Error, { id: number; data: { content: string; engine: Engine; searchMode?: boolean } }>({
    mutationFn: ({ id, data }) =>
      apiFetch(`/api/chats/${id}/messages`, { method: "POST", body: JSON.stringify(data) }),
  });
}

export function useGetUserSettings() {
  return useQuery<UserSettings>({
    queryKey: getGetUserSettingsQueryKey(),
    queryFn: () => apiFetch("/api/user/settings"),
  });
}

export function useUpdateUserSettings() {
  return useMutation<UserSettings, Error, { data: Partial<Pick<UserSettings, "preferredEngine" | "searchModeDefault">> }>({
    mutationFn: ({ data }) =>
      apiFetch("/api/user/settings", { method: "PUT", body: JSON.stringify(data) }),
  });
}
