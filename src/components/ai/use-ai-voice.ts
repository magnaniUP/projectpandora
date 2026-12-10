"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceInteractionMode =
  | "text_only"
  | "voice_input"
  | "voice_and_text"
  | "voice_conversation";

export type VoiceState =
  | "idle"
  | "listening"
  | "processing"
  | "speaking"
  | "paused";

export interface VoiceOptionDto {
  voiceURI: string;
  name: string;
  lang: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionErrorEventLike {
  error: string;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const MAX_RECORD_MS = 60_000;

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " bloco de código omitido ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_#>~]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function useAiVoice({
  conversationId,
  onTranscriptUpdate,
  onAutoSendInConversation,
}: {
  conversationId: string | null;
  onTranscriptUpdate: (text: string) => void;
  onAutoSendInConversation: (text: string) => Promise<void>;
}) {
  const [voiceMode, setVoiceMode] = useState<VoiceInteractionMode>("text_only");
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [language, setLanguage] = useState<string>("pt-BR");
  const [volume, setVolume] = useState<number>(1);
  const [voices, setVoices] = useState<VoiceOptionDto[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>("");
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [engineUsed, setEngineUsed] = useState<"browser_speech" | "gemini_stt" | null>(null);

  const [capabilities, setCapabilities] = useState({
    speechRecognition: false,
    mediaRecorder: false,
    speechSynthesis: false,
  });

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordStartRef = useRef<number>(0);
  const recordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestTranscriptRef = useRef<string>("");
  const isBusyRef = useRef<boolean>(false);

  const stopSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setVoiceState((prev) => (prev === "speaking" || prev === "paused" ? "idle" : prev));
  }, []);

  const releaseMediaTracks = useCallback(() => {
    if (recordTimerRef.current) {
      clearTimeout(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const hasSR = Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
    const hasMR = Boolean(
      typeof navigator !== "undefined" &&
        typeof navigator.mediaDevices?.getUserMedia === "function" &&
        typeof MediaRecorder !== "undefined"
    );
    const hasTTS = "speechSynthesis" in window;
    setCapabilities({
      speechRecognition: hasSR,
      mediaRecorder: hasMR,
      speechSynthesis: hasTTS,
    });

    if (hasTTS) {
      const loadVoices = () => {
        const list = window.speechSynthesis.getVoices().map((v) => ({
          voiceURI: v.voiceURI,
          name: v.name,
          lang: v.lang,
        }));
        setVoices(list);
      };
      loadVoices();
      window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
      return () => {
        window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      };
    }
  }, []);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // noop
      }
      releaseMediaTracks();
      stopSpeech();
    };
  }, [releaseMediaTracks, stopSpeech]);

  const speakText = useCallback(
    (rawText: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setVoiceNotice("Síntese de voz não suportada neste navegador; resposta exibida em texto.");
        return;
      }
      const clean = stripMarkdownForSpeech(rawText);
      if (!clean) return;

      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(clean.slice(0, 3500));
        utter.lang = language;
        utter.volume = Math.max(0, Math.min(1, volume));
        const allVoices = window.speechSynthesis.getVoices();
        const chosen =
          allVoices.find((v) => v.voiceURI === selectedVoiceURI) ??
          allVoices.find((v) => v.lang.toLowerCase().startsWith(language.slice(0, 2).toLowerCase()));
        if (chosen) utter.voice = chosen;

        utter.onstart = () => setVoiceState("speaking");
        utter.onpause = () => setVoiceState("paused");
        utter.onresume = () => setVoiceState("speaking");
        utter.onend = () => setVoiceState("idle");
        utter.onerror = () => {
          setVoiceState("idle");
          setVoiceNotice("Não foi possível reproduzir o áudio da resposta; o texto permanece disponível.");
        };

        window.speechSynthesis.speak(utter);
      } catch {
        setVoiceState("idle");
        setVoiceNotice("Falha na síntese de voz do navegador.");
      }
    },
    [language, selectedVoiceURI, volume]
  );

  const pauseSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.pause();
      setVoiceState("paused");
    }
  }, []);

  const resumeSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.resume();
      setVoiceState("speaking");
    }
  }, []);

  const transcribeViaBackend = useCallback(
    async (blob: Blob, durationSeconds: number) => {
      setVoiceState("processing");
      setEngineUsed("gemini_stt");
      isBusyRef.current = true;
      try {
        const fd = new FormData();
        fd.append("audio", blob, "voice-input.webm");
        fd.append("language", language);
        fd.append("durationSeconds", String(Math.round(durationSeconds)));
        if (conversationId) fd.append("conversationId", conversationId);

        const resp = await fetch("/api/ai/voice/transcribe", {
          method: "POST",
          body: fd,
        });
        const data = (await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          transcript?: string;
          error?: string;
        };
        if (!resp.ok || !data.ok) {
          setVoiceError(data.error || "Falha ao transcrever o áudio no servidor.");
          setVoiceState("idle");
          return;
        }
        const text = (data.transcript ?? "").trim();
        if (!text) {
          setVoiceNotice("Nenhuma fala inteligível detectada no áudio.");
          setVoiceState("idle");
          return;
        }
        onTranscriptUpdate(text);
        if (voiceMode === "voice_conversation") {
          await onAutoSendInConversation(text);
        } else {
          setVoiceState("idle");
        }
      } catch {
        setVoiceError("Erro de rede ao enviar áudio para transcrição.");
        setVoiceState("idle");
      } finally {
        isBusyRef.current = false;
      }
    },
    [conversationId, language, onAutoSendInConversation, onTranscriptUpdate, voiceMode]
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // noop
      }
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        releaseMediaTracks();
      }
    }
  }, [releaseMediaTracks]);

  const startMediaRecorderCapture = useCallback(async () => {
    if (!capabilities.mediaRecorder) {
      setVoiceError("Este navegador não suporta captura de áudio via microfone.");
      setVoiceState("idle");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      recordStartRef.current = Date.now();

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const durationSec = Math.max(1, (Date.now() - recordStartRef.current) / 1000);
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        releaseMediaTracks();
        if (blob.size > 0) {
          void transcribeViaBackend(blob, durationSec);
        } else {
          setVoiceState("idle");
        }
      };

      recorder.start();
      setEngineUsed("gemini_stt");
      setVoiceState("listening");
      recordTimerRef.current = setTimeout(() => {
        stopListening();
      }, MAX_RECORD_MS);
    } catch (err) {
      releaseMediaTracks();
      setVoiceState("idle");
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setVoiceError("Permissão de microfone negada. Habilite o microfone nas configurações do navegador.");
      } else if (name === "NotFoundError") {
        setVoiceError("Nenhum microfone disponível neste dispositivo.");
      } else {
        setVoiceError("Não foi possível acessar o microfone.");
      }
    }
  }, [capabilities.mediaRecorder, releaseMediaTracks, stopListening, transcribeViaBackend]);

  const startListening = useCallback(async () => {
    if (isBusyRef.current) return;
    setVoiceError(null);
    setVoiceNotice(null);

    // Interrupção segura: para fala da IA se estiver reproduzindo
    stopSpeech();

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        latestTranscriptRef.current = "";
        const rec = new SpeechRec();
        rec.lang = language;
        rec.continuous = false;
        rec.interimResults = true;

        rec.onresult = (ev) => {
          let combined = "";
          for (let i = 0; i < ev.results.length; i++) {
            combined += ev.results[i][0]?.transcript ?? "";
          }
          const clean = combined.trim();
          latestTranscriptRef.current = clean;
          if (clean) onTranscriptUpdate(clean);
        };

        rec.onerror = (ev) => {
          recognitionRef.current = null;
          if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
            setVoiceError("Permissão de microfone negada ou bloqueada pelo navegador.");
            setVoiceState("idle");
          } else if (ev.error === "no-speech") {
            setVoiceNotice("Silêncio detectado: nenhuma fala reconhecida.");
            setVoiceState("idle");
          } else if (ev.error === "network" && capabilities.mediaRecorder) {
            // Fallback automático para Gemini STT se reconhecimento nativo falhar por rede
            void startMediaRecorderCapture();
          } else {
            setVoiceError(`Falha no reconhecimento de fala (${ev.error}). Você pode digitar normalmente.`);
            setVoiceState("idle");
          }
        };

        rec.onend = () => {
          recognitionRef.current = null;
          const captured = latestTranscriptRef.current.trim();
          if (voiceMode === "voice_conversation" && captured && !isBusyRef.current) {
            setVoiceState("processing");
            void onAutoSendInConversation(captured).finally(() => {
              setVoiceState((prev) => (prev === "processing" ? "idle" : prev));
            });
          } else {
            setVoiceState((prev) => (prev === "listening" ? "idle" : prev));
          }
        };

        recognitionRef.current = rec;
        rec.start();
        setEngineUsed("browser_speech");
        setVoiceState("listening");
        return;
      } catch {
        // Fallback para MediaRecorder + Gemini STT
      }
    }

    await startMediaRecorderCapture();
  }, [
    capabilities.mediaRecorder,
    language,
    onAutoSendInConversation,
    onTranscriptUpdate,
    startMediaRecorderCapture,
    stopSpeech,
    voiceMode,
  ]);

  const endVoiceConversation = useCallback(() => {
    try {
      recognitionRef.current?.abort();
    } catch {
      // noop
    }
    releaseMediaTracks();
    stopSpeech();
    setVoiceMode("text_only");
    setVoiceState("idle");
  }, [releaseMediaTracks, stopSpeech]);

  return {
    voiceMode,
    setVoiceMode,
    voiceState,
    setVoiceState,
    language,
    setLanguage,
    volume,
    setVolume,
    voices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    voiceNotice,
    voiceError,
    engineUsed,
    capabilities,
    startListening,
    stopListening,
    speakText,
    pauseSpeech,
    resumeSpeech,
    stopSpeech,
    endVoiceConversation,
  };
}
