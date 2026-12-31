import {count, countEnabled} from "./metrics";
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
} from "recharts";
import "./style.css";
import Playlist, { auth, session } from "./Playlist";
import { discover, identity, type Track } from "./spotify";
import { recommendDemo } from "./demo";
const demo = import.meta.env.VITE_DEMO_DATA
  ? JSON.parse(import.meta.env.VITE_DEMO_DATA)
  : null;
const savedKey = "vibematch:saved";
function TrackRow({ track: t, saved, toggle, swap, disabled }: any) {
  const link = t.uri
    ? "https://open.spotify.com/track/" + t.uri.split(":")[2]
    : "https://open.spotify.com/search/" +
      encodeURIComponent(t.title + " " + t.artist);
  return (
    <article>
      <a
        href={link}
        target="_blank"
        rel="noreferrer"
        aria-label={"Open " + t.title + " on Spotify"}
      >
        {t.art ? (
          <img src={t.art} alt={t.title + " album cover"} />
        ) : (
          <span className="tile">{t.title[0]}</span>
        )}
      </a>
      <div>
        <h3>{t.title}</h3>
        <p>{t.artist}</p>
        <small>
          {t.uri ? t.reason : t.genre + " · " + t.match + "% mood match"}
        </small>
        {t.reason && !t.uri && <small>{t.reason}</small>}
        <div className="tools">
          <a href={link} target="_blank" rel="noreferrer">
            {t.uri ? "Spotify ↗" : "Find on Spotify ↗"}
          </a>
          {swap && (
            <button
              disabled={disabled}
              onClick={swap}
              aria-label={"Replace " + t.title}
            >
              ↻ Swap
            </button>
          )}
        </div>
      </div>
      <button
        className="heart"
        aria-label={(saved ? "Unsave " : "Save ") + t.title}
        aria-pressed={saved}
        onClick={toggle}
      >
        {saved ? "♥" : "♡"}
      </button>
    </article>
  );
}
const samples = [
  "quietly hopeful after a difficult week",
  "nostalgic night drive with a little energy",
  "calm rainy morning for deep focus",
  "下雨的夜晚，有点想家",
];
function App() {
  const [enabled, setEnabled] = useState(false);
  const [configured, setConfigured] = useState(false);
  React.useEffect(() => {
    if (demo) return;
    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.json())
      .then((h) => setConfigured(!!h.ai_configured))
      .catch(() => {});
  }, []);
  const [favorites, setFavorites] = useState<Track[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(savedKey) || "[]");
    } catch {
      return [];
    }
  });
  const [busy, setBusy] = useState(false),
    [searching, setSearching] = useState(false),
    [message, setMessage] = useState("");
  function row(t: Track, i?: number) {
    const saved = favorites.some((f) => identity(f) === identity(t));
    return (
      <TrackRow
        key={identity(t)}
        track={t}
        saved={saved}
        disabled={busy || searching || loading}
        toggle={() => {
          const next = saved
            ? favorites.filter((f) => identity(f) !== identity(t))
            : [t, ...favorites];
          try {
            localStorage.setItem(savedKey, JSON.stringify(next));
            setFavorites(next);
          } catch {
            setMessage("Browser storage unavailable. Could not save changes.");
          }
        }}
        swap={i === undefined ? null : () => swap(i)}
      />
    );
  }
  async function browse(base: any, token: string, slot?: number) {
    setSearching(true);
    setMessage("");
    try {
      const page = (base.page ?? -1) + 1;
      const pool = await discover(token, base.signals, page, base.genres);
      const history = new Set<string>(
        base.history || base.recommendations.map(identity),
      );
      const fresh = pool.filter((t) => !history.has(identity(t)));
      if (fresh.length < (slot === undefined ? 6 : 1)) {
        setMessage(
          "Not enough new Spotify matches. Your mix is unchanged. Try a different mood.",
        );
        return;
      }
      const picks =
        slot === undefined
          ? fresh.splice(0, 6)
          : base.recommendations.map((t: Track, i: number) =>
              i === slot ? fresh.shift() : t,
            );
      setData({
        ...base,
        live: true,
        page,
        history: [...history, ...picks.map(identity)],
        recommendations: picks,
        alternatives: fresh,
        method: "Spotify · genre search and artist diversity",
      });
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Spotify unavailable.");
      if (String(e).includes("expired")) throw e;
    } finally {
      setSearching(false);
    }
  }
  React.useEffect(() => {
    if (auth?.draft?.browse)
      session
        ?.then((token) => token && browse(auth.draft.data, token))
        .catch(() => {});
  }, []);
  async function swap(i: number) {
    const [first, ...rest] = data.alternatives || [];
    if (!first) {
      const token = await session;
      if (data.live && token)
        await browse(data, token, i).catch(() =>
          setMessage("Refresh and reconnect Spotify."),
        );
      else
        setMessage(
          demo
            ? "Try another mood for a fresh mix."
            : "No more local picks. Try another mood or discover on Spotify.",
        );
      return;
    }
    setMessage("");
    setData({
      ...data,
      history: [
        ...(data.history || data.recommendations.map(identity)),
        identity(first),
      ],
      alternatives: rest,
      recommendations: data.recommendations.map((t: Track, n: number) =>
        n === i ? first : t,
      ),
    });
  }
  const [error, setError] = useState(auth?.error || "");
  const [q, setQ] = useState(auth?.draft?.data.query || samples[0]),
    [data, setData] = useState<any>(auth?.draft?.data || null),
    [loading, setLoading] = useState(false);
  const run = async (input = q) => {
    setLoading(true);
    try {
      setError("");
      setMessage("");
      if (demo) {
        setData({
          ...recommendDemo(input.trim(), demo),
          mixId: crypto.randomUUID(),
        });
        count("mixes");
        return;
      }
      const response = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: q.trim(), use_ai: enabled }),
      });
      if (!response.ok) throw new Error();
      const result = await response.json();
      {
        result.mixId = crypto.randomUUID();
        setData(result);
        const token = await session;
        if (token)
          await browse(result, token).catch(() =>
            setMessage("Refresh and reconnect Spotify."),
          );
      }
    } catch {
      setData(null);
      setError("Could not load your matches. Please try again.");
    } finally {
      setLoading(false);
    }
  };
  const chart = data
    ? Object.entries(data.mood).map(([dimension, value]) => ({
        dimension,
        value: Number(value) * 100,
      }))
    : [];
  return (
    <main>
      <nav>
        <div className="brand">
          <i>V</i>VibeMatch
        </div>
        <span>Emotion-aware music discovery</span>
      </nav>
      <section className="hero">
        <p className="eyebrow">MOOD TO PLAYLIST</p>
        <h1>
          Describe the moment.
          <br />
          <em>Find its sound.</em>
        </h1>
        <p className="lede">
          {demo
            ? `Get six picks from ${demo.tracks.length} handpicked tracks, then share your mix with a custom cover.`
            : "Get six tracks, a title and a custom cover for your mood. Save the mix to Spotify."}
        </p>
        {demo ? (
          <p className="mode">
            Free · No sign-in · Your mood stays in this browser
          </p>
        ) : (
          <label className="mode">
            <input
              type="checkbox"
              checked={enabled}
              disabled={!configured || loading}
              onChange={(e) => setEnabled(e.target.checked)}
            />{" "}
            Gemini AI ·{" "}
            {configured
              ? "Send only this mood description to Google"
              : "Local mode · Gemini key not configured"}
          </label>
        )}
        <div className="search">
          <textarea
            aria-label="Describe your mood in English or Chinese"
            maxLength={300}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button
            disabled={busy || searching || loading || !q.trim()}
            onClick={() => run()}
          >
            {loading ? "Listening…" : "Match my vibe →"}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="samples">
          {samples.map((s) => (
            <button
              onClick={() => {
                setQ(s);
                if (demo) run(s);
              }}
              key={s}
            >
              {s}
            </button>
          ))}
        </div>
      </section>
      <details className="library">
        <summary>♥ Saved tracks · {favorites.length}</summary>
        <p>Saved in this browser only. Tap a heart to add or remove a track.</p>
        <div className="tracks">{favorites.map((t) => row(t))}</div>
      </details>
      {data && (
        <section className="results">
          <p role="status" className="analysis">
            {data.analysis === "gemini"
              ? data.model +
                " · " +
                data.label +
                " · " +
                data.genres.join(" / ")
              : (data.analysis && data.analysis !== "local"
                  ? "Gemini unavailable (" + data.analysis + "). "
                  : "") +
                (data.signals.length
                  ? "Local match · " + data.signals.join(" / ")
                  : "No local mood match · Try this discovery mix instead.")}
          </p>
          <Playlist
            demo={!!demo}
            configured={configured}
            key={data.mixId || data.query}
            data={data}
            onBusy={setBusy}
            searching={searching || loading}
            nextSix={() => {
              if (data.live || data.alternatives.length < 6) return;
              const picks = data.alternatives.slice(0,6);
              setMessage("");
              setData({...data, recommendations:picks, alternatives:data.alternatives.slice(6),
                history:[...(data.history || data.recommendations.map(identity)), ...picks.map(identity)]});
            }}
            onDiscover={browse}
          />
          {message && <p role="status">{message}</p>}
          <header>
            <div>
              <p className="eyebrow">YOUR VIBE PROFILE</p>
              <h2>A mood has more than one dimension.</h2>
            </div>
            <span className="method">{data.method}</span>
          </header>
          <div className="grid">
            <div className="radar">
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={chart}>
                  <PolarGrid stroke="#c9c4b7" />
                  <PolarAngleAxis
                    dataKey="dimension"
                    tick={{ fill: "#67645d", fontSize: 12 }}
                  />
                  <Radar
                    dataKey="value"
                    stroke="#ef6c3e"
                    fill="#ef6c3e"
                    fillOpacity={0.3}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="tracks">
              {data.recommendations.map((t: Track, i: number) => row(t, i))}
            </div>
          </div>
        </section>
      )}
      {countEnabled && <footer style={{padding:"28px 0",fontSize:13,lineHeight:1.6}}>
        <details><summary style={{cursor:"pointer"}}>Privacy &amp; visit counts</summary>
          We use CountAPI for public totals of page loads, mixes, card downloads and X clicks.
          It receives standard network information such as your IP address. We send no mood text,
          playlist titles, identifiers or referrer. Enable Do Not Track or Global Privacy Control to opt out.
        </details>
      </footer>}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

count("views");
