import type { User } from "./api";

const KEY = "jb_current_user";

export function getCurrentUser(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function setCurrentUser(user: User): void {
  sessionStorage.setItem(KEY, JSON.stringify(user));
}

export function clearCurrentUser(): void {
  sessionStorage.removeItem(KEY);
}
