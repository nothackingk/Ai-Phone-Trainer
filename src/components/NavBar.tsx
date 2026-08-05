"use client";

import Link from "next/link";
import Image from "next/image";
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
    <nav className="bg-[#002f6b] text-white px-6 py-3 flex items-center justify-between shadow-md">
      <div className="flex items-center gap-6">
        <Link href="/dashboard" className="flex items-center gap-3">
          <Image
            src="/jb-logo.png"
            alt="JB Import Auto"
            width={36}
            height={36}
            className="object-contain"
          />
          <span className="font-bold text-white text-sm tracking-wide hidden sm:inline">
            JB Import Auto
          </span>
        </Link>
        <Link href="/dashboard" className="text-sm hover:text-[#5c7bb1] transition-colors">
          Dashboard
        </Link>
        <Link href="/train" className="text-sm hover:text-[#5c7bb1] transition-colors">
          Train
        </Link>
        <Link href="/history" className="text-sm hover:text-[#5c7bb1] transition-colors">
          History
        </Link>
        {(user?.role === "MANAGER" || user?.role === "ADMIN") && (
            <>
              <Link
                  href="/admin/results"
                  className="text-sm hover:text-[#5c7bb1] transition-colors"
              >
                Admin Results
              </Link>

              <Link
                  href="/admin/roster"
                  className="text-sm hover:text-[#5c7bb1] transition-colors"
              >
                Roster
              </Link>

              <Link
                  href="/admin/personas"
                  className="text-sm hover:text-[#5c7bb1] transition-colors"
              >
                Personas &amp; Scenarios
              </Link>
            </>
        )}
      </div>

      {user && (
        <div className="flex items-center gap-4">
          <span className="text-sm text-blue-200">{user.name}</span>
          <button
            onClick={logout}
            className="text-sm text-blue-300 hover:text-white transition-colors"
          >
            Sign out
          </button>
        </div>
      )}
    </nav>
  );
}
