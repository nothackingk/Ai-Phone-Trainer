"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearCurrentUser, getCurrentUser } from "@/lib/currentUser";

export default function NavBar() {
  const router = useRouter();
  const user = getCurrentUser();

  function logout() {
    clearCurrentUser();
    router.push("/");
  }

  return (
    <nav className="bg-slate-900 text-white px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-6">
        <span className="font-bold text-amber-400">JB Import Auto</span>
        <Link href="/dashboard" className="text-sm hover:text-amber-300">Dashboard</Link>
        <Link href="/train" className="text-sm hover:text-amber-300">Train</Link>
        <Link href="/history" className="text-sm hover:text-amber-300">History</Link>
      </div>
      {user && (
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-300">{user.name}</span>
          <button onClick={logout} className="text-sm text-slate-400 hover:text-white">
            Sign out
          </button>
        </div>
      )}
    </nav>
  );
}
