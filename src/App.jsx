import React, { useState, useEffect, useCallback, useRef } from "react";
import { Check, ChevronRight, ChevronLeft, Lock, Plus, Trash2, Pencil, Download, Users, Vote as VoteIcon, BarChart3, Unlock, X, ImageOff, Upload, Search, RotateCcw } from "lucide-react";
import { storageGet, storageRead, storageSet, storageDelete, storageList } from "./lib/storage.js";

/* ---------------------------------------------------------
   Design tokens
--------------------------------------------------------- */
const C = {
  ink: "#1E4B36",
  inkSoft: "#2B5F44",
  paper: "#EAF3ED",
  page: "#FFFFFF",
  gold: "#B98A2E",
  goldSoft: "#E4CFA0",
  text: "#16241C",
  textMuted: "#5B6B60",
  green: "#2F8F5B",
  red: "#9C3B3B",
  line: "#D7E5DB",
};

const serif = { fontFamily: "'Fraunces', Georgia, serif" };
const sans = { fontFamily: "'Inter', system-ui, sans-serif" };

function useFonts() {
  useEffect(() => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href =
      "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap";
    document.head.appendChild(l);
    return () => document.head.removeChild(l);
  }, []);
}

const ADMIN_USERNAME = "Sudais";
const ADMIN_PASSWORD = "Aponkye@1234";

const uid = () => Math.random().toString(36).slice(2, 10);
const genPin = () => String(Math.floor(1000 + Math.random() * 9000));

