"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getUsers, type User } from "@/lib/api";
import { setCurrentUser } from "@/lib/currentUser";

interface BrandingSettings {
  shopName: string;
  logoUrl: string;
}

const BRANDING_DEFAULTS: BrandingSettings = {
  shopName: "JB Import Auto",
  logoUrl: "/jb-logo.png",
};

export default function LoginPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [branding, setBranding] = useState<BrandingSettings>(BRANDING_DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      getUsers(),
      fetch("/api/settings/branding").then((r) => r.json()),
    ])
      .then(([userData, brandingData]) => {
        setUsers(userData);
        setBranding({ ...BRANDING_DEFAULTS, ...brandingData });
      })
      .catch(() => setError("Could not load data. Is the API running?"))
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={branding.logoUrl}
            alt={branding.shopName}
            className="h-[72px] w-[72px] object-contain mb-4"
          />
          <h1 className="text-2xl font-bold text-[var(--jb-navy)]">{branding.shopName}</h1>
          <p className="text-sm text-slate-500 mt-1">AI Phone Trainer</p>
        </div>

        <p className="text-sm text-[var(--jb-charcoal)] font-medium mb-4">
          Select your profile to begin
        </p>

        {loading && <p className="text-sm text-slate-500">Loading...</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}

        <ul className="space-y-3">
          {users.map((u) => (
            <li key={u.id}>
              <button
                onClick={() => login(u)}
                className="w-full text-left bg-white rounded-lg shadow px-5 py-4 hover:ring-2 hover:ring-[var(--jb-blue)] transition border border-transparent"
              >
                <p className="font-semibold text-[var(--jb-charcoal)]">{u.name}</p>
                <p className="text-xs text-slate-400 uppercase tracking-wide mt-0.5">{u.role}</p>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
