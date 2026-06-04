import { useEffect, useState } from "react";
import { 
  useGetSpeakingAttempt, 
  getGetSpeakingAttemptQueryKey, 
  useSubmitSpeakingResponse, 
  useFinalizeSpeakingAttempt 
} from "@workspace/api-client-react";
import { useRoute, useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AudioRecorder } from "@/components/AudioRecorder";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, CheckCircle2, AlertTriangle, ArrowRight, Mic2, Eye } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { kindLabel } from "@/lib/utils";

// Build a playback URL for a stored recording. Recordings created by this app
// live in the database and are referenced by a `db:<token>` path; anything else
// is a legacy object-storage entity.
function recordingSrc(objectPath: string): string {
  const base = import.meta.env.BASE_URL;
  if (objectPath.startsWith("db:")) {
    return `${base}api/speaking/recordings/${objectPath.slice(3)}`;
  }
  return `${base}api/storage${objectPath}`;
}

export default function AttemptRunner() {
  const [, params] = useRoute("/attempts/:attemptId");
  const attemptId = params?.attemptId ? parseInt(params.attemptId, 10) : 0;
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [activePromptId, setActivePromptId] = useState<number | null>(null);
  const [writtenAnswer, setWrittenAnswer] = useState("");
  const [recordedBlob, setRecordedBlob] = useState<{blob: Blob, durationMs: number, mediaKind: "audio" | "video"} | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  
  const { data: attempt, isLoading, error, refetch } = useGetSpeakingAttempt(attemptId, {
    query: {
      enabled: !!attemptId,
      queryKey: getGetSpeakingAttemptQueryKey(attemptId)
    }
  });

  const submitResponse = useSubmitSpeakingResponse();
  const finalizeAttempt = useFinalizeSpeakingAttempt();

  // When nothing is being answered, fall back to the first unanswered prompt in
  // order. Runs as an effect (never during render) so it can't fight with the
  // explicit navigation in the submit handlers.
  useEffect(() => {
    if (!attempt || attempt.status === "submitted" || activePromptId) return;
    const next = (attempt.prompts || []).find(
      p => !attempt.responses.some(r => r.promptId === p.id),
    );
    if (next) setActivePromptId(next.id);
  }, [attempt, activePromptId]);

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-10 w-1/3 mb-8" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error || !attempt) {
    return (
      <div className="p-8 text-center bg-destructive/10 text-destructive rounded-lg max-w-4xl mx-auto">
        Failed to load attempt.
      </div>
    );
  }

  const isFinalized = attempt.status === 'submitted';
  const prompts = attempt.prompts || [];

  const activePrompt = prompts.find(p => p.id === activePromptId);
  const isAllAnswered = prompts.length > 0 && prompts.every(p => attempt.responses.some(r => r.promptId === p.id));

  const handleRecordingComplete = (blob: Blob, durationMs: number, mediaKind: "audio" | "video") => {
    setRecordedBlob({ blob, durationMs, mediaKind });
  };

  const handleSubmitSpoken = async () => {
    if (!activePrompt || !recordedBlob) return;

    const fallbackType = recordedBlob.mediaKind === "video" ? "video/webm" : "audio/webm";
    const contentType = recordedBlob.blob.type || fallbackType;

    setIsUploading(true);
    try {
      // 1. Upload the raw audio bytes straight to our own API, which stores
      // them in the database (no external object storage involved).
      const res = await fetch(`${import.meta.env.BASE_URL}api/speaking/recordings`, {
        method: "POST",
        body: recordedBlob.blob,
        headers: { "Content-Type": contentType }
      });

      if (!res.ok) {
        let detail = `HTTP ${res.status}`;
        try {
          const body = await res.json();
          if (body?.error) detail = body.error;
        } catch {
          /* ignore non-JSON error bodies */
        }
        throw new Error(`Failed to save recording: ${detail}`);
      }

      const { recordingObjectPath } = (await res.json()) as {
        recordingObjectPath: string;
      };

      // 2. Submit response
      await submitResponse.mutateAsync({
        attemptId,
        data: {
          promptId: activePrompt.id,
          mode: "spoken",
          recordingObjectPath,
          mediaKind: recordedBlob.mediaKind,
          durationMs: recordedBlob.durationMs
        }
      });
      
      toast({
        title: "Response submitted",
        description: "Your recording is being transcribed and read.",
      });
      
      setRecordedBlob(null);

      // Advance using FRESH server data (await the refetch) and pick the first
      // still-unanswered prompt in order — never stale closure state.
      const { data: fresh } = await refetch();
      const answered = fresh?.responses ?? [];
      const next = (fresh?.prompts ?? prompts).find(
        p => !answered.some(r => r.promptId === p.id),
      );
      setActivePromptId(next ? next.id : null);

    } catch (err: any) {
      toast({
        title: "Submission failed",
        description: err.message || "Failed to submit recording. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmitWritten = async () => {
    if (!activePrompt || !writtenAnswer.trim()) return;
    
    try {
      await submitResponse.mutateAsync({
        attemptId,
        data: {
          promptId: activePrompt.id,
          mode: "written",
          textAnswer: writtenAnswer
        }
      });
      
      toast({
        title: "Response submitted",
        description: "Your written answer has been saved.",
      });
      
      setWrittenAnswer("");

      // Advance using FRESH server data (await the refetch) and pick the first
      // still-unanswered prompt in order — never stale closure state.
      const { data: fresh } = await refetch();
      const answered = fresh?.responses ?? [];
      const next = (fresh?.prompts ?? prompts).find(
        p => !answered.some(r => r.promptId === p.id),
      );
      setActivePromptId(next ? next.id : null);

    } catch (err: any) {
      toast({
        title: "Submission failed",
        description: err.message || "Failed to submit written answer.",
        variant: "destructive"
      });
    }
  };

  const handleFinalize = async () => {
    try {
      await finalizeAttempt.mutateAsync({ attemptId });
      toast({
        title: "Session Complete",
        description: "Your portrait has been updated with this session.",
      });
      refetch();
    } catch (err: any) {
      toast({
        title: "Finalization failed",
        description: err.message || "Failed to complete assignment.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-sm font-medium text-muted-foreground mb-1 uppercase tracking-wider">
            Unit {attempt.unitNumber} • {kindLabel(attempt.kind)}
          </div>
          <h1 className="text-3xl font-serif font-bold text-foreground">
            {attempt.assignmentTitle}
          </h1>
        </div>
        {isFinalized && (
          <div className="bg-secondary/10 text-secondary-foreground px-6 py-3 rounded-xl border border-secondary/20 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-secondary" />
            <span className="text-sm font-bold uppercase tracking-wider">Session Complete</span>
          </div>
        )}
      </div>

      {!isFinalized && !activePrompt && isAllAnswered && (
        <Card className="border-secondary border-2 bg-secondary/5">
          <CardContent className="p-8 text-center flex flex-col items-center">
            <CheckCircle2 className="w-16 h-16 text-secondary mb-4" />
            <h2 className="text-2xl font-serif font-bold mb-2">Every prompt answered</h2>
            <p className="text-muted-foreground mb-6">You've spoken to every prompt in this session. Finalize to fold these readings into your cumulative portrait.</p>
            <Button 
              size="lg" 
              onClick={handleFinalize}
              disabled={finalizeAttempt.isPending}
              className="px-8"
            >
              {finalizeAttempt.isPending ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <CheckCircle2 className="w-5 h-5 mr-2" />}
              Complete Session
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Active Prompt View */}
      {!isFinalized && activePrompt && (
        <div className="space-y-6">
          <Card className="border-primary/20 shadow-md">
            <CardContent className="p-8">
              <div className="flex justify-between items-start mb-6">
                <Badge variant="outline" className="text-primary border-primary bg-primary/5 uppercase tracking-wider font-bold">
                  Prompt {prompts.findIndex(p => p.id === activePrompt.id) + 1} of {prompts.length}
                </Badge>
                {activePrompt.targetSeconds && (
                  <Badge variant="secondary">Target: {activePrompt.targetSeconds}s</Badge>
                )}
              </div>
              
              <div className="text-2xl font-serif font-medium leading-relaxed text-foreground">
                {activePrompt.prompt}
              </div>
              
              {activePrompt.guidance && (
                <div className="mt-6 p-4 bg-muted/50 rounded-lg text-sm text-muted-foreground border">
                  <strong>Guidance:</strong> {activePrompt.guidance}
                </div>
              )}
            </CardContent>
          </Card>

          {activePrompt.mode === "spoken" ? (
            <div className="space-y-4">
              <AudioRecorder 
                onRecordingComplete={handleRecordingComplete} 
                disabled={isUploading || submitResponse.isPending}
              />
              <div className="flex justify-end">
                <Button 
                  size="lg"
                  onClick={handleSubmitSpoken}
                  disabled={!recordedBlob || isUploading || submitResponse.isPending}
                  className="w-full sm:w-auto"
                >
                  {isUploading || submitResponse.isPending ? (
                    <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Processing...</>
                  ) : (
                    <><Mic2 className="w-5 h-5 mr-2" /> Submit Recording</>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <Textarea 
                value={writtenAnswer}
                onChange={e => setWrittenAnswer(e.target.value)}
                placeholder="Type your answer here..."
                className="min-h-[200px] text-lg p-6 border-muted-foreground/30 focus-visible:ring-primary"
                disabled={submitResponse.isPending}
              />
              <div className="flex justify-end">
                <Button 
                  size="lg"
                  onClick={handleSubmitWritten}
                  disabled={!writtenAnswer.trim() || submitResponse.isPending}
                  className="w-full sm:w-auto"
                >
                  {submitResponse.isPending ? (
                    <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Saving...</>
                  ) : (
                    <>Submit Answer <ArrowRight className="w-5 h-5 ml-2" /></>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Answered Prompts History */}
      <div className="space-y-6 mt-12">
        <h3 className="text-xl font-serif font-bold border-b pb-2">What you said — and what it reveals</h3>
        
        {prompts.map((prompt, idx) => {
          const response = attempt.responses.find(r => r.promptId === prompt.id);
          
          if (!response) {
            if (isFinalized) return null; // shouldn't happen, but just in case
            return (
              <Card key={prompt.id} className="opacity-50">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="font-medium text-muted-foreground">Prompt {idx + 1}: Unanswered</div>
                  {activePromptId !== prompt.id && (
                    <Button variant="ghost" size="sm" onClick={() => setActivePromptId(prompt.id)}>Answer Now</Button>
                  )}
                </CardContent>
              </Card>
            );
          }

          const isPending = response.status === 'pending';
          const isFailed = response.status === 'failed';
          const isAnalyzed = response.status === 'analyzed';

          return (
            <Card key={prompt.id} className={`overflow-hidden border-l-4 ${isAnalyzed ? 'border-l-primary' : 'border-l-muted-foreground'}`}>
              <CardContent className="p-6 space-y-6">
                <div className="flex-1">
                  <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Prompt {idx + 1}</div>
                  <div className="font-medium">{prompt.prompt}</div>
                </div>

                <div className="bg-muted/30 rounded-lg p-4 border">
                  {response.mode === 'spoken' && response.recordingObjectPath && (
                    <div className="mb-4">
                      {response.mediaKind === 'video' ? (
                        <video
                          controls
                          playsInline
                          src={recordingSrc(response.recordingObjectPath)}
                          className="w-full max-w-md rounded-lg bg-black aspect-video"
                        />
                      ) : (
                        <audio controls src={recordingSrc(response.recordingObjectPath)} className="w-full h-10" />
                      )}
                    </div>
                  )}
                  
                  {isPending ? (
                    <div className="flex items-center justify-center p-6 text-muted-foreground gap-3">
                      <Loader2 className="w-6 h-6 animate-spin" />
                      <span>Transcribing and reading your answer...</span>
                    </div>
                  ) : isFailed ? (
                    <div className="flex items-center justify-center p-6 text-destructive gap-3">
                      <AlertTriangle className="w-6 h-6" />
                      <span>{response.errorMessage || "Analysis failed. Please try again."}</span>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {response.transcript && (
                        <div>
                          <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">What you said</div>
                          <div className="text-sm leading-relaxed italic">"{response.transcript}"</div>
                        </div>
                      )}
                      
                      {response.textAnswer && (
                        <div>
                          <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">What you wrote</div>
                          <div className="text-sm leading-relaxed italic">"{response.textAnswer}"</div>
                        </div>
                      )}
                      
                      {(response.headline || response.interpretation || (response.observations?.length ?? 0) > 0) && (
                        <div className="space-y-4 pt-4 border-t">
                          <div className="flex items-center gap-2 text-primary">
                            <Eye className="w-4 h-4" />
                            <span className="text-xs font-bold uppercase tracking-wider">The Reading</span>
                          </div>

                          {response.headline && (
                            <div className="text-lg font-serif font-semibold leading-snug text-foreground">
                              {response.headline}
                            </div>
                          )}

                          {response.interpretation && (
                            <div className="text-sm leading-relaxed text-foreground">
                              <MarkdownRenderer content={response.interpretation} />
                            </div>
                          )}

                          {response.observations && response.observations.length > 0 && (
                            <div>
                              <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">What gave you away</div>
                              <ul className="list-disc pl-4 space-y-1.5 text-sm">
                                {response.observations.map((item, i) => <li key={i}>{item}</li>)}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
