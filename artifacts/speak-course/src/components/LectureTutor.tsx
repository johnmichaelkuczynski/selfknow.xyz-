import { useRef, useState, useEffect } from "react";
import {
  useGetLectureStarters,
  getGetLectureStartersQueryKey,
  useTutorChat,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageCircle, Send, Sparkles } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string };

interface LectureTutorProps {
  lectureId: number;
}

export function LectureTutor({ lectureId }: LectureTutorProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const tutor = useTutorChat();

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
  }, [messages, tutor.isPending]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || tutor.isPending) return;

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
            Bounce ideas off the tutor as you read. It will keep pulling you back
            to the specifics of your own life.
          </p>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 min-h-[16rem] overflow-y-auto px-6 py-5"
      >
        {messages.length === 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Sparkles className="w-4 h-4 text-primary" />
              Not sure where to start? Try one of these:
            </div>

            {startersLoading && (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            )}

            {startersError && (
              <p className="text-sm text-muted-foreground">
                Starter questions aren't available right now — ask the tutor
                anything about this lecture below.
              </p>
            )}

            {starters?.questions && starters.questions.length > 0 && (
              <div className="grid gap-3">
                {starters.questions.map((q, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => send(q)}
                    disabled={tutor.isPending}
                    className="text-left text-sm leading-relaxed rounded-lg border border-border bg-background px-4 py-3 transition-colors hover:border-primary hover:bg-primary/5 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {q}
                  </button>
                ))}
              </div>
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

            {tutor.isPending && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm bg-muted text-muted-foreground px-4 py-2.5 text-sm">
                  <span className="inline-flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" />
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
      </div>

      <div className="border-t bg-background px-4 py-4">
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
            placeholder="Ask about a real moment from your own life… (Shift+Enter for a new line)"
            rows={4}
            className="min-h-[7rem] max-h-64 resize-none text-base leading-relaxed"
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || tutor.isPending}
            className="shrink-0 h-12 w-12"
          >
            <Send className="w-5 h-5" />
          </Button>
        </form>
      </div>
    </div>
  );
}
