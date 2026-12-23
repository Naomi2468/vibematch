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
const samples = [
  "quietly hopeful after a difficult week",
  "nostalgic night drive with a little energy",
  "calm rainy morning for deep focus",
];
function App() {
  const [error, setError] = useState("");
  const [q, setQ] = useState(samples[0]),
    [data, setData] = useState<any>(null),
    [loading, setLoading] = useState(false);
  const run = async () => {
    setLoading(true);
    try {
      setError("");
      const response = await fetch(`/api/recommend?q=${encodeURIComponent(q.trim())}`);
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (!result.signals.length) {
        setError("Try a mood like calm, hopeful, lonely or nostalgic.");
        setData(null);
      } else setData(result);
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
        <p className="eyebrow">SEMANTIC MUSIC INTELLIGENCE</p>
        <h1>
          Describe the moment.
          <br />
          <em>Find its sound.</em>
        </h1>
        <p className="lede">
          Turn nuanced feelings into a playlist using interpretable mood
          embeddings, hybrid retrieval, and diversity-aware ranking.
        </p>
        <div className="search">
          <textarea aria-label="Describe your mood in English" maxLength={300} value={q} onChange={(e) => setQ(e.target.value)} />
          <button disabled={loading || q.trim().length < 2} onClick={run}>
            {loading ? "Listening…" : "Match my vibe →"}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="samples">
          {samples.map((s) => (
            <button onClick={() => setQ(s)} key={s}>
              {s}
            </button>
          ))}
        </div>
      </section>
      {data && (
        <section className="results">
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
              {data.recommendations.map((t: any, i: number) => (
                <article key={t.id}>
                  <b>{String(i + 1).padStart(2, "0")}</b>
                  <div>
                    <h3>{t.title}</h3>
                    <p>
                      {t.artist} · {t.genre}
                    </p>
                    <small>{t.reason}</small>
                  </div>
                  <strong>{t.match}%</strong>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
      <footer>
        Built with React, FastAPI, interpretable embeddings & MMR reranking.
      </footer>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
