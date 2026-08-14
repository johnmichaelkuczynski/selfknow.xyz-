import { useGetSpeakingOverview } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { ArrowRight, BookOpen, Mic2, UserCircle, CheckCircle2, CircleDot, Circle, Download, Eye } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";

const ADMIN_EMAIL = "johnmichaelkuczynski@gmail.com";

const COURSE_TOPICS = [
  {
    unit: "UNIT 1",
    subtitle: "The self you present",
    topics: [
      "The opening self-portrait",
      "What you spend your days doing",
      "What you'd do with a free year",
      "The work that doesn't feel like work",
      "What you're chasing",
      "How you describe your own value",
      "The story of how you got here",
    ],
  },
  {
    unit: "UNIT 2",
    subtitle: "How you see the world",
    topics: [
      "How you see the world",
      "Your place in it — center or edge",
      "Friendly, hostile, or indifferent?",
      "What you think is wrong with others",
      "What you think is wrong with you",
      "Control: how much you think you have",
      "Luck, fate, and credit for your wins",
    ],
  },
  {
    unit: "UNIT 3",
    subtitle: "How you relate to others",
    topics: [
      "How you relate to people you need",
      "How you relate to people who need you",
      "What you want others to see",
      "What you hope they never notice",
      "Conflict: how you fight",
      "Who you measure yourself against",
      "What you give and what you withhold",
    ],
  },
  {
    unit: "UNIT 4",
    subtitle: "Confidence, conflict, and what makes you you",
    topics: [
      "Where your confidence is real",
      "Where it's a performance",
      "Your deepest insecurity, named plainly",
      "What you're genuinely best at",
      "How you're unlike anyone else",
      "How you're utterly typical",
      "Your primary conflict",
      "Capstone: the full profile",
    ],
  },
];

const base = import.meta.env.BASE_URL.replace(/\/$/, "");

