"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getUsers, type User } from "@/lib/api";
import { setCurrentUser } from "@/lib/currentUser";

export default function LoginPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getUsers()
      .then(setUsers)
      .catch(() => setError("Could not load users. Is the API running?"))
      .finally(() => setLoading(false));
  }, []);

  function login(user: User) {
    setCurrentUser(user);
    router.push("/dashboard");
  }

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold text-slate-900 mb-1">JB Import Auto</h1>
        <p className="text-sm text-slate-500 mb-6">AI Phone Trainer: select your profile to begin</p>

        {loading && <p className="text-sm text-slate-500">Loading...</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}

        <ul className="space-y-3">
          {users.map((u) => (
            <li key={u.id}>
              <button
                onClick={() => login(u)}
                className="w-full text-left bg-white rounded-lg shadow px-5 py-4 hover:ring-2 hover:ring-amber-400 transition"
              >
                <p className="font-semibold text-slate-800">{u.name}</p>
                <p className="text-xs text-slate-400 uppercase tracking-wide mt-0.5">{u.role}</p>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