/* ---------------------------------------------------------
   Root App
--------------------------------------------------------- */
export default function App() {
  useFonts();
  const [loading, setLoading] = useState(true);
  const [elections, setElections] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [mode, setMode] = useState("vote"); // vote | admin
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [showAdminEntry, setShowAdminEntry] = useState(false);
  // A voter link looks like  https://your-site/?e=<election id>  and goes straight to that election.
  const [lockedElectionId] = useState(() => {
    try { return new URLSearchParams(window.location.search).get("e"); } catch { return null; }
  });

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.has("admin")) setShowAdminEntry(true);
    } catch {
      // ignore — defaults to hidden
    }
  }, []);

  useEffect(() => {
    (async () => {
      let els = await storageGet("elections", true, null);
      let active = await storageGet("activeElectionId", true, null);
      if (!els) els = [];
      setElections(els);
      setActiveId(active || els[0]?.id || null);
      setLoading(false);
    })();
  }, []);

  const persistElections = useCallback(async (next) => {
    setElections(next);
    await storageSet("elections", next, true);
  }, []);

  const persistActiveId = useCallback(async (id) => {
    setActiveId(id);
    await storageSet("activeElectionId", id, true);
  }, []);

  const reloadElections = useCallback(async () => {
    const els = await storageGet("elections", true, null);
    if (els) setElections(els);
  }, []);

  const activeElection = elections.find((e) => e.id === activeId) || null;

  if (loading) {
    return (
      <div style={{ ...sans, background: C.page, minHeight: 480, display: "flex", alignItems: "center", justifyContent: "center", color: C.textMuted }}>
        Loading ballot…
      </div>
    );
  }

  return (
    <div style={{ ...sans, background: C.page, minHeight: 560, color: C.text }}>
      <TopBar
        mode={mode}
        setMode={(m) => {
          if (!showAdminEntry) return; // student links never expose admin
          if (m === "admin" && !adminUnlocked) {
            setMode("admin-gate");
          } else {
            setMode(m);
          }
        }}
        electionName={mode === "admin" ? activeElection?.name : undefined}
        adminUnlocked={adminUnlocked}
        showAdminEntry={showAdminEntry}
        onLogout={() => {
          setAdminUnlocked(false);
          setMode("vote");
        }}
      />

      {showAdminEntry && mode === "admin-gate" && (
        <AdminGate
          onUnlock={() => {
            setAdminUnlocked(true);
            setMode("admin");
          }}
          onCancel={() => setMode("vote")}
        />
      )}

      {(!showAdminEntry || mode === "vote") && (
        <VoteView elections={elections} lockedId={lockedElectionId} onRefresh={reloadElections} />
      )}

      {showAdminEntry && mode === "admin" && (
        <AdminView
          elections={elections}
          activeId={activeId}
          setActiveId={persistActiveId}
          setElections={persistElections}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------
   Top bar
--------------------------------------------------------- */
function TopBar({ mode, setMode, electionName, adminUnlocked, showAdminEntry, onLogout }) {
  return (
    <div style={{ background: C.ink, color: C.paper, padding: "18px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <span style={{ ...serif, fontSize: 22, fontWeight: 600, letterSpacing: 0.2 }}>The Ballot Box</span>
        {electionName && <span style={{ color: C.goldSoft, fontSize: 13 }}>{electionName}</span>}
      </div>
      {showAdminEntry && (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,0.08)", padding: 4, borderRadius: 8 }}>
            <TabButton active={mode === "vote"} onClick={() => setMode("vote")} icon={<VoteIcon size={15} />} label="Vote" />
            <TabButton active={mode === "admin" || mode === "admin-gate"} onClick={() => setMode("admin")} icon={<Lock size={15} />} label="Admin" />
          </div>
          {mode === "admin" && adminUnlocked && (
            <button
              onClick={onLogout}
              style={{
                display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 6,
                border: `1px solid rgba(255,255,255,0.25)`, background: "transparent", color: C.paper,
                fontSize: 13, fontWeight: 600, cursor: "pointer", ...sans,
              }}
            >
              <Unlock size={14} /> Log out
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function TabButton({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: 6,
        padding: "7px 14px", borderRadius: 6, border: "none", cursor: "pointer",
        background: active ? C.paper : "transparent",
        color: active ? C.ink : C.paper,
        fontSize: 13, fontWeight: 600, ...sans,
      }}
    >
      {icon}{label}
    </button>
  );
}

/* ---------------------------------------------------------
   Admin gate (lightweight PIN — prototype only)
--------------------------------------------------------- */
function AdminGate({ onUnlock, onCancel }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");

  function attempt() {
    if (username.trim() === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      onUnlock();
    } else {
      setErr("Incorrect username or password.");
    }
  }

  return (
    <div style={{ maxWidth: 360, margin: "60px auto", padding: 28, background: "#fff", border: `1px solid ${C.line}`, borderRadius: 4 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
        <Lock size={18} color={C.ink} />
        <h2 style={{ ...serif, fontSize: 20, margin: 0 }}>Staff access</h2>
      </div>
      <p style={{ fontSize: 13, color: C.textMuted, marginBottom: 16, lineHeight: 1.5 }}>
        Sign in to manage elections, candidates and results.
      </p>
      <Field label="Username">
        <input
          value={username}
          onChange={(e) => { setUsername(e.target.value); setErr(""); }}
          placeholder="Username"
          style={{ ...inputStyle, padding: "10px 12px", fontSize: 15, marginBottom: 10 }}
          onKeyDown={(e) => e.key === "Enter" && attempt()}
        />
      </Field>
      <Field label="Password">
        <input
          type="password"
          value={password}
          onChange={(e) => { setPassword(e.target.value); setErr(""); }}
          placeholder="Password"
          style={{ ...inputStyle, padding: "10px 12px", fontSize: 15, marginBottom: 10 }}
          onKeyDown={(e) => e.key === "Enter" && attempt()}
        />
      </Field>
      {err && <div style={{ color: C.red, fontSize: 13, marginBottom: 10 }}>{err}</div>}
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={attempt} style={btnPrimary}>Sign in</button>
        <button onClick={onCancel} style={btnGhost}>Cancel</button>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------
   Buttons (shared styles)
--------------------------------------------------------- */
const btnPrimary = {
  background: C.ink, color: C.paper, border: "none", borderRadius: 4,
  padding: "10px 18px", fontSize: 14, fontWeight: 600, cursor: "pointer",
};
const btnGhost = {
  background: "transparent", color: C.ink, border: `1px solid ${C.line}`, borderRadius: 4,
  padding: "10px 18px", fontSize: 14, fontWeight: 600, cursor: "pointer",
};
const btnGold = {
  background: C.gold, color: "#fff", border: "none", borderRadius: 4,
  padding: "10px 18px", fontSize: 14, fontWeight: 600, cursor: "pointer",
};

/* ---------------------------------------------------------
   VOTE VIEW
--------------------------------------------------------- */
function VoteView({ elections, lockedId, onRefresh }) {
  const [chosenId, setChosenId] = useState(null);
  const open = elections.filter((e) => e.open);
  const refreshBtn = <button onClick={onRefresh} style={btnGhost}>Check again</button>;

  let election = null;
  if (lockedId) {
    election = elections.find((e) => e.id === lockedId) || null;
    if (!election) {
      return (
        <EmptyState
          icon={<Lock size={28} color={C.textMuted} />}
          title="Election not found"
          body="This voting link doesn't match an election. Check that you copied the whole link, or ask the organiser for a new one."
          action={refreshBtn}
        />
      );
    }
  } else {
    election = elections.find((e) => e.id === chosenId) || (open.length === 1 ? open[0] : null);
  }

  if (!election) {
    if (open.length === 0) {
      return (
        <EmptyState
          icon={<VoteIcon size={28} color={C.textMuted} />}
          title="No elections are open"
          body="There's nothing to vote on right now. Check back once your organiser opens voting."
          action={refreshBtn}
        />
      );
    }
    return (
      <div style={{ maxWidth: 520, margin: "48px auto", padding: "0 20px" }}>
        <h2 style={{ ...serif, fontSize: 24, margin: "0 0 4px" }}>Choose your election</h2>
        <p style={{ fontSize: 13, color: C.textMuted, marginBottom: 18 }}>Pick the election you've been asked to vote in.</p>
        <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 4, overflow: "hidden" }}>
          {open.map((e, i) => (
            <button
              key={e.id}
              onClick={() => setChosenId(e.id)}
              style={{ width: "100%", textAlign: "left", padding: "16px 18px", border: "none", borderTop: i > 0 ? `1px solid ${C.line}` : "none", background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: 12 }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                {e.organization && <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", color: C.gold, marginBottom: 2 }}>{e.organization}</div>}
                <div style={{ ...serif, fontSize: 17, fontWeight: 600, color: C.text }}>{e.name}</div>
                {e.description && <div style={{ fontSize: 12, color: C.textMuted, marginTop: 3, lineHeight: 1.4 }}>{e.description}</div>}
              </div>
              <ChevronRight size={16} color={C.textMuted} />
            </button>
          ))}
        </div>
      </div>
    );
  }

  const canGoBack = !lockedId && open.length > 1;
  return <BallotFlow key={election.id} election={election} onBack={canGoBack ? () => setChosenId(null) : null} />;
}

function BallotFlow({ election, onBack }) {
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null); // {id, name, classId, pin}
  const [pinInput, setPinInput] = useState("");
  const [checkedIn, setCheckedIn] = useState(false);
  const [step, setStep] = useState(0); // index into positions
  const [selections, setSelections] = useState({}); // positionId -> array of candidateIds
  const [votedRecord, setVotedRecord] = useState(null); // loaded voted map for this student
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [checkErr, setCheckErr] = useState("");
  const [submitErr, setSubmitErr] = useState("");

  if (!election.open) {
    return (
      <EmptyState
        icon={<Lock size={28} color={C.textMuted} />}
        title="Voting is not open"
        body={`Voting for "${election.name}" hasn't started yet. Check back once the organiser opens the ballot.`}
      />
    );
  }

  function isEligible(pos) {
    return !pos.eligibleClassIds || pos.eligibleClassIds.length === 0 || pos.eligibleClassIds.includes(selectedStudent?.classId);
  }

  const ballotKey = (voterId) => `ballot:${election.id}:${election.voteGeneration || 0}:${voterId}`;
  const picksPerPosition = Math.max(1, parseInt(election.picks ?? 2, 10) || 1);

  async function handleCheckIn() {
    if (!selectedStudent) { setCheckErr("Pick your name from the list to continue."); return; }
    if (!pinInput.trim()) { setCheckErr("Enter your PIN to continue."); return; }
    if (pinInput.trim() !== selectedStudent.pin) { setCheckErr("That PIN doesn't match this name. Ask the organiser if you've forgotten it."); return; }
    let ballot;
    try {
      ballot = await storageRead(ballotKey(selectedStudent.id));
    } catch {
      setCheckErr("We couldn't reach the server. Check your internet connection and try again.");
      return;
    }
    const record = ballot?.selections || {};
    const eligiblePositions = election.positions.filter((p) => p.candidates.length > 0 && isEligible(p));
    if (eligiblePositions.length === 0) {
      setCheckErr("There's nothing for your group to vote on right now — check with the organiser.");
      return;
    }
    const remainingPositions = eligiblePositions.filter((p) => !record[p.id]);
    if (remainingPositions.length === 0) {
      setVotedRecord(record);
      setCheckedIn(true);
      setDone(true);
      return;
    }
    setVotedRecord(record);
    setCheckedIn(true);
    setStep(0);
  }

  const positions = election.positions.filter((p) => p.candidates.length > 0 && isEligible(p));
  const currentPosition = positions[step];

  async function submitAllVotes() {
    setSubmitting(true);
    setSubmitErr("");
    try {
      const key = ballotKey(selectedStudent.id);
      // Fresh read right before saving, so an earlier ballot from this voter is never overwritten.
      const existing = await storageRead(key);
      const merged = { ...(existing?.selections || {}) };
      for (const pos of positions) {
        const candIds = selections[pos.id] || [];
        if (candIds.length === 0 || merged[pos.id]) continue;
        merged[pos.id] = candIds;
      }
      const ok = await storageSet(key, { selections: merged, at: new Date().toISOString() }, true);
      if (!ok) throw new Error("save failed");
      setDone(true);
    } catch {
      setSubmitErr("We couldn't record your vote. Check your internet connection and press Submit again.");
    }
    setSubmitting(false);
  }

  function resetToCheckIn() {
    setSelectedClassId(null);
    setSelectedStudent(null);
    setPinInput("");
    setCheckedIn(false);
    setStep(0);
    setSelections({});
    setVotedRecord(null);
    setSubmitting(false);
    setDone(false);
    setCheckErr("");
    setSubmitErr("");
  }

  if (done) {
    return (
      <div style={{ maxWidth: 420, margin: "70px auto", textAlign: "center", padding: 20 }}>
        <div style={{ marginBottom: 14 }}><Check size={28} color={C.green} /></div>
        <h2 style={{ ...serif, fontSize: 20, margin: "0 0 8px" }}>Your vote has been recorded</h2>
        <p style={{ fontSize: 13, color: C.textMuted, lineHeight: 1.5, marginBottom: 20 }}>Thank you for voting. You can close this page now.</p>
        <button onClick={resetToCheckIn} style={btnGhost}>Check in as another voter</button>
        {onBack && (
          <div style={{ marginTop: 12 }}>
            <button onClick={onBack} style={{ background: "none", border: "none", color: C.textMuted, fontSize: 12, textDecoration: "underline", cursor: "pointer" }}>Choose a different election</button>
          </div>
        )}
      </div>
    );
  }

  if (!checkedIn) {
    const classes = election.classes || [];
    const roster = election.roster || [];
    if (classes.length === 0 || roster.length === 0) {
      return (
        <EmptyState
          icon={<Users size={28} color={C.textMuted} />}
          title="No voter list yet"
          body="The organiser needs to add groups and voters (Admin → Voters) before voting can open."
        />
      );
    }
    const classRoster = selectedClassId ? roster.filter((s) => s.classId === selectedClassId) : [];
    return (
      <div style={{ maxWidth: 440, margin: "56px auto", padding: 28, background: "#fff", border: `1px solid ${C.line}`, borderRadius: 4 }}>
        {election.organization && (
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", color: C.gold, marginBottom: 6 }}>{election.organization}</div>
        )}
        <h2 style={{ ...serif, fontSize: 24, margin: "0 0 6px" }}>{election.name}</h2>
        {election.description && (
          <p style={{ fontSize: 13, color: C.text, lineHeight: 1.5, margin: "0 0 12px" }}>{election.description}</p>
        )}
        <p style={{ fontSize: 13, color: C.textMuted, marginBottom: 20 }}>
          Choose your group, find your name, then enter your PIN to check in.
        </p>

        <Field label="Group">
          <select
            value={selectedClassId || ""}
            onChange={(e) => { setSelectedClassId(e.target.value || null); setSelectedStudent(null); setPinInput(""); setCheckErr(""); }}
            style={{ ...inputStyle, marginBottom: 14, padding: "10px 12px", fontSize: 15 }}
          >
            <option value="">Select your group…</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>

        {selectedClassId && (
          <div style={{ marginBottom: 14 }}>
            <Field label="Your name">
              <StudentPicker
                roster={classRoster}
                selected={selectedStudent}
                onSelect={(s) => { setSelectedStudent(s); setPinInput(""); setCheckErr(""); }}
              />
            </Field>
          </div>
        )}

        {selectedStudent && (
          <Field label="Your PIN">
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pinInput}
              onChange={(e) => { setPinInput(e.target.value); setCheckErr(""); }}
              placeholder="4-digit PIN"
              style={{ ...inputStyle, padding: "10px 12px", fontSize: 15, marginBottom: 4 }}
              onKeyDown={(e) => e.key === "Enter" && handleCheckIn()}
            />
          </Field>
        )}

        {checkErr && <div style={{ color: C.red, fontSize: 13, margin: "10px 0" }}>{checkErr}</div>}
        <button onClick={handleCheckIn} style={{ ...btnPrimary, width: "100%", marginTop: 14 }}>Start voting</button>
        {onBack && (
          <div style={{ marginTop: 14, textAlign: "center" }}>
            <button onClick={onBack} style={{ background: "none", border: "none", color: C.textMuted, fontSize: 12, textDecoration: "underline", cursor: "pointer" }}>Choose a different election</button>
          </div>
        )}
      </div>
    );
  }

  if (positions.length === 0) {
    return <EmptyState icon={<VoteIcon size={28} color={C.textMuted} />} title="No candidates yet" body="Ask staff to add candidates before voting can begin." />;
  }

  // If already voted this position (re-entry mid-way), skip forward
  if (votedRecord?.[currentPosition?.id] && step < positions.length - 1) {
    setTimeout(() => setStep((s) => s + 1), 0);
    return null;
  }

  const isReview = step === positions.length;

  if (isReview) {
    return (
      <div style={{ maxWidth: 520, margin: "40px auto", padding: "0 20px 40px" }}>
        <h2 style={{ ...serif, fontSize: 24, marginBottom: 4 }}>Review your ballot</h2>
        <p style={{ fontSize: 13, color: C.textMuted, marginBottom: 20 }}>Check your choices before submitting. You won't be able to change them after.</p>
        <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 4, overflow: "hidden", marginBottom: 20 }}>
          {positions.map((pos, i) => {
            const candIds = selections[pos.id] || [];
            const chosen = pos.candidates.filter((c) => candIds.includes(c.id));
            const already = votedRecord?.[pos.id];
            return (
              <div key={pos.id} style={{ padding: "14px 18px", borderTop: i > 0 ? `1px solid ${C.line}` : "none" }}>
                <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 4 }}>{pos.title}</div>
                {already ? (
                  <div style={{ fontSize: 15, fontWeight: 600 }}>Already voted</div>
                ) : chosen.length > 0 ? (
                  chosen.map((cand) => (
                    <div key={cand.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 2 }}>
                      <span style={{ fontSize: 15, fontWeight: 600 }}>#{cand.number} {cand.name}</span>
                      <Check size={16} color={C.green} />
                    </div>
                  ))
                ) : (
                  <div style={{ fontSize: 15, fontWeight: 600 }}>No selection</div>
                )}
              </div>
            );
          })}
        </div>
        {submitErr && <div style={{ color: C.red, fontSize: 13, marginBottom: 12, lineHeight: 1.4 }}>{submitErr}</div>}
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={() => setStep(positions.length - 1)} style={btnGhost}><ChevronLeft size={14} style={{ verticalAlign: -2 }} /> Back</button>
          <button disabled={submitting} onClick={submitAllVotes} style={{ ...btnGold, flex: 1 }}>
            {submitting ? "Submitting…" : "Submit my ballot"}
          </button>
        </div>
      </div>
    );
  }

  const requiredCount = Math.min(picksPerPosition, currentPosition.candidates.length);
  const currentSelections = selections[currentPosition.id] || [];

  function toggleCandidate(candId) {
    setSelections((s) => {
      const current = s[currentPosition.id] || [];
      let next;
      if (current.includes(candId)) {
        next = current.filter((id) => id !== candId);
      } else {
        if (current.length >= requiredCount) return s;
        next = [...current, candId];
      }
      return { ...s, [currentPosition.id]: next };
    });
  }

  return (
    <div style={{ maxWidth: 560, margin: "32px auto", padding: "0 20px 40px" }}>
      <ProgressDots total={positions.length} current={step} />
      <h2 style={{ ...serif, fontSize: 24, margin: "14px 0 2px" }}>{currentPosition.title}</h2>
      <p style={{ fontSize: 13, color: C.textMuted, marginBottom: 18 }}>
        Select exactly {requiredCount} candidate{requiredCount !== 1 ? "s" : ""} ({currentSelections.length}/{requiredCount} chosen), then continue.
      </p>

      <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 4, overflow: "hidden" }}>
        {currentPosition.candidates.sort((a, b) => a.number - b.number).map((cand, i) => (
          <CandidateRow
            key={cand.id}
            candidate={cand}
            selected={currentSelections.includes(cand.id)}
            disabled={!currentSelections.includes(cand.id) && currentSelections.length >= requiredCount}
            first={i === 0}
            onSelect={() => toggleCandidate(cand.id)}
          />
        ))}
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
        {step > 0 && (
          <button onClick={() => setStep((s) => s - 1)} style={btnGhost}><ChevronLeft size={14} style={{ verticalAlign: -2 }} /> Back</button>
        )}
        <button
          disabled={currentSelections.length !== requiredCount}
          onClick={() => setStep((s) => s + 1)}
          style={{ ...btnPrimary, flex: 1, opacity: currentSelections.length === requiredCount ? 1 : 0.4 }}
        >
          {step === positions.length - 1 ? "Review ballot" : "Next"} <ChevronRight size={14} style={{ verticalAlign: -2 }} />
        </button>
      </div>
    </div>
  );
}

function ProgressDots({ total, current }) {
  return (
    <div style={{ display: "flex", gap: 6 }}>
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} style={{ height: 4, flex: 1, borderRadius: 2, background: i <= current ? C.gold : C.line }} />
      ))}
    </div>
  );
}

