import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

interface SpeechRecognitionAlt {
  transcript: string;
}

interface SpeechRecognitionRes {
  0: SpeechRecognitionAlt;
}

interface SpeechRecognitionEvt {
  results: ArrayLike<SpeechRecognitionRes>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecognitionEvt) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

interface VoiceMicButtonProps {
  onTranscript: (text: string) => void;
  className?: string;
  title?: string;
  size?: 'sm' | 'md';
}

/**
 * Reusable live Voice-to-Text microphone button powered by Web Speech API
 * (SpeechRecognition / webkitSpeechRecognition) with safe fallback feedback.
 */
export const VoiceMicButton: React.FC<VoiceMicButtonProps> = ({
  onTranscript,
  className = '',
  title = 'Speak your command',
  size = 'md',
}) => {
  const [listening, setListening] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    return () => {
      try {
        recRef.current?.stop();
      } catch {
        // ignore stop errors on unmount
      }
    };
  }, []);

  const showTempHint = (msg: string) => {
    setHint(msg);
    window.setTimeout(() => {
      setHint((cur) => (cur === msg ? null : cur));
    }, 2600);
  };

  const handleToggle = () => {
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      showTempHint('Voice input works in Chrome / Edge / Safari.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) onTranscript(transcript);
      };
      rec.onerror = () => {
        setListening(false);
        showTempHint('Mic permission denied or unavailable.');
      };
      rec.onend = () => {
        setListening(false);
      };
      recRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      showTempHint('Could not start microphone.');
    }
  };

  const dim = size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-9 h-9 rounded-xl';

  return (
    <div className="relative inline-flex items-center shrink-0">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={listening ? 'Stop voice input' : title}
        aria-pressed={listening}
        title={listening ? 'Listening… click to stop' : title}
        className={`inline-flex items-center justify-center ${dim} border transition-all cursor-pointer shrink-0 ${
          listening
            ? 'bg-rose-500 border-rose-300 text-white ring-4 ring-rose-400/35 animate-pulse shadow-[0_0_20px_rgba(244,63,94,0.5)]'
            : 'ms-btn-circuit'
        } ${className}`}
      >
        {listening ? <MicOff size={size === 'sm' ? 14 : 16} /> : <Mic size={size === 'sm' ? 14 : 16} />}
      </button>
      {hint && (
        <span
          role="status"
          className="absolute bottom-full right-0 mb-2 z-50 whitespace-nowrap rounded-lg bg-slate-950/95 border border-cyan-400/40 px-2.5 py-1 text-[11px] font-medium text-cyan-100 shadow-xl pointer-events-none"
        >
          {hint}
        </span>
      )}
    </div>
  );
};
