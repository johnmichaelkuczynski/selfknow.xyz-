import { useGetSpeakingProfile, getGetSpeakingProfileQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { UserCircle, Flame, Layers, Mic2 } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

export default function Profile() {
  const { data: profile, isLoading, error } = useGetSpeakingProfile({
    query: {
      queryKey: getGetSpeakingProfileQueryKey(),
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-8 max-w-4xl mx-auto">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-40 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="p-8 text-center bg-destructive/10 text-destructive rounded-lg">
        Failed to load your portrait.
      </div>
    );
  }

  const hasEvidence = profile.evidenceCount > 0;

  return (
    <div className="space-y-10 max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <UserCircle className="w-9 h-9 text-primary" />
          <h1 className="text-4xl font-serif font-bold text-foreground">Your Portrait</h1>
        </div>
        <p className="text-muted-foreground text-lg max-w-2xl leading-relaxed">
          A cumulative reading of who you are, assembled across every answer you've spoken. It is
          candid by design — not flattery. The more you speak, the sharper it gets.
        </p>
        {profile.updatedAt && (
          <p className="text-xs text-muted-foreground mt-3">
            Drawn from {profile.evidenceCount} analyzed answer{profile.evidenceCount === 1 ? "" : "s"} ·
            last updated {format(new Date(profile.updatedAt), "MMM d, yyyy")}
          </p>
        )}
      </div>

      {!hasEvidence ? (
        <Card className="bg-muted/40 border-dashed">
          <CardContent className="p-12 text-center text-muted-foreground flex flex-col items-center">
            <Mic2 className="w-12 h-12 mb-4 opacity-50" />
            <h3 className="text-lg font-semibold text-foreground mb-2">Your portrait is blank</h3>
            <p className="max-w-md mb-6">
              Nothing has been spoken yet. Each answer you record adds a brushstroke. Begin the
              course and your self-portrait will start to take shape.
            </p>
            <Link href="/">
              <span className="text-primary font-medium cursor-pointer hover:underline">
                Start the course →
              </span>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {profile.primaryConflict && (
            <Card className="border-2 border-primary/40 bg-primary/5 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Flame className="w-5 h-5" /> Your Primary Conflict
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg leading-relaxed">
                  <MarkdownRenderer content={profile.primaryConflict} />
                </div>
              </CardContent>
            </Card>
          )}

          {profile.synthesis && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-secondary" /> The Synthesis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-base leading-relaxed">
                  <MarkdownRenderer content={profile.synthesis} />
                </div>
              </CardContent>
            </Card>
          )}

          {profile.dimensions.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-2xl font-serif font-semibold">Dimensions of You</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {profile.dimensions.map((dim) => (
                  <Card key={dim.key} className="border-l-4 border-l-primary/60">
                    <CardContent className="p-5">
                      <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                        {dim.label}
                      </div>
                      <div className="text-sm leading-relaxed text-foreground">{dim.reading}</div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
