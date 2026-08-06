import { useState, useEffect, useRef, useCallback } from "react";
import {
  Sun, Moon, BookOpen, Sparkles, Heart, Plus, Check, X, LogOut,
  Play, Pause, RotateCcw, Volume2, VolumeX, Mail, Lock, User,
  Eye, EyeOff, CloudRain, Waves, Wind, Music2, ListTodo, CircleCheck,
  ArrowLeft, Database, Info, Key
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "./supabaseClient";

/* ---------------------------------------------------------------
   THEME TOKENS
--------------------------------------------------------------- */
const THEMES = {
  light: {
    label: "Sweet Light",
    bg: "#FFF5F8", bgSoft: "#FFE9F1", card: "#FFFFFF",
    text: "#4A3540", textSoft: "#9A7C8C",
    primary: "#FF6FA5", primaryDeep: "#E85590", primarySoft: "#FFD9E8",
    accent: "#B98BD0", success: "#5FBE8D", warn: "#F0A868",
    border: "#FFE1EC", shadow: "rgba(255,111,165,0.18)",
  },
  dark: {
    label: "Sweet Dark",
    bg: "#221720", bgSoft: "#2C1E2A", card: "#31212F",
    text: "#F7E9F0", textSoft: "#CDA7BC",
    primary: "#FF8FBB", primaryDeep: "#FFA9CC", primarySoft: "#47303F",
    accent: "#CBA6E8", success: "#7FDCAA", warn: "#F3B981",
    border: "#47303F", shadow: "rgba(0,0,0,0.35)",
  },
  studyLight: {
    label: "Focus Light",
    bg: "#F0F4FF", bgSoft: "#E0E9FE", card: "#FFFFFF",
    text: "#1E293B", textSoft: "#64748B",
    primary: "#3B82F6", primaryDeep: "#2563EB", primarySoft: "#DBEAFE",
    accent: "#60A5FA", success: "#5FBE8D", warn: "#F0A868",
    border: "#DBEAFE", shadow: "rgba(37,99,235,0.18)",
  },
  studyDark: {
    label: "Focus Dark",
    bg: "#0F172A", bgSoft: "#1E293B", card: "#1E293B",
    text: "#F8FAFC", textSoft: "#94A3B8",
    primary: "#60A5FA", primaryDeep: "#93C5FD", primarySoft: "#1E3A8A",
    accent: "#93C5FD", success: "#7FDCAA", warn: "#F3B981",
    border: "#334155", shadow: "rgba(0,0,0,0.4)",
  },
};

const getIconFilter = (mode) => {
  if (mode === "study") {
    // Dynamic vibrant blue color tint for Study mode
    return "hue-rotate(200deg) saturate(2.5) brightness(0.95) drop-shadow(0 4px 12px rgba(59,130,246,0.3))";
  }
  // Dynamic cute pink color tint for Cute mode
  return "hue-rotate(0deg) saturate(1.2) drop-shadow(0 4px 12px rgba(255,111,165,0.25))";
};

const FONT_IMPORT = `@import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&family=Quicksand:wght@400;500;600;700&display=swap');`;

const QUOTES = [
  "A little progress each day adds up to big results 🌸",
  "You don't have to be perfect, just consistent ✨",
  "Small steps still move you forward 🐣",
  "Rest is productive too — breathe 🍃",
  "Future you is already proud of today's you 💗",
];

const GLOBAL_CSS = `
${FONT_IMPORT}
* { box-sizing: border-box; }
input:focus, select:focus { outline: none; }
input[type="range"] { height: 4px; }

.sf-btn {
  transition: transform 0.15s ease, box-shadow 0.2s ease, background 0.2s ease;
}
.sf-btn:hover { transform: translateY(-2px) scale(1.035); box-shadow: 0 10px 18px rgba(0,0,0,0.14); }
.sf-btn:active { transform: scale(0.93); box-shadow: 0 3px 8px rgba(0,0,0,0.12); }

.sf-card-btn { transition: transform 0.18s ease, box-shadow 0.18s ease; }
.sf-card-btn:hover { transform: translateY(-3px); box-shadow: 0 14px 26px rgba(0,0,0,0.16); }
.sf-card-btn:active { transform: scale(0.985); }

.sf-track-btn { transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease; }
.sf-track-btn:hover { transform: translateY(-2px); }
.sf-track-btn:active { transform: scale(0.95); }

.sf-fade-in { animation: sfFadeUp 0.4s ease both; }
@keyframes sfFadeUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }

.sf-pulse-ring { animation: sfPulseRing 2.6s ease-in-out infinite; }
@keyframes sfPulseRing {
  0%   { filter: drop-shadow(0 0 0px rgba(255,111,165,0.55)); }
  50%  { filter: drop-shadow(0 0 20px rgba(255,111,165,0.5)); }
  100% { filter: drop-shadow(0 0 0px rgba(255,111,165,0.55)); }
}

.sf-live-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; animation: sfBlink 1.2s infinite; }
@keyframes sfBlink { 0%, 100% { opacity: 1; } 50% { opacity: 0.25; } }

.sf-pop { animation: sfPop 0.35s ease; }
@keyframes sfPop { 0% { transform: scale(0.9); opacity: 0.4; } 60% { transform: scale(1.04); } 100% { transform: scale(1); opacity: 1; } }

.sf-play-btn:hover { transform: translateY(-2px) scale(1.04); }
.sf-play-btn:active { transform: scale(0.92); }
`;

/* ---------------------------------------------------------------
   STORAGE HELPERS (window.storage with localStorage fallback)
--------------------------------------------------------------- */
async function storageGet(key) {
  try {
    if (typeof window !== "undefined" && window.storage && typeof window.storage.get === "function") {
      const res = await window.storage.get(key, false);
      return res ? res.value : null;
    }
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
async function storageSet(key, value) {
  try {
    if (typeof window !== "undefined" && window.storage && typeof window.storage.set === "function") {
      await window.storage.set(key, value, false);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    /* ignore */
  }
}

/* ---------------------------------------------------------------
   AMBIENT STUDY SOUND — synthesized with Web Audio API
--------------------------------------------------------------- */
const TRACKS = [
  { id: "rain", label: "Rain", Icon: CloudRain },
  { id: "ocean", label: "Ocean Waves", Icon: Waves },
  { id: "lofi", label: "Lo-fi Hum", Icon: Music2 },
  { id: "wind", label: "Night Wind", Icon: Wind },
  { id: "keys", label: "Soft Keys", Icon: Sparkles },
];

function useAmbientSound() {
  const ctxRef = useRef(null);
  const nodesRef = useRef({});
  const intervalRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.35);
  const [track, setTrackState] = useState("rain");

  const stopNodes = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    const n = nodesRef.current;
    Object.values(n).forEach((node) => {
      try {
        if (node && node.stop) node.stop();
        if (node && node.disconnect) node.disconnect();
      } catch {
        /* already stopped */
      }
    });
    nodesRef.current = {};
  }, []);

  const makeNoiseBuffer = (ctx) => {
    const bufferSize = 2 * ctx.sampleRate;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  };

  const start = useCallback((trackName, vol) => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ctxRef.current) ctxRef.current = new AC();
    const ctx = ctxRef.current;
    stopNodes();

    const gain = ctx.createGain();
    gain.gain.value = vol;
    gain.connect(ctx.destination);

    if (trackName === "rain") {
      const noise = ctx.createBufferSource();
      noise.buffer = makeNoiseBuffer(ctx);
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 700;
      noise.connect(filter);
      filter.connect(gain);
      noise.start();
      nodesRef.current = { noise, filter, gain };

    } else if (trackName === "ocean") {
      const noise = ctx.createBufferSource();
      noise.buffer = makeNoiseBuffer(ctx);
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 500;
      const waveLfo = ctx.createOscillator();
      waveLfo.frequency.value = 0.15;
      const waveGain = ctx.createGain();
      waveGain.gain.value = 0.5;
      waveLfo.connect(waveGain);
      waveGain.connect(gain.gain);
      noise.connect(filter);
      filter.connect(gain);
      noise.start();
      waveLfo.start();
      nodesRef.current = { noise, filter, waveLfo, waveGain, gain };

    } else if (trackName === "wind") {
      const noise = ctx.createBufferSource();
      noise.buffer = makeNoiseBuffer(ctx);
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 500;
      filter.Q.value = 0.6;
      const sweepLfo = ctx.createOscillator();
      sweepLfo.frequency.value = 0.06;
      const sweepGain = ctx.createGain();
      sweepGain.gain.value = 300;
      sweepLfo.connect(sweepGain);
      sweepGain.connect(filter.frequency);
      noise.connect(filter);
      filter.connect(gain);
      noise.start();
      sweepLfo.start();
      nodesRef.current = { noise, filter, sweepLfo, sweepGain, gain };

    } else if (trackName === "keys") {
      const notesHz = [261.6, 329.6, 392.0, 440.0, 392.0, 329.6];
      let i = 0;
      const playNote = (freq) => {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = freq;
        const noteGain = ctx.createGain();
        noteGain.gain.setValueAtTime(0, now);
        noteGain.gain.linearRampToValueAtTime(0.5, now + 0.05);
        noteGain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
        osc.connect(noteGain);
        noteGain.connect(gain);
        osc.start(now);
        osc.stop(now + 1.2);
      };
      playNote(notesHz[0]);
      intervalRef.current = setInterval(() => {
        i = (i + 1) % notesHz.length;
        playNote(notesHz[i]);
      }, 900);
      nodesRef.current = { gain };

    } else {
      const osc1 = ctx.createOscillator();
      osc1.type = "sine";
      osc1.frequency.value = 110;
      const osc2 = ctx.createOscillator();
      osc2.type = "sine";
      osc2.frequency.value = 164.8;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.1;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 20;
      lfo.connect(lfoGain);
      lfoGain.connect(osc2.frequency);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 420;
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      osc1.start();
      osc2.start();
      lfo.start();
      nodesRef.current = { osc1, osc2, lfo, filter, gain };
    }
  }, [stopNodes]);

  const toggle = useCallback(() => {
    if (playing) {
      stopNodes();
      setPlaying(false);
    } else {
      start(track, volume);
      setPlaying(true);
    }
  }, [playing, start, stopNodes, track, volume]);

  const setTrack = useCallback((t2) => {
    setTrackState(t2);
    if (playing) start(t2, volume);
  }, [playing, start, volume]);

  const changeVolume = useCallback((v) => {
    setVolume(v);
    if (nodesRef.current.gain) nodesRef.current.gain.gain.value = v;
  }, []);

  useEffect(() => () => stopNodes(), [stopNodes]);

  return { playing, toggle, volume, changeVolume, track, setTrack };
}

