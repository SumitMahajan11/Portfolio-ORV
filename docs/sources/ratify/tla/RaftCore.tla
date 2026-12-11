-------------------------------- MODULE RaftCore --------------------------------
(*
  Phase 1: Base Raft Core Consensus Specification
  Attribution: Based directly on Diego Ongaro's canonical raft.tla specification
  (Stanford University), adapted and bounded for Phase 1 verification of core
  election safety, log matching, and state machine safety invariants.
*)
EXTENDS Naturals, FiniteSets, Sequences, TLC

CONSTANTS
    Server,     \* Set of all servers, e.g., {s1, s2, s3}
    Value,      \* Set of values that can be proposed, e.g., {v1}
    MaxTerm,    \* Bounded maximum term for TLC model checking
    MaxLogLen   \* Bounded maximum log length for TLC model checking

CONSTANTS
    Follower,
    Candidate,
    Leader

VARIABLES
    currentTerm,    \* [Server -> Nat]
    state,          \* [Server -> {Follower, Candidate, Leader}]
    votedFor,       \* [Server -> Server \cup {"Nil"}]
    log,            \* [Server -> Seq([term: Nat, val: Value])]
    commitIndex,    \* [Server -> Nat]
    messages        \* Set of messages in flight

Nil == "Nil"

vars == <<currentTerm, state, votedFor, log, commitIndex, messages>>

\* Helpers
Quorum == {i \in SUBSET(Server) : Cardinality(i) * 2 > Cardinality(Server)}

Symmetry == Permutations(Server)

StateConstraint == Cardinality(messages) <= 2

Min(s) == CHOOSE x \in s : \A y \in s : x <= y

Max(s) == CHOOSE x \in s : \A y \in s : y <= x

LastTerm(xlog) == IF Len(xlog) = 0 THEN 0 ELSE xlog[Len(xlog)].term

IsLogUpToDate(cLastTerm, cLastIndex, rLastTerm, rLastIndex) ==
    (cLastTerm > rLastTerm) \/ ((cLastTerm = rLastTerm) /\ (cLastIndex >= rLastIndex))

UpdateLog(slog, pIndex, entries) ==
    IF Len(entries) = 0 THEN slog
    ELSE
        LET findConflict == { i \in 1..Len(entries) :
                                 pIndex + i <= Len(slog) /\ slog[pIndex + i].term /= entries[i].term }
        IN  IF findConflict = {}
            THEN IF pIndex + Len(entries) > Len(slog)
                 THEN SubSeq(slog, 1, pIndex) \o entries
                 ELSE slog
            ELSE LET minConflict == Min(findConflict)
                 IN  SubSeq(slog, 1, pIndex + minConflict - 1) \o SubSeq(entries, minConflict, Len(entries))

----------------------------------------------------------------------------------
\* Initial State

Init ==
    /\ currentTerm = [s \in Server |-> 0]
    /\ state       = [s \in Server |-> Follower]
    /\ votedFor    = [s \in Server |-> Nil]
    /\ log         = [s \in Server |-> << >>]
    /\ commitIndex = [s \in Server |-> 0]
    /\ messages    = {}

----------------------------------------------------------------------------------
\* Actions

\* Follower or Candidate times out and starts election
Timeout(s) ==
    /\ state[s] \in {Follower, Candidate}
    /\ currentTerm[s] < MaxTerm
    /\ currentTerm' = [currentTerm EXCEPT ![s] = currentTerm[s] + 1]
    /\ state'       = [state EXCEPT ![s] = Candidate]
    /\ votedFor'    = [votedFor EXCEPT ![s] = s]
    /\ UNCHANGED <<log, commitIndex, messages>>

\* Candidate broadcasts RequestVote to dest
RequestVote(s, dest) ==
    /\ state[s] = Candidate
    /\ s /= dest
    /\ \A m \in messages : ~(m.type = "RequestVoteRequest" /\ m.src = s /\ m.dest = dest /\ m.term = currentTerm[s])
    /\ messages' = messages \cup {[
            type         |-> "RequestVoteRequest",
            term         |-> currentTerm[s],
            candidateId  |-> s,
            lastLogIndex |-> Len(log[s]),
            lastLogTerm  |-> LastTerm(log[s]),
            dest         |-> dest,
            src          |-> s
        ]}
    /\ UNCHANGED <<currentTerm, state, votedFor, log, commitIndex>>