function StudentPicker({ roster, selected, onSelect }) {
  const [query, setQuery] = useState(selected?.name || "");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const boxRef = useRef(null);

  useEffect(() => {
    function onClickOutside(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const filtered = query.trim()
    ? roster.filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()))
    : roster;

  function choose(s) {
    onSelect(s);
    setQuery(s.name);
    setOpen(false);
  }

  return (
    <div ref={boxRef} style={{ position: "relative" }}>
      <div style={{ position: "relative" }}>
        <Search size={15} color={C.textMuted} style={{ position: "absolute", left: 11, top: 12 }} />
        <input
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); onSelect(null); setHighlight(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setHighlight((h) => Math.min(h + 1, filtered.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setHighlight((h) => Math.max(h - 1, 0)); }
            else if (e.key === "Enter" && filtered[highlight]) { choose(filtered[highlight]); }
          }}
          placeholder="Type your name…"
          style={{ width: "100%", boxSizing: "border-box", padding: "10px 12px 10px 34px", border: `1px solid ${selected ? C.green : C.line}`, borderRadius: 4, fontSize: 15 }}
        />
        {selected && <Check size={16} color={C.green} style={{ position: "absolute", right: 11, top: 13 }} />}
      </div>
      {open && filtered.length > 0 && (
        <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, background: "#fff", border: `1px solid ${C.line}`, borderRadius: 4, maxHeight: 220, overflowY: "auto", zIndex: 10, boxShadow: "0 4px 14px rgba(30,75,54,0.14)" }}>
          {filtered.map((s, i) => (
            <div
              key={s.id}
              onMouseDown={() => choose(s)}
              onMouseEnter={() => setHighlight(i)}
              style={{ padding: "9px 14px", fontSize: 14, cursor: "pointer", background: i === highlight ? C.paper : "#fff", borderTop: i > 0 ? `1px solid ${C.line}` : "none" }}
            >
              {s.name}
            </div>
          ))}
        </div>
      )}
      {open && filtered.length === 0 && (
        <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, background: "#fff", border: `1px solid ${C.line}`, borderRadius: 4, padding: "10px 14px", fontSize: 13, color: C.textMuted, zIndex: 10 }}>
          No match found in the voter list.
        </div>
      )}
    </div>
  );
}

