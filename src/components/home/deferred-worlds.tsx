"use client";

import React from "react";
import dynamic from "next/dynamic";
import { AboutSection } from "./about-section";

const ReadersRecord = dynamic(
  () => import("@/components/readers-record").then((m) => m.ReadersRecord),
  { ssr: false }
);

const FinaleSection = dynamic(
  () => import("@/components/finale").then((m) => m.FinaleSection),
  { ssr: false }
);

export function DeferredWorlds() {
  return (
    <>
      {/* Act 3 Reader's Record (Skills as ORV Item Info Boxes) */}
      <div style={{ contentVisibility: "auto", containIntrinsicSize: "1px 800px" }}>
        <ReadersRecord />
      </div>

      {/* Chapter 0: About */}
      <AboutSection />

      {/* Act 6 Finale & Contact Form Scene */}
      <div style={{ contentVisibility: "auto", containIntrinsicSize: "1px 800px" }}>
        <FinaleSection />
      </div>
    </>
  );
}

