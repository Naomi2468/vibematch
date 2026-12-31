import {count} from "./metrics";
import React, { useEffect, useState } from "react";

type Track = { title: string; artist: string };
const site = location.protocol === "https:" ? location.origin + "/" : "https://vibematch-37y2.onrender.com/";

async function makeCard(cover: string, tracks: Track[]) {
  const image = new Image();
  image.src = cover;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 800;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#153e30";
  c.fillRect(0, 0, 1200, 800);
  c.fillStyle = "#fff7e8";
  c.font = "italic 52px Georgia, serif";
  c.fillText("VibeMatch", 56, 85);
  c.font = "bold 20px sans-serif";
  c.fillStyle = "#d0e8ab";
  c.fillText("M O O D   /   M I X", 643, 78);
  c.drawImage(image, 56, 133, 540, 540);
  tracks.slice(0,6).forEach(({title, artist}, i) => {
    const y = 162 + i * 92;
    c.fillStyle = "#d0e8ab";
    c.font = "20px monospace";
    c.fillText("0" + (i+1), 643, y);
    c.fillStyle = "#fff7e8";
    c.font = "bold 31px sans-serif";
    c.fillText(title, 700, y, 442);
    c.fillStyle = "#c9dcd0";
    c.font = "23px sans-serif";
    c.fillText(artist, 700, y+33, 442);
  });
  c.fillStyle = "#d0e8ab";
  c.fillRect(56, 713, 1088, 1);
  c.font = "italic 27px Georgia, serif";
  c.fillText("Describe the moment. Find its sound.", 56, 763);
  c.textAlign = "right";
  c.font = "21px sans-serif";
  c.fillText(new URL(site).host, 1144, 763, 520);
  return canvas.toDataURL("image/jpeg", .93);
}

export default function Share({cover, tracks, name}: {cover:string; tracks:Track[]; name:string}) {
  const [card, setCard] = useState("");
  useEffect(() => {
    let live = true;
    setCard("");
    makeCard(cover, tracks).then(url => {if(live) setCard(url)})
      .catch(() => {if(live) setCard("error")});
    return () => {live = false};
  }, [cover, tracks]);
  const params = new URLSearchParams({
    text: "My six-track mix: “" + (name.trim() || "Untitled") + "” 🎧\nWhat does your day sound like?",
    url: site + "?v=3",
  });
  return <div className="sharing">
    {card === "error" ? <span role="alert">Couldn’t create the card. Try another cover.</span> :
      <a onClick={() => {if(card) count("cards")}} href={card || undefined} download="VibeMatch-mix.jpg" aria-disabled={!card}>
        {card ? "Save mix card ↓" : "Preparing card…"}
      </a>}
    <a onClick={() => count("x")} target="_blank" rel="noopener noreferrer" href={"https://twitter.com/intent/tweet?" + params}>Share on X ↗</a>
    <small>Save the card first and attach it on X. The draft includes your mix title and a link to VibeMatch.</small>
  </div>;
}
