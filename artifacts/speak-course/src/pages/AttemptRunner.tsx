import { useState } from "react";
import { 
  useGetSpeakingAttempt, 
  getGetSpeakingAttemptQueryKey, 
  useSubmitSpeakingResponse, 
  useFinalizeSpeakingAttempt 
} from "@workspace/api-client-react";
import { useRoute } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AudioRecorder } from "@/components/AudioRecorder";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, CheckCircle2, AlertTriangle, ArrowRight, Mic2, Eye, RotateCcw, Pencil } from "lucide-react";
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
  const isAllAnswered = prompts.length > 0 && prompts.every(p => attempt.responses.some(r => r.promptId === p.id));

  const handleRecordingComplete = (blob: Blob, durationMs: number, mediaKind: "audio" | "video") => {
    setRecordedBlob({ blob, durationMs, mediaKind });
  };

  // Start (or restart) answering a specific prompt. Prompts can be answered in
  // any order, and an already-answered prompt can be redone at any time.
  const startAnswer = (promptId: number) => {
    const existing = attempt.responses.find(r => r.promptId === promptId);
    setActivePromptId(promptId);
    setRecordedBlob(null);
    setWrittenAnswer(existing?.textAnswer ?? "");
  };

  const cancelAnswer = () => {
    setActivePromptId(null);
    setRecordedBlob(null);
    setWrittenAnswer("");
  };

  const handleSubmitSpoken = async (promptId: number) => {
    if (!recordedBlob) return;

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

      // 2. Submit response (server upserts: any prior answer is replaced).
      await submitResponse.mutateAsync({
        attemptId,
        data: {
          promptId,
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
      // Return to the overview so the user can freely pick what to do next —
      // but only if they haven't already switched to another prompt mid-submit.
      setActivePromptId(prev => (prev === promptId ? null : prev));
      refetch();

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

  const handleSubmitWritten = async (promptId: number) => {
    if (!writtenAnswer.trim()) return;
    
    try {
      await submitResponse.mutateAsync({
        attemptId,
        data: {
          promptId,
          mode: "written",
          textAnswer: writtenAnswer
        }
      });
      
      toast({
        title: "Response submitted",
        description: "Your written answer has been saved.",
      });
      
      setWrittenAnswer("");
      // Return to the overview so the user can freely pick what to do next —
      // but only if they haven't already switched to another prompt mid-submit.
      setActivePromptId(prev => (prev === promptId ? null : prev));
      refetch();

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

      {!isFinalized && (
        <p className="text-sm text-muted-foreground">
          Answer the prompts in whatever order you like — and re-record or rewrite any answer whenever you want.
        </p>
      )}

      {/* Prompts */}
      <div className="space-y-6">
        {prompts.map((prompt, idx) => {
          const response = attempt.responses.find(r => r.promptId === prompt.id);
          const isActive = !isFinalized && activePromptId === prompt.id;
          const isPending = response?.status === 'pending';
          const isFailed = response?.status === 'failed';
          const isAnalyzed = response?.status === 'analyzed';

          const borderClass = isActive
            ? 'border-l-primary shadow-md'
            : isAnalyzed
              ? 'border-l-primary/60'
              : response
                ? 'border-l-muted-foreground'
                : 'border-l-muted';

          return (
            <Card key={prompt.id} className={`overflow-hidden border-l-4 ${borderClass}`}>
              <CardContent className="p-6 space-y-5">
                {/* Header */}
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <Badge variant="outline" className="text-primary border-primary bg-primary/5 uppercase tracking-wider font-bold text-xs">
                      Prompt {idx + 1}
                    </Badge>
                    {response ? (
                      isPending ? (
                        <Badge variant="secondary"><Loader2 className="w-3 h-3 mr-1 animate-spin" /> Reading…</Badge>
                      ) : isFailed ? (
                        <Badge variant="destructive">Failed</Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-secondary/20 text-secondary-foreground"><CheckCircle2 className="w-3 h-3 mr-1" /> Answered</Badge>
                      )
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground">Unanswered</Badge>
                    )}
                    {prompt.targetSeconds && (
                      <Badge variant="secondary">Target: {prompt.targetSeconds}s</Badge>
                    )}
                  </div>
                  <div className="text-xl font-serif font-medium leading-relaxed text-foreground">
                    {prompt.prompt}
                  </div>
                </div>

                {isActive && prompt.guidance && (
                  <div className="p-4 bg-muted/50 rounded-lg text-sm text-muted-foreground border">
                    <strong>Guidance:</strong> {prompt.guidance}
                  </div>
                )}

                {isActive ? (
                  /* Answering / re-answering inline */
                  prompt.mode === "spoken" ? (
                    <div className="space-y-4">
                      <AudioRecorder 
                        onRecordingComplete={handleRecordingComplete} 
                        disabled={isUploading || submitResponse.isPending}
                      />
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={cancelAnswer} disabled={isUploading || submitResponse.isPending}>
                          Cancel
                        </Button>
                        <Button 
                          size="lg"
                          onClick={() => handleSubmitSpoken(prompt.id)}
                          disabled={!recordedBlob || isUploading || submitResponse.isPending}
                        >
                          {isUploading || submitResponse.isPending ? (
                            <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Processing…</>
                          ) : (
                            <><Mic2 className="w-5 h-5 mr-2" /> {response ? "Submit New Recording" : "Submit Recording"}</>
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
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" onClick={cancelAnswer} disabled={submitResponse.isPending}>
                          Cancel
                        </Button>
                        <Button 
                          size="lg"
                          onClick={() => handleSubmitWritten(prompt.id)}
                          disabled={!writtenAnswer.trim() || submitResponse.isPending}
                        >
                          {submitResponse.isPending ? (
                            <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Saving…</>
                          ) : (
                            <>{response ? "Save New Answer" : "Submit Answer"} <ArrowRight className="w-5 h-5 ml-2" /></>
                          )}
                        </Button>
                      </div>
                    </div>
                  )
                ) : response ? (
                  /* Answered (not currently editing): show recording + reading */
                  <div className="bg-muted/30 rounded-lg p-4 border space-y-6">
                    {response.mode === 'spoken' && response.recordingObjectPath && (
                      <div>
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

                    {!isFinalized && !isPending && (
                      <div className="flex justify-end pt-2 border-t">
                        <Button variant="outline" size="sm" onClick={() => startAnswer(prompt.id)}>
                          {prompt.mode === 'spoken' ? (
                            <><RotateCcw className="w-4 h-4 mr-2" /> Re-record</>
                          ) : (
                            <><Pencil className="w-4 h-4 mr-2" /> Edit answer</>
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Unanswered (not currently editing) */
                  !isFinalized && (
                    <div className="flex justify-end">
                      <Button onClick={() => startAnswer(prompt.id)}>
                        {prompt.mode === 'spoken' ? (
                          <><Mic2 className="w-4 h-4 mr-2" /> Answer</>
                        ) : (
                          <>Answer <ArrowRight className="w-4 h-4 ml-2" /></>
                        )}
                      </Button>
                    </div>
                  )
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Finalize CTA */}
      {!isFinalized && isAllAnswered && (
        <Card className="border-secondary border-2 bg-secondary/5">
          <CardContent className="p-8 text-center flex flex-col items-center">
            <CheckCircle2 className="w-16 h-16 text-secondary mb-4" />
            <h2 className="text-2xl font-serif font-bold mb-2">Every prompt answered</h2>
            <p className="text-muted-foreground mb-6">You've spoken to every prompt in this session. You can still re-record any answer before finalizing. When you're ready, finalize to fold these readings into your cumulative portrait.</p>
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
    </div>
  );
}