function AdminVisitorWidget() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "visits"],
    queryFn: async () => {
      const res = await fetch(`${base}/api/admin/visits`, { credentials: "include" });
      if (!res.ok) throw new Error("Not authorized");
      return res.json() as Promise<{
        stats: { allTime: number; last24Hours: number; lastMonth: number };
      }>;
    },
    retry: false,
  });

  if (isLoading) return null;
  if (!data) return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 bg-card border border-border rounded-xl shadow-lg px-5 py-4 space-y-1 text-sm animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="flex items-center gap-2 font-semibold text-foreground mb-2">
        <Eye className="w-4 h-4 text-primary" /> Visitor Analytics
      </div>
      <div className="text-muted-foreground">
        <span className="font-bold text-foreground text-lg">{data.stats.allTime}</span> all-time logins
      </div>
      <div className="text-muted-foreground">
        <span className="font-bold text-foreground">{data.stats.last24Hours}</span> in last 24 h
      </div>
      <div className="text-muted-foreground">
        <span className="font-bold text-foreground">{data.stats.lastMonth}</span> in last 30 days
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data: overview, isLoading, error } = useGetSpeakingOverview();
  const { user } = useAuth();
  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="p-8 text-center bg-destructive/10 text-destructive rounded-lg">
        Failed to load the course. Please try again.
      </div>
    );
  }

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-4xl font-serif font-bold text-foreground">
          Begin with yourself
        </h1>
        <p className="text-muted-foreground mt-2 text-lg max-w-2xl leading-relaxed">
          {overview.title}. Read each short lesson, then speak your honest answer out loud. Every
          response is read back to you — candidly — and woven into a cumulative portrait of who you are.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-secondary border-t-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Sessions Completed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {overview.totals.assignmentsCompleted} <span className="text-muted-foreground text-lg font-normal">/ {overview.totals.assignmentsTotal}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-primary border-t-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Reflections Recorded
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{overview.totals.attemptsCount}</div>
          </CardContent>
        </Card>

        <Link href="/profile">
          <Card className="border-muted-foreground border-t-4 hover:shadow-md transition-shadow cursor-pointer group h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <UserCircle className="w-4 h-4" /> Your Portrait
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-base font-medium flex items-center justify-between group-hover:text-primary transition-colors">
                <span>See who you're becoming</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Topics Covered */}
      <div className="rounded-2xl border border-border bg-card p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-serif font-bold text-foreground">Topics Covered in This Course</h2>
            <p className="text-muted-foreground text-sm mt-1">
              Four units, 29 topics — from self-presentation to your central conflict.
            </p>
          </div>
          <a
            href={`${base}/api/course/download`}
            download="knowthyself-course.txt"
            className="flex items-center gap-2 shrink-0 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
          >
            <Download className="w-4 h-4" />
            Download Course (TXT)
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {COURSE_TOPICS.map((unit) => (
            <div key={unit.unit} className="space-y-3">
              <div>
                <div className="text-xs font-bold tracking-widest text-primary uppercase">{unit.unit}</div>
                <div className="text-sm font-semibold text-foreground mt-0.5">{unit.subtitle}</div>
              </div>
              <ul className="space-y-1.5">
                {unit.topics.map((topic) => (
                  <li key={topic} className="text-sm text-muted-foreground leading-snug">
                    {topic}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="text-xs text-muted-foreground border-t border-border pt-4">
          The download includes the short version of every lecture plus practice homework and exam questions.
        </p>
      </div>

      {/* The Four Units */}
      <div className="space-y-6">
        <h2 className="text-2xl font-serif font-semibold">The Four Units</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {overview.units.map((unit) => {
            const totalSessions = unit.assignments.length;
            const doneSessions = unit.assignments.filter((a) => a.status === "submitted").length;
            const hasInProgress = unit.assignments.some((a) => a.status === "in_progress");
            const pct = totalSessions > 0 ? Math.round((doneSessions / totalSessions) * 100) : 0;
            const isComplete = totalSessions > 0 && doneSessions === totalSessions;
            const isStarted = doneSessions > 0 || hasInProgress;

            return (
              <Card
                key={unit.unitNumber}
                className={`hover:shadow-md transition-shadow group ${isComplete ? "border-secondary border-l-4" : isStarted ? "border-primary/40 border-l-4" : ""}`}
              >
                <CardContent className="p-6">
                  <div className="flex justify-between items-start gap-3 mb-4">
                    <div>
                      <div className="text-sm font-medium text-primary mb-1">
                        Unit {unit.unitNumber}
                      </div>
                      <h3 className="text-xl font-bold">{unit.title}</h3>
                    </div>
                    {isComplete ? (
                      <Badge className="bg-secondary/15 text-secondary-foreground border border-secondary/30 shrink-0 gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                      </Badge>
                    ) : isStarted ? (
                      <Badge variant="outline" className="text-primary border-primary/40 bg-primary/5 shrink-0 gap-1">
                        <CircleDot className="w-3.5 h-3.5" /> In progress
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground shrink-0 gap-1">
                        <Circle className="w-3.5 h-3.5" /> Not started
                      </Badge>
                    )}
                  </div>

                  {unit.summary && (
                    <p className="text-muted-foreground text-sm mb-6 line-clamp-2">
                      {unit.summary}
                    </p>
                  )}

                  <div className="mb-6 space-y-2">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className={isComplete ? "text-secondary-foreground" : "text-muted-foreground"}>
                        {doneSessions} / {totalSessions} session{totalSessions === 1 ? "" : "s"} complete
                      </span>
                      <span className="text-muted-foreground">{pct}%</span>
                    </div>
                    <Progress
                      value={pct}
                      className={isComplete ? "[&>div]:bg-secondary" : ""}
                    />
                  </div>

                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <BookOpen className="w-4 h-4" />
                      {unit.lectures.length} Lessons
                    </div>
                    <div className="flex items-center gap-1">
                      <Mic2 className="w-4 h-4" />
                      {unit.assignments.length} Sessions
                    </div>
                  </div>

                  <Link href={`/units/${unit.unitNumber}`}>
                    <div className="mt-6 flex items-center justify-between text-sm font-medium text-secondary-foreground cursor-pointer group-hover:text-primary transition-colors">
                      <span>{isComplete ? "Review Unit" : isStarted ? "Continue Unit" : "Enter Unit"}</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {isAdmin && <AdminVisitorWidget />}
    </div>
  );
}