/* ---------------------------------------------------------------
   FOCUS TIMER
--------------------------------------------------------------- */
function useFocusTimer() {
  const [focusMin, setFocusMinState] = useState(25);
  const [restMin, setRestMinState] = useState(5);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [mode, setMode] = useState("focus");
  const [sessions, setSessions] = useState(0);
  const [banner, setBanner] = useState("");

  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => {
      if (secondsLeft <= 0) {
        if (mode === "focus") {
          setSessions((s) => s + 1);
          setMode("rest");
          setSecondsLeft(restMin * 60);
          setBanner("Great focus! Time for a little rest 🌸");
        } else {
          setMode("focus");
          setSecondsLeft(focusMin * 60);
          setBanner("Break's over — let's get back to it! 📚");
        }
      } else {
        setSecondsLeft((s) => s - 1);
      }
    }, 1000);
    return () => clearTimeout(id);
  }, [running, secondsLeft, mode, focusMin, restMin]);

  const start = () => { setRunning(true); setBanner(""); };
  const pause = () => setRunning(false);
  const reset = () => { setRunning(false); setMode("focus"); setSecondsLeft(focusMin * 60); setBanner(""); };
  const setFocusMin = (v) => { setFocusMinState(v); if (mode === "focus" && !running) setSecondsLeft(v * 60); };
  const setRestMin = (v) => { setRestMinState(v); if (mode === "rest" && !running) setSecondsLeft(v * 60); };

  return { focusMin, restMin, secondsLeft, running, mode, sessions, banner, start, pause, reset, setFocusMin, setRestMin };
}

