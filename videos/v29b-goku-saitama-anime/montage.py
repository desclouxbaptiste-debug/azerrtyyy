"""Goku vs Saitama, anime version: three 15 s Kling 3.0 clips (Higgsfield) cut together
into one 45 s vertical video with our titles, music and sound effects.

Usage: python3 montage.py   (expects out/c1.mp4, out/c2.mp4, out/c3.mp4)
"""
import json
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ICI = Path(__file__).resolve().parent
OUT = ICI / "out"
LIB = ICI.parent / "lib"
FONTS = ICI.parent / "fonts"
W, H, FPS = 1080, 1920, 30

# (text, start, end, outline colour, glow colour, y of the text centre)
TITRES = json.loads((ICI / "titres.json").read_text())
# per-clip crop zoom: list of [t, zoom] keys (linear between keys), centre (x, y) in 720x1280 pixels
ZOOMS = json.loads((ICI / "zooms.json").read_text())


def titre_png(txt, contour, lueur, chemin, bulle=False):
    """Skewed anime title (white fill, ink outline, coloured outer stroke, soft glow),
    or a white comic caption box when bulle is true."""
    if bulle:
        f = ImageFont.truetype(str(FONTS / "Montserrat-800.ttf"), 56)
        lignes = txt.split("\n")
        tw = max(f.getlength(l) for l in lignes)
        bw, bh = int(tw + 70), int(len(lignes) * 66 + 44)
        im = Image.new("RGBA", (W, bh + 20), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        x0 = (W - bw) // 2
        d.rounded_rectangle([x0, 4, x0 + bw, 4 + bh], 34, fill="white", outline="#1A1410", width=6)
        for i, l in enumerate(lignes):
            d.text((W / 2, 4 + 22 + 33 + i * 66), l, font=f, fill="#1A1410", anchor="mm")
        im.save(chemin)
        return
    taille = 150
    f = ImageFont.truetype(str(FONTS / "Anton.ttf"), taille)
    while f.getlength(txt) > 740 and taille > 60:
        taille -= 4
        f = ImageFont.truetype(str(FONTS / "Anton.ttf"), taille)
    im = Image.new("RGBA", (W, 300), (0, 0, 0, 0))
    pos = (W / 2, 150)
    glow = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(glow).text(pos, txt, font=f, fill=lueur, anchor="mm", stroke_width=26, stroke_fill=lueur)
    im.alpha_composite(glow.filter(ImageFilter.GaussianBlur(22)))
    d = ImageDraw.Draw(im)
    d.text(pos, txt, font=f, fill=contour, anchor="mm", stroke_width=22, stroke_fill=contour)
    d.text(pos, txt, font=f, fill="white", anchor="mm", stroke_width=10, stroke_fill="#1A1410")
    im = im.transform(im.size, Image.AFFINE, (1, 0.16, -0.16 * 150, 0, 1, 0), Image.BICUBIC)
    im.save(chemin)


def expr_zoom(keys):
    """ffmpeg expression for the zoom factor over t, linear between keys."""
    e = str(keys[-1][1])
    for (t0, z0), (t1, z1) in reversed(list(zip(keys, keys[1:]))):
        e = f"if(lt(t,{t1}),{z0}+({z1}-{z0})*(t-{t0})/{t1 - t0},{e})"
    return e


def main():
    OUT.mkdir(exist_ok=True)
    # 1. each clip: crop zoom, upscale to 1080x1920, 30 fps
    parts = []
    for i in (1, 2, 3):
        z = ZOOMS.get(str(i), {"keys": [[0, 1]], "c": [360, 640]})
        ze, (cx, cy) = expr_zoom(z["keys"]), z["c"]
        # zoom = upscale per frame (scale eval=frame), then a fixed-size 1080x1920 crop that follows the centre
        vf = (f"fps={FPS},scale=w='2*trunc({W}*({ze})/2)':h='2*trunc({H}*({ze})/2)':eval=frame:flags=lanczos,"
              f"crop={W}:{H}:x='max(0,min(in_w-{W},{cx}*in_w/720-{W}/2))':y='max(0,min(in_h-{H},{cy}*in_h/1280-{H}/2))',"
              f"setsar=1,format=yuv420p")
        p = OUT / f"p{i}.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(OUT / f"c{i}.mp4"), "-t", "15", "-an", "-vf", vf,
                        "-c:v", "libx264", "-crf", "12", "-preset", "medium", str(p)], check=True)
        parts.append(p)
    (OUT / "liste.txt").write_text("".join(f"file '{p.name}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(OUT / "liste.txt"),
                    "-c", "copy", str(OUT / "base.mp4")], check=True)

    # 2. titles as fading overlays
    entrees, filtres, prec = [], [], "0:v"
    for k, t in enumerate(TITRES):
        png = OUT / f"titre{k}.png"
        titre_png(t["txt"], t.get("c1", "#E8A800"), t.get("c2", "#FFE45A"), png, t.get("bulle", False))
        d = t["t1"] - t["t0"]
        entrees += ["-loop", "1", "-t", str(d), "-i", str(png)]
        filtres.append(f"[{k + 1}:v]format=rgba,fade=in:st=0:d=0.2:alpha=1,fade=out:st={d - 0.25}:d=0.25:alpha=1,"
                       f"setpts=PTS+{t['t0']}/TB[t{k}]")
        y = t["y"] - (150 if not t.get("bulle") else 40)
        filtres.append(f"[{prec}][t{k}]overlay=0:{y}:eof_action=pass[v{k}]")
        prec = f"v{k}"

    # 3. sound: our combat music + effects, mastered by lib/audio.py
    sfx = json.loads((ICI / "sfx.json").read_text())
    (OUT / "sfx.json").write_text(json.dumps(sfx))
    wav = OUT / "audio.wav"
    subprocess.run(["python3", str(LIB / "audio.py"), str(OUT / "sfx.json"), str(wav)], check=True)
    # two-pass EBU R128 normalisation to -14 LUFS (same as lib/render.mjs)
    ln = "loudnorm=I=-14:TP=-1:LRA=11"
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(wav), "-af", ln + ":print_format=json", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    m = json.loads(err[err.rindex("{"):])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-af",
                    f"{ln}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
                    f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true",
                    "-ar", "48000", str(OUT / "audio_ln.wav")], check=True)
    (OUT / "audio_ln.wav").replace(wav)

    final = OUT / "v29b-goku-saitama-anime.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(OUT / "base.mp4"), *entrees, "-i", str(OUT / "audio.wav"),
                    "-filter_complex", ";".join(filtres), "-map", f"[{prec}]", "-map", f"{len(TITRES) + 1}:a",
                    "-t", "45", "-r", str(FPS), "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-pix_fmt", "yuv420p",
                    "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                    "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-movflags", "+faststart", str(final)], check=True)
    print(final)


if __name__ == "__main__":
    main()
