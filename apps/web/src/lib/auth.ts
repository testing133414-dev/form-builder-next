"use client";

import { useEffect, useMemo, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

type ApiUser = {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
};

type AuthUser = {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  profileImage: string;
  profileImageUrl: string;
};

const PLAYWRIGHT_DEMO_USER: AuthUser = {
  id: "demo-user",
  name: "Demo Creator",
  firstName: "Demo",
  lastName: "Creator",
  email: "demo@formcraft.app",
  profileImage: "",
  profileImageUrl: "",
};

function normalizeUser(user: ApiUser | null): AuthUser | null {
  if (!user) return null;
  const firstName = user.firstName || "Creator";
  const lastName = user.lastName || "";
  return {
    id: user.id,
    name: `${firstName} ${lastName}`.trim(),
    firstName,
    lastName,
    email: user.email || "",
    profileImage: user.profileImageUrl || "",
    profileImageUrl: user.profileImageUrl || "",
  };
}

export function useAuth() {
  const isPlaywrightDemo = process.env.NEXT_PUBLIC_PLAYWRIGHT?.trim() === "1";
  const [user, setUser] = useState<AuthUser | null>(isPlaywrightDemo ? PLAYWRIGHT_DEMO_USER : null);
  const [isLoading, setIsLoading] = useState(!isPlaywrightDemo);

  useEffect(() => {
    if (isPlaywrightDemo) {
      return;
    }

    const controller = new AbortController();
    fetch(`${API_URL}/auth/user`, {
      cache: "no-store",
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data: { user: ApiUser | null }) => setUser(normalizeUser(data.user)))
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false));

    return () => controller.abort();
  }, [isPlaywrightDemo]);

  return useMemo(
    () => ({
      user,
      login: () => {
        const returnTo = encodeURIComponent(`${window.location.origin}/dashboard`);
        const endpoint = process.env.NEXT_PUBLIC_AUTH_MODE === "oidc" ? "/login" : "/auth/demo";
        window.location.assign(`${API_URL}${endpoint}?returnTo=${returnTo}`);
      },
      logout: () => {
        const returnTo = encodeURIComponent(window.location.origin);
        window.location.assign(`${API_URL}/logout?returnTo=${returnTo}`);
      },
      isAuthenticated: user != null,
      isLoading,
    }),
    [isLoading, user],
  );
}