/* ---------------------------------------------------------------
   DECORATIVE BLOBS
--------------------------------------------------------------- */
function Blobs({ t }) {
  return (
    <>
      <div style={{
        position: "absolute", top: -60, right: -60, width: 220, height: 220,
        borderRadius: "50%", background: t.primarySoft, opacity: 0.7,
        filter: "blur(10px)", zIndex: 0,
      }} />
      <div style={{
        position: "absolute", bottom: -80, left: -60, width: 260, height: 260,
        borderRadius: "50%", background: t.bgSoft, opacity: 0.8,
        filter: "blur(10px)", zIndex: 0,
      }} />
    </>
  );
}

/* ---------------------------------------------------------------
   SUPABASE STATUS BADGE
--------------------------------------------------------------- */
function SupabaseStatusBadge({ t }) {
  const configured = isSupabaseConfigured();
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      padding: "5px 12px", borderRadius: 20, fontSize: 12,
      fontFamily: "Quicksand, sans-serif", fontWeight: 600,
      background: configured ? "rgba(95, 190, 141, 0.15)" : "rgba(240, 168, 104, 0.15)",
      color: configured ? t.success : t.warn,
      border: `1px solid ${configured ? t.success : t.warn}`,
      marginBottom: 12,
    }}>
      <Database size={13} />
      <span>{configured ? "Supabase Connected ⚡" : "Local Storage Mode (Supabase Ready)"}</span>
    </div>
  );
}

/* ---------------------------------------------------------------
   AUTH SHELL + PAGES
--------------------------------------------------------------- */
function AuthShell({ t, children }) {
  return (
    <div style={{
      minHeight: 560, display: "flex", alignItems: "center", justifyContent: "center",
      position: "relative", overflow: "hidden", padding: 24,
      background: `linear-gradient(150deg, ${t.bg}, ${t.bgSoft})`,
    }}>
      <Blobs t={t} />
      <div className="sf-fade-in" style={{
        position: "relative", zIndex: 1, width: "100%", maxWidth: 400,
        background: t.card, borderRadius: 28, padding: "36px 32px",
        boxShadow: `0 20px 40px ${t.shadow}`, border: `1px solid ${t.border}`,
      }}>
        {children}
      </div>
    </div>
  );
}

function Field({ icon, label, type, value, onChange, t, placeholder, toggle }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{
        fontSize: 13, fontWeight: 600, color: t.textSoft, marginBottom: 6,
        display: "block", fontFamily: "Quicksand, sans-serif",
      }}>{label}</label>
      <div style={{
        display: "flex", alignItems: "center", gap: 8,
        background: t.bgSoft, borderRadius: 14, padding: "10px 14px",
        border: `1.5px solid ${t.border}`,
      }}>
        {icon}
        <input
          type={type}
          value={value}
          placeholder={placeholder}
          onChange={onChange}
          style={{
            border: "none", outline: "none", background: "transparent",
            flex: 1, fontSize: 15, color: t.text, fontFamily: "Quicksand, sans-serif",
          }}
        />
        {toggle}
      </div>
    </div>
  );
}

function LoginPage({ t, mode, onLogin, goSignup, error, infoMessage, loading }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);

  return (
    <AuthShell t={t}>
      <div style={{ textAlign: "center", marginBottom: 18 }}>
        <img src="/p__2_-removebg-preview.png" alt="SarFaGo Logo" style={{ width: 105, height: 105, objectFit: "contain", filter: getIconFilter(mode), transition: "filter 0.3s ease" }} />
        <h1 style={{ fontFamily: "'Baloo 2', cursive", color: t.primaryDeep, fontSize: 30, margin: "4px 0 2px" }}>
          SarFaGo
        </h1>
        <p style={{ color: t.textSoft, fontSize: 13.5, fontFamily: "Quicksand, sans-serif" }}>
          your cozy corner for getting things done ✨
        </p>
      </div>

      <Field icon={<Mail size={17} color={t.textSoft} />} label="Email" type="email"
        value={email} onChange={(e) => setEmail(e.target.value)} t={t} placeholder="you@example.com" />
      <Field icon={<Lock size={17} color={t.textSoft} />} label="Password"
        type={show ? "text" : "password"} value={password}
        onChange={(e) => setPassword(e.target.value)} t={t} placeholder="••••••••"
        toggle={
          <button className="sf-btn" onClick={() => setShow((s) => !s)} style={{ background: "none", border: "none", cursor: "pointer", display: "flex" }}>
            {show ? <EyeOff size={16} color={t.textSoft} /> : <Eye size={16} color={t.textSoft} />}
          </button>
        }
      />

      {infoMessage && (
        <p style={{ color: t.success, fontSize: 13, marginBottom: 12, fontFamily: "Quicksand, sans-serif", textAlign: "center" }}>{infoMessage}</p>
      )}

      {error && (
        <p style={{ color: "#E05C7A", fontSize: 13, marginBottom: 12, fontFamily: "Quicksand, sans-serif", textAlign: "center" }}>{error}</p>
      )}

      <button
        className="sf-btn"
        onClick={() => onLogin(email, password)}
        disabled={loading}
        style={{
          width: "100%", padding: "13px 0", borderRadius: 14, border: "none",
          background: `linear-gradient(135deg, ${t.primary}, ${t.primaryDeep})`,
          color: "#fff", fontWeight: 700, fontSize: 15.5, cursor: loading ? "wait" : "pointer",
          fontFamily: "'Baloo 2', cursive", boxShadow: `0 10px 20px ${t.shadow}`,
          marginTop: 6, opacity: loading ? 0.7 : 1,
        }}
      >{loading ? "Signing in... 🌸" : "Log in 💕"}</button>

      <p style={{ textAlign: "center", marginTop: 18, fontSize: 13.5, color: t.textSoft, fontFamily: "Quicksand, sans-serif" }}>
        New here?{" "}
        <button className="sf-btn" onClick={goSignup} style={{ background: "none", border: "none", color: t.primaryDeep, fontWeight: 700, cursor: "pointer", fontFamily: "Quicksand, sans-serif" }}>
          Create an account
        </button>
      </p>
    </AuthShell>
  );
}

