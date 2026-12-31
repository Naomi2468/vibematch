export type Track = {
  title: string;
  artist: string;
  uri?: string;
  art?: string;
  reason?: string;
  genre?: string;
  match?: number;
};
const key = "vibematch:auth";
const redirect = () => location.origin + "/";
const encode = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const random = () => encode(crypto.getRandomValues(new Uint8Array(48)));

export async function connect(client: string, draft: unknown) {
  const verifier = random(),
    state = random();
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  const params = new URLSearchParams({
    client_id: client,
    response_type: "code",
    redirect_uri: redirect(),
    state,
    scope: "playlist-modify-private ugc-image-upload",
    code_challenge_method: "S256",
    code_challenge: encode(new Uint8Array(hash)),
  });
  sessionStorage.setItem(
    key,
    JSON.stringify({ client, verifier, state, draft, time: Date.now() }),
  );
  location.assign("https://accounts.spotify.com/authorize?" + params);
}

export function callback() {
  const params = new URLSearchParams(location.search);
  if (!params.has("code") && !params.has("error")) return null;
  history.replaceState(null, "", "/");
  const saved = JSON.parse(sessionStorage.getItem(key) || "null");
  sessionStorage.removeItem(key);
  if (
    !saved ||
    saved.state !== params.get("state") ||
    Date.now() - saved.time > 600000
  )
    return { error: "Spotify session expired or invalid. Please start again." };
  return {
    ...saved,
    code: params.get("code"),
    error: params.has("error") ? "Spotify connection cancelled." : null,
  };
}

export async function exchange(auth: ReturnType<typeof callback>) {
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: auth.client,
      code: auth.code,
      redirect_uri: redirect(),
      code_verifier: auth.verifier,
    }),
  });
  const token = (await response.json()).access_token;
  if (!response.ok || !token)
    throw Error(
      "Spotify sign-in failed. Check your Client ID and redirect URI.",
    );
  return token as string;
}

const norm = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
const styles: Record<string, string[]> = {
  bored: ["indie pop", "lo-fi", "funk"],
  calm: ["ambient", "acoustic", "jazz"],
  peaceful: ["ambient", "piano"],
  rain: ["jazz", "ambient", "folk"],
  focused: ["classical", "ambient", "piano"],
  nostalgic: ["dream pop", "synthpop", "indie rock"],
  night: ["synthpop", "dream pop", "electronic"],
  sad: ["singer-songwriter", "folk", "piano"],
  lonely: ["dream pop", "folk", "indie"],
  romantic: ["soul", "r&b", "acoustic"],
  happy: ["disco", "pop", "funk"],
  joy: ["funk", "disco"],
  hopeful: ["soul", "indie pop", "pop"],
  running: ["edm", "rock", "dance"],
  dance: ["house", "disco", "dance"],
  angry: ["metal", "punk", "rock"],
  anxious: ["alternative", "rock", "electronic"],
  tired: ["ambient", "acoustic", "piano"],
  bittersweet: ["indie", "dream pop", "folk"],
};
export const identity = (t: Track) =>
  norm(t.title) + "|" + norm(t.artist.split(", ")[0]);
