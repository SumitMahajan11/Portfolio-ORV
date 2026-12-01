import React from "react";
import { LEDGER_DATA } from "@/lib/worlds/edge-cloud-data";

export function EdgeCloudLedger({ className = "" }: { className?: string }) {
  return (
    <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 ${className}`}>
      {LEDGER_DATA.map((cat) => {
        const headingCol =
          cat.badgeColor === "cyan"
            ? "text-[#5eead4]"
            : cat.badgeColor === "amber"
            ? "text-[#d9a850]"
            : "text-[#a78bfa]";

        const bulletBg =
          cat.badgeColor === "cyan"
            ? "bg-[#5eead4]"
            : cat.badgeColor === "amber"
            ? "bg-[#d9a850]"
            : "bg-[#a78bfa]";

        return (
          <div
            key={cat.title}
            className="rounded-md border border-[#1b2a36] bg-gradient-to-b from-[#0b141d] to-[#0a1119] p-5 shadow-lg"
          >
            <h3
              className={`font-mono text-xs font-semibold tracking-widest mb-3 ${headingCol}`}
            >
              {cat.title}
            </h3>
            <ul className="space-y-2.5 m-0 p-0 list-none text-sm leading-snug">
              {cat.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-[#e8f1f5]">
                  <span
                    className={`w-2 h-2 rounded-[2px] mt-1.5 shrink-0 ${bulletBg}`}
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

export default EdgeCloudLedger;
