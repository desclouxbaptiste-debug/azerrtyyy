// Renders a video folder (scene.html + core.js) frame by frame into an MP4.
// Usage: NODE_PATH=$(npm root -g) node videos/lib/render.mjs videos/<folder> [--stills 1.5,4,8] [--workers 2] [--audio-only]
// The videos/ directory is served over a local HTTP server so scenes can fetch() their timings and voice files.
import { createRequire } from "node:module";
import { spawn, spawnSync, execFileSync } from "node:child_process";
import { existsSync, writeFileSync, mkdirSync, rmSync, renameSync } from "node:fs";
import { readFile } from "node:fs/promises";
import http from "node:http";
import { basename, dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

// playwright is installed globally in this environment; resolve it via NODE_PATH
const { chromium } = createRequire(import.meta.url)("playwright");
const lib = dirname(fileURLToPath(import.meta.url));
const root = dirname(lib);
const dir = resolve(process.argv[2]);
const name = basename(dir);
const out = join(dir, "out");
mkdirSync(out, { recursive: true });
const arg = (flag, def) => { const i = process.argv.indexOf(flag); return i > -1 ? process.argv[i + 1] : def; };

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".ttf": "font/ttf", ".wav": "audio/wav", ".png": "image/png", ".jpg": "image/jpeg" };
const server = http.createServer(async (req, res) => {
  const file = resolve(root, "." + decodeURIComponent(req.url.split("?")[0]));
  if (!file.startsWith(root + sep)) { res.writeHead(403); return res.end(); }
  try { const body = await readFile(file); res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0, "127.0.0.1");
await new Promise(r => server.on("listening", r));
const url = `http://127.0.0.1:${server.address().port}/${name}/scene.html`;

const browser = await chromium.launch();
async function openPage() {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on("pageerror", e => { console.error("scene error:", e.message); process.exit(1); });
  await page.goto(url);
  await page.waitForFunction(() => window.ready);
  await page.evaluate(() => window.ready);
  return page;
}
// TIMELINE.EXPORT (optional) asks for a master-quality file: { crf: 16, jpeg: 1, rec709: true, audio: { rate: 48000, bitrate: "320k" } }
// = frames passed without chroma subsampling, x264 at that CRF with no bitrate cap, colours converted and tagged
// Rec.709 (limited range), square pixels, sound resampled to that rate and encoded at that AAC bitrate.
let QUALITE = 0.94;
const grab = (page, t) => page.evaluate(([t, q]) => { window.render(t); return document.getElementById("c").toDataURL("image/jpeg", q); }, [t, QUALITE]);

const page = await openPage();
const tl = await page.evaluate(() => window.TIMELINE);
const EXP = tl.EXPORT || {};
if (EXP.jpeg) QUALITE = EXP.jpeg;

const stills = arg("--stills");
if (stills) {
  for (const t of stills.split(",").map(Number)) {
    const data = await grab(page, t);
    writeFileSync(join(out, `still_${t.toFixed(2)}.jpg`), Buffer.from(data.split(",")[1], "base64"));
  }
  await browser.close(); server.close();
  process.exit(0);
}

const resume = process.argv.includes("--resume");
if (!(resume && existsSync(join(out, "audio.wav")))) {
const cues = { duration: tl.DURATION, music: tl.MUSIC, events: await page.evaluate(() => window.SFX) };
if (tl.VOICE) cues.voice = { ...tl.VOICE, path: join(dir, tl.VOICE.path) };
writeFileSync(join(out, "sfx.json"), JSON.stringify(cues, null, 1));
execFileSync("python3", [join(lib, "audio.py"), join(out, "sfx.json"), join(out, "audio.wav")], { stdio: "inherit" });
if (tl.LOUDNESS) {
  // two-pass EBU R128 normalisation to the platforms' level (TikTok / Shorts play back around -14 LUFS)
  const wav = join(out, "audio.wav"), tmp = join(out, "audio_ln.wav"), ln = `loudnorm=I=${tl.LOUDNESS}:TP=-1:LRA=11`;
  const probe = spawnSync("ffmpeg", ["-hide_banner", "-i", wav, "-af", `${ln}:print_format=json`, "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const m = JSON.parse(probe.slice(probe.lastIndexOf("{")));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wav, "-af", `${ln}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`, "-ar", String(EXP.audio?.rate || 44100), tmp]);
  renameSync(tmp, wav);
}
}
if (process.argv.includes("--audio-only")) { await browser.close(); server.close(); process.exit(0); }

// frames are rendered in fixed chunks (10 s each) that workers take from a shared queue; a finished chunk is
// renamed from .part to .mp4, so a run cut short (container restart) resumes with --resume and redoes only what is missing
const total = Math.round(tl.DURATION * tl.FPS);
const workers = Math.max(1, Number(arg("--workers", 1)));
const CH = tl.FPS * 10, nChunks = Math.ceil(total / CH);
const chunkPath = k => join(out, `chunk_${String(k).padStart(3, "0")}.mp4`);
if (!resume) for (let k = 0; k < nChunks; k++) if (existsSync(chunkPath(k))) rmSync(chunkPath(k));
const queue = Array.from({ length: nChunks }, (_, k) => k).filter(k => !existsSync(chunkPath(k)));
console.log(`${name}: ${nChunks - queue.length}/${nChunks} chunks already done`);
async function renderChunk(k, pg, w) {
  const part = chunkPath(k) + ".part";
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(tl.FPS), "-c:v", "mjpeg", "-i", "-",
    ...(EXP.rec709 ? ["-vf", "scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1",
      "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv"] : []),
    "-c:v", "libx264", "-preset", "slow", "-crf", String(EXP.crf || 19), ...(EXP.crf ? [] : ["-maxrate", "6M", "-bufsize", "12M"]),
    "-pix_fmt", "yuv420p", "-profile:v", "high", "-f", "mp4", part], { stdio: ["pipe", "inherit", "inherit"] });
  const from = k * CH, to = Math.min(total, from + CH);
  for (let i = from; i < to; i++) {
    const data = await grab(pg, i / tl.FPS);
    if (!ff.stdin.write(Buffer.from(data.split(",")[1], "base64"))) await new Promise(r => ff.stdin.once("drain", r));
  }
  ff.stdin.end();
  const code = await new Promise(r => ff.on("close", r));
  if (code !== 0) throw new Error(`ffmpeg failed on chunk ${k}`);
  renameSync(part, chunkPath(k));
  console.log(`${name}[${w}]: chunk ${k + 1}/${nChunks} done (frames ${from}-${to - 1})`);
}
const pages = [page, ...(await Promise.all(Array.from({ length: Math.min(workers, Math.max(1, queue.length)) - 1 }, openPage)))];
await Promise.all(pages.map(async (pg, w) => { while (queue.length) await renderChunk(queue.shift(), pg, w); }));
await browser.close(); server.close();
const segs = Array.from({ length: nChunks }, (_, k) => chunkPath(k));

const list = join(out, "segments.txt");
writeFileSync(list, segs.map(s => `file '${s}'`).join("\n"));
const file = join(out, `${name}.mp4`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-i", join(out, "audio.wav"),
  "-c:v", "copy", "-c:a", "aac", "-b:a", EXP.audio?.bitrate || "192k", ...(EXP.audio?.rate ? ["-ar", String(EXP.audio.rate)] : []),
  "-shortest", "-movflags", "+faststart", file], { stdio: "inherit" });
if (!process.argv.includes("--keep")) segs.forEach(s => rmSync(s)); rmSync(list);   // --keep: leave the chunks, to redo only some with --resume
console.log("done ->", file);
