"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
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
        {/* Logo + Header */}
        <div className="flex flex-col items-center mb-8">
          <Image
            src="/jb-logo.png"
            alt="JB Import Auto"
            width={72}
            height={72}
            className="object-contain mb-4"
          />
          <h1 className="text-2xl font-bold text-[#002f6b]">JB Import Auto</h1>
          <p className="text-sm text-slate-500 mt-1">AI Phone Trainer</p>
        </div>

        <p className="text-sm text-[#3b3a39] font-medium mb-4">
          Select your profile to begin
        </p>

        {loading && <p className="text-sm text-slate-500">Loading...</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}

        <ul className="space-y-3">
          {users.map((u) => (
            <li key={u.id}>
              <button
                onClick={() => login(u)}
                className="w-full text-left bg-white rounded-lg shadow px-5 py-4 hover:ring-2 hover:ring-[#5c7bb1] transition border border-transparent"
              >
                <p className="font-semibold text-[#3b3a39]">{u.name}</p>
                <p className="text-xs text-slate-400 uppercase tracking-wide mt-0.5">{u.role}</p>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
