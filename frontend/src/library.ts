import { jpeg } from "./cover";
export const looks = [
  "Cinematic",
  "Vintage Film",
  "Anime",
  "Minimalist",
  "Abstract",
  "Dreamy",
];
const sheets = import.meta.glob("./art/*.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
const signals = [
  ["calm", "focus", "peaceful"],
  ["lonely", "rain", "sad"],
  ["nostalgic", "nostalgia"],
  ["romantic", "love"],
  ["happy", "joy"],
  ["angry", "rage"],
  ["bored"],
  ["hopeful", "hope"],
];
const prototypes = [
  [0.58, 0.15, 0.45, 0.23, 0.2],
  [0.17, 0.23, 0.2, 0.5, 0.62],
  [0.53, 0.45, 0.63, 0.54, 0.95],
  [0.77, 0.38, 0.95, 0.68, 0.5],
  [0.94, 0.83, 0.85, 0.75, 0.2],
  [0.24, 0.92, 0.23, 0.97, 0.2],
  [0.43, 0.25, 0.55, 0.3, 0.46],
  [0.77, 0.53, 0.71, 0.47, 0.22],
];
export function matchScene({ signals: tags, mood: m }: any) {
  const explicit = signals.findIndex((group) =>
    group.some((tag) => tags.includes(tag)),
  );
  if (explicit >= 0) return explicit;
  const scores = [m.valence, m.energy, m.warmth, m.intensity, m.nostalgia];
  const distances = prototypes.map((p) =>
    p.reduce((sum, v, i) => sum + (scores[i] - v) ** 2, 0),
  );
  return distances.indexOf(Math.min(...distances));
}
export function autoLook(scene: number) {
  return looks[[3, 0, 1, 5, 2, 4, 5, 0][scene]];
}
export async function renderCover(look: string, scene: number, title: string) {
  const photo = new Image();
  photo.src = sheets["./art/" + looks.indexOf(look) + ".png"];
  await photo.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 640;
  const c = canvas.getContext("2d")!;
  const w = photo.width / 4,
    h = photo.height / 2,
    side = Math.min(w, h) * 0.94;
  c.drawImage(
    photo,
    ((scene % 4) + 0.5) * w - side / 2,
    (Math.floor(scene / 4) + 0.5) * h - side / 2,
    side,
    side,
    0,
    0,
    640,
    640,
  );
  const shade = c.createLinearGradient(0, 285, 0, 640);
  shade.addColorStop(0, "rgba(9,7,18,0)");
  shade.addColorStop(1, "rgba(9,7,18,.80)");
  c.fillStyle = shade;
  c.fillRect(0, 285, 640, 355);
  c.fillStyle = "#fff9ed";
  let lines: string[] = [];
  for (let size = 76; size >= 20; size -= 2) {
    c.font = "italic " + size + "px Georgia, serif";
    lines = [""];
    for (const word of title.split(/(\s+|[\u3000-\u9fff])/u)) {
      const line = lines.length - 1;
      if (c.measureText(lines[line] + word).width > 550 && lines[line])
        lines.push(word.trimStart());
      else lines[line] += word;
    }
    if (lines.length <= 2 && lines.every((l) => c.measureText(l).width <= 550))
      break;
  }
  lines.forEach((line, i) =>
    c.fillText(line.trim(), 40, 548 - (lines.length - 1 - i) * 80, 550),
  );
  c.font = "600 15px sans-serif";
  c.fillText("V I B E M A T C H     /     0" + (scene + 1), 44, 598);
  return jpeg(canvas);
}
