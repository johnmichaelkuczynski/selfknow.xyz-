import { useQuery } from "@tanstack/react-query";

export type AuthUser = {
  id: number;
  username: string;
  email: string | null;
  displayName: string | null;
};

type AuthResponse =
  | { authenticated: true; user: AuthUser }
  | { authenticated: false; user: null };

const base = import.meta.env.BASE_URL.replace(/\/$/, "");

async function fetchAuthUser(): Promise<AuthResponse> {
  const res = await fetch(`${base}/api/auth/user`, { credentials: "include" });
  if (!res.ok) throw new Error("Failed to fetch auth state");
  return res.json();
}

export function useAuthUser() {
  return useQuery({
    queryKey: ["auth", "user"],
    queryFn: fetchAuthUser,
    staleTime: 60_000,
    retry: false,
  });
}