export async function discover(
  token: string,
  signals: string[],
  page = 0,
  preferred?: string[],
) {
  const groups = signals.map((s) => styles[s]).filter(Boolean);
  const genres = preferred?.length
    ? preferred.slice(0, 3)
    : [
        ...new Set(
          [0, 1, 2].flatMap((i) => groups.map((g) => g[i]).filter(Boolean)),
        ),
      ].slice(0, 3);
  const seen = new Set<string>(),
    artists = new Set<string>(),
    ranked: Track[] = [],
    extra: Track[] = [];
  const batches: Track[][] = [];
  for (const genre of genres) {
    const params = new URLSearchParams({
      type: "track",
      limit: "10",
      offset: String(page * 10),
      q: 'genre:"' + genre + '"',
    });
    const res = await fetch("https://api.spotify.com/v1/search?" + params, {
      headers: { Authorization: "Bearer " + token },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok)
      throw Error(
        res.status === 401
          ? "Session expired. Reconnect Spotify."
          : res.status === 403
            ? "Spotify access denied. Check the app’s approved test users. Your mix is unchanged."
          : res.status === 429
            ? "Spotify rate limit. Try again later."
            : "Spotify search unavailable (" + res.status + ").",
      );
    const items = (await res.json()).tracks.items;
    batches.push(
      items
        .filter(
          (x: any) =>
            x?.artists?.length &&
            x.is_playable !== false &&
            x.uri?.startsWith("spotify:track:"),
        )
        .map((x: any) => ({
          title: x.name,
          artist: x.artists.map((a: any) => a.name).join(", "),
          uri: x.uri,
          art: x.album?.images?.at(-1)?.url,
          genre,
          reason: "Spotify search · " + genre,
        })),
    );
  }
  // Interleave search ranks, deferring repeated lead artists.
  for (let i = 0; i < 10; i++)
    for (const batch of batches) {
      const t = batch[i];
      if (!t || seen.has(identity(t)) || seen.has(t.uri!)) continue;
      seen.add(identity(t));
      seen.add(t.uri!);
      const artist = t.artist.split(", ")[0];
      if (artists.has(artist)) extra.push(t);
      else ranked.push(t);
      artists.add(artist);
    }
  return ranked.concat(extra);
}

export async function publish(
  token: string,
  tracks: Track[],
  name: string,
  image: string,
  progress: (url: string) => void,
  pendingId = "",
  remember: (id: string) => void = () => {},
) {
  const body = image.split(",")[1];
  if (
    !image.startsWith("data:image/jpeg;base64,") ||
    !body ||
    body.length > 256000
  )
    throw Error("Invalid cover size.");
  async function api(path: string, method = "GET", data?: unknown) {
    const res = await fetch("https://api.spotify.com/v1/" + path, {
      method,
      cache: "no-store",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": path.endsWith("/images") ? "image/jpeg" : "application/json",
      },
      body: path.endsWith("/images") ? body : JSON.stringify(data),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok)
      throw Error(
        res.status === 401
          ? "Session expired. Reconnect Spotify."
          : res.status === 403
            ? "Check your Spotify app permissions and user access."
            : res.status === 429
              ? "Spotify is busy. Try again later."
              : "Spotify request failed (" + res.status + ").",
      );
    if (method !== "PUT") return res.json();
  }
  const uris: string[] = [],
    missing: string[] = [];
  for (const t of tracks) {
    if (t.uri?.startsWith("spotify:track:")) {
      if (!uris.includes(t.uri)) uris.push(t.uri);
      continue;
    }
    const query = new URLSearchParams({
      q: 'track:"' + t.title + '" artist:"' + t.artist + '"',
      type: "track",
      limit: "5",
    });
    const result = await api("search?" + query);
    const hit = result.tracks.items.find(
      (x: any) =>
        x &&
        x.is_playable !== false &&
        x.uri?.startsWith("spotify:track:") &&
        norm(x.name) === norm(t.title) &&
        x.artists.some((a: any) => norm(a.name) === norm(t.artist)),
    );
    if (hit && !uris.includes(hit.uri)) uris.push(hit.uri);
    else missing.push(t.title);
  }
  if (!uris.length) throw Error("No exact matches found. No playlist created.");
  // A creation response can report public=false while a fresh GET says true.
  const id = pendingId || (await api("me/playlists", "POST", {
    name: "VibeMatch Draft", public: false, description: "",
  })).id;
  if (!id || !/^[a-zA-Z0-9]+$/.test(id)) throw Error("Invalid Spotify playlist ID.");
  remember(id);
  const path = "playlists/" + id;
  const link = "https://open.spotify.com/playlist/" + id;
  const read = () => api(path);
  const privateList = (list: any) => list?.id === id && list.public === false;
  let list = await read();
  if (!privateList(list) && !pendingId) {
    await api(path, "PUT", {public: false});
    list = await read();
  }
  if (!privateList(list)) {
    return "Export paused. Open the draft in Spotify, choose ••• → Make private, then return here to verify. No tracks or cover sent.";
  }
  if ((list.items?.total ?? list.tracks?.total) !== 0)
    return "Export paused. Spotify must confirm the draft is empty before adding tracks.";
  await api(path, "PUT", {name, description: "Created with VibeMatch", public:false});
  if (!privateList(await read()))
    return "Export paused after renaming. Check the draft’s privacy in Spotify before continuing.";
  // Do not retry an ambiguous write automatically.
  progress(link);
  remember("");
  await api(path + "/items", "POST", { uris });
  if (!privateList(await read()))
    return "Tracks added, but privacy could not be verified again. Check Spotify now. Cover withheld.";
  let warning = "";
  try {
    await api(path + "/images", "PUT");
  } catch {
    warning = "Cover upload failed. Download the cover and add it manually.";
  }
  return [
    uris.length + " tracks added. Spotify confirmed private visibility.",
    missing.length ? "Skipped: " + missing.join(", ") : "",
    warning,
  ]
    .filter(Boolean)
    .join(" ");
}