function SignupPage({ t, mode, onSignup, goLogin, error, loading }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);

  return (
    <AuthShell t={t}>
      <div style={{ textAlign: "center", marginBottom: 18 }}>
        <img src="/p__2_-removebg-preview.png" alt="SarFaGo Logo" style={{ width: 105, height: 105, objectFit: "contain", filter: getIconFilter(mode), transition: "filter 0.3s ease" }} />
        <h1 style={{ fontFamily: "'Baloo 2', cursive", color: t.primaryDeep, fontSize: 28, margin: "4px 0 2px" }}>
          Join SarFaGo
        </h1>
        <p style={{ color: t.textSoft, fontSize: 13.5, fontFamily: "Quicksand, sans-serif" }}>
          let's build your comfy productivity nest 🏡
        </p>
      </div>

      <Field icon={<User size={17} color={t.textSoft} />} label="Name" type="text"
        value={name} onChange={(e) => setName(e.target.value)} t={t} placeholder="Enter your name" />
      <Field icon={<Mail size={17} color={t.textSoft} />} label="Email" type="email"
        value={email} onChange={(e) => setEmail(e.target.value)} t={t} placeholder="you@example.com" />
      <Field icon={<Lock size={17} color={t.textSoft} />} label="Password"
        type={show ? "text" : "password"} value={password}
        onChange={(e) => setPassword(e.target.value)} t={t} placeholder="••••••••"
        toggle={
          <button className="sf-btn" onClick={() => setShow((s) => !s)} style={{ background: "none", border: "none", cursor: "pointer", display: "flex" }}>
            {show ? <EyeOff size={16} color={t.textSoft} /> : <Eye size={16} color={t.textSoft} />}
          </button>
        }
      />

      {error && (
        <p style={{ color: "#E05C7A", fontSize: 13, marginBottom: 12, fontFamily: "Quicksand, sans-serif", textAlign: "center" }}>{error}</p>
      )}

      <button
        className="sf-btn"
        onClick={() => onSignup(name, email, password)}
        disabled={loading}
        style={{
          width: "100%", padding: "13px 0", borderRadius: 14, border: "none",
          background: `linear-gradient(135deg, ${t.primary}, ${t.primaryDeep})`,
          color: "#fff", fontWeight: 700, fontSize: 15.5, cursor: loading ? "wait" : "pointer",
          fontFamily: "'Baloo 2', cursive", boxShadow: `0 10px 20px ${t.shadow}`,
          marginTop: 6, opacity: loading ? 0.7 : 1,
        }}
      >{loading ? "Creating account... 🌷" : "Create account 🌷"}</button>

      <p style={{ textAlign: "center", marginTop: 18, fontSize: 13.5, color: t.textSoft, fontFamily: "Quicksand, sans-serif" }}>
        Already have an account?{" "}
        <button className="sf-btn" onClick={goLogin} style={{ background: "none", border: "none", color: t.primaryDeep, fontWeight: 700, cursor: "pointer", fontFamily: "Quicksand, sans-serif" }}>
          Log in
        </button>
      </p>
    </AuthShell>
  );
}

