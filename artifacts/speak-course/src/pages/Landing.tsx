import { Link } from "wouter";
import { Mic2, ArrowRight, Sparkles, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";

const UNITS = [
  {
    n: 1,
    title: "The Surface",
    blurb: "Begin where you already think you know yourself — and listen for the cracks.",
  },
  {
    n: 2,
    title: "The Patterns",
    blurb: "Trace the habits, defenses, and stories you return to without noticing.",
  },
  {
    n: 3,
    title: "The Tensions",
    blurb: "Sit with the contradictions you'd rather smooth over.",
  },
  {
    n: 4,
    title: "The Capstone",
    blurb: "Name the one conflict you are really trying to resolve.",
  },
];

export default function Landing() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      {/* Top bar */}
      <header className="border-b border-border/60">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 font-serif text-xl font-bold text-primary">
            <Mic2 className="w-6 h-6" />
            KnowThySelf
          </div>
          <div className="flex items-center gap-2">
            <Link href="/sign-in">
              <Button variant="ghost" className="font-medium">
                Sign in
              </Button>
            </Link>
            <Link href="/sign-up">
              <Button className="font-medium gap-1">
                Get started <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-secondary/40 bg-secondary/10 px-4 py-1.5 text-sm font-medium text-secondary-foreground mb-8">
          <Sparkles className="w-4 h-4" />
          The spoken-first self-inquiry studio
        </div>
        <h1 className="font-serif text-5xl md:text-6xl font-bold leading-tight max-w-4xl mx-auto">
          Answer honest questions out loud.
          <span className="text-primary"> Hear something true</span> about
          yourself.
        </h1>
        <p className="text-muted-foreground mt-6 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed">
          A four-unit course where you step up to the mic, speak your answer in
          your own voice, and get a candid reading of what the answer — and the
          way you give it — actually reveals. This is a mirror, not a flatterer.
        </p>
        <div className="mt-10 flex items-center justify-center gap-3">
          <Link href="/sign-up">
            <Button size="lg" className="font-medium gap-2 text-base">
              Begin with yourself <ArrowRight className="w-5 h-5" />
            </Button>
          </Link>
          <Link href="/sign-in">
            <Button size="lg" variant="outline" className="font-medium text-base">
              I already have an account
            </Button>
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-5xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              step: "Read",
              text: "A short lesson sets up the question and gives you something to sit with.",
            },
            {
              step: "Speak",
              text: "Step up to the mic and answer out loud, in your own voice — no tidy typing.",
            },
            {
              step: "Be read",
              text: "Your answer is transcribed and analyzed on content and delivery, then woven into a growing portrait.",
            },
          ].map((s, i) => (
            <div key={s.step} className="text-left">
              <div className="font-serif text-3xl font-bold text-primary/30">
                0{i + 1}
              </div>
              <h3 className="font-serif text-xl font-semibold mt-2">{s.step}</h3>
              <p className="text-muted-foreground mt-2 leading-relaxed">
                {s.text}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Units */}
      <section className="max-w-5xl mx-auto px-6 py-12">
        <h2 className="font-serif text-3xl font-bold text-center mb-10">
          A month of self-inquiry, in four units
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {UNITS.map((u) => (
            <div
              key={u.n}
              className="rounded-xl border border-card-border bg-card p-6"
            >
              <div className="text-sm font-medium text-primary mb-1">
                Unit {u.n}
              </div>
              <h3 className="font-serif text-xl font-bold">{u.title}</h3>
              <p className="text-muted-foreground mt-2 leading-relaxed">
                {u.blurb}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Closing quote */}
      <section className="max-w-3xl mx-auto px-6 py-16 text-center">
        <Quote className="w-8 h-8 text-secondary mx-auto mb-4" />
        <p className="font-serif text-2xl md:text-3xl font-medium leading-snug">
          Instead of writing about who you wish you were, say who you are — and
          let the analysis catch up to the truth.
        </p>
        <div className="mt-10">
          <Link href="/sign-up">
            <Button size="lg" className="font-medium gap-2 text-base">
              Start the course <ArrowRight className="w-5 h-5" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-border/60">
        <div className="max-w-6xl mx-auto px-6 py-6 text-sm text-muted-foreground flex items-center justify-between">
          <span>KnowThySelf — Voice-Powered Self-Knowledge</span>
          <span>Analysis, not grading.</span>
        </div>
      </footer>
    </div>
  );
}
