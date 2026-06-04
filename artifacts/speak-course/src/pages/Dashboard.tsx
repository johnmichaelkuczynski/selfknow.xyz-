import { useGetSpeakingOverview } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { ArrowRight, BookOpen, Mic2, UserCircle, CheckCircle2, CircleDot, Circle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { data: overview, isLoading, error } = useGetSpeakingOverview();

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
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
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

      <div className="space-y-6">
        <h2 className="text-2xl font-serif font-semibold">The Four Units</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {overview.units.map((unit) => {
            // A unit's extent of completion is driven purely by how many of its
            // sessions (assignments) have been submitted vs. the total.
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
    </div>
  );
}
