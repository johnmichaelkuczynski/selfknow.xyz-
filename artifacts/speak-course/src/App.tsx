import {
  Switch,
  Route,
  Router as WouterRouter,
} from "wouter";
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";

import { useState, useCallback } from "react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout/Layout";
import { useAuthUser } from "@/hooks/useAuthUser";
import { AuthContext } from "@/hooks/useAuth";
import SignIn from "@/pages/SignIn";
import Dashboard from "@/pages/Dashboard";
import Diagnostics from "@/pages/Diagnostics";
import UnitView from "@/pages/UnitView";
import LectureView from "@/pages/LectureView";
import AssignmentDetail from "@/pages/AssignmentDetail";
import AttemptsList from "@/pages/AttemptsList";
import AttemptRunner from "@/pages/AttemptRunner";
import Progress from "@/pages/Progress";
import Profile from "@/pages/Profile";
import NotFound from "@/pages/not-found";
import { X } from "lucide-react";

const queryClient = new QueryClient();
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

// ── Sign-in modal ─────────────────────────────────────────────────────────────
function SignInModal({ reason, onDismiss }: { reason: string; onDismiss: () => void }) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm mx-4 bg-background rounded-2xl shadow-2xl p-8 space-y-6 animate-in zoom-in-95 duration-200">
        <button
          onClick={onDismiss}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Dismiss"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-2 text-center">
          <h2 className="text-2xl font-serif font-bold text-foreground">Sign in to continue</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">{reason}</p>
        </div>

        <a
          href={`${base}/api/auth/google`}
          className="flex w-full items-center justify-center gap-3 rounded-lg border border-input bg-background px-4 py-3.5 text-base font-medium text-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <GoogleIcon />
          Continue with Google
        </a>

        <p className="text-xs text-center text-muted-foreground">
          Your responses are private and never shared.
        </p>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <path fill="#4285F4" d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
      <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
      <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
      <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
    </svg>
  );
}

// ── Main shell ────────────────────────────────────────────────────────────────
function AppShell() {
  const { data, isLoading } = useAuthUser();
  const [signInState, setSignInState] = useState<{ open: boolean; reason: string }>({
    open: false,
    reason: "Sign in with Google to use AI features and save your progress.",
  });

  const requestSignIn = useCallback((reason?: string) => {
    setSignInState({
      open: true,
      reason: reason ?? "Sign in with Google to use AI features and save your progress.",
    });
  }, []);

  const user = data?.authenticated ? data.user : null;
  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, requestSignIn }}>
      <Layout user={user ?? undefined}>
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/diagnostics" component={Diagnostics} />
          <Route path="/units/:unitNumber" component={UnitView} />
          <Route path="/lectures/:lectureId" component={LectureView} />
          <Route path="/assignments/:assignmentId" component={AssignmentDetail} />
          <Route path="/attempts" component={AttemptsList} />
          <Route path="/attempts/:attemptId" component={AttemptRunner} />
          <Route path="/profile" component={Profile} />
          <Route path="/progress" component={Progress} />
          <Route component={NotFound} />
        </Switch>
      </Layout>

      {signInState.open && (
        <SignInModal
          reason={signInState.reason}
          onDismiss={() => setSignInState((s) => ({ ...s, open: false }))}
        />
      )}
    </AuthContext.Provider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AppShell />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </WouterRouter>
  );
}

export default App;
