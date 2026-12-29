"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const LEGACY_HASH_ROUTES: Record<string, string> = {
  "#scenario-select": "/projects",
  "#side-quests": "/projects",
  "#edge-cloud": "/projects/edge-cloud",
  "#ratify": "/projects/ratify",
  "#ratify-recording": "/projects/ratify#ratify-recording",
  "#iac-verifier": "/projects/iac-verifier",
};

export function LegacyAnchorRedirect() {
  const router = useRouter();

  useEffect(() => {
    const redirectIfLegacy = () => {
      const hash = window.location.hash;
      if (!hash) return;

      const direct = LEGACY_HASH_ROUTES[hash];
      if (direct) {
        router.replace(direct);
        return;
      }

      if (hash.startsWith("#sidequest-")) {
        const slug = hash.slice("#sidequest-".length);
        if (slug && slug !== "echo" && slug !== "lumina-clinical") {
          router.replace(`/projects/${slug}`);
        }
      }
    };

    redirectIfLegacy();
    window.addEventListener("hashchange", redirectIfLegacy);
    return () => window.removeEventListener("hashchange", redirectIfLegacy);
  }, [router]);

  return null;
}

export default LegacyAnchorRedirect;