function CandidateRow({ candidate, selected, disabled, onSelect, first }) {
  return (
    <button
      onClick={disabled ? undefined : onSelect}
      style={{
        width: "100%", textAlign: "left", display: "flex", gap: 14, alignItems: "center",
        padding: "16px 18px", border: "none", borderTop: first ? "none" : `1px solid ${C.line}`,
        background: selected ? "#FBF6EA" : "#fff", cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.45 : 1,
      }}
    >
      <div style={{ ...serif, fontSize: 22, color: C.textMuted, width: 30, flexShrink: 0 }}>{candidate.number}</div>
      <PhotoThumb url={candidate.photoUrl} name={candidate.name} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 16, fontWeight: 600, color: C.text }}>{candidate.name}</div>
        <div style={{ fontSize: 12, color: C.textMuted, marginBottom: 2 }}>{candidate.representing}</div>
        {candidate.manifesto && <div style={{ fontSize: 12, color: C.textMuted, lineHeight: 1.4 }}>{candidate.manifesto}</div>}
      </div>
      <div style={{
        width: 22, height: 22, borderRadius: 5, border: `2px solid ${selected ? C.gold : C.line}`,
        display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, background: selected ? C.gold : "transparent",
      }}>
        {selected && <Check size={13} color="#fff" />}
      </div>
    </button>
  );
}

function PhotoThumb({ url, name }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) {
    return (
      <div style={{ width: 44, height: 44, borderRadius: "50%", background: C.paper, border: `1px solid ${C.line}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 15, fontWeight: 600, color: C.ink, ...serif }}>
        {name?.[0]?.toUpperCase() || "?"}
      </div>
    );
  }
  return <img src={url} alt={name} onError={() => setFailed(true)} style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover", flexShrink: 0, border: `1px solid ${C.line}` }} />;
}

function EmptyState({ icon, title, body, action }) {
  return (
    <div style={{ maxWidth: 420, margin: "70px auto", textAlign: "center", padding: 20 }}>
      <div style={{ marginBottom: 14 }}>{icon}</div>
      <h2 style={{ ...serif, fontSize: 20, margin: "0 0 8px" }}>{title}</h2>
      <p style={{ fontSize: 13, color: C.textMuted, lineHeight: 1.5 }}>{body}</p>
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  );
}

/* ---------------------------------------------------------
   ADMIN VIEW
--------------------------------------------------------- */
function AdminView({ elections, activeId, setActiveId, setElections }) {
  const [tab, setTab] = useState("elections"); // elections | candidates | results
  const election = elections.find((e) => e.id === activeId) || elections[0];

  function updateElection(next) {
    setElections(elections.map((e) => (e.id === next.id ? next : e)));
  }

  function createElection(name) {
    const e = { id: uid(), name, organization: "", description: "", picks: 1, open: false, voteGeneration: 0, classes: [], roster: [], positions: [] };
    const next = [...elections, e];
    setElections(next);
    setActiveId(e.id);
  }

  function deleteElection(id) {
    const next = elections.filter((e) => e.id !== id);
    setElections(next);
    if (activeId === id) setActiveId(next[0]?.id || null);
  }

  return (
    <div style={{ display: "flex", minHeight: 500 }}>
      <div style={{ width: 190, background: C.inkSoft, color: C.paper, padding: "20px 0", flexShrink: 0 }}>
        <SideTab active={tab === "elections"} onClick={() => setTab("elections")} icon={<VoteIcon size={15} />} label="Elections" />
        <SideTab active={tab === "candidates"} onClick={() => setTab("candidates")} icon={<Users size={15} />} label="Positions & candidates" />
        <SideTab active={tab === "roster"} onClick={() => setTab("roster")} icon={<Search size={15} />} label="Voters" />
        <SideTab active={tab === "results"} onClick={() => setTab("results")} icon={<BarChart3 size={15} />} label="Results" />
      </div>
      <div style={{ flex: 1, padding: 24, minWidth: 0 }}>
        {tab === "elections" && (
          <ElectionsTab
            elections={elections}
            activeId={activeId}
            setActiveId={setActiveId}
            onCreate={createElection}
            onDelete={deleteElection}
            onUpdate={updateElection}
          />
        )}
        {tab === "candidates" && election && (
          <CandidatesTab election={election} onUpdate={updateElection} />
        )}
        {tab === "roster" && election && (
          <ClassesTab election={election} onUpdate={updateElection} />
        )}
        {tab === "results" && election && (
          <ResultsTab election={election} onUpdate={updateElection} />
        )}
        {!election && tab !== "elections" && (
          <EmptyState icon={<VoteIcon size={26} color={C.textMuted} />} title="No election selected" body="Create an election first." />
        )}
      </div>
    </div>
  );
}

function SideTab({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: 9, width: "100%", padding: "11px 20px",
        background: active ? "rgba(255,255,255,0.12)" : "transparent", border: "none",
        borderLeft: active ? `3px solid ${C.gold}` : "3px solid transparent",
        color: C.paper, fontSize: 13, fontWeight: 600, cursor: "pointer", textAlign: "left",
      }}
    >
      {icon}{label}
    </button>
  );
}

function ElectionsTab({ elections, activeId, setActiveId, onCreate, onDelete, onUpdate }) {
  const [newName, setNewName] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null); // election being confirmed for delete
  const [editingId, setEditingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const voterLink = (e) => `${window.location.origin}/?e=${e.id}`;

  async function copyLink(e) {
    try {
      await navigator.clipboard.writeText(voterLink(e));
      setCopiedId(e.id);
      setTimeout(() => setCopiedId((id) => (id === e.id ? null : id)), 2000);
    } catch {
      // Clipboard blocked — the link is still selectable in its box.
    }
  }

  return (
    <div>
      <h2 style={{ ...serif, fontSize: 22, marginBottom: 4 }}>Elections</h2>
      <p style={{ fontSize: 13, color: C.textMuted, marginBottom: 6 }}>
        Each election has its own title, voters, positions and voting link — run as many as you like, for any group or organization, at the same time.
      </p>
      <p style={{ fontSize: 12, color: C.textMuted, marginBottom: 18 }}>
        Tap the circle beside an election to manage its voters, positions and results in the other tabs.
      </p>

      <div style={{ display: "flex", gap: 8, marginBottom: 22 }}>
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Election title, e.g. Staff Welfare Committee Vote 2026"
          style={{ flex: 1, padding: "9px 12px", border: `1px solid ${C.line}`, borderRadius: 4, fontSize: 14 }}
          onKeyDown={(e) => { if (e.key === "Enter" && newName.trim()) { onCreate(newName.trim()); setNewName(""); } }}
        />
        <button
          onClick={() => { if (newName.trim()) { onCreate(newName.trim()); setNewName(""); } }}
          style={btnPrimary}
        ><Plus size={14} style={{ verticalAlign: -2 }} /> New election</button>
      </div>

      <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 4, overflow: "hidden" }}>
        {elections.length === 0 && <div style={{ padding: 18, fontSize: 13, color: C.textMuted }}>No elections yet — name your first one above.</div>}
        {elections.map((e, i) => (
          <div key={e.id} style={{ padding: "14px 18px", borderTop: i > 0 ? `1px solid ${C.line}` : "none" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <button onClick={() => setActiveId(e.id)} style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                <div style={{ width: 16, height: 16, borderRadius: "50%", border: `2px solid ${C.gold}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {e.id === activeId && <div style={{ width: 8, height: 8, borderRadius: "50%", background: C.gold }} />}
                </div>
              </button>
              <div style={{ flex: 1, minWidth: 0 }}>
                {e.organization && <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.5, textTransform: "uppercase", color: C.gold }}>{e.organization}</div>}
                <div style={{ fontSize: 15, fontWeight: 600 }}>{e.name}</div>
                <div style={{ fontSize: 12, color: C.textMuted }}>
                  {e.positions.length} position{e.positions.length !== 1 ? "s" : ""} · {(e.roster || []).length} voter{(e.roster || []).length !== 1 ? "s" : ""}
                  {e.id === activeId ? " · Managing now" : ""}
                </div>
              </div>
              <VotingToggle open={e.open} onToggle={() => onUpdate({ ...e, open: !e.open })} />
              <button onClick={() => setEditingId(editingId === e.id ? null : e.id)} style={iconBtn} title="Edit details"><Pencil size={15} /></button>
              <button onClick={() => setPendingDelete(e)} style={iconBtn} title="Delete election"><Trash2 size={15} /></button>
            </div>

            <div style={{ display: "flex", gap: 6, marginTop: 10, alignItems: "center" }}>
              <span style={{ fontSize: 11, color: C.textMuted, flexShrink: 0 }}>Voter link</span>
              <input readOnly value={voterLink(e)} onFocus={(ev) => ev.target.select()} style={{ ...inputStyle, flex: 1, fontSize: 12 }} />
              <button onClick={() => copyLink(e)} style={{ ...btnGhost, padding: "6px 12px", fontSize: 12 }}>{copiedId === e.id ? "Copied" : "Copy"}</button>
            </div>

            {editingId === e.id && (
              <EditElectionForm
                election={e}
                onSave={(next) => { onUpdate(next); setEditingId(null); }}
                onCancel={() => setEditingId(null)}
              />
            )}
          </div>
        ))}
      </div>

      {pendingDelete && (
        <ConfirmModal
          title={`Delete "${pendingDelete.name}"?`}
          message="This removes the election, its positions, candidates and voter list. This cannot be undone."
          confirmLabel="Delete election"
          danger
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => { onDelete(pendingDelete.id); setPendingDelete(null); }}
        />
      )}
    </div>
  );
}

