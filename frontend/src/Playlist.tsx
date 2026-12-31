import Share from "./Share";
import React, { useEffect, useMemo, useState } from "react";
import { callback, connect, exchange, publish } from "./spotify";
import { generateCover, styles } from "./cover";
import { looks, autoLook, matchScene, renderCover } from "./library";

const spotifyBeta = import.meta.env.VITE_SPOTIFY_BETA === "1" &&
  !!import.meta.env.VITE_SPOTIFY_CLIENT_ID;
export const auth = !import.meta.env.VITE_DEMO_DATA || spotifyBeta ? callback() : null;
export let session =
  auth?.code && !auth.error ? exchange(auth).catch(() => null) : null;
function titleFor({ signals: s, mood: m, playlistName }: any) {
  if (playlistName) return playlistName;
  if (s.includes("bored")) return "Sunday on Repeat";
  if (s.includes("rain")) return "Rain on Glass";
  if (s.includes("night"))
    return m.nostalgia > 0.75 ? "Rearview Lights" : "After Midnight";
  if (s.includes("romantic")) return "Letters in Bloom";
  if (m.nostalgia > 0.8) return "Soft Rewind";
  if (m.energy > 0.65)
    return m.valence > 0.5 ? "Electric Summer" : "Static Rush";
  if (m.valence < 0.35) return "In the Quiet";
  if (m.energy < 0.3) return "Still Water";
  return m.valence > 0.7 ? "First Light" : "Between Hours";
}

function artwork(m: any, title: string, coverHue?: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 640;
  const c = canvas.getContext("2d")!;
  const hue = coverHue ?? Math.round(255 - 215 * m.valence + 55 * m.nostalgia);
  const sky = c.createLinearGradient(0, 0, 80, 580);
  sky.addColorStop(0, "hsl(" + hue + " 52% 24%)");
  sky.addColorStop(0.72, "hsl(" + (hue + 52) + " 72% 72%)");
  sky.addColorStop(1, "#ffd9ae");
  c.fillStyle = sky;
  c.fillRect(0, 0, 640, 640);
  c.fillStyle = m.warmth > 0.6 ? "#ffe5a3" : "#f6e2da";
  c.beginPath();
  c.arc(
    155 + 300 * m.valence,
    330 - 140 * m.energy,
    75 + 75 * m.intensity,
    0,
    2 * Math.PI,
  );
  c.fill();
  for (let i = 0; i < 16; i++) {
    c.beginPath();
    c.moveTo(0, 640);
    for (let x = 0; x <= 640; x += 2)
      c.lineTo(
        x,
        335 +
          i * 16 +
          Math.sin(x / 123 + i * 0.24 + m.nostalgia * 6) * 55 +
          Math.sin(x / 58 + i * 0.3) * m.energy * 28,
      );
    c.lineTo(640, 640);
    c.fillStyle = "hsl(" + (hue + i * 2) + " 46% " + (46 - i * 2.2) + "%)";
    c.fill();
  }
  c.fillStyle = "#fff7e8";
  c.font = "bold 18px sans-serif";
  c.fillText("V I B E M A T C H     /     S E L E C T S", 42, 56);
  c.font = "italic 66px Georgia, serif";
  c.fillText(title, 40, 585, 560);
  return canvas.toDataURL("image/jpeg", 0.87);
}

