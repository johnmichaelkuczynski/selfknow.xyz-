import { useCallback, useEffect, useRef, useState } from "react";

export interface MicRecording {
  blob: Blob;
  durationMs: number;
}

interface UseMicRecorder {
  isRecording: boolean;
  durationMs: number;
  error: string | null;
  start: () => Promise<void>;
  stop: () => void;
  cancel: () => void;
}

/**
 * Minimal microphone capture for the tutor chat input. Records audio with
 * MediaRecorder and hands the finished blob back via `onComplete`. Kept
 * intentionally small (audio-only, no playback UI) so it can live inline next
 * to a text box, unlike the full AudioRecorder used for graded submissions.
 */
export function useMicRecorder(
  onComplete: (recording: MicRecording) => void,
): UseMicRecorder {
  const [isRecording, setIsRecording] = useState(false);
  const [durationMs, setDurationMs] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startTimeRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const cancelledRef = useRef(false);

  // Keep the latest callback in a ref so a finished recording always reports to
  // the current handler, never a stale closure captured when recording started.
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const cleanupStream = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => cleanupStream, [cleanupStream]);

  const start = useCallback(async () => {
    setError(null);
    cancelledRef.current = false;
    chunksRef.current = [];
    setDurationMs(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = "audio/webm";
      const recorder = MediaRecorder.isTypeSupported(mimeType)
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const finalDuration = Date.now() - startTimeRef.current;
        cleanupStream();
        setIsRecording(false);
        if (cancelledRef.current) return;
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || mimeType,
        });
        if (blob.size > 0) {
          onCompleteRef.current({ blob, durationMs: finalDuration });
        }
      };

      recorder.start();
      startTimeRef.current = Date.now();
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setDurationMs(Date.now() - startTimeRef.current);
      }, 100);
    } catch {
      cleanupStream();
      setError(
        "Couldn't access your microphone. Check your browser's permissions and try again.",
      );
    }
  }, [cleanupStream]);

  const stop = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }, []);

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    } else {
      cleanupStream();
      setIsRecording(false);
    }
  }, [cleanupStream]);

  return { isRecording, durationMs, error, start, stop, cancel };
}