/* ---------------------------------------------------------------
   FOCUS TIMER CARD
--------------------------------------------------------------- */
function FocusTimerCard({ t, focusTimer, onOpen }) {
  const { mode, secondsLeft, running, sessions } = focusTimer;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <button onClick={onOpen} className="sf-card-btn" style={{
      textAlign: "left", width: "100%", background: t.card, borderRadius: 24, padding: 20,
      border: `1px solid ${t.border}`, boxShadow: `0 8px 20px ${t.shadow}`, cursor: "pointer",
      display: "flex", flexDirection: "column", gap: 10, fontFamily: "Quicksand, sans-serif",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h3 style={{ fontFamily: "'Baloo 2', cursive", color: t.text, fontSize: 18, margin: 0 }}>
          ⏰ Focus Timer
        </h3>
        {running && <span className="sf-live-dot" style={{ background: t.primary }} />}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
        <div style={{ fontFamily: "'Baloo 2', cursive", fontSize: 34, color: mode === "focus" ? t.primary : t.accent }}>
          {mm}:{ss}
        </div>
        <div style={{ fontSize: 12.5, color: t.textSoft }}>
          {mode === "focus" ? "focusing" : "resting"} · {sessions} session{sessions === 1 ? "" : "s"} done
        </div>
      </div>
      <span style={{ fontSize: 12.5, color: t.primaryDeep, fontWeight: 700 }}>Open Focus Mode →</span>
    </button>
  );
}

/* ---------------------------------------------------------------
   FULL FOCUS PAGE
--------------------------------------------------------------- */
function FocusPage({ t, focusTimer, ambient, onBack }) {
  const {
    focusMin, restMin, secondsLeft, running, mode, sessions, banner,
    start, pause, reset, setFocusMin, setRestMin,
  } = focusTimer;

  const total = mode === "focus" ? focusMin * 60 : restMin * 60;
  const pct = total > 0 ? secondsLeft / total : 0;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const r = 108, c = 2 * Math.PI * r;

  return (
    <div className="sf-fade-in" style={{
      minHeight: 640, background: `linear-gradient(160deg, ${t.bg}, ${t.bgSoft})`,
      position: "relative", overflow: "hidden", padding: 24,
    }}>
      <Blobs t={t} />
      <div style={{ position: "relative", zIndex: 1, maxWidth: 520, margin: "0 auto" }}>

        <button className="sf-btn" onClick={onBack} style={{
          display: "flex", alignItems: "center", gap: 6, padding: "9px 16px", borderRadius: 12,
          border: `1.5px solid ${t.border}`, background: t.card, color: t.text, cursor: "pointer",
          fontFamily: "Quicksand, sans-serif", fontWeight: 700, fontSize: 13, marginBottom: 6,
        }}>
          <ArrowLeft size={15} /> Back to dashboard
        </button>

        <div style={{ textAlign: "center", margin: "18px 0 4px" }}>
          <h1 style={{ fontFamily: "'Baloo 2', cursive", color: t.primaryDeep, fontSize: 25, margin: 0 }}>
            {mode === "focus" ? "📚 Focus Session" : "🌸 Rest Break"}
          </h1>
          <p style={{ color: t.textSoft, fontSize: 13, fontFamily: "Quicksand, sans-serif", margin: "4px 0 0" }}>
            {mode === "focus" ? "You've got this — one task at a time." : "Stretch, sip some water, breathe."}
          </p>
        </div>

        <div style={{ display: "flex", justifyContent: "center", margin: "22px 0" }}>
          <svg width="240" height="240" viewBox="0 0 240 240" className={running ? "sf-pulse-ring" : ""}>
            <circle cx="120" cy="120" r={r} fill="none" stroke={t.bgSoft} strokeWidth="14" />
            <circle
              cx="120" cy="120" r={r} fill="none"
              stroke={mode === "focus" ? t.primary : t.accent}
              strokeWidth="14" strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={c * (1 - pct)}
              transform="rotate(-90 120 120)"
              style={{ transition: "stroke-dashoffset 1s linear" }}
            />
            <text x="120" y="114" textAnchor="middle" fontSize="40" fontWeight="700" fill={t.text} fontFamily="'Baloo 2', cursive">
              {mm}:{ss}
            </text>
            <text x="120" y="144" textAnchor="middle" fontSize="14" fill={t.textSoft} fontFamily="Quicksand, sans-serif">
              {mode === "focus" ? "focus time" : "rest time"}
            </text>
          </svg>
        </div>

        {banner && (
          <p key={banner} className="sf-pop" style={{
            textAlign: "center", fontSize: 14, color: t.primaryDeep, fontFamily: "Quicksand, sans-serif",
            marginBottom: 14, fontWeight: 700,
          }}>{banner}</p>
        )}

        <div style={{ display: "flex", gap: 12, justifyContent: "center", marginBottom: 22 }}>
          <button className="sf-btn" onClick={start} style={{
            display: "flex", alignItems: "center", gap: 6, padding: "12px 22px", borderRadius: 14,
            border: "none", background: `linear-gradient(135deg, ${t.primary}, ${t.primaryDeep})`,
            color: "#fff", fontWeight: 700, fontSize: 14.5, cursor: "pointer", fontFamily: "'Baloo 2', cursive",
            boxShadow: `0 10px 20px ${t.shadow}`,
          }}>
            <Play size={16} /> Start
          </button>
          <button className="sf-btn" onClick={pause} style={{
            display: "flex", alignItems: "center", gap: 6, padding: "12px 22px", borderRadius: 14,
            border: `1.5px solid ${t.border}`, background: t.card, color: t.text,
            fontWeight: 700, fontSize: 14.5, cursor: "pointer", fontFamily: "'Baloo 2', cursive",
          }}>
            <Pause size={16} /> Pause
          </button>
          <button className="sf-btn" onClick={reset} style={{
            display: "flex", alignItems: "center", gap: 6, padding: "12px 22px", borderRadius: 14,
            border: `1.5px solid ${t.border}`, background: t.card, color: t.text,
            fontWeight: 700, fontSize: 14.5, cursor: "pointer", fontFamily: "'Baloo 2', cursive",
          }}>
            <RotateCcw size={16} /> Reset
          </button>
        </div>

        <div style={{
          display: "flex", gap: 14, justifyContent: "center", marginBottom: 24,
          fontSize: 13, color: t.textSoft, fontFamily: "Quicksand, sans-serif",
        }}>
          <label>
            Focus (min)
            <input type="number" min="1" max="120" value={focusMin} disabled={running}
              onChange={(e) => setFocusMin(Math.max(1, Number(e.target.value) || 1))}
              style={numInputStyle(t)} />
          </label>
          <label>
            Rest (min)
            <input type="number" min="1" max="60" value={restMin} disabled={running}
              onChange={(e) => setRestMin(Math.max(1, Number(e.target.value) || 1))}
              style={numInputStyle(t)} />
          </label>
        </div>

        <p style={{ textAlign: "center", fontSize: 13, color: t.textSoft, fontFamily: "Quicksand, sans-serif", marginBottom: 24 }}>
          🌟 {sessions} focus session{sessions === 1 ? "" : "s"} completed today
        </p>

        <MusicPanel t={t} ambient={ambient} />
      </div>
    </div>
  );
}

function numInputStyle(t) {
  return {
    display: "block", width: 90, marginTop: 5, padding: "7px 9px", borderRadius: 9,
    border: `1px solid ${t.border}`, background: t.bgSoft, color: t.text,
    fontFamily: "Quicksand, sans-serif", fontSize: 13.5,
  };
}

/* ---------------------------------------------------------------
   MUSIC PANEL
--------------------------------------------------------------- */
function MusicPanel({ t, ambient }) {
  const { playing, toggle, volume, changeVolume, track, setTrack } = ambient;

  return (
    <div style={{
      background: t.card, borderRadius: 24, padding: 22, border: `1px solid ${t.border}`,
      boxShadow: `0 8px 20px ${t.shadow}`,
    }}>
      <h3 style={{ fontFamily: "'Baloo 2', cursive", color: t.text, fontSize: 18, margin: "0 0 14px" }}>
        🎵 Cozy Study Sounds
      </h3>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
        {TRACKS.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => setTrack(id)} className="sf-track-btn" style={{
            display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            padding: "10px 6px", borderRadius: 12, cursor: "pointer", fontFamily: "Quicksand, sans-serif",
            fontWeight: 700, fontSize: 12.5,
            border: track === id ? `2px solid ${t.primary}` : `1.5px solid ${t.border}`,
            background: track === id ? t.primarySoft : t.bgSoft, color: t.text,
          }}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      <button onClick={toggle} className="sf-btn sf-play-btn" style={{
        width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
        padding: "11px 0", borderRadius: 14, border: "none", cursor: "pointer",
        background: `linear-gradient(135deg, ${t.primary}, ${t.primaryDeep})`,
        color: "#fff", fontWeight: 700, fontFamily: "'Baloo 2', cursive", fontSize: 14.5,
        marginBottom: 14,
      }}>
        {playing ? <Pause size={16} /> : <Play size={16} />} {playing ? "Pause" : "Play"}
      </button>

      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {volume === 0 ? <VolumeX size={16} color={t.textSoft} /> : <Volume2 size={16} color={t.textSoft} />}
        <input type="range" min="0" max="1" step="0.01" value={volume}
          onChange={(e) => changeVolume(Number(e.target.value))}
          style={{ flex: 1, accentColor: t.primary }} />
      </div>
      <p style={{ fontSize: 11.5, color: t.textSoft, marginTop: 10, fontFamily: "Quicksand, sans-serif" }}>
        gently generated ambience — no downloads needed ✨
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------
   TASKS
--------------------------------------------------------------- */
function AddTaskForm({ t, onAdd }) {
  const [text, setText] = useState("");
  const [category, setCategory] = useState("general");

  const submit = () => {
    if (!text.trim()) return;
    onAdd(text.trim(), category);
    setText("");
  };

  return (
    <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="What are we getting done today? ✏️"
        style={{
          flex: "1 1 200px", padding: "12px 16px", borderRadius: 14,
          border: `1.5px solid ${t.border}`, background: t.bgSoft, color: t.text,
          fontFamily: "Quicksand, sans-serif", fontSize: 14.5, outline: "none",
        }}
      />
      <select value={category} onChange={(e) => setCategory(e.target.value)} style={{
        padding: "0 12px", borderRadius: 14, border: `1.5px solid ${t.border}`,
        background: t.bgSoft, color: t.text, fontFamily: "Quicksand, sans-serif", fontSize: 13.5,
      }}>
        <option value="general">🗒️ General</option>
        <option value="study">📚 Study</option>
      </select>
      <button onClick={submit} className="sf-btn" style={{
        display: "flex", alignItems: "center", gap: 6, padding: "0 18px", borderRadius: 14,
        border: "none", background: `linear-gradient(135deg, ${t.primary}, ${t.primaryDeep})`,
        color: "#fff", fontWeight: 700, cursor: "pointer", fontFamily: "'Baloo 2', cursive", fontSize: 14,
      }}>
        <Plus size={16} /> Add
      </button>
    </div>
  );
}

function TaskItem({ t, task, onToggle, onDelete }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 10, padding: "12px 14px",
      borderRadius: 16, background: task.completed ? t.bgSoft : t.card,
      border: `1px solid ${t.border}`, marginBottom: 8,
    }}>
      <button onClick={() => onToggle(task.id)} className="sf-btn" style={{
        width: 24, height: 24, borderRadius: "50%", flexShrink: 0,
        border: `2px solid ${task.completed ? t.success : t.primary}`,
        background: task.completed ? t.success : "transparent",
        display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
      }}>
        {task.completed && <Check size={14} color="#fff" />}
      </button>
      <div style={{ flex: 1 }}>
        <p style={{
          margin: 0, fontFamily: "Quicksand, sans-serif", fontSize: 14.5,
          color: task.completed ? t.textSoft : t.text,
          textDecoration: task.completed ? "line-through" : "none",
        }}>{task.text}</p>
        {task.category === "study" && (
          <span style={{ fontSize: 11, color: t.accent, fontWeight: 700, fontFamily: "Quicksand, sans-serif" }}>📚 study</span>
        )}
      </div>
      <button onClick={() => onDelete(task.id)} className="sf-btn" style={{
        background: "none", border: "none", cursor: "pointer", display: "flex", color: t.textSoft,
      }}><X size={16} /></button>
    </div>
  );
}