export default function Playlist({
  data,
  onBusy,
  searching,
  onDiscover,
  nextSix,
  demo,
  configured,
}: any) {
  const savedArt = auth?.draft?.data === data ? auth.draft.art : null;
  const [art, setArt] = useState<{ url: string; style: string } | null>(
    savedArt || null,
  );
  const [style, setStyle] = useState<string>(savedArt?.style || "Auto");
  const [drawing, setDrawing] = useState(false);
  const [artError, setArtError] = useState("");
  const [useArt, setUseArt] = useState(!!savedArt);
  async function draw() {
    if (drawing) return;
    setDrawing(true);
    onBusy(true);
    setArtError("");
    try {
      const url = await generateCover(style, name.trim(), data.query);
      setArt({ url, style });
      setUseArt(true);
    } catch (e) {
      setArtError(
        e instanceof Error
          ? e.message
          : "Image unavailable. Current cover kept.",
      );
    } finally {
      setDrawing(false);
      onBusy(false);
    }
  }
  const [name, setName] = useState(
    auth?.draft?.data === data && auth.draft.name
      ? auth.draft.name
      : titleFor(data),
  );
  const [client, setClient] = useState(
    import.meta.env.VITE_SPOTIFY_CLIENT_ID || auth?.client || "",
  );
  const [busy, setBusy] = useState(false),
    [pendingId, remember] = useState<string>(auth?.draft?.pendingId || ""),
    [url, setUrl] = useState(""),
    [note, setNote] = useState(""),
    [ready, setReady] = useState(false);
  const draft = auth?.draft?.data === data ? auth.draft : null;
  const [look, setLook] = useState<string>(draft?.look ?? "Auto");
  const [scene, setScene] = useState<number>(
    () => draft?.scene ?? matchScene(data),
  );
  const selected = look === "Auto" ? autoLook(matchScene(data)) : look;
  const [preview, setPreview] = useState<{ key: string; url: string } | null>(
    null,
  );
  const key = JSON.stringify([selected, scene, name.trim()]);
  useEffect(() => {
    let active = true;
    renderCover(selected, scene, name.trim())
      .catch(() => "")
      .then((url) => {
        if (active) setPreview({ key, url });
      });
    return () => {
      active = false;
    };
  }, [selected, scene, name, key]);
  const pending = !useArt && preview?.key !== key;
  const fallback = useMemo(
    () => artwork(data.mood, name.trim(), data.coverHue),
    [data, name],
  );
  const cover = art && useArt ? art.url : preview?.url || fallback;
  useEffect(() => {
    setUrl("");
    setNote("");
  }, [data.recommendations]);
  useEffect(() => {
    document.querySelector(".mix")?.scrollIntoView({ block: "center" });
    session?.then((token) => {
      setReady(!!token);
      if (!token) setNote("Connection failed. Please reconnect.");
    });
  }, []);
  async function save(browse = false) {
    onBusy(true);
    setBusy(true);
    setNote("");
    try {
      const token = await session;
      if (!token) {
        await connect(client.trim(), {
          data,
          name,
          browse,
          pendingId,
          look,
          scene,
          art: useArt ? art : null,
        });
        return;
      }
      if (browse) {
        await onDiscover(data, token);
        return;
      }
      setNote("Saving your selection…");
      setNote(
        await publish(token, data.recommendations, name.trim(), cover, setUrl, pendingId, remember),
      );
    } catch (e) {
      if (String(e).includes("expired")) {
        session = null;
        setReady(false);
      }
      setNote(
        e instanceof Error
          ? e.message
          : "Could not export. Check Spotify before retrying.",
      );
    } finally {
      onBusy(false);
      setBusy(false);
    }
  }
  const locked = busy || searching || !!url || drawing;
  return (
    <section className="mix">
      <figure className="sleeve" aria-busy={drawing || pending}>
        <img src={cover} alt={"Cover for " + name} />
        <figcaption aria-live="polite">
          {drawing
            ? "Creating artwork…"
            : art && useArt
              ? "Gemini · " + art.style
              : pending
                ? "Loading artwork…"
                : preview?.url
                  ? selected + " · " + (scene + 1) + " / 8"
                  : "Local gradient · Library unavailable"}
        </figcaption>
      </figure>
      <div>
        <p className="eyebrow">
          YOUR MIX ·{" "}
          {data.recommendations.length} TRACKS
        </p>
        <input
          aria-label="Playlist name"
          disabled={locked}
          maxLength={48}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="art-tools">
          <label>
            Cover Style · Free
            <select
              disabled={locked}
              value={look}
              onChange={(e) => {
                setLook(e.target.value);
                setUseArt(false);
              }}
            >
              {["Auto", ...looks].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <button
            disabled={locked}
            onClick={() => {
              setScene((i) => (i + 1) % 8);
              setUseArt(false);
            }}
          >
            Next artwork →
          </button>
        </div>
        {!demo && (
          <>
            <details>
              <summary>Custom AI cover · May incur charges</summary>
              <div className="art-tools">
                <label>
                  Gemini style
                  <select
                    disabled={locked}
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                  >
                    {styles.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <button
                  disabled={!configured || locked || !name.trim()}
                  onClick={draw}
                >
                  {drawing
                    ? "Generating…"
                    : art
                      ? "Regenerate AI cover"
                      : "Generate AI cover"}
                </button>
                {art && (
                  <button
                    className="restore"
                    disabled={locked}
                    onClick={() => setUseArt(!useArt)}
                  >
                    {useArt ? "Use local cover" : "Use AI cover"}
                  </button>
                )}
              </div>
              <small>
                {configured
                  ? "Each generation sends your mood, title and style to Google and may incur a charge."
                  : "Set up Gemini to generate artwork."}
              </small>
              {artError && <p role="alert">{artError}</p>}
            </details>
            {!ready && !url && !import.meta.env.VITE_SPOTIFY_CLIENT_ID && (
              <details className="spotify-setup">
                <summary>Spotify setup</summary>
                <p>
                  Register <code>{location.origin}/</code> in the{" "}
                  <a
                    href="https://developer.spotify.com/dashboard"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Spotify Dashboard
                  </a>
                  . Enter the public Client ID only.
                </p>
                <input
                  aria-label="Spotify Client ID"
                  placeholder="Client ID"
                  value={client}
                  onChange={(e) => setClient(e.target.value)}
                />
              </details>
            )}
          </>
        )}
        {(!demo || spotifyBeta) && (
          <small style={{display:"block", marginTop:16}}>
            {pendingId ? (
              <a href={"https://open.spotify.com/playlist/" + pendingId} target="_blank" rel="noreferrer">Open draft in Spotify ↗</a>
            ) : "Spotify export starts with an empty draft. We check its privacy before adding your mix."}
          </small>
        )}
        <div className="actions">
          {!data.live && (
            <button disabled={locked || data.alternatives?.length < 6} onClick={nextSix}>
              {data.alternatives?.length < 6 ? "Try another mood" : "Another six ↻"}
            </button>
          )}
          {(!demo || spotifyBeta) && (
            <>
              <button
                disabled={busy || searching || drawing}
                onClick={(e) => {
                  if (!ready && !/^[a-z0-9]{32}$/i.test(client.trim())) {
                    const setup = e.currentTarget
                      .closest(".mix")
                      ?.querySelector<HTMLDetailsElement>(".spotify-setup");
                    if (setup) setup.open = true;
                    setNote("Enter your Spotify Client ID first.");
                    return;
                  }
                  save(true);
                }}
              >
                {searching
                  ? "Searching…"
                  : !ready
                    ? "Connect & discover on Spotify"
                    : data.live
                      ? "New Spotify picks"
                      : "Discover on Spotify"}
              </button>
              {url ? (
                <a href={url} target="_blank" rel="noreferrer">
                  Open in Spotify ↗
                </a>
              ) : (
                <button
                  disabled={locked || pending || !name.trim()}
                  onClick={(e) => {
                    if (!ready && !/^[a-z0-9]{32}$/i.test(client.trim())) {
                      const details = e.currentTarget
                        .closest(".mix")
                        ?.querySelector<HTMLDetailsElement>(".spotify-setup");
                      if (details) details.open = true;
                      setNote(
                        "Enter your Spotify app’s public Client ID to connect.",
                      );
                      return;
                    }
                    save();
                  }}
                >
                  {busy
                    ? "Working…"
                    : ready
                      ? (pendingId ? "Verify privacy & finish export" : "Save playlist to Spotify")
                      : "Connect to export this mix"}
                </button>
              )}
            </>
          )}
          <a
            download="VibeMatch.jpg"
            href={pending || drawing ? undefined : cover}
          >
            Download cover
          </a>
          <a
            download="VibeMatch.txt"
            href={
              "data:text/plain;charset=utf-8," +
              encodeURIComponent(
                name +
                  "\n\n" +
                  data.recommendations
                    .map((t: any) => t.title + " — " + t.artist)
                    .join("\n"),
              )
            }
          >
            Track list ↓
          </a>
        </div>
        {demo && !data.live && !pending && !drawing && (
          <Share cover={cover} tracks={data.recommendations} name={name} />
        )}
        <small role="status">
          {note || (demo ? (spotifyBeta ? "Spotify beta · Invited accounts only. Check your selection before saving." : "") :
            (ready
              ? "Connected. Ready to check playlist privacy."
              : "Preview and edit the title before saving."))}
        </small>
      </div>
    </section>
  );
}