function EditElectionForm({ election, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: election.name || "",
    organization: election.organization || "",
    description: election.description || "",
    picks: String(election.picks ?? 2),
  });
  const set = (k) => (ev) => setForm((f) => ({ ...f, [k]: ev.target.value }));

  function save() {
    if (!form.name.trim()) return;
    onSave({
      ...election,
      name: form.name.trim(),
      organization: form.organization.trim(),
      description: form.description.trim(),
      picks: Math.max(1, parseInt(form.picks, 10) || 1),
    });
  }

  return (
    <div style={{ marginTop: 12, padding: 14, background: "#FBFAF6", border: `1px solid ${C.line}`, borderRadius: 4 }}>
      <Field label="Election title">
        <input value={form.name} onChange={set("name")} style={{ ...inputStyle, marginBottom: 10 }} placeholder="e.g. Infant School Student Representative Council Election Ballot — 2026/2027 Academic Year" />
      </Field>
      <Field label="Organization / who is voting (optional)">
        <input value={form.organization} onChange={set("organization")} style={{ ...inputStyle, marginBottom: 10 }} placeholder="e.g. Al-Hidaya Educational Complex, or Parent-Teacher Association" />
      </Field>
      <Field label="Purpose or instructions shown to voters (optional)">
        <textarea value={form.description} onChange={set("description")} rows={2} style={{ ...inputStyle, marginBottom: 10, resize: "vertical" }} placeholder="e.g. Choose the pupils who will represent Infant School on the Student Council." />
      </Field>
      <Field label="Candidates each voter must choose, per position">
        <input type="number" min={1} max={20} value={form.picks} onChange={set("picks")} style={{ ...inputStyle, width: 90, marginBottom: 12 }} />
      </Field>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={save} style={btnPrimary}>Save details</button>
        <button onClick={onCancel} style={btnGhost}>Cancel</button>
      </div>
    </div>
  );
}

function VotingToggle({ open, onToggle }) {
  return (
    <button
      onClick={onToggle}
      style={{
        display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 4, border: "none", cursor: "pointer",
        background: open ? "#E7F0EA" : "#F0ECE0", color: open ? C.green : C.textMuted, fontSize: 12, fontWeight: 600,
      }}
    >
      {open ? <Unlock size={13} /> : <Lock size={13} />} {open ? "Voting open" : "Voting closed"}
    </button>
  );
}

const iconBtn = { background: "none", border: "none", cursor: "pointer", color: C.textMuted, padding: 6 };

function ClassChip({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: "4px 10px", borderRadius: 12, border: `1px solid ${active ? C.ink : C.line}`,
        background: active ? C.ink : "transparent", color: active ? C.paper : C.textMuted,
        fontSize: 11, fontWeight: 600, cursor: "pointer",
      }}
    >
      {label}
    </button>
  );
}

