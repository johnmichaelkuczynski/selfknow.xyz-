import { useRef, useState, useEffect } from "react";
import {
  useGetLectureStarters,
  getGetLectureStartersQueryKey,
  useTutorChat,
  useTutorChatVoice,
  ApiError,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  MessageCircle,
  Send,
  Sparkles,
  Mic,
  Square,
  X,
  Loader2,
  ChevronDown,
} from "lucide-react";
import { useMicRecorder, type MicRecording } from "@/hooks/useMicRecorder";
import { cn } from "@/lib/utils";

type Message = { role: "user" | "assistant"; content: string };

interface LectureTutorProps {
  lectureId: number;
}

function formatTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

// Pull the server's structured error message ({ error: string }) off an
// ApiError so users see the real reason (e.g. "couldn't make out any words")
// instead of a generic fallback.
function apiErrorMessage(err: unknown): string | null {
  if (
    err instanceof ApiError &&
    err.data &&
    typeof err.data === "object" &&
    "error" in err.data
  ) {
    const message = (err.data as { error?: unknown }).error;
    if (typeof message === "string" && message.trim()) return message;
  }
  return null;
}

export function LectureTutor({ lectureId }: LectureTutorProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showStarters, setShowStarters] = useState(true);
  const [voiceBusy, setVoiceBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Always read the freshest message list inside the recorder callback, which
  // is invoked asynchronously after the recording stops.
  const messagesRef = useRef<Message[]>(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const tutor = useTutorChat();
  const voiceTutor = useTutorChatVoice();

  const {
    data: starters,
    isLoading: startersLoading,
    error: startersError,
  } = useGetLectureStarters(lectureId, {
    query: {
      enabled: !!lectureId,
      queryKey: getGetLectureStartersQueryKey(lectureId),
    },
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, tutor.isPending, voiceBusy]);

  const busy = tutor.isPending || voiceBusy;

  async function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;

    setError(null);
    const nextMessages: Message[] = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setInput("");

    try {
      const res = await tutor.mutateAsync({
        lectureId,
        data: { messages: nextMessages },
      });
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: res.reply },
      ]);
    } catch {
      setError(
        "The tutor couldn't respond just now. Try sending that again in a moment.",
      );
      setMessages((prev) => prev.slice(0, -1));
      setInput(content);
    }
  }

  async function sendVoice(recording: MicRecording) {
    if (busy) return;
    setError(null);
    setVoiceBusy(true);

    const history = messagesRef.current;
    try {
      // 1. Store the raw audio bytes in our API (returns a db:<token> path).
      const base = import.meta.env.BASE_URL;
      const contentType = recording.blob.type || "audio/webm";
      const uploadRes = await fetch(`${base}api/speaking/recordings`, {
        method: "POST",
        body: recording.blob,
        headers: { "Content-Type": contentType },
      });
      if (!uploadRes.ok) {
        throw new Error("upload failed");
      }
      const { recordingObjectPath } = (await uploadRes.json()) as {
        recordingObjectPath: string;
      };

      // 2. Transcribe + tone-aware reply in one round trip.
      const res = await voiceTutor.mutateAsync({
        lectureId,
        data: { messages: history, recordingObjectPath },
      });

      setMessages([
        ...history,
        { role: "user", content: res.transcript },
        { role: "assistant", content: res.reply },
      ]);
    } catch (err) {
      setError(
        apiErrorMessage(err) ??
          "Couldn't process that recording. Try speaking again in a moment.",
      );
    } finally {
      setVoiceBusy(false);
    }
  }

  const recorder = useMicRecorder(sendVoice);

  const recorderError = recorder.error;
  useEffect(() => {
    if (recorderError) setError(recorderError);
  }, [recorderError]);

  return (
    <div className="flex flex-col bg-card border rounded-lg shadow-sm overflow-hidden lg:h-[calc(100vh-7rem)]">
      <div className="border-b bg-muted/40 px-6 py-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <MessageCircle className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-serif font-bold text-foreground leading-tight">
            Think it through with your tutor
          </h2>
          <p className="text-sm text-muted-foreground">
            Type or speak. The tutor reads what you say — and, out loud, how you
            say it.
          </p>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 min-h-[16rem] overflow-y-auto px-6 py-5">
        {messages.length === 0 && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setShowStarters((s) => !s)}
              className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              Need a nudge?
              <ChevronDown
                className={cn(
                  "w-3.5 h-3.5 transition-transform",
                  showStarters ? "rotate-180" : "",
                )}
              />
            </button>

            {showStarters && (
              <>
                {startersLoading && (
                  <div className="space-y-2">
                    <Skeleton className="h-9 w-full" />
                    <Skeleton className="h-9 w-full" />
                    <Skeleton className="h-9 w-full" />
                  </div>
                )}

                {startersError && (
                  <p className="text-xs text-muted-foreground">
                    Suggestions aren't available right now — just ask the tutor
                    anything below.
                  </p>
                )}

                {starters?.questions && starters.questions.length > 0 && (
                  <div className="space-y-1.5">
                    {starters.questions.map((q, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => send(q)}
                        disabled={busy}
                        className="block w-full text-left text-xs leading-relaxed text-muted-foreground rounded-md px-3 py-2 transition-colors hover:bg-muted hover:text-foreground disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {messages.length > 0 && (
          <div className="space-y-5">
            {messages.map((m, i) => (
              <div
                key={i}
                className={
                  m.role === "user" ? "flex justify-end" : "flex justify-start"
                }
              >
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[85%] rounded-2xl rounded-br-sm bg-primary text-primary-foreground px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap"
                      : "max-w-[85%] rounded-2xl rounded-bl-sm bg-muted text-foreground px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap"
                  }
                >
                  {m.content}
                </div>
              </div>
            ))}
          </div>
        )}

        {busy && (
          <div className="flex justify-start mt-5">
            <div className="rounded-2xl rounded-bl-sm bg-muted text-muted-foreground px-4 py-2.5 text-sm">
              {voiceBusy ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Listening to your recording…
                </span>
              ) : (
                <span className="inline-flex gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" />
                </span>
              )}
            </div>
          </div>
        )}

        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
      </div>

      <div className="border-t bg-background px-4 py-4">
        {recorder.isRecording ? (
          <div className="flex items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-4">
            <span className="relative flex h-3 w-3 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-destructive" />
            </span>
            <span className="text-sm font-medium text-foreground">
              Recording your question…
            </span>
            <span className="font-mono text-sm text-muted-foreground">
              {formatTime(recorder.durationMs)}
            </span>
            <div className="ml-auto flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-10 w-10 text-muted-foreground"
                onClick={recorder.cancel}
                aria-label="Discard recording"
              >
                <X className="w-5 h-5" />
              </Button>
              <Button
                type="button"
                size="icon"
                className="h-12 w-12"
                onClick={recorder.stop}
                aria-label="Stop and send recording"
              >
                <Square className="w-5 h-5 fill-current" />
              </Button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="flex items-end gap-2"
          >
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              placeholder="Type a question, or tap the mic to speak it aloud… (Shift+Enter for a new line)"
              rows={5}
              disabled={busy}
              className="min-h-[8.5rem] max-h-72 resize-none text-base leading-relaxed"
            />
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={busy}
                onClick={recorder.start}
                className="shrink-0 h-12 w-12"
                aria-label="Record your question"
              >
                <Mic className="w-5 h-5" />
              </Button>
              <Button
                type="submit"
                size="icon"
                disabled={!input.trim() || busy}
                className="shrink-0 h-12 w-12"
                aria-label="Send question"
              >
                <Send className="w-5 h-5" />
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
