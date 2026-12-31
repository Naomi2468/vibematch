import { test } from "node:test";
import assert from "node:assert/strict";
import { publish, callback, connect, exchange, discover } from "./src/spotify.ts";
test("catalog discovery mixes genres and exports the chosen URIs without searching again", async () => {
  const make = (id, artist) => ({uri:"spotify:track:"+id,name:id,artists:[{name:artist}],album:{images:[{url:"cover"}]}})
  const batches = [[make("one","A"),make("two","A")],[make("one","A"),make("three","B")],[make("four","C")]]
  globalThis.fetch=async(url,opts)=>{
    if(url.includes("/search?")){
      assert.equal(new URL(url).searchParams.get("offset"),"10")
      return Response.json({tracks:{items:batches.shift()}})
    }
    if(url.endsWith("/items"))assert.deepEqual(JSON.parse(opts.body).uris,["spotify:track:four","spotify:track:three"])
    return Response.json({id:"mix",public:false,items:{total:0}})
  }
  const pool=await discover("test",["hopeful"],1)
  assert.deepEqual(pool.map(t=>t.title),["one","four","three","two"])
  assert.equal(pool[0].art,"cover")
  await publish("test",pool.slice(1,3),"Mix",image,()=>{})
})
const song = { title: "Bloom", artist: "The Paper Kites" };
const image = "data:image/jpeg;base64,YWJj";
test("PKCE redirects, validates state and restores the playlist once", async () => {
  let saved, params;
  globalThis.location = {
    origin: "http://127.0.0.1:8000",
    assign: (url) => (params = new URL(url).searchParams),
  };
  globalThis.history = { replaceState() {} };
  globalThis.sessionStorage = {
    getItem: () => saved,
    setItem: (_, v) => (saved = v),
    removeItem: () => (saved = null),
  };
  await connect("id", { name: "First Light" });
  location.search = "?state=wrong&code=bad";
  assert.ok(callback().error);
  await connect("id", { name: "First Light" });
  location.search = "?state=" + params.get("state") + "&code=valid";
  const auth = callback();
  assert.equal(auth.draft.name, "First Light");
  assert.ok(callback().error);
  globalThis.fetch = async (_, opts) => {
    assert.equal(opts.body.get("code_verifier"), auth.verifier);
    assert.equal(opts.body.get("redirect_uri"), params.get("redirect_uri"));
    return Response.json({ access_token: "test" });
  };
  assert.equal(await exchange(auth), "test");
});
test("creates private playlist, skips unrelated songs and uploads JPEG", async () => {
  const calls = [];
  globalThis.fetch = async (url, opts) => {
    calls.push([url, opts]);
    if (url.includes("/search?"))
      return Response.json({
        tracks: {
          items: [
            {
              name: "Bloom",
              artists: [{ name: song.artist }],
              uri: "spotify:track:1",
            },
          ],
        },
      });
    return Response.json({ id: "abc", public:false, items:{total:0} });
  };
  let link;
  const msg = await publish(
    "test",
    [song, { ...song, artist: "Other" }],
    "Still Water",
    image,
    (v) => (link = v),
  );
  assert.match(msg, /Skipped/);
  assert.match(msg, /confirmed private/);
  assert.equal(link, "https://open.spotify.com/playlist/abc");
  assert.deepEqual(JSON.parse(calls[2][1].body), {
    name: "VibeMatch Draft",
    public: false,
    description: "",
  });
  assert.deepEqual(JSON.parse(calls[6][1].body), { uris: ["spotify:track:1"] });
  assert.equal(calls[8][1].method, "PUT");
  assert.equal(calls[8][1].body, "YWJj");
});
test("no matches means no writes", async () => {
  globalThis.fetch = async (_, opts) => {
    assert.equal(opts.method, "GET");
    return Response.json({ tracks: { items: [] } });
  };
  await assert.rejects(
    publish("test", [song], "Still Water", image, () => {}),
    /No exact/,
  );
});
test("cover failure preserves playlist link", async () => {
  globalThis.fetch = async (url) =>
    url.endsWith("/images")
      ? new Response(null, { status: 403 })
      : Response.json({
          id: "abc", public:false, items:{total:0},
          tracks: {
            items: [
              {
                name: "Bloom",
                artists: [{ name: song.artist }],
                uri: "spotify:track:1",
              },
            ],
          },
        });
  let url;
  assert.match(
    await publish("test", [song], "Still Water", image, (v) => (url = v)),
    /Cover upload failed/,
  );
  assert.ok(url);
});
test("a denied test account gets a clear message", async () => {
  globalThis.fetch = async () => new Response(null, {status:403});
  await assert.rejects(discover("test", ["rain"]), /approved test users/);
});
test("stale creation response pauses until same draft is private",async()=>{
  let pending="", privateNow=false, writes=[];
  globalThis.fetch=async(url,opts)=>{
    if(opts.method!=="GET") writes.push([url,opts.body]);
    return Response.json({id:"draft",public:url.endsWith("me/playlists")?false:!privateNow,items:{total:0}});
  };
  const save=()=>publish("token",[{uri:"spotify:track:x"}],"Secret",image,()=>{},pending,id=>pending=id);
  assert.match(await save(), /paused/);
  assert.equal(writes.length,2);
  assert.deepEqual(JSON.parse(writes[1][1]),{public:false});
  assert.ok(!JSON.stringify(writes).includes("Secret"));
  assert.equal(pending,"draft");
  assert.match(await save(),/paused/);
  assert.equal(writes.length,2);
  privateNow=true;
  assert.match(await save(),/confirmed private/);
  assert.equal(pending,"");
  assert.equal(writes.filter(([url])=>url.endsWith("/items")).length,1);
  assert.equal(writes.filter(([url])=>url.endsWith("me/playlists")).length,1);
});
test("missing privacy or nonempty draft never receives tracks",async()=>{
  for (const state of [{public:null},{public:false,items:{total:1}},{public:false}]) {
    globalThis.fetch=async(_,opts)=>{
      assert.equal(opts.method,"GET");
      return Response.json({id:"draft",...state});
    };
    assert.match(await publish("t",[{uri:"spotify:track:x"}],"X",image,()=>{},"draft"),/paused/);
  }
});
test("automatic privacy correction succeeds before writing any content",async()=>{
  let visible=true, updates=0;
  globalThis.fetch=async(url,opts)=>{
    if(url.endsWith("me/playlists")) return Response.json({id:"draft",public:false});
    if(opts.method==="PUT" && url.endsWith("/draft")){
      if(!updates++) {
        assert.deepEqual(JSON.parse(opts.body),{public:false});
        visible=false;
      }
      return new Response(null,{status:204});
    }
    if(opts.method==="POST") assert.equal(visible,false);
    return Response.json({id:"draft",public:visible,items:{total:0}});
  };
  assert.match(await publish("t",[{uri:"spotify:track:a"}],"Secret",image,()=>{}),/confirmed private/);
  assert.equal(updates,2);
});