function ConfirmModal({ title, message, confirmLabel = "Confirm", danger, busy, onConfirm, onCancel }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(22,36,28,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}>
      <div style={{ background: "#fff", borderRadius: 6, padding: 24, maxWidth: 380, width: "100%", boxShadow: "0 12px 32px rgba(22,36,28,0.25)" }}>
        <h3 style={{ ...serif, fontSize: 18, margin: "0 0 10px" }}>{title}</h3>
        <p style={{ fontSize: 13, color: C.textMuted, lineHeight: 1.5, marginBottom: 20, whiteSpace: "pre-line" }}>{message}</p>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button onClick={onCancel} disabled={busy} style={btnGhost}>Cancel</button>
          <button onClick={onConfirm} disabled={busy} style={{ ...btnPrimary, background: danger ? C.red : C.ink, opacity: busy ? 0.7 : 1 }}>
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function CandidatesTab({ election, onUpdate }) {
  const [addingPosition, setAddingPosition] = useState(false);
  const [newPositionTitle, setNewPositionTitle] = useState("");
  const classes = election.classes || [];

  function addPosition() {
    if (!newPositionTitle.trim()) return;
    onUpdate({ ...election, positions: [...election.positions, { id: uid(), title: newPositionTitle.trim(), eligibleClassIds: [], candidates: [] }] });
    setNewPositionTitle("");
    setAddingPosition(false);
  }
  function deletePosition(posId) {
    onUpdate({ ...election, positions: election.positions.filter((p) => p.id !== posId) });
  }
  function updatePosition(next) {
    onUpdate({ ...election, positions: election.positions.map((p) => (p.id === next.id ? next : p)) });
  }

  return (
    <div>
      <h2 style={{ ...serif, fontSize: 22, marginBottom: 4 }}>{election.name}</h2>
      <p style={{ fontSize: 13, color: C.textMuted, marginBottom: 18 }}>Add positions, then add or edit the candidates running for each. Use the chips under each position to choose which groups get to vote for it.</p>

      {election.positions.map((pos) => (
        <PositionBlock key={pos.id} position={pos} classes={classes} onUpdate={updatePosition} onDelete={() => deletePosition(pos.id)} />
      ))}

      {addingPosition ? (
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <input
            autoFocus value={newPositionTitle} onChange={(e) => setNewPositionTitle(e.target.value)}
            placeholder="e.g. Sports Prefect" style={{ flex: 1, padding: "9px 12px", border: `1px solid ${C.line}`, borderRadius: 4, fontSize: 14 }}
            onKeyDown={(e) => e.key === "Enter" && addPosition()}
          />
          <button onClick={addPosition} style={btnPrimary}>Add</button>
          <button onClick={() => setAddingPosition(false)} style={btnGhost}>Cancel</button>
        </div>
      ) : (
        <button onClick={() => setAddingPosition(true)} style={{ ...btnGhost, marginTop: 6 }}><Plus size={14} style={{ verticalAlign: -2 }} /> Add position</button>
      )}
    </div>
  );
}

function PositionBlock({ position, classes, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(null); // candidate id being edited, or "new"

  function saveCandidate(cand) {
    const exists = position.candidates.some((c) => c.id === cand.id);
    const candidates = exists ? position.candidates.map((c) => (c.id === cand.id ? cand : c)) : [...position.candidates, cand];
    onUpdate({ ...position, candidates });
    setEditing(null);
  }
  function deleteCandidate(id) {
    onUpdate({ ...position, candidates: position.candidates.filter((c) => c.id !== id) });
  }
  function toggleClass(classId) {
    const current = position.eligibleClassIds || [];
    const next = current.includes(classId) ? current.filter((id) => id !== classId) : [...current, classId];
    onUpdate({ ...position, eligibleClassIds: next });
  }
  function setAllClasses() {
    onUpdate({ ...position, eligibleClassIds: [] });
  }

  const isAll = !position.eligibleClassIds || position.eligibleClassIds.length === 0;

  return (
    <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 4, marginBottom: 16, overflow: "hidden" }}>
      <div style={{ padding: "12px 16px", background: C.paper }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: classes.length > 0 ? 10 : 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>{position.title}</div>
          <button onClick={onDelete} style={iconBtn}><Trash2 size={14} /></button>
        </div>
        {classes.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <span style={{ fontSize: 11, color: C.textMuted, marginRight: 2 }}>Eligible to vote:</span>
            <ClassChip label="All groups" active={isAll} onClick={setAllClasses} />
            {classes.map((c) => (
              <ClassChip key={c.id} label={c.name} active={!isAll && position.eligibleClassIds.includes(c.id)} onClick={() => toggleClass(c.id)} />
            ))}
          </div>
        )}
      </div>
      {position.candidates.sort((a, b) => a.number - b.number).map((c) => (
        <div key={c.id} style={{ padding: "12px 16px", borderTop: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ ...serif, fontSize: 18, color: C.textMuted, width: 22 }}>{c.number}</div>
          <PhotoThumb url={c.photoUrl} name={c.name} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{c.name}</div>
            <div style={{ fontSize: 12, color: C.textMuted }}>{c.representing}</div>
          </div>
          <button onClick={() => setEditing(c.id)} style={iconBtn}><Pencil size={14} /></button>
          <button onClick={() => deleteCandidate(c.id)} style={iconBtn}><Trash2 size={14} /></button>
        </div>
      ))}
      {editing && editing !== "new" && (
        <CandidateForm
          initial={position.candidates.find((c) => c.id === editing)}
          onSave={saveCandidate}
          onCancel={() => setEditing(null)}
        />
      )}
      {editing === "new" && (
        <CandidateForm
          initial={{ id: uid(), number: (Math.max(0, ...position.candidates.map((c) => c.number)) || 0) + 1, name: "", representing: "", manifesto: "", photoUrl: "" }}
          onSave={saveCandidate}
          onCancel={() => setEditing(null)}
        />
      )}
      {!editing && (
        <button onClick={() => setEditing("new")} style={{ ...btnGhost, margin: 14, borderStyle: "dashed" }}><Plus size={14} style={{ verticalAlign: -2 }} /> Add candidate</button>
      )}
    </div>
  );
}

