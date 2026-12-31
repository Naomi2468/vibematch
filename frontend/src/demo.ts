// Static portfolio build. Only public catalog data and mood vocabulary are bundled.
type Vector = number[];
type Catalog = {
  aliases: Record<string, string>;
  dims: string[];
  lexicon: Record<string, Vector>;
  tracks: Array<Record<string, any>>;
};
function cosine(a: Vector, b: Vector) {
  return (
    a.reduce((sum, x, i) => sum + x * b[i], 0) /
    (Math.hypot(...a) * Math.hypot(...b) || 1)
  );
}

export function recommendDemo(
  query: string,
  { aliases, dims, lexicon, tracks }: Catalog,
) {
  const text = query.toLowerCase();
  const words = new Set(text.match(/[a-z']+/g) ?? []);
  for (const [tag, list] of Object.entries(aliases)) {
    if (
      list
        .split(" ")
        .some((s) => (/^[a-z]+$/.test(s) ? words.has(s) : text.includes(s)))
    )
      words.add(tag);
  }
  const signals = [...words].filter((w) => Object.hasOwn(lexicon, w)).sort();
  const profile = signals.length
    ? dims.map((_, i) =>
        Number(
          (
            signals.reduce((s, w) => s + lexicon[w][i], 0) / signals.length
          ).toFixed(2),
        ),
      )
    : [0.5, 0.45, 0.55, 0.45, 0.4];
  const mood = Object.fromEntries(dims.map((d, i) => [d, profile[i]]));
  const pool = tracks.map((track) => {
    const vector = dims.map((d) => track[d]);
    const distance =
      Math.hypot(...vector.map((x, i) => x - profile[i])) /
      Math.sqrt(dims.length);
    const overlap =
      signals.filter((w) => track.tags.includes(w)).length /
      (signals.length || 1);
    const score =
      0.65 * (1 - distance) + 0.21 * cosine(profile, vector) + 0.14 * overlap;
    const closest = [...dims]
      .sort(
        (a, b) => Math.abs(track[a] - mood[a]) - Math.abs(track[b] - mood[b]),
      )
      .slice(0, 2);
    return {
      vector,
      score,
      similarity: 0,
      repeats: 0,
      item: {
        ...track,
        match: Math.round(score * 100),
        reason: "Aligned on " + closest.join(" and "),
      },
    };
  });
  const ranked: Array<Record<string, any>> = [];
  const utility = (row: (typeof pool)[number]) =>
    row.score - (ranked.slice(-5).some(t => t.artist === row.item.artist) ? 0.5 : 0) - 0.12 * row.similarity - 0.075 * row.repeats;
  while (pool.length) {
    const pick = pool.reduce((a, b) => (utility(b) > utility(a) ? b : a));
    pool.splice(pool.indexOf(pick), 1);
    ranked.push(pick.item);
    for (const row of pool) {
      row.similarity = Math.max(
        row.similarity,
        cosine(row.vector, pick.vector),
      );
      if (row.item.genre === pick.item.genre) row.repeats++;
    }
  }
  return {
    query,
    mood,
    signals,
    recommendations: ranked.slice(0, 6),
    alternatives: ranked.slice(6),
    playlistName: signals.length ? undefined : "Open Horizons",
    genres: signals.length ? undefined : ["indie pop", "soul", "electronic"],
    method: "Mood similarity and genre diversity",
  };
}
