import { createContext, useContext } from "react";
import type { AuthUser } from "@/hooks/useAuthUser";

export type AuthContextValue = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  requestSignIn: (reason?: string) => void;
};

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  isAuthenticated: false,
  requestSignIn: () => {},
});

export const useAuth = () => useContext(AuthContext);
