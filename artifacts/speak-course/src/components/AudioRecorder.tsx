import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Mic, Square, Play, Pause, RotateCcw, Video, AudioLines, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

type MediaKind = "audio" | "video";

interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob, durationMs: number, mediaKind: MediaKind) => void;
  disabled?: boolean;
}

export function AudioRecorder({ onRecordingComplete, disabled }: AudioRecorderProps) {
  const [mediaKind, setMediaKind] = useState<MediaKind>("audio");
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0); // in ms
  const [playbackTime, setPlaybackTime] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const kindRef = useRef<MediaKind>("audio");
  const livePreviewRef = useRef<HTMLVideoElement | null>(null);
  const playbackVideoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const startRecording = async () => {
    try {
      setRecordedBlob(null);
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
      setDuration(0);
      chunksRef.current = [];
      kindRef.current = mediaKind;

      const wantsVideo = mediaKind === "video";
      const stream = await navigator.mediaDevices.getUserMedia(
        wantsVideo ? { audio: true, video: true } : { audio: true },
      );
      streamRef.current = stream;

      if (wantsVideo && livePreviewRef.current) {
        livePreviewRef.current.srcObject = stream;
        livePreviewRef.current.muted = true;
        await livePreviewRef.current.play().catch(() => {});
      }

      const mimeType = wantsVideo ? "video/webm" : "audio/webm";
      const mediaRecorder = MediaRecorder.isTypeSupported(mimeType)
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const kind = kindRef.current;
        const blob = new Blob(chunksRef.current, {
          type: kind === "video" ? "video/webm" : "audio/webm",
        });
        const finalDuration = Date.now() - startTimeRef.current;
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
        setDuration(finalDuration);
        onRecordingComplete(blob, finalDuration, kind);
        if (livePreviewRef.current) livePreviewRef.current.srcObject = null;
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
      startTimeRef.current = Date.now();

      timerRef.current = window.setInterval(() => {
        setDuration(Date.now() - startTimeRef.current);
      }, 100);
    } catch (err) {
      console.error("Error accessing media devices", err);
      alert(
        mediaKind === "video"
          ? "Could not access camera/microphone. Please check your permissions."
          : "Could not access microphone. Please check your permissions.",
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const togglePlayback = () => {
    if (kindRef.current === "video") {
      const v = playbackVideoRef.current;
      if (!v) return;
      if (isPlaying) {
        v.pause();
        setIsPlaying(false);
      } else {
        v.play();
        setIsPlaying(true);
      }
      return;
    }

    if (!audioRef.current && recordedUrl) {
      const audio = new Audio(recordedUrl);
      audio.onended = () => {
        setIsPlaying(false);
        setPlaybackTime(0);
      };
      audio.ontimeupdate = () => {
        setPlaybackTime(audio.currentTime * 1000);
      };
      audioRef.current = audio;
    }

    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const resetRecording = () => {
    setRecordedBlob(null);
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedUrl(null);
    setDuration(0);
    setPlaybackTime(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
  };

  const mimeFromExtension = (name: string): string => {
    const ext = name.split(".").pop()?.toLowerCase() ?? "";
    const map: Record<string, string> = {
      mp3: "audio/mpeg",
      wav: "audio/wav",
      m4a: "audio/mp4",
      aac: "audio/aac",
      ogg: "audio/ogg",
      oga: "audio/ogg",
      flac: "audio/flac",
      webm: "audio/webm",
    };
    return map[ext] ?? "";
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting the same file
    if (!selected) return;

    const looksAudio = selected.type.startsWith("audio/") || /\.(mp3|wav|m4a|aac|ogg|oga|flac|webm)$/i.test(selected.name);
    if (!looksAudio) {
      alert("Please upload an audio file (MP3, WAV, M4A, etc.).");
      return;
    }

    // Some browsers leave file.type empty for certain audio files — infer it
    // from the extension so the stored Content-Type (and playback) stay correct.
    const file =
      selected.type && selected.type.startsWith("audio/")
        ? selected
        : new File([selected], selected.name, {
            type: mimeFromExtension(selected.name) || "audio/webm",
          });

    // Clear any prior recording/upload state
    resetRecording();
    kindRef.current = "audio";

    const url = URL.createObjectURL(file);

    const durationMs = await new Promise<number>((resolve) => {
      const probe = new Audio();
      probe.preload = "metadata";
      probe.onloadedmetadata = () => {
        const d = probe.duration;
        resolve(Number.isFinite(d) && d > 0 ? Math.round(d * 1000) : 0);
      };
      probe.onerror = () => resolve(0);
      probe.src = url;
    });

    setRecordedBlob(file);
    setRecordedUrl(url);
    setDuration(durationMs);
    onRecordingComplete(file, durationMs, "audio");
  };

  const isVideo = kindRef.current === "video";

  return (
    <div className="flex flex-col items-center justify-center p-6 bg-card border rounded-xl shadow-sm relative overflow-hidden group">
      {/* Background recording pulse */}
      {isRecording && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-full h-full bg-destructive/5 animate-pulse" />
        </div>
      )}

      {/* Audio / Video mode toggle (only before recording starts) */}
      {!recordedBlob && !isRecording && (
        <div className="relative z-10 mb-6 inline-flex rounded-lg border bg-muted/40 p-1">
          <button
            type="button"
            onClick={() => setMediaKind("audio")}
            disabled={disabled}
            className={cn(
              "flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-colors",
              mediaKind === "audio"
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <AudioLines className="w-4 h-4" /> Audio
          </button>
          <button
            type="button"
            onClick={() => setMediaKind("video")}
            disabled={disabled}
            className={cn(
              "flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-colors",
              mediaKind === "video"
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Video className="w-4 h-4" /> Video
          </button>
        </div>
      )}

      {/* Live camera preview while recording video */}
      {isRecording && mediaKind === "video" && (
        <div className="relative z-10 mb-4 w-full max-w-md">
          <video
            ref={livePreviewRef}
            className="w-full rounded-lg bg-black aspect-video"
            playsInline
            muted
          />
        </div>
      )}

      {/* Recorded video playback */}
      {recordedBlob && isVideo && recordedUrl && (
        <div className="relative z-10 mb-4 w-full max-w-md">
          <video
            ref={playbackVideoRef}
            src={recordedUrl}
            className="w-full rounded-lg bg-black aspect-video"
            playsInline
            controls
            onEnded={() => setIsPlaying(false)}
          />
        </div>
      )}

      <div className="relative z-10 flex flex-col items-center gap-6">
        <div className="text-3xl font-mono font-medium tracking-wider">
          {recordedBlob ? formatTime(playbackTime || duration) : formatTime(duration)}
        </div>

        {!recordedBlob ? (
          isRecording ? (
            <Button
              size="lg"
              variant="destructive"
              className="w-20 h-20 rounded-full rounded-xl animate-in zoom-in"
              onClick={stopRecording}
              disabled={disabled}
            >
              <Square className="w-8 h-8 fill-current" />
            </Button>
          ) : (
            <Button
              size="lg"
              className={cn("w-20 h-20 rounded-full", disabled ? "" : "hover:bg-primary/90 hover:scale-105 transition-all shadow-md")}
              onClick={startRecording}
              disabled={disabled}
            >
              {mediaKind === "video" ? <Video className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
            </Button>
          )
        ) : (
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="icon"
              className="w-12 h-12 rounded-full"
              onClick={resetRecording}
              disabled={disabled}
            >
              <RotateCcw className="w-5 h-5" />
            </Button>

            {!isVideo && (
              <Button
                size="lg"
                className="w-16 h-16 rounded-full shadow-sm"
                onClick={togglePlayback}
                disabled={disabled}
              >
                {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current" />}
              </Button>
            )}
          </div>
        )}

        <div className="text-sm font-medium text-muted-foreground h-5">
          {isRecording ? (
            <span className="text-destructive animate-pulse flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-destructive inline-block" />{" "}
              Recording {mediaKind === "video" ? "video" : "audio"}
            </span>
          ) : recordedBlob ? (
            "Ready to submit"
          ) : mediaKind === "video" ? (
            "Click to start recording video"
          ) : (
            "Click to start speaking"
          )}
        </div>

        {/* Upload fallback — only before recording and before a clip exists */}
        {!recordedBlob && !isRecording && (
          <div className="flex flex-col items-center gap-2 pt-1">
            <div className="flex items-center gap-3 w-full max-w-[200px] text-[11px] uppercase tracking-wider text-muted-foreground/60">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.oga,.flac"
              className="hidden"
              onChange={handleFileSelected}
              disabled={disabled}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled}
              className={cn(
                "inline-flex items-center gap-2 text-sm font-medium transition-colors",
                disabled
                  ? "text-muted-foreground/50 cursor-not-allowed"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Upload className="w-4 h-4" /> Upload a recording (MP3, WAV)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