\* Server processes RequestVote request
HandleRequestVoteRequest(s, m) ==
    /\ m.type = "RequestVoteRequest"
    /\ m.dest = s
    /\ LET logOk == IsLogUpToDate(m.lastLogTerm, m.lastLogIndex, LastTerm(log[s]), Len(log[s]))
           grant ==
            /\ m.term >= currentTerm[s]
            /\ (votedFor[s] = Nil \/ votedFor[s] = m.candidateId \/ m.term > currentTerm[s])
            /\ logOk
           newTerm == IF m.term > currentTerm[s] THEN m.term ELSE currentTerm[s]
           newState == IF m.term > currentTerm[s] THEN Follower ELSE state[s]
           newVoted == IF grant THEN m.candidateId ELSE (IF m.term > currentTerm[s] THEN Nil ELSE votedFor[s])
       IN
        /\ currentTerm' = [currentTerm EXCEPT ![s] = newTerm]
        /\ state'       = [state EXCEPT ![s] = newState]
        /\ votedFor'    = [votedFor EXCEPT ![s] = newVoted]
        /\ messages'    = (messages \ {m}) \cup {[
                type        |-> "RequestVoteResponse",
                term        |-> newTerm,
                voteGranted |-> grant,
                dest        |-> m.src,
                src         |-> s
            ]}
        /\ UNCHANGED <<log, commitIndex>>

\* Candidate processes RequestVote response
HandleRequestVoteResponse(s, m) ==
    /\ m.type = "RequestVoteResponse"
    /\ m.dest = s
    /\ state[s] = Candidate
    /\ IF m.term > currentTerm[s]
       THEN
        /\ currentTerm' = [currentTerm EXCEPT ![s] = m.term]
        /\ state'       = [state EXCEPT ![s] = Follower]
        /\ votedFor'    = [votedFor EXCEPT ![s] = Nil]
        /\ messages'    = messages \ {m}
        /\ UNCHANGED <<log, commitIndex>>
       ELSE
        /\ IF m.term = currentTerm[s] /\ m.voteGranted
           THEN
            LET grantMsgs == {msg \in (messages \ {m}) :
                               /\ msg.type = "RequestVoteResponse"
                               /\ msg.dest = s
                               /\ msg.term = currentTerm[s]
                               /\ msg.voteGranted = TRUE}
                voters == {msg.src : msg \in grantMsgs} \cup {s, m.src}
            IN  IF \E q \in Quorum : q \subseteq voters
                THEN state' = [state EXCEPT ![s] = Leader]
                ELSE UNCHANGED state
           ELSE UNCHANGED state
        /\ messages' = messages \ {m}
        /\ UNCHANGED <<currentTerm, votedFor, log, commitIndex>>

\* Client proposes a value to the leader
ClientRequest(s, v) ==
    /\ state[s] = Leader
    /\ Len(log[s]) < MaxLogLen
    /\ log' = [log EXCEPT ![s] = Append(log[s], [term |-> currentTerm[s], val |-> v])]
    /\ UNCHANGED <<currentTerm, state, votedFor, commitIndex, messages>>

\* Leader sends AppendEntries to dest
AppendEntries(s, dest) ==
    /\ state[s] = Leader
    /\ s /= dest
    /\ \E prevIdx \in 0..Len(log[s]) :
        /\ \A m \in messages : ~(m.type = "AppendEntriesRequest" /\ m.src = s /\ m.dest = dest)
        /\ LET prevTerm == IF prevIdx = 0 THEN 0 ELSE log[s][prevIdx].term
               entries  == SubSeq(log[s], prevIdx + 1, Len(log[s]))
           IN
            /\ messages' = messages \cup {[
                    type         |-> "AppendEntriesRequest",
                    term         |-> currentTerm[s],
                    leaderId     |-> s,
                    prevLogIndex |-> prevIdx,
                    prevLogTerm  |-> prevTerm,
                    entries      |-> entries,
                    leaderCommit |-> commitIndex[s],
                    dest         |-> dest,
                    src          |-> s
                ]}
            /\ UNCHANGED <<currentTerm, state, votedFor, log, commitIndex>>

\* Server processes AppendEntries request
HandleAppendEntriesRequest(s, m) ==
    /\ m.type = "AppendEntriesRequest"
    /\ m.dest = s
    /\ IF m.term < currentTerm[s]
       THEN
        /\ messages' = (messages \ {m}) \cup {[
                type    |-> "AppendEntriesResponse",
                term    |-> currentTerm[s],
                success |-> FALSE,
                matchIdx|-> 0,
                dest    |-> m.src,
                src     |-> s
            ]}
        /\ UNCHANGED <<currentTerm, state, votedFor, log, commitIndex>>
       ELSE
        /\ LET newTerm  == m.term
               newState == Follower
               logOk    == \/ m.prevLogIndex = 0
                           \/ (m.prevLogIndex <= Len(log[s]) /\ log[s][m.prevLogIndex].term = m.prevLogTerm)
           IN
            /\ currentTerm' = [currentTerm EXCEPT ![s] = newTerm]
            /\ state'       = [state EXCEPT ![s] = newState]
            /\ IF logOk
               THEN
                LET newLog == UpdateLog(log[s], m.prevLogIndex, m.entries)
                    newCommit == IF m.leaderCommit > commitIndex[s]
                                 THEN Min({m.leaderCommit, Len(newLog)})
                                 ELSE commitIndex[s]
                IN
                    /\ log'         = [log EXCEPT ![s] = newLog]
                    /\ commitIndex' = [commitIndex EXCEPT ![s] = newCommit]
                    /\ messages'    = (messages \ {m}) \cup {[
                            type    |-> "AppendEntriesResponse",
                            term    |-> newTerm,
                            success |-> TRUE,
                            matchIdx|-> m.prevLogIndex + Len(m.entries),
                            dest    |-> m.src,
                            src     |-> s
                        ]}
               ELSE
                /\ messages' = (messages \ {m}) \cup {[
                        type    |-> "AppendEntriesResponse",
                        term    |-> newTerm,
                        success |-> FALSE,
                        matchIdx|-> 0,
                        dest    |-> m.src,
                        src     |-> s
                    ]}
                /\ UNCHANGED <<log, commitIndex>>
            /\ UNCHANGED votedFor

