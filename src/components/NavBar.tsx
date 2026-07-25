"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { clearCurrentUser, getCurrentUser } from "@/lib/currentUser";
import type { User } from "@/lib/api";

let cachedUserJson: string | null | undefined;
let cachedUserSnapshot: User | null = null;

function readCurrentUserSnapshot(): User | null {
  if (typeof window === "undefined") {
    return null;
  }

  const user = getCurrentUser();
  const userJson = user ? JSON.stringify(user) : null;

  if (userJson === cachedUserJson) {
    return cachedUserSnapshot;
  }

  cachedUserJson = userJson;
  cachedUserSnapshot = user;

  return cachedUserSnapshot;
}

function subscribe(callback: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener("storage", callback);
  window.addEventListener("current-user-changed", callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("current-user-changed", callback);
  };
}

function getServerSnapshot(): User | null {
  return null;
}

export default function NavBar() {
  const router = useRouter();
  const user = useSyncExternalStore(
    subscribe,
    readCurrentUserSnapshot,
    getServerSnapshot
  );

  function logout() {
    clearCurrentUser();

    if (typeof window !== "undefined") {
      cachedUserJson = undefined;
      cachedUserSnapshot = null;
      window.dispatchEvent(new Event("current-user-changed"));
    }

    router.push("/");
  }

  return (
    <nav className="bg-slate-900 text-white px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-6">
        <span className="font-bold text-amber-400">JB Import Auto</span>
        <Link href="/dashboard" className="text-sm hover:text-amber-300">
          Dashboard
        </Link>
        <Link href="/train" className="text-sm hover:text-amber-300">
          Train
        </Link>
        <Link href="/history" className="text-sm hover:text-amber-300">
          History
        </Link>
        {(user?.role === "MANAGER" || user?.role === "ADMIN") && (
        <Link href="/admin/results" className="text-sm hover:text-amber-300">
        Admin Results
        </Link>
        )}
      </div>

      {user && (
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-300">{user.name}</span>
          <button
            onClick={logout}
            className="text-sm text-slate-400 hover:text-white"
          >
            Sign out
          </button>
        </div>
      )}
    </nav>
  );
}