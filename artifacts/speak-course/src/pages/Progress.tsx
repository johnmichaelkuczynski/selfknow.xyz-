import { useGetSpeakingProgress, getGetSpeakingProgressQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress as ProgressBar } from "@/components/ui/progress";
import { format } from "date-fns";
import { Eye, Mic2, Activity } from "lucide-react";
import { kindLabel } from "@/lib/utils";

export default function Progress() {
  const { data: progress, isLoading, error } = useGetSpeakingProgress({
    query: {
      queryKey: getGetSpeakingProgressQueryKey()
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-[400px]" />
      </div>
    );
  }

  if (error || !progress) {
    return (
      <div className="p-8 text-center bg-destructive/10 text-destructive rounded-lg">
        Failed to load progress data.
      </div>
    );
  }

  const completionPercent = progress.totalAssignments > 0 
    ? Math.round((progress.completedAssignments / progress.totalAssignments) * 100) 
    : 0;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-4xl font-serif font-bold text-foreground">
          Your Journey
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">
          How much of yourself you've put on the record so far.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-t-4 border-primary">
          <CardContent className="p-6">
            <div className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
              <Eye className="w-4 h-4" /> Answers Read
            </div>
            <div className="text-3xl font-bold">
              {progress.answersAnalyzed}
            </div>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-secondary">
          <CardContent className="p-6">
            <div className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
              <Mic2 className="w-4 h-4" /> Reflections
            </div>
            <div className="text-3xl font-bold">
              {progress.totalAttempts}
            </div>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-muted-foreground">
          <CardContent className="p-6">
            <div className="text-sm font-medium text-muted-foreground mb-2">
              Sessions
            </div>
            <div className="text-3xl font-bold">
              {progress.completedAssignments} <span className="text-lg font-normal text-muted-foreground">/ {progress.totalAssignments}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-t-4 border-muted-foreground">
          <CardContent className="p-6">
            <div className="text-sm font-medium text-muted-foreground mb-2">
              Completion
            </div>
            <div className="text-3xl font-bold">
              {completionPercent}<span className="text-lg font-normal text-muted-foreground">%</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Units Explored</CardTitle>
            </CardHeader>
            <CardContent className="space-y-8">
              {progress.units.map(unit => {
                const percent = unit.total > 0 ? (unit.completed / unit.total) * 100 : 0;
                return (
                  <div key={unit.unitNumber} className="space-y-2">
                    <div className="flex justify-between items-end">
                      <div>
                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mr-2">Unit {unit.unitNumber}</span>
                        <span className="font-semibold">{unit.title}</span>
                      </div>
                      <div className="text-sm font-medium text-muted-foreground">
                        {unit.completed} / {unit.total}
                      </div>
                    </div>
                    <div className="relative pt-1">
                      <ProgressBar value={percent} className="h-2" />
                    </div>
                    <div className="text-xs text-muted-foreground text-right">
                      {unit.completed} of {unit.total} sessions complete
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Topics Examined</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-5">
                {progress.topics.map(topic => {
                  const attempted = topic.responses > 0;
                  const percent = attempted && topic.responses > 0
                    ? (topic.analyzedResponses / topic.responses) * 100
                    : 0;
                  return (
                    <div key={topic.topicId} className="space-y-1.5">
                      <div className="flex justify-between items-center gap-4">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mr-2">U{topic.unitNumber}</span>
                          <span className="font-medium text-sm">{topic.title}</span>
                        </div>
                        <div className="text-xs font-medium shrink-0 text-muted-foreground">
                          {attempted
                            ? `${topic.analyzedResponses} read`
                            : 'Not started'}
                        </div>
                      </div>
                      <ProgressBar value={percent} className={attempted ? 'h-1.5' : 'h-1.5 opacity-40'} />
                    </div>
                  );
                })}
                {progress.topics.length === 0 && (
                  <div className="text-sm text-muted-foreground text-center py-4">No topics yet</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" /> Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {progress.recent.map(item => (
                  <div key={item.id} className="flex gap-4 relative">
                    <div className="flex flex-col items-center">
                      <div className="w-2 h-2 rounded-full bg-primary mt-1.5" />
                      <div className="w-px h-full bg-border absolute top-4 bottom-[-1.5rem]" />
                    </div>
                    <div className="pb-2">
                      <div className="text-sm text-muted-foreground">{format(new Date(item.at), 'MMM d')}</div>
                      <div className="font-medium text-sm mt-0.5">{item.title}</div>
                      <div className="text-xs font-bold text-secondary mt-1">{kindLabel(item.kind)}</div>
                    </div>
                  </div>
                ))}
                {progress.recent.length === 0 && (
                  <div className="text-sm text-muted-foreground text-center py-4">No recent activity</div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