\* Leader processes AppendEntries response
HandleAppendEntriesResponse(s, m) ==
    /\ m.type = "AppendEntriesResponse"
    /\ m.dest = s
    /\ state[s] = Leader
    /\ IF m.term > currentTerm[s]
       THEN
        /\ currentTerm' = [currentTerm EXCEPT ![s] = m.term]
        /\ state'       = [state EXCEPT ![s] = Follower]
        /\ votedFor'    = [votedFor EXCEPT ![s] = Nil]
        /\ messages'    = messages \ {m}
        /\ UNCHANGED <<log, commitIndex>>
       ELSE
        /\ IF m.term = currentTerm[s] /\ m.success /\ m.matchIdx > commitIndex[s]
           THEN
            LET ackMsgs == {msg \in (messages \ {m}) :
                             /\ msg.type = "AppendEntriesResponse"
                             /\ msg.dest = s
                             /\ msg.term = currentTerm[s]
                             /\ msg.success = TRUE
                             /\ msg.matchIdx >= m.matchIdx}
                ackedNodes == {msg.src : msg \in ackMsgs} \cup {s, m.src}
            IN  IF (\E q \in Quorum : q \subseteq ackedNodes) /\ log[s][m.matchIdx].term = currentTerm[s]
                THEN commitIndex' = [commitIndex EXCEPT ![s] = m.matchIdx]
                ELSE UNCHANGED commitIndex
           ELSE UNCHANGED commitIndex
        /\ messages' = messages \ {m}
        /\ UNCHANGED <<currentTerm, state, votedFor, log>>

----------------------------------------------------------------------------------
\* Next State Relation

Next ==
    \/ \E s \in Server : Timeout(s)
    \/ \E s, dest \in Server : RequestVote(s, dest)
    \/ \E m \in messages, s \in Server : HandleRequestVoteRequest(s, m)
    \/ \E m \in messages, s \in Server : HandleRequestVoteResponse(s, m)
    \/ \E s \in Server, v \in Value : ClientRequest(s, v)
    \/ \E s, dest \in Server : AppendEntries(s, dest)
    \/ \E m \in messages, s \in Server : HandleAppendEntriesRequest(s, m)
    \/ \E m \in messages, s \in Server : HandleAppendEntriesResponse(s, m)

Spec == Init /\ [][Next]_vars

----------------------------------------------------------------------------------
\* Invariants

\* At most one leader per term
ElectionSafety ==
    \A s1, s2 \in Server :
        (state[s1] = Leader /\ state[s2] = Leader /\ s1 /= s2) =>
            (currentTerm[s1] /= currentTerm[s2])

\* If log entries have same index and term, logs match up to that index
LogMatching ==
    \A s1, s2 \in Server :
        \A i \in 1..Min({Len(log[s1]), Len(log[s2])}) :
            (log[s1][i].term = log[s2][i].term) =>
                (\A j \in 1..i : log[s1][j] = log[s2][j])

\* Committed entries are consistent across all servers
StateMachineSafety ==
    \A s1, s2 \in Server :
        \A i \in 1..Min({commitIndex[s1], commitIndex[s2]}) :
            (i > 0) => (log[s1][i] = log[s2][i])

\* A leader in term T never overwrites or truncates its own log entries
LeaderAppendOnly ==
    [][\A s \in Server :
        (state[s] = Leader /\ state'[s] = Leader /\ currentTerm[s] = currentTerm'[s]) =>
            (Len(log'[s]) >= Len(log[s]) /\ SubSeq(log'[s], 1, Len(log[s])) = log[s])]_vars

\* If an entry is committed in a given term, it is present in logs of leaders for all higher terms
LeaderCompleteness ==
    \A s \in Server :
        \A i \in 1..commitIndex[s] :
            (i > 0) =>
                (\A l \in Server :
                    (state[l] = Leader /\ currentTerm[l] >= currentTerm[s]) =>
                        (Len(log[l]) >= i /\ log[l][i] = log[s][i]))

==================================================================================

