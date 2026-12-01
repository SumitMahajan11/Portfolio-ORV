import type { GlossaryEntry } from "./types";

export const glossary: GlossaryEntry[] = [
  {
    term: "Raft",
    definition: "a method for several computers to agree on one shared log.",
    projectIds: ["ratify"],
  },
  {
    term: "Node",
    definition: "one computer in a group.",
    projectIds: ["edge-cloud", "ratify"],
  },
  {
    term: "Quorum",
    definition: "a majority of the nodes. A group needs it to elect a leader or commit an entry.",
    projectIds: ["ratify"],
  },
  {
    term: "TLA+",
    definition: "a language for writing a formal model of an algorithm so a tool can check it.",
    projectIds: ["ratify"],
  },
  {
    term: "Linearizability",
    definition: "reads and writes behave as if they happened one at a time, in one order.",
    projectIds: ["ratify"],
  },
  {
    term: "Porcupine, Wing & Gong",
    definition: "two tools that check a recorded run for linearizability.",
    projectIds: ["ratify"],
  },
  {
    term: "Z3 / SMT",
    definition: "a solver that decides whether a set of logic rules can be satisfied.",
    projectIds: ["iac-verifier"],
  },
  {
    term: "SAT / UNSAT / UNKNOWN",
    definition: "a path exists / no path exists / the solver could not decide.",
    projectIds: ["iac-verifier"],
  },
  {
    term: "IAM",
    definition: "the cloud permission system that decides which account may do what.",
    projectIds: ["iac-verifier"],
  },
  {
    term: "Terraform",
    definition: "a tool for describing cloud setups in files.",
    projectIds: ["iac-verifier"],
  },
  {
    term: "Privilege escalation",
    definition: "gaining more access than intended, often by chaining permissions.",
    projectIds: ["iac-verifier"],
  },
  {
    term: "Hop",
    definition: "one permission step between two roles.",
    projectIds: ["iac-verifier"],
  },
  {
    term: "Checkov, TFSec",
    definition: "scanners that check cloud setup files rule by rule.",
    projectIds: ["iac-verifier"],
  },
  {
    term: "P99",
    definition: "the time within which 99 out of 100 requests finish.",
    projectIds: ["edge-cloud"],
  },
  {
    term: "mTLS",
    definition: "both sides of a connection prove who they are with certificates.",
    projectIds: ["edge-cloud"],
  },
  {
    term: "Saga, Transactional Outbox",
    definition: "two ways to keep multi-step updates consistent.",
    projectIds: ["edge-cloud"],
  },
];