function ClassesTab({ election, onUpdate }) {
  const classes = election.classes || [];
  const roster = election.roster || [];
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || null);
  const [newClassName, setNewClassName] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [singleName, setSingleName] = useState("");
  const [query, setQuery] = useState("");
  const [pendingDeleteClass, setPendingDeleteClass] = useState(null);

  const selectedClass = classes.find((c) => c.id === selectedClassId) || null;

  // PDF of names + PINs: just the selected group, or every group (one group per page).
  async function downloadPinPdf(onlySelected) {
    const list = onlySelected ? (selectedClass ? [selectedClass] : []) : classes;
    const groups = list
      .map((c) => ({
        name: c.name,
        voters: roster
          .filter((s) => s.classId === c.id)
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((s) => ({ name: s.name, pin: s.pin })),
      }))
      .filter((g) => g.voters.length > 0);
    if (groups.length === 0) return;
    const safe = (t) => t.replace(/[^\w\-]+/g, "_").replace(/^_+|_+$/g, "");
    const filename = onlySelected
      ? `${safe(election.name)}_${safe(groups[0].name)}_voter_PINs.pdf`
      : `${safe(election.name)}_all_voter_PINs.pdf`;
    const { downloadVoterPdf } = await import("./lib/pinPdf.js");
    downloadVoterPdf({ election, groups, filename });
  }

  function addClass() {
    if (!newClassName.trim()) return;
    const c = { id: uid(), name: newClassName.trim() };
    onUpdate({ ...election, classes: [...classes, c] });
    setNewClassName("");
    setSelectedClassId(c.id);
  }
  function renameClass(id, name) {
    onUpdate({ ...election, classes: classes.map((c) => (c.id === id ? { ...c, name } : c)) });
  }
  function confirmDeleteClass() {
    const id = pendingDeleteClass.id;
    onUpdate({
      ...election,
      classes: classes.filter((c) => c.id !== id),
      roster: roster.filter((s) => s.classId !== id),
    });
    if (selectedClassId === id) setSelectedClassId(classes.find((c) => c.id !== id)?.id || null);
    setPendingDeleteClass(null);
  }

  function addBulk() {
    if (!selectedClassId) return;
    const names = bulkText.split("\n").map((n) => n.trim()).filter(Boolean);
    if (names.length === 0) return;
    const additions = names.map((name) => ({ id: uid(), name, classId: selectedClassId, pin: genPin() }));
    onUpdate({ ...election, roster: [...roster, ...additions] });
    setBulkText("");
  }
  function addSingle() {
    if (!selectedClassId || !singleName.trim()) return;
    onUpdate({ ...election, roster: [...roster, { id: uid(), name: singleName.trim(), classId: selectedClassId, pin: genPin() }] });
    setSingleName("");
  }
  function removeStudent(id) {
    onUpdate({ ...election, roster: roster.filter((s) => s.id !== id) });
  }
  function renameStudent(id, name) {
    onUpdate({ ...election, roster: roster.map((s) => (s.id === id ? { ...s, name } : s)) });
  }
  function regeneratePin(id) {
    onUpdate({ ...election, roster: roster.map((s) => (s.id === id ? { ...s, pin: genPin() } : s)) });
  }

  const classRoster = selectedClassId ? roster.filter((s) => s.classId === selectedClassId) : [];
  const filtered = classRoster.filter((s) => s.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div>
      <h2 style={{ ...serif, fontSize: 22, marginBottom: 4 }}>Voters — {election.name}</h2>
      <p style={{ fontSize: 13, color: C.textMuted, marginBottom: 18 }}>
        Organise voters into groups — a class, a department, a branch, anything that fits. Each voter gets a PIN; hand it to them privately (for example on a printed slip) so only they can vote under their name.
      </p>

      <div style={{ display: "flex", gap: 18 }}>
        <div style={{ width: 200, flexShrink: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Groups</div>
          <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 4, marginBottom: 10 }}>
            {classes.length === 0 && <div style={{ padding: 12, fontSize: 12, color: C.textMuted }}>No groups yet.</div>}
            {classes.map((c, i) => (
              <ClassListRow
                key={c.id}
                cls={c}
                count={roster.filter((s) => s.classId === c.id).length}
                active={c.id === selectedClassId}
                first={i === 0}
                onSelect={() => setSelectedClassId(c.id)}
                onRename={(name) => renameClass(c.id, name)}
                onDelete={() => setPendingDeleteClass(c)}
              />
            ))}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <input
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              placeholder="e.g. Class 3C, Finance Dept"
              style={{ ...inputStyle, flex: 1 }}
              onKeyDown={(e) => e.key === "Enter" && addClass()}
            />
            <button onClick={addClass} style={{ ...iconBtn, background: C.ink, color: C.paper, borderRadius: 4, padding: "8px 10px" }}><Plus size={14} /></button>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          {!selectedClass ? (
            <div style={{ fontSize: 13, color: C.textMuted, padding: 20 }}>Add a group, then add its voters here.</div>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 18 }}>
                <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 4, padding: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Paste {selectedClass.name}'s list</div>
                  <textarea
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    rows={5}
                    placeholder={"One name per line, e.g.\nKofi Mensah\nAma Serwaa\nYaw Darko"}
                    style={{ ...inputStyle, marginBottom: 8, resize: "vertical" }}
                  />
                  <button onClick={addBulk} style={btnPrimary}>
                    Add {bulkText.split("\n").map((n) => n.trim()).filter(Boolean).length || ""} voters
                  </button>
                </div>
                <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 4, padding: 14 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>Add one voter to {selectedClass.name}</div>
                  <input
                    value={singleName}
                    onChange={(e) => setSingleName(e.target.value)}
                    placeholder="Full name"
                    style={{ ...inputStyle, marginBottom: 8 }}
                    onKeyDown={(e) => e.key === "Enter" && addSingle()}
                  />
                  <button onClick={addSingle} style={btnGhost}><Plus size={14} style={{ verticalAlign: -2 }} /> Add voter</button>
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
                <button
                  onClick={() => downloadPinPdf(true)}
                  disabled={classRoster.length === 0}
                  style={{ ...btnGold, opacity: classRoster.length === 0 ? 0.5 : 1 }}
                >
                  <Download size={14} style={{ verticalAlign: -2 }} /> Download {selectedClass.name} PINs (PDF)
                </button>
                <button
                  onClick={() => downloadPinPdf(false)}
                  disabled={roster.length === 0}
                  style={{ ...btnGhost, opacity: roster.length === 0 ? 0.5 : 1 }}
                >
                  <Download size={14} style={{ verticalAlign: -2 }} /> All groups (PDF)
                </button>
                <span style={{ fontSize: 11, color: C.textMuted }}>Keep the PDF private — it lists every voter's PIN.</span>
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{classRoster.length} voter{classRoster.length !== 1 ? "s" : ""} in {selectedClass.name}</div>
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search…" style={{ ...inputStyle, width: 160 }} />
              </div>

              <div style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 4, maxHeight: 340, overflowY: "auto" }}>
                {filtered.length === 0 && <div style={{ padding: 16, fontSize: 13, color: C.textMuted }}>No voters match.</div>}
                {filtered.map((s, i) => (
                  <StudentRow key={s.id} student={s} first={i === 0} onRename={(name) => renameStudent(s.id, name)} onRemove={() => removeStudent(s.id)} onRegeneratePin={() => regeneratePin(s.id)} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {pendingDeleteClass && (
        <ConfirmModal
          title={`Delete "${pendingDeleteClass.name}"?`}
          message="This removes the group and every voter on its list. Votes they've already cast stay counted."
          confirmLabel="Delete group"
          danger
          onCancel={() => setPendingDeleteClass(null)}
          onConfirm={confirmDeleteClass}
        />
      )}
    </div>
  );
}

function ClassListRow({ cls, count, active, first, onSelect, onRename, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(cls.name);
  return (
    <div
      onClick={!editing ? onSelect : undefined}
      style={{
        display: "flex", alignItems: "center", gap: 8, padding: "9px 12px", cursor: "pointer",
        borderTop: first ? "none" : `1px solid ${C.line}`, background: active ? C.paper : "#fff",
      }}
    >
      {editing ? (
        <input
          autoFocus
          value={val}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => setVal(e.target.value)}
          onBlur={() => { if (val.trim()) onRename(val.trim()); setEditing(false); }}
          onKeyDown={(e) => { if (e.key === "Enter") { if (val.trim()) onRename(val.trim()); setEditing(false); } }}
          style={{ ...inputStyle, flex: 1, padding: "4px 6px" }}
        />
      ) : (
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{cls.name}</div>
          <div style={{ fontSize: 11, color: C.textMuted }}>{count} voter{count !== 1 ? "s" : ""}</div>
        </div>
      )}
      {!editing && (
        <>
          <button onClick={(e) => { e.stopPropagation(); setEditing(true); }} style={{ ...iconBtn, padding: 3 }}><Pencil size={12} /></button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(); }} style={{ ...iconBtn, padding: 3 }}><Trash2 size={12} /></button>
        </>
      )}
    </div>
  );
}

function StudentRow({ student, first, onRename, onRemove, onRegeneratePin }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(student.name);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", borderTop: first ? "none" : `1px solid ${C.line}` }}>
      {editing ? (
        <input
          autoFocus
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onBlur={() => { if (val.trim()) onRename(val.trim()); setEditing(false); }}
          onKeyDown={(e) => { if (e.key === "Enter") { if (val.trim()) onRename(val.trim()); setEditing(false); } }}
          style={{ ...inputStyle, flex: 1 }}
        />
      ) : (
        <div style={{ flex: 1, fontSize: 14 }}>{student.name}</div>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 6, background: C.paper, borderRadius: 4, padding: "3px 8px" }}>
        <span style={{ fontSize: 11, color: C.textMuted }}>PIN</span>
        <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, ...serif }}>{student.pin}</span>
      </div>
      <button onClick={onRegeneratePin} title="Generate a new PIN" style={{ ...iconBtn, fontSize: 11, width: "auto", padding: "4px 6px" }}>New PIN</button>
      <button onClick={() => setEditing((e) => !e)} style={iconBtn}><Pencil size={13} /></button>
      <button onClick={onRemove} style={iconBtn}><Trash2 size={13} /></button>
    </div>
  );
}

