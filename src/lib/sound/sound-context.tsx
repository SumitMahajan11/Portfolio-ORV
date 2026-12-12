"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  useSyncExternalStore,
} from "react";
import type { SoundName } from "./types";
import { SOUND_CONFIGS } from "./types";

export interface SoundContextValue {
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  toggleSound: () => void;
  playSound: (name: SoundName) => void;
  stopSound: (name: SoundName) => void;
  stopAllSounds: () => void;
  promptVisible: boolean;
  dismissPrompt: (turnOn: boolean) => void;
  showPrompt: () => void;
}

const SoundContext = createContext<SoundContextValue | null>(null);

const STORAGE_KEY = "sound_pref";

export interface SoundProviderProps {
  children: React.ReactNode;
}

const SOUND_PREF_EVENT = "biyoo:sound-pref-change";

function subscribeSoundPref(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onChange = () => callback();
  window.addEventListener("storage", onChange);
  window.addEventListener(SOUND_PREF_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SOUND_PREF_EVENT, onChange);
  };
}

function getClientSoundPrefSnapshot(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

function getServerSoundPrefSnapshot(): boolean {
  return false;
}

export function SoundProvider({ children }: SoundProviderProps) {
  const [fallbackEnabled, setFallbackEnabled] = useState<boolean>(false);
  const storedEnabled = useSyncExternalStore(
    subscribeSoundPref,
    getClientSoundPrefSnapshot,
    getServerSoundPrefSnapshot
  );
  const soundEnabled = storedEnabled || fallbackEnabled;
  const [promptVisible, setPromptVisible] = useState<boolean>(false);

  // Active audio elements tracking
  const breathAudioRef = useRef<HTMLAudioElement | null>(null);
  const isTabHiddenRef = useRef<boolean>(false);
  const wasBreathPlayingBeforeHiddenRef = useRef<boolean>(false);
  const hasUserGestureRef = useRef<boolean>(false);
  const hasDismissedPromptRef = useRef<boolean>(false);

  // Record first user gesture without unlocking audio prior to pointerdown/keydown
  useEffect(() => {
    const markGesture = () => {
      hasUserGestureRef.current = true;
    };
    window.addEventListener("pointerdown", markGesture, { once: true, capture: true, passive: true });
    window.addEventListener("keydown", markGesture, { once: true, capture: true, passive: true });
    return () => {
      window.removeEventListener("pointerdown", markGesture, { capture: true });
      window.removeEventListener("keydown", markGesture, { capture: true });
    };
  }, []);

  // Gate sound prompt to first scroll or user interaction (pointerdown, keydown, touchstart, or scroll)
  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY)) return;
    } catch {
      // storage unavailable: still allow one-time session prompt
    }

    let promptTimer: ReturnType<typeof setTimeout> | null = null;
    let triggered = false;

    const cleanup = () => {
      window.removeEventListener("pointerdown", handleTrigger);
      window.removeEventListener("keydown", handleTrigger);
      window.removeEventListener("touchstart", handleTrigger);
      window.removeEventListener("wheel", handleTrigger);
      window.removeEventListener("scroll", handleScrollTrigger);
    };

    const schedulePrompt = () => {
      if (triggered || hasDismissedPromptRef.current) return;
      triggered = true;
      cleanup();

      promptTimer = setTimeout(() => {
        if (hasDismissedPromptRef.current) return;
        try {
          if (!localStorage.getItem(STORAGE_KEY)) {
            setPromptVisible(true);
          }
        } catch {
          setPromptVisible(true);
        }
      }, 1500);
    };

    const handleTrigger = () => {
      schedulePrompt();
    };

    const handleScrollTrigger = () => {
      if (window.scrollY > 0) {
        schedulePrompt();
      }
    };

    window.addEventListener("pointerdown", handleTrigger, { once: true, passive: true });
    window.addEventListener("keydown", handleTrigger, { once: true, passive: true });
    window.addEventListener("touchstart", handleTrigger, { once: true, passive: true });
    window.addEventListener("wheel", handleTrigger, { once: true, passive: true });
    window.addEventListener("scroll", handleScrollTrigger, { passive: true });

    return () => {
      cleanup();
      if (promptTimer) clearTimeout(promptTimer);
    };
  }, []);

  // Auto-dismiss sound prompt on first scroll/touchmove or after 4s so it does not linger over page content
  useEffect(() => {
    if (!promptVisible) return;
    const dismiss = () => {
      hasDismissedPromptRef.current = true;
      setPromptVisible(false);
    };
    const autoHideTimer = setTimeout(dismiss, 4000);
    window.addEventListener("scroll", dismiss, { once: true, passive: true });
    window.addEventListener("touchmove", dismiss, { once: true, passive: true });
    return () => {
      clearTimeout(autoHideTimer);
      window.removeEventListener("scroll", dismiss);
      window.removeEventListener("touchmove", dismiss);
    };
  }, [promptVisible]);

  const setSoundEnabled = useCallback((enabled: boolean) => {
    setFallbackEnabled(enabled);
    try {
      localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
      window.dispatchEvent(new Event(SOUND_PREF_EVENT));
    } catch {
      // storage unavailable
    }

    if (!enabled && breathAudioRef.current) {
      breathAudioRef.current.pause();
      breathAudioRef.current.currentTime = 0;
    }
  }, []);

  const toggleSound = useCallback(() => {
    hasUserGestureRef.current = true;
    setSoundEnabled(!soundEnabled);
  }, [soundEnabled, setSoundEnabled]);

  const dismissPrompt = useCallback(
    (turnOn: boolean) => {
      hasUserGestureRef.current = true;
      hasDismissedPromptRef.current = true;
      setPromptVisible(false);
      setSoundEnabled(turnOn);
      if (turnOn) {
        // User gesture unlocks audio context: play a gentle click sound
        try {
          const audio = new Audio(SOUND_CONFIGS.pat.file);
          audio.volume = SOUND_CONFIGS.pat.volume;
          audio.onerror = () => {};
          audio.play().catch(() => {});
        } catch {
          // silently fail
        }
      }
    },
    [setSoundEnabled]
  );

  const showPrompt = useCallback(() => {
    setPromptVisible(true);
  }, []);

  const stopSound = useCallback((name: SoundName) => {
    if (name === "breath" && breathAudioRef.current) {
      try {
        breathAudioRef.current.pause();
        breathAudioRef.current.currentTime = 0;
      } catch {
        // silently fail
      }
    }
  }, []);

  const stopAllSounds = useCallback(() => {
    if (breathAudioRef.current) {
      try {
        breathAudioRef.current.pause();
        breathAudioRef.current.currentTime = 0;
      } catch {
        // silently fail
      }
    }
  }, []);

  const playSound = useCallback(
    (name: SoundName) => {
      if (!soundEnabled || !hasUserGestureRef.current || isTabHiddenRef.current) return;

      const config = SOUND_CONFIGS[name];
      if (!config) return;

      try {
        if (name === "breath") {
          // Looping breath sound
          if (!breathAudioRef.current) {
            const audio = new Audio(config.file);
            audio.loop = true;
            audio.volume = config.volume;
            audio.onerror = () => {};
            breathAudioRef.current = audio;
          }

          if (breathAudioRef.current.paused) {
            breathAudioRef.current.currentTime = 0;
            breathAudioRef.current.play().catch(() => {
              // Silently catch audio play policy / missing file errors
            });
          }
          return;
        }

        // One-shot sound effects
        const audio = new Audio(config.file);
        audio.volume = config.volume;
        audio.onerror = () => {};
        audio.play().catch(() => {
          // Silently catch audio play policy / missing file errors
        });
      } catch {
        // Native audio instantiation failure: fail silently
      }
    },
    [soundEnabled]
  );

  // Tab hidden handling: pause everything when tab is hidden, resume loop on return
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        isTabHiddenRef.current = true;
        if (breathAudioRef.current && !breathAudioRef.current.paused) {
          wasBreathPlayingBeforeHiddenRef.current = true;
          breathAudioRef.current.pause();
        } else {
          wasBreathPlayingBeforeHiddenRef.current = false;
        }
      } else {
        isTabHiddenRef.current = false;
        if (
          wasBreathPlayingBeforeHiddenRef.current &&
          soundEnabled &&
          hasUserGestureRef.current &&
          breathAudioRef.current
        ) {
          breathAudioRef.current.play().catch(() => {});
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [soundEnabled]);

  // Global event listener for custom "biyoo:sound" & "biyoo:sound-stop"
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleCustomSound = (e: Event) => {
      const customEv = e as CustomEvent<{ sound: SoundName }>;
      if (customEv.detail?.sound) {
        playSound(customEv.detail.sound);
      }
    };

    const handleCustomStop = (e: Event) => {
      const customEv = e as CustomEvent<{ sound?: SoundName }>;
      if (customEv.detail?.sound) {
        stopSound(customEv.detail.sound);
      } else {
        stopAllSounds();
      }
    };

    const handleShowPrompt = () => {
      setPromptVisible(true);
    };

    window.addEventListener("biyoo:sound", handleCustomSound);
    window.addEventListener("biyoo:sound-stop", handleCustomStop);
    window.addEventListener("sound:show-prompt", handleShowPrompt);
    return () => {
      window.removeEventListener("biyoo:sound", handleCustomSound);
      window.removeEventListener("biyoo:sound-stop", handleCustomStop);
      window.removeEventListener("sound:show-prompt", handleShowPrompt);
    };
  }, [playSound, stopSound, stopAllSounds]);

  return (
    <SoundContext.Provider
      value={{
        soundEnabled,
        setSoundEnabled,
        toggleSound,
        playSound,
        stopSound,
        stopAllSounds,
        promptVisible,
        dismissPrompt,
        showPrompt,
      }}
    >
      {children}
    </SoundContext.Provider>
  );
}

export function useSound(): SoundContextValue {
  const context = useContext(SoundContext);
  if (!context) {
    throw new Error("useSound must be used within a SoundProvider");
  }
  return context;
}
