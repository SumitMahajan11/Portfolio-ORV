"use client";

import React, { useEffect, useState } from "react";
import { useReaderTracker } from "./use-reader";
import { useMode } from "@/lib/flags";
import { useConstellationEngine } from "./use-constellation";
import { ConstellationOverlay } from "./constellation-overlay";

export function ConstellationGlobalLayer() {
  const { signals } = useMode();
  const readerSignals = useReaderTracker();
  const [isBiyooSpeaking, setIsBiyooSpeaking] = useState(false);
  const [hasScrolledOrInteracted, setHasScrolledOrInteracted] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleBiyooSpeaking = (e: Event) => {
      const customEvent = e as CustomEvent<{ isSpeaking: boolean }>;
      if (customEvent.detail && typeof customEvent.detail.isSpeaking === "boolean") {
        setIsBiyooSpeaking(customEvent.detail.isSpeaking);
      }
    };
    window.addEventListener("biyoo:speaking", handleBiyooSpeaking);
    return () => {
      window.removeEventListener("biyoo:speaking", handleBiyooSpeaking);
    };
  }, []);

  // Defer Constellation Broadcast until after first scroll or user interaction
  useEffect(() => {
    if (typeof window === "undefined" || hasScrolledOrInteracted) return;
    if (window.scrollY > 0) {
      queueMicrotask(() => setHasScrolledOrInteracted(true));
      return;
    }

    const activate = () => setHasScrolledOrInteracted(true);
    const onScroll = () => {
      if (window.scrollY > 0) {
        activate();
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", activate, { once: true, passive: true });
    window.addEventListener("pointerdown", activate, { once: true, passive: true });
    window.addEventListener("keydown", activate, { once: true, passive: true });
    window.addEventListener("touchstart", activate, { once: true, passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", activate);
      window.removeEventListener("pointerdown", activate);
      window.removeEventListener("keydown", activate);
      window.removeEventListener("touchstart", activate);
    };
  }, [hasScrolledOrInteracted]);

  // Archive Hero is visible at full opacity on arrival; intro is immediately complete
  const introComplete = true;
  const { activeLine, dismissLine } = useConstellationEngine({
    introComplete,
    introDone: introComplete,
    activated: hasScrolledOrInteracted,
    isBiyooSpeaking,
    scrollSpeed: readerSignals.scrollSpeed,
    idleSeconds: readerSignals.idleSeconds,
    localHour: readerSignals.localHour,
    isTouch: signals.isTouch,
    observeSections: true,
  });

  if (!introComplete) return null;

  return (
    <ConstellationOverlay
      line={activeLine}
      onDismiss={dismissLine}
      introComplete={introComplete}
    />
  );
}

export default ConstellationGlobalLayer;
