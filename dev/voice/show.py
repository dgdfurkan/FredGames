#!/usr/bin/env python3
"""Altın Koltuk açılış karşılaması: erkek ve kadın sunucu sesi (Gemini TTS), tek JS dosyasına gömülür.

Kullanım: python3 dev/voice/show.py [erkek|kadin ...]   (ad vermezsen ikisi)
Anahtar gen.py ile aynı yerden okunur (GEMINI_API_KEY ya da VOICE_ENV_FILES). Ekrana yazılmaz.
Çıktı: js/games/show/s-voice.js. Mutfak seslerine dokunmaz.
Oyundaki alt yazılar S.HELLO içinde durur, buradaki satırlarla aynı kalmalı.
"""
import base64
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen  # noqa: E402

OUT_JS = os.path.join(gen.ROOT, "js", "games", "show", "s-voice.js")
gen.WORK = os.environ.get("VOICE_WORK", "/private/tmp/fred-voice-show")

STYLE = ("{who} The scene: a big prime time quiz show studio, the lights have just come up, the fanfare has ended and a live audience "
         "is applauding. The host steps to the centre of the stage and opens the show. Energetic, warm and proud, a real television "
         "presenter with a wide smile, natural Istanbul Turkish, rising excitement on the name of the show and on the word milyonlar. "
         "Never shrill, never shouting, not a commercial voice-over. Read the two lines as two separate moments and leave a clear "
         "two second silence between them. Do not add, skip or repeat any words.")
LINES = ["Hoş geldiniz sevgili seyirciler! Altın Koltuk ile yine milyonlar dağıtıyoruz!",
         "Bugünkü yarışmacımız ile başlayalım!"]
HOSTS = {
    "erkek": (os.environ.get("SHOW_VOICE_E", "Charon"), "A charismatic male game show host in his forties with a deep, full baritone voice that stays low even when excited.", "e"),
    "kadin": (os.environ.get("SHOW_VOICE_K", "Autonoe"), "A charismatic female game show host in her thirties with a bright, confident voice.", "k"),
}


def split(wav, n):
    """İki cümlenin arası bazen çok kısa kalıyor: beklenen yere en yakın sessizlikten böl."""
    dur = float(gen.run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav).stdout)
    err = gen.run("ffmpeg", "-hide_banner", "-i", wav, "-af", "silencedetect=noise=-34dB:d=0.12", "-f", "null", "-").stderr
    sil = [(float(a), float(a) + float(d)) for a, d in re.findall(r"silence_start: ([\d.]+)[\s\S]*?silence_duration: ([\d.]+)", err)]
    mid = [x for x in sil if x[0] > 0.3 and x[1] < dur - 0.3]
    if not mid:
        return None
    want = dur * len(LINES[0]) / sum(map(len, LINES))
    a, b = min(mid, key=lambda x: abs((x[0] + x[1]) / 2 - want))
    start = sil[0][1] if sil[0][0] < 0.05 else 0.0
    end = sil[-1][0] if sil[-1][1] > dur - 0.05 else dur
    return [[start, a], [b, end]]


def main():
    gen.segments = split
    os.makedirs(gen.WORK, exist_ok=True)
    k = gen.key()
    for name in sys.argv[1:] or list(HOSTS):
        voice, who, pre = HOSTS[name]
        gen.BATCHES[name] = (voice, STYLE.format(who=who), [(f"{pre}{i + 1}", t) for i, t in enumerate(LINES)])
        if not gen.build_batch(name, k):
            raise SystemExit(1)
    clips = {}
    for pre in "ek":
        for i in range(len(LINES)):
            wav = os.path.join(gen.WORK, f"{pre}{i + 1}.wav")
            if not os.path.exists(wav):
                raise SystemExit(f"{wav} yok, s-voice.js yazılmadı")
            mp3 = wav[:-4] + ".mp3"
            gen.run("ffmpeg", "-v", "error", "-y", "-i", wav, "-c:a", "libmp3lame", "-b:a", "56k", "-ar", "24000", "-ac", "1", mp3)
            clips[f"{pre}{i + 1}"] = base64.b64encode(open(mp3, "rb").read()).decode()
    body = ",\n".join(f"    {c}: '{b}'" for c, b in clips.items())
    js = ("/* Altın Koltuk açılış karşılaması: e erkek, k kadın sunucu (Gemini TTS, dev/voice/show.py ile üretildi). mp3, base64. */\n"
          "(function () {\n  'use strict';\n  window.FG = window.FG || {};\n"
          f"  window.FG.ShowVoiceData = {{\n{body}\n  }};\n}})();\n")
    open(OUT_JS, "w").write(js)
    print(f"{OUT_JS}: {len(clips)} klip, {len(js) // 1024} KB")


if __name__ == "__main__":
    main()
