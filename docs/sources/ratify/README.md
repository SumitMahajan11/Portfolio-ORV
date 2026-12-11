# Ratify TLA+ Model Sources

## Provenance

- **Source repository path:** `D:\Projects\cloud2\Ratify`
- **Source `HEAD` (`git -C D:\Projects\cloud2\Ratify rev-parse HEAD`):** `5cd8aa3cb8156c0d5b02d6decd4672ccabac4c38`
- **Source files copied unchanged into `docs/sources/ratify/tla/`:**
  - `tla/RaftCore.tla` (SHA-256: `E143530320DF6DB132DE6F6907FE5557C3215645838FE82C87C6B6C62783630C`)
  - `tla/RaftCore.cfg` (SHA-256: `E5FB0186B206FA8CA4B0CABB30652E8E792B7DA80DA34282FBEF8F0169F507AC`)
- **Source repo status (`git -C D:\Projects\cloud2\Ratify status --short tla/RaftCore.tla tla/RaftCore.cfg`):** empty output — both files are tracked (`git ls-files` confirms `tla/RaftCore.cfg` and `tla/RaftCore.tla`), committed, and clean in the source repository.
- **Copy date:** `2026-12-11`

## Committed TLC Output Search

A search of `D:\Projects\cloud2\Ratify` found **no committed raw TLC run log** (no file containing `"Model checking completed"` or `"No error has been found"`). Only prose summaries of TLC runs exist in `docs/DEVLOG.md` (lines 64–93) and `README.md` (line 60), alongside three `.bin`/`.tla` error-trace modules (`tla/RaftCore_TTrace_*.tla`) from an earlier `LeaderCompleteness` specification audit. TLC was not executed during this copy.
