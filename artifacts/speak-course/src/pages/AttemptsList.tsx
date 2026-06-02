import { useListSpeakingAttempts, getListSpeakingAttemptsQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { ArrowRight, Mic2 } from "lucide-react";
import { kindLabel } from "@/lib/utils";

export default function AttemptsList() {
  const { data: attempts, isLoading, error } = useListSpeakingAttempts({
    query: {
      queryKey: getListSpeakingAttemptsQueryKey()
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48 mb-8" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (error || !attempts) {
    return (
      <div className="p-8 text-center bg-destructive/10 text-destructive rounded-lg">
        Failed to load recordings.
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-4xl font-serif font-bold text-foreground">
          Your Reflections
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Revisit what you said — and what it revealed.
        </p>
      </div>

      {attempts.length === 0 ? (
        <Card className="bg-muted/50 border-dashed">
          <CardContent className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center">
            <Mic2 className="w-12 h-12 mb-4 opacity-50" />
            <h3 className="text-lg font-semibold text-foreground mb-2">Nothing here yet</h3>
            <p className="max-w-sm">You haven't completed any sessions. Head to the dashboard to speak your first reflection.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {attempts.map((attempt) => (
            <Link key={attempt.id} href={`/attempts/${attempt.id}`}>
              <Card className="hover:shadow-md transition-all cursor-pointer group hover:border-primary/50 overflow-hidden">
                <div className="flex flex-col md:flex-row">
                  <div className="bg-muted/30 p-4 md:w-44 border-r md:border-b-0 border-b flex flex-row md:flex-col items-center justify-center gap-2">
                    <Mic2 className="w-6 h-6 text-primary/70" />
                    <Badge variant="secondary" className="uppercase tracking-wider font-bold">
                      {kindLabel(attempt.kind)}
                    </Badge>
                  </div>
                  <CardContent className="p-6 flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Unit {attempt.unitNumber}</span>
                        <span className="text-muted-foreground text-xs">•</span>
                        <span className="text-xs text-muted-foreground">{format(new Date(attempt.startedAt), 'MMM d, yyyy')}</span>
                      </div>
                      <h3 className="font-bold text-lg group-hover:text-primary transition-colors">{attempt.assignmentTitle}</h3>
                    </div>
                    <div className="shrink-0 flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto">
                      <Badge variant={attempt.status === 'submitted' ? 'default' : 'secondary'}>
                        {attempt.status === 'submitted' ? 'Analyzed' : attempt.status.replace('_', ' ')}
                      </Badge>
                      <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                    </div>
                  </CardContent>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
