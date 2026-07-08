import { Mic2 } from "lucide-react";

const base = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function SignIn() {
  const error = new URLSearchParams(window.location.search).get("error");

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-8 text-center">
        <div className="flex flex-col items-center gap-3">
          <div className="flex items-center gap-2 font-serif text-3xl font-bold text-primary">
            <Mic2 className="w-9 h-9" />
            KnowThySelf
          </div>
          <p className="text-muted-foreground font-medium tracking-wide">
            Voice-Powered Self-Knowledge
          </p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-8 shadow-lg space-y-6">
          <div className="space-y-2">
            <h1 className="font-serif text-2xl font-bold text-foreground">
              Begin with yourself
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Read each short lesson, then speak your honest answer out loud.
              Every response is read back to you — candidly — and woven into a
              cumulative portrait of who you are.
            </p>
          </div>

          {error === "auth_failed" && (
            <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive">
              Sign-in failed. Please try again.
            </div>
          )}

          <a
            href={`${base}/auth/google`}
            className="flex w-full items-center justify-center gap-3 rounded-lg border border-input bg-background px-4 py-3 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <GoogleIcon />
            Continue with Google
          </a>
        </div>

        <p className="text-xs text-muted-foreground">
          Your responses are private and never shared.
        </p>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <path
        fill="#4285F4"
        d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
      />
    </svg>
  );
}