/* ---------------------------------------------------------------
   DASHBOARD
--------------------------------------------------------------- */
function Dashboard({
  t, user, tasks, setTasks, appearance, setAppearance, mode, setMode,
  onLogout, persistTasks, focusTimer, onOpenFocus,
}) {
  const [filter, setFilter] = useState("all");
  const [quote] = useState(QUOTES[Math.floor(Math.random() * QUOTES.length)]);

  const addTask = (text, category) => {
    const next = [...tasks, { id: Date.now(), text, category, completed: false }];
    setTasks(next);
    persistTasks(next, 'add', { text, category });
  };

  const toggleTask = (id) => {
    const target = tasks.find(tk => tk.id === id);
    const next = tasks.map((tk) => (tk.id === id ? { ...tk, completed: !tk.completed } : tk));
    setTasks(next);
    persistTasks(next, 'toggle', { id, completed: !target?.completed });
  };

  const deleteTask = (id) => {
    const next = tasks.filter((tk) => tk.id !== id);
    setTasks(next);
    persistTasks(next, 'delete', { id });
  };

  const filtered = tasks.filter((tk) => {
    if (filter === "active") return !tk.completed;
    if (filter === "completed") return tk.completed;
    if (filter === "study") return tk.category === "study";
    return true;
  });

  const completedCount = tasks.filter((t2) => t2.completed).length;
  const activeCount = tasks.length - completedCount;
  const studyCount = tasks.filter((t2) => t2.category === "study").length;

  const tabs = [
    { id: "all", label: "All", icon: <ListTodo size={14} /> },
    { id: "active", label: "Active", icon: <Sparkles size={14} /> },
    { id: "completed", label: "Completed", icon: <CircleCheck size={14} /> },
    { id: "study", label: "Study", icon: <BookOpen size={14} /> },
  ];

  return (
    <div style={{ background: t.bg, minHeight: 640, padding: 24, position: "relative", overflow: "hidden" }}>
      <Blobs t={t} />
      <div style={{ position: "relative", zIndex: 1, maxWidth: 980, margin: "0 auto" }}>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
          <div>
            <h1 style={{ fontFamily: "'Baloo 2', cursive", color: t.primaryDeep, fontSize: 28, margin: 0, display: "flex", alignItems: "center", gap: 10 }}>
              <img src="/p__2_-removebg-preview.png" alt="SarFaGo Logo" style={{ width: 48, height: 48, objectFit: "contain", filter: getIconFilter(mode), transition: "filter 0.3s ease" }} />
              SarFaGo
            </h1>
            <p style={{ margin: "4px 0 0", color: t.textSoft, fontFamily: "Quicksand, sans-serif", fontSize: 13.5 }}>
              Hi {user.name}! {quote}
            </p>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ display: "flex", background: t.card, borderRadius: 12, padding: 3, border: `1px solid ${t.border}` }}>
              <button className="sf-btn" onClick={() => setMode("regular")} style={segStyle(t, mode === "regular")}>
                <Heart size={13} /> Cute
              </button>
              <button className="sf-btn" onClick={() => setMode("study")} style={segStyle(t, mode === "study")}>
                <BookOpen size={13} /> Study
              </button>
            </div>
            <div style={{ display: "flex", background: t.card, borderRadius: 12, padding: 3, border: `1px solid ${t.border}` }}>
              <button className="sf-btn" onClick={() => setAppearance("light")} style={segStyle(t, appearance === "light")}>
                <Sun size={13} /> Light
              </button>
              <button className="sf-btn" onClick={() => setAppearance("dark")} style={segStyle(t, appearance === "dark")}>
                <Moon size={13} /> Dark
              </button>
            </div>
            <button className="sf-btn" onClick={onLogout} style={{
              display: "flex", alignItems: "center", gap: 6, padding: "9px 14px", borderRadius: 12,
              border: `1.5px solid ${t.border}`, background: t.card, color: t.text, cursor: "pointer",
              fontFamily: "Quicksand, sans-serif", fontWeight: 700, fontSize: 13,
            }}>
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>

        {!isSupabaseConfigured() && (
          <div style={{
            background: t.bgSoft, border: `1.5px dashed ${t.primary}`, borderRadius: 16,
            padding: "12px 18px", marginBottom: 20, fontSize: 13, color: t.text,
            display: "flex", alignItems: "center", gap: 10, fontFamily: "Quicksand, sans-serif"
          }}>
            <Info size={18} color={t.primaryDeep} />
            <span>
              <strong>Tip:</strong> Create a <code>.env.local</code> file with your <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to enable live cloud sync!
            </span>
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px,1fr))", gap: 12, marginBottom: 18 }}>
          {[
            { label: "Total tasks", value: tasks.length, emoji: "🗒️" },
            { label: "Not done yet", value: activeCount, emoji: "🌱" },
            { label: "Completed", value: completedCount, emoji: "🎉" },
            { label: "Study tasks", value: studyCount, emoji: "📚" },
          ].map((s) => (
            <div key={s.label} style={{
              background: t.card, borderRadius: 18, padding: "14px 16px",
              border: `1px solid ${t.border}`, boxShadow: `0 6px 14px ${t.shadow}`,
            }}>
              <div style={{ fontSize: 20 }}>{s.emoji}</div>
              <div style={{ fontFamily: "'Baloo 2', cursive", fontSize: 22, color: t.text }}>{s.value}</div>
              <div style={{ fontSize: 12, color: t.textSoft, fontFamily: "Quicksand, sans-serif" }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 18 }}>
          <div style={{
            background: t.card, borderRadius: 24, padding: 20, border: `1px solid ${t.border}`,
            boxShadow: `0 8px 20px ${t.shadow}`,
          }}>
            <AddTaskForm t={t} onAdd={addTask} />
            <div style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
              {tabs.map((tb) => (
                <button key={tb.id} onClick={() => setFilter(tb.id)} className="sf-btn" style={{
                  display: "flex", alignItems: "center", gap: 5, padding: "7px 13px",
                  borderRadius: 12, cursor: "pointer", fontFamily: "Quicksand, sans-serif",
                  fontWeight: 700, fontSize: 12.5,
                  border: filter === tb.id ? `2px solid ${t.primary}` : `1.5px solid ${t.border}`,
                  background: filter === tb.id ? t.primarySoft : t.bgSoft, color: t.text,
                }}>
                  {tb.icon} {tb.label}
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <p style={{ textAlign: "center", color: t.textSoft, fontFamily: "Quicksand, sans-serif", padding: "20px 0" }}>
                Nothing here yet — add a task above 🌷
              </p>
            ) : (
              filtered.map((task) => (
                <TaskItem key={task.id} t={t} task={task} onToggle={toggleTask} onDelete={deleteTask} />
              ))
            )}
          </div>

          <div>
            <FocusTimerCard t={t} focusTimer={focusTimer} onOpen={onOpenFocus} />
          </div>
        </div>
      </div>
    </div>
  );
}

function segStyle(t, active) {
  return {
    display: "flex", alignItems: "center", gap: 4, padding: "6px 10px", borderRadius: 9,
    border: "none", cursor: "pointer", fontFamily: "Quicksand, sans-serif", fontWeight: 700, fontSize: 12,
    background: active ? `linear-gradient(135deg, ${t.primary}, ${t.primaryDeep})` : "transparent",
    color: active ? "#fff" : t.textSoft,
  };
}

/* ---------------------------------------------------------------
   ROOT APP
--------------------------------------------------------------- */
export default function App() {
  const [page, setPage] = useState("login");
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [appearance, setAppearance] = useState("light");
  const [mode, setMode] = useState("regular");
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  const focusTimer = useFocusTimer();
  const ambient = useAmbientSound();

  const themeKey = mode === "study"
    ? (appearance === "dark" ? "studyDark" : "studyLight")
    : (appearance === "dark" ? "dark" : "light");
  const t = THEMES[themeKey];

  // Load user tasks from Supabase or LocalStorage
  const loadUserTasks = async (user) => {
    if (!user) return;
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('tasks')
          .select('*')
          .order('created_at', { ascending: true });
        if (!error && data) {
          setTasks(data);
          return;
        }
      } catch {
        /* fallback to local storage */
      }
    }
    const tasksRaw = await storageGet(`sarfago_tasks_${user.email}`);
    setTasks(tasksRaw ? JSON.parse(tasksRaw) : []);
  };

  useEffect(() => {
    (async () => {
      // 1. Initial settings load
      const settingsRaw = await storageGet("sarfago_settings");
      if (settingsRaw) {
        try {
          const s = JSON.parse(settingsRaw);
          if (s.appearance) setAppearance(s.appearance);
          if (s.mode) setMode(s.mode);
        } catch { /* ignore */ }
      }

      // 2. Supabase auth session check or Local Storage session check
      if (isSupabaseConfigured()) {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const user = {
            id: session.user.id,
            email: session.user.email,
            name: session.user.user_metadata?.name || session.user.email.split('@')[0],
          };
          setCurrentUser(user);
          await loadUserTasks(user);
          setPage("dashboard");
        }

        // Listen for auth state changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
          if (session?.user) {
            const user = {
              id: session.user.id,
              email: session.user.email,
              name: session.user.user_metadata?.name || session.user.email.split('@')[0],
            };
            setCurrentUser(user);
            await loadUserTasks(user);
            setPage("dashboard");
          } else if (event === 'SIGNED_OUT') {
            setCurrentUser(null);
            setTasks([]);
            setPage("login");
          }
        });

        setReady(true);
        return () => subscription.unsubscribe();
      } else {
        // Fallback local session handling
        const usersRaw = await storageGet("sarfago_users");
        const parsedUsers = usersRaw ? JSON.parse(usersRaw) : [];
        setUsers(parsedUsers);

        const session = await storageGet("sarfago_session");
        if (session) {
          const found = parsedUsers.find((u) => u.email === session);
          if (found) {
            setCurrentUser(found);
            await loadUserTasks(found);
            setPage("dashboard");
          }
        }
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (ready) storageSet("sarfago_settings", JSON.stringify({ appearance, mode }));
  }, [appearance, mode, ready]);

  const persistTasks = async (list, action, payload) => {
    if (!currentUser) return;

    if (isSupabaseConfigured()) {
      try {
        if (action === 'add') {
          await supabase.from('tasks').insert([{
            user_id: currentUser.id,
            text: payload.text,
            category: payload.category,
            completed: false,
          }]);
        } else if (action === 'toggle') {
          await supabase.from('tasks').update({ completed: payload.completed }).eq('id', payload.id);
        } else if (action === 'delete') {
          await supabase.from('tasks').delete().eq('id', payload.id);
        }
      } catch {
        /* ignore — UI already updated */
      }
    }

    // Always keep local storage updated as fallback
    storageSet(`sarfago_tasks_${currentUser.email}`, JSON.stringify(list));
  };

  const handleSignup = async (name, email, password) => {
    setError("");
    setInfoMessage("");
    setLoading(true);

    if (!name.trim() || !email.trim() || !password) {
      setError("Please fill in every field 🌱");
      setLoading(false);
      return;
    }

    if (isSupabaseConfigured()) {
      const { data, error: sbError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { name: name.trim() },
          emailRedirectTo: window.location.origin,
        },
      });

      if (sbError) {
        if (sbError.message.toLowerCase().includes('rate limit')) {
          setError('Supabase email limit reached! ⏳ Fix: Go to Supabase Dashboard → Authentication → Providers → Email → Turn OFF "Confirm email" and save. Then try signing up again!');
        } else {
          setError(sbError.message);
        }
        setLoading(false);
        return;
      }

      if (data.session) {
        // User logged in immediately (email confirmation disabled)
        setPage("dashboard");
      } else if (data.user) {
        // Email confirmation required — redirect to login with info
        setInfoMessage("We sent a confirmation link to " + email.trim() + " 📧 Click it to activate your account, then come back to log in!");
        setPage("login");
      }
    } else {
      // Local fallback sign up
      if (users.some((u) => u.email === email)) {
        setError("That email already has an account — try logging in!");
        setLoading(false);
        return;
      }
      const newUser = { name: name.trim(), email: email.trim(), password };
      const nextUsers = [...users, newUser];
      setUsers(nextUsers);
      await storageSet("sarfago_users", JSON.stringify(nextUsers));
      setCurrentUser(newUser);
      setTasks([]);
      await storageSet("sarfago_session", newUser.email);
      setPage("dashboard");
    }

    setLoading(false);
  };

  const handleLogin = async (email, password) => {
    setError("");
    setInfoMessage("");
    setLoading(true);

    if (!email.trim() || !password) {
      setError("Please enter your email and password 🌸");
      setLoading(false);
      return;
    }

    if (isSupabaseConfigured()) {
      const { data, error: sbError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (sbError) {
        if (sbError.message.toLowerCase().includes('email not confirmed')) {
          setError('Your email is not confirmed yet. Check your inbox for the confirmation link 📧');
        } else if (sbError.message.toLowerCase().includes('invalid login credentials')) {
          setError('Incorrect email or password. Please try again 🌧️');
        } else {
          setError(sbError.message);
        }
        setLoading(false);
        return;
      }

      if (data.session) {
        setPage("dashboard");
      }
    } else {
      // Local fallback log in
      const found = users.find((u) => u.email === email.trim() && u.password === password);
      if (!found) {
        setError("Hmm, that email or password doesn't match 🌧️");
        setLoading(false);
        return;
      }
      setCurrentUser(found);
      const tasksRaw = await storageGet(`sarfago_tasks_${found.email}`);
      setTasks(tasksRaw ? JSON.parse(tasksRaw) : []);
      await storageSet("sarfago_session", found.email);
      setPage("dashboard");
    }

    setLoading(false);
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut();
    }
    await storageSet("sarfago_session", "");
    setCurrentUser(null);
    setTasks([]);
    setPage("login");
  };

  return (
    <div style={{ fontFamily: "Quicksand, sans-serif" }}>
      <style>{GLOBAL_CSS}</style>

      {page === "login" && (
        <LoginPage
          t={t} mode={mode} error={error} infoMessage={infoMessage} loading={loading}
          onLogin={handleLogin} goSignup={() => { setError(""); setInfoMessage(""); setPage("signup"); }}
        />
      )}
      {page === "signup" && (
        <SignupPage
          t={t} mode={mode} error={error} loading={loading}
          onSignup={handleSignup} goLogin={() => { setError(""); setInfoMessage(""); setPage("login"); }}
        />
      )}
      {page === "dashboard" && currentUser && (
        <Dashboard
          t={t} user={currentUser} tasks={tasks} setTasks={setTasks}
          appearance={appearance} setAppearance={setAppearance}
          mode={mode} setMode={setMode}
          onLogout={handleLogout} persistTasks={persistTasks}
          focusTimer={focusTimer} onOpenFocus={() => setPage("focus")}
        />
      )}
      {page === "focus" && currentUser && (
        <FocusPage t={t} focusTimer={focusTimer} ambient={ambient} onBack={() => setPage("dashboard")} />
      )}
    </div>
  );
}
