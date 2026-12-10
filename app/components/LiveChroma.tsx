"use client";

import { useEffect, useRef, useState } from "react";

// Max AnalyserNode FFT size. At 44.1 kHz this gives ~1.3 Hz bins — fine enough
// to separate adjacent low notes (E2/F2 are ~5 Hz apart).
const FFT_SIZE = 32768;
// Below this RMS the mic is effectively silent (no strum); don't score noise.
const RMS_GATE = 0.012;
// How often to compute a chroma and score it (ms). ~8/sec is plenty responsive.
const EMIT_INTERVAL_MS = 120;

/**
 * On-device mic listener: reads the Web Audio FFT spectrum several times a
 * second while sound is present and hands the raw magnitude data to `onFrame`.
 * The consumer (useChordDetector) derives both the chroma match and the
 * per-string hint from it. No WebSocket and no recognizer server — everything
 * runs in the browser.
 */
export default function LiveChroma({
  onFrame,
  onSilence,
}: {
  onFrame: (
    dbData: Float32Array,
    sampleRate: number,
    fftSize: number,
    rms: number,
  ) => void;
  onSilence?: () => void;
}) {
  const [status, setStatus] = useState<"connecting" | "listening" | "error">(
    "connecting",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);

  // Keep the latest callback in a ref so the audio loop never goes stale and we
  // don't have to tear down the mic when the parent re-renders.
  const onFrameRef = useRef(onFrame);
  useEffect(() => {
    onFrameRef.current = onFrame;
  }, [onFrame]);

  const onSilenceRef = useRef(onSilence);
  useEffect(() => {
    onSilenceRef.current = onSilence;
  }, [onSilence]);

  useEffect(() => {
    let cancelled = false;
    let raf = 0;
    let audioContext: AudioContext | null = null;
    let stream: MediaStream | null = null;

    async function start() {
      setStatus("connecting");
      setErrorMessage("");

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
        if (cancelled) return;

        audioContext = new AudioContext();
        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = FFT_SIZE;
        analyser.smoothingTimeConstant = 0.3;
        source.connect(analyser);

        const freqData = new Float32Array(analyser.frequencyBinCount);
        const timeData = new Float32Array(analyser.fftSize);
        const sampleRate = audioContext.sampleRate;
        let lastEmit = 0;

        setStatus("listening");

        const tick = (t: number) => {
          if (cancelled) return;
          raf = requestAnimationFrame(tick);
          if (t - lastEmit < EMIT_INTERVAL_MS) return;
          lastEmit = t;

          // Silence gate: skip frames with no real signal so we neither score
          // nor record attempts while the guitar is quiet.
          analyser.getFloatTimeDomainData(timeData);
          let sumSq = 0;
          for (let i = 0; i < timeData.length; i++) sumSq += timeData[i] * timeData[i];
          const rms = Math.sqrt(sumSq / timeData.length);
          if (rms < RMS_GATE) {
            onSilenceRef.current?.();
            return;
          }

          analyser.getFloatFrequencyData(freqData);
          onFrameRef.current(freqData, sampleRate, FFT_SIZE, rms);
        };
        raf = requestAnimationFrame(tick);
      } catch (err) {
        if (cancelled) return;
        setStatus("error");

        if (err instanceof DOMException) {
          if (err.name === "NotFoundError") {
            setErrorMessage("No microphone found. Plug one in and try again.");
          } else if (err.name === "NotAllowedError") {
            setErrorMessage(
              "Microphone access was denied. Click below to allow it.",
            );
          } else {
            setErrorMessage(`Microphone error: ${err.name}`);
          }
        } else {
          setErrorMessage("Something went wrong accessing the microphone.");
        }
      }
    }

    start();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((track) => track.stop());
      audioContext?.close();
    };
  }, [attempt]);

  if (status === "error") {
    return (
      <div className="flex flex-col items-center gap-2">
        <p
          className="font-inter text-sm text-center"
          style={{ color: "var(--color-muted)" }}
        >
          {errorMessage}
        </p>
        <button
          onClick={() => setAttempt((a) => a + 1)}
          className="font-source-serif font-semibold px-4 py-2 rounded-lg border"
          style={{
            color: "var(--color-primary)",
            borderColor: "var(--color-border)",
            backgroundColor: "var(--color-card-bg)",
          }}
        >
          Retry Microphone Access
        </button>
      </div>
    );
  }

  return (
    <p className="font-inter text-sm" style={{ color: "var(--color-muted)" }}>
      {status === "connecting" ? "Starting mic…" : "Listening…"}
    </p>
  );
}