function resizeImageFile(file, maxDim = 260, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error("Could not read image"));
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > h && w > maxDim) { h = Math.round(h * (maxDim / w)); w = maxDim; }
        else if (h >= w && h > maxDim) { w = Math.round(w * (maxDim / h)); h = maxDim; }
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function CandidateForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState(initial);
  const [uploadErr, setUploadErr] = useState("");
  const fileRef = useRef(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function handlePhotoFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) { setUploadErr("Please choose an image file."); return; }
    setUploadErr("");
    try {
      const dataUrl = await resizeImageFile(file);
      setForm((f) => ({ ...f, photoUrl: dataUrl }));
    } catch {
      setUploadErr("Couldn't read that image — try a different file.");
    }
  }

  return (
    <div style={{ padding: 16, borderTop: `1px solid ${C.line}`, background: "#FBFAF6" }}>
      <div style={{ display: "flex", gap: 14, marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 4, fontWeight: 600 }}>Photo</div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <PhotoThumb url={form.photoUrl} name={form.name} />
            <button onClick={() => fileRef.current?.click()} style={{ ...btnGhost, padding: "5px 10px", fontSize: 11 }}>
              <Upload size={12} style={{ verticalAlign: -2 }} /> {form.photoUrl ? "Change" : "Upload"}
            </button>
            {form.photoUrl && (
              <button onClick={() => setForm((f) => ({ ...f, photoUrl: "" }))} style={{ background: "none", border: "none", color: C.textMuted, fontSize: 11, cursor: "pointer", textDecoration: "underline" }}>
                Remove
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePhotoFile} style={{ display: "none" }} />
          </div>
        </div>
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "60px 1fr", gap: 10 }}>
          <Field label="No.">
            <input type="number" value={form.number} onChange={(e) => setForm((f) => ({ ...f, number: parseInt(e.target.value) || 0 }))} style={inputStyle} />
          </Field>
          <Field label="Full name">
            <input value={form.name} onChange={set("name")} style={inputStyle} placeholder="Candidate name" />
          </Field>
        </div>
      </div>
      {uploadErr && <div style={{ color: C.red, fontSize: 12, marginBottom: 8 }}>{uploadErr}</div>}
      <Field label="Representing (optional — a house, team, department…)">
        <input value={form.representing} onChange={set("representing")} style={{ ...inputStyle, marginBottom: 10 }} placeholder="e.g. Blue House" />
      </Field>
      <Field label="Manifesto (short)">
        <textarea value={form.manifesto} onChange={set("manifesto")} rows={2} style={{ ...inputStyle, marginBottom: 12, resize: "vertical" }} placeholder="One or two sentences" />
      </Field>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={() => form.name.trim() && onSave(form)} style={btnPrimary}>Save candidate</button>
        <button onClick={onCancel} style={btnGhost}>Cancel</button>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: C.textMuted, marginBottom: 4, fontWeight: 600 }}>{label}</div>
      {children}
    </div>
  );
}

const inputStyle = { width: "100%", boxSizing: "border-box", padding: "8px 10px", border: `1px solid ${C.line}`, borderRadius: 4, fontSize: 13, ...sans };

function ResultsTab({ election, onUpdate }) {
  const generation = election.voteGeneration || 0;
  const prefix = `ballot:${election.id}:${generation}:`;
  const [ballots, setBallots] = useState([]); // [{ key, value: { selections } }]
  const [loadFailed, setLoadFailed] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [resetting, setResetting] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const refresh = useCallback(async () => {
    const items = await storageList(prefix);
    if (items === null) { setLoadFailed(true); return; }
    setBallots(items);
    setLoadFailed(false);
    setLastUpdated(new Date());
  }, [prefix]);

  useEffect(() => {
    setBallots([]);
    refresh();
    const timer = setInterval(refresh, 8000);
    return () => clearInterval(timer);
  }, [refresh]);

  // Every voter's ballot is its own record, so votes can never overwrite each other.
  // Results are simply a tally of those records.
  const counts = {};
  ballots.forEach((b) => {
    Object.values(b.value?.selections || {}).forEach((ids) => {
      (ids || []).forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
    });
  });
  const votersTotal = (election.roster || []).length;

  function exportCSV() {
    let rows = [["Position", "Candidate Number", "Candidate Name", "Representing", "Votes"]];
    election.positions.forEach((p) => {
      p.candidates.forEach((c) => rows.push([p.title, c.number, c.name, c.representing, counts[c.id] || 0]));
    });
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${election.name.replace(/\s+/g, "_")}_results.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function doReset() {
    setResetting(true);
    const oldKeys = ballots.map((b) => b.key);
    // Bumping the round number is what starts everyone fresh; deleting the old ballots is just tidy-up.
    onUpdate({ ...election, voteGeneration: generation + 1 });
    Promise.all(oldKeys.map((k) => storageDelete(k, true))).catch(() => {});
    setBallots([]);
    setResetting(false);
    setConfirmingReset(false);
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18, gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ ...serif, fontSize: 22, marginBottom: 4 }}>Results — {election.name}</h2>
          <p style={{ fontSize: 13, color: C.textMuted }}>
            {election.open ? "Voting is still open — results update automatically." : "Voting is closed."}
          </p>
          <p style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>
            {ballots.length} of {votersTotal} voter{votersTotal !== 1 ? "s" : ""} have voted
            {lastUpdated && <span style={{ fontWeight: 400, color: C.textMuted }}> · updated {lastUpdated.toLocaleTimeString()}</span>}
          </p>
          {loadFailed && <p style={{ fontSize: 12, color: C.red, marginTop: 4 }}>Couldn't fetch the latest votes — showing the last numbers received.</p>}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={refresh} style={btnGhost}>Refresh</button>
          <button onClick={exportCSV} style={btnGhost}><Download size={14} style={{ verticalAlign: -2 }} /> Export CSV</button>
          <button
            onClick={() => setConfirmingReset(true)}
            style={{ ...btnGhost, borderColor: C.red, color: C.red }}
          >
            <RotateCcw size={14} style={{ verticalAlign: -2 }} /> Reset results
          </button>
        </div>
      </div>

      {confirmingReset && (
        <ConfirmModal
          title={`Reset all results for "${election.name}"?`}
          message="This clears every vote AND lets every voter vote again. This cannot be undone."
          confirmLabel="Reset results"
          danger
          busy={resetting}
          onCancel={() => setConfirmingReset(false)}
          onConfirm={doReset}
        />
      )}

      {election.positions.length === 0 && <div style={{ fontSize: 13, color: C.textMuted }}>No positions yet.</div>}

      {election.positions.map((pos) => {
        const total = pos.candidates.reduce((sum, c) => sum + (counts[c.id] || 0), 0);
        const maxVotes = Math.max(0, ...pos.candidates.map((c) => counts[c.id] || 0));
        return (
          <div key={pos.id} style={{ background: "#fff", border: `1px solid ${C.line}`, borderRadius: 4, marginBottom: 16, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", background: C.paper, fontWeight: 700, fontSize: 14, display: "flex", justifyContent: "space-between" }}>
              <span>{pos.title}</span>
              <span style={{ color: C.textMuted, fontWeight: 500 }}>{total} vote{total !== 1 ? "s" : ""}</span>
            </div>
            {[...pos.candidates].sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0)).map((c) => {
              const votes = counts[c.id] || 0;
              const pct = total ? Math.round((votes / total) * 100) : 0;
              const isWinner = maxVotes > 0 && votes === maxVotes;
              return (
                <div key={c.id} style={{ padding: "12px 16px", borderTop: `1px solid ${C.line}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 13 }}>
                    <span style={{ fontWeight: 600, color: isWinner ? C.green : C.text }}>
                      #{c.number} {c.name} {isWinner && "— leading"}
                    </span>
                    <span style={{ color: C.textMuted }}>{votes} ({pct}%)</span>
                  </div>
                  <div style={{ height: 6, borderRadius: 3, background: C.paper, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${pct}%`, background: isWinner ? C.green : C.gold, borderRadius: 3 }} />
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
