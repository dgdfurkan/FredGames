#!/usr/bin/env python3
"""Mutfak Kaosu sesli anonsları: Gemini TTS ile üret, sessizlikten böl, mp3'e çevir, tek JS dosyasına göm.

Kullanım: python3 dev/voice/gen.py [batch ...]   (batch adı vermezsen hepsi)
Anahtar: GEMINI_API_KEY ortam değişkeni ya da VOICE_ENV_FILES (":" ile ayrılmış .env yolları) içindeki satır. Ekrana yazılmaz.
Ham kayıtlar ve klipler WORK klasörüne gider; çıktı js/games/kitchen-voice.js.
Ücretsiz katman: dakikada 3, günde 10 istek.
"""
import base64
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
WORK = os.environ.get("VOICE_WORK", "/private/tmp/fred-voice")
OUT_JS = os.path.join(ROOT, "js", "games", "kitchen-voice.js")
MODEL = "gemini-3.8-flash-tts"
ENV_FILES = [os.path.expanduser(p) for p in os.environ.get("VOICE_ENV_FILES", "").split(":") if p]
WHISPER = os.path.expanduser(os.environ.get("VOICE_WHISPER_MODEL", "~/models/ggml-large-v3-turbo.bin"))

ANNOUNCER = ("A friendly restaurant floor manager making quick announcements over a small kitchen speaker. "
             "Warm, clear and upbeat natural everyday Turkish, a smile you can hear, never shrill, never shouting. "
             "Read every line as a separate short announcement and leave a clear one second silence after each line. "
             "Do not add, skip or repeat any words.")
LISTER = ("A friendly restaurant floor manager reading a menu list over a small kitchen speaker. "
          "Clear, warm natural Turkish. Read every line as one standalone item in a calm, even tone, "
          "and leave a clear one second silence after each line. Do not add, skip or repeat any words.")
MAN = ("A hungry customer in his thirties at a busy neighborhood restaurant. Natural, expressive everyday Turkish, "
       "the way people really talk, reacting honestly: disgusted when something smells, happy when the food is good. "
       "Never shouting. Read every line as a separate reaction and leave a clear one second silence after each line. "
       "Do not add, skip or repeat any words.")
WOMAN = ("A young woman eating out with friends at a busy neighborhood restaurant. Natural, expressive everyday Turkish, "
         "lively but never shrill, reacting honestly: grossed out by a smell, delighted by good food. "
         "Read every line as a separate reaction and leave a clear one second silence after each line. "
         "Do not add, skip or repeat any words.")

BATCHES = {
    "olay": ("Autonoe", ANNOUNCER, [
        ("musteri_geldi", "Müşteri geldi!"),
        ("musteri_geldi2", "Kapıda yeni müşteriler var!"),
        ("sira_var", "Kapıda sıra birikti!"),
        ("yeni_siparis", "Yeni sipariş!"),
        ("siparis_hazir", "Sipariş hazır!"),
        ("yaniyor", "Ocakta bir şey yanıyor!"),
        ("yandi", "Eyvah, yemek yandı!"),
        ("tabak_yok", "Temiz tabak kalmadı!"),
        ("tedarik_yolda", "Sipariş verildi, tedarikçi yolda."),
        ("tedarik_geldi", "Tedarikçi geldi, malzemeler yerinde!"),
        ("masa_kirli", "Boş masaları silmeyi unutmayın."),
        ("bez_kokuyor", "Bez kokmaya başladı, durulamak lazım!"),
        ("kizgin", "Bir müşteri kızgın gitti."),
        ("sabirsiz", "Müşteriler sabırsızlanıyor!"),
        ("hesap", "Hesap masada."),
        ("gun_basladi", "Günaydın! Kapılar açılıyor."),
        ("son_30", "Kapanışa otuz saniye!"),
        ("gun_bitti", "Gün bitti, kapıları kapatıyoruz."),
        ("robot", "Yeni robotumuz işbaşında!"),
        ("acildi", "Dükkanımız açıldı!"),
        ("para_yok", "Kasada yeterli para yok."),
        ("hedef_tamam", "Günün hedefi tamam!"),
    ]),
    "liste": ("Autonoe", LISTER, [
        ("n1", "Bir"), ("n2", "İki"), ("n3", "Üç"), ("n4", "Dört"),
        ("masa_1", "Masa bir"), ("masa_2", "Masa iki"), ("masa_3", "Masa üç"), ("masa_4", "Masa dört"),
        ("masa_5", "Masa beş"), ("masa_6", "Masa altı"), ("masa_7", "Masa yedi"), ("masa_8", "Masa sekiz"),
        ("d_salad", "Salata"), ("d_burger", "Hamburger"), ("d_fries", "Patates kızartması"),
        ("d_cburger", "Peynirli burger"), ("d_soup", "Domates çorbası"), ("d_fish", "Izgara balık"),
        ("d_full", "Tam burger"), ("d_ayran", "Ayran"), ("d_lemon", "Limonata"),
        ("i_tomato", "Domates"), ("i_lettuce", "Marul"), ("i_bun", "Ekmek"), ("i_cheese", "Peynir"),
        ("i_meat", "Köfte"), ("i_potato", "Patates"), ("i_fish", "Balık"),
        ("w_hazir", "hazır!"), ("w_azaliyor", "azalıyor!"), ("w_bitti", "bitti!"),
    ]),
    "erkek": ("Puck", MAN, [
        ("cm_merhaba", "Merhaba, yer var mı?"),
        ("cm_ogg", "Öğğ! Bu ne koku böyle?"),
        ("cm_iyy", "Iyy, bu masa pis!"),
        ("cm_yapis", "Masa yapış yapış olmuş..."),
        ("cm_bekledik", "Çok bekledik ama!"),
        ("cm_lezzet", "Ellerinize sağlık, çok lezzetliydi!"),
        ("cm_siparis", "Sipariş verebilir miyiz?"),
        ("cm_yanlis", "Bunu biz istemedik."),
        ("cm_hayirli", "Hayırlı olsun!"),
        ("cm_bol", "Bol kazançlar!"),
        ("cm_gidiyoruz", "Yeter, biz gidiyoruz!"),
    ]),
    "kadin": ("Leda", WOMAN, [
        ("cf_merhaba", "Merhaba! Yer var mı?"),
        ("cf_ogg", "Öğğ, bu koku ne böyle?"),
        ("cf_iyy", "Iyy, masa pis!"),
        ("cf_yapis", "Masa biraz yapışkan galiba..."),
        ("cf_bekledik", "Çok bekletiyorsunuz ama!"),
        ("cf_lezzet", "Çok lezzetliydi, teşekkürler!"),
        ("cf_siparis", "Sipariş vermek istiyoruz!"),
        ("cf_hayirli", "Hayırlı olsun, çok güzel olmuş!"),
        ("cf_gidiyoruz", "Ben gidiyorum, bu kadar bekleme olmaz!"),
    ]),
}


def key():
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    for path in ENV_FILES:
        if os.path.exists(path):
            for line in open(path):
                if line.startswith("GEMINI_API_KEY="):
                    return line.strip().split("=", 1)[1]
    raise SystemExit("GEMINI_API_KEY bulunamadı")


def tts(text, voice, style, k):
    body = {
        "model": MODEL,
        "input": [{"type": "user_input", "content": [{"type": "text", "text": text,
                                                       "annotations": [{"type": "speech_metadata", "style": style}]}]}],
        "response_format": {"type": "audio"},
        "generation_config": {"speech_config": [{"voice": voice}]},
    }
    req = urllib.request.Request("https://generativelanguage.googleapis.com/v1beta/interactions",
                                 data=json.dumps(body).encode(),
                                 headers={"x-goog-api-key": k, "Content-Type": "application/json"})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                data = json.load(r)
            break
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors="ignore")
            if e.code != 429 or attempt == 5:
                raise SystemExit(f"Gemini hatası {e.code}: {msg[:300]}")
            m = re.search(r"retry in (?:(\d+)h)?(?:(\d+)m)?([\d.]+)s", msg)
            wait = (int(m.group(1) or 0) * 3600 + int(m.group(2) or 0) * 60 + float(m.group(3)) + 2) if m else 25
            if wait > 200:
                raise SystemExit(f"Günlük limit doldu, {wait / 3600:.1f} saat sonra tekrar dene.")
            print(f"  limit, {wait:.0f} sn bekleniyor")
            time.sleep(wait)
    audio = [c for s in data.get("steps", []) if s.get("type") == "model_output"
             for c in s.get("content", []) if c.get("type") == "audio"]
    if not audio:
        raise SystemExit("ses dönmedi: " + json.dumps(data)[:300])
    return base64.b64decode(audio[-1]["data"])


def run(*a):
    return subprocess.run(list(a), capture_output=True, text=True)


def segments(wav, n):
    """Konuşma parçalarını sessizlikten bul; satır sayısına eşitlemek için en kısa boşlukları birleştir."""
    dur = float(run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav).stdout)
    for noise, d in (("-38dB", 0.42), ("-38dB", 0.32), ("-34dB", 0.3), ("-42dB", 0.5), ("-30dB", 0.26)):
        err = run("ffmpeg", "-hide_banner", "-i", wav, "-af", f"silencedetect=noise={noise}:d={d}", "-f", "null", "-").stderr
        starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
        ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
        sil = list(zip(starts, ends + [dur] * (len(starts) - len(ends))))
        segs, cur = [], 0.0
        for s0, s1 in sil:
            if s0 - cur > 0.08:
                segs.append([cur, s0])
            cur = s1
        if dur - cur > 0.08:
            segs.append([cur, dur])
        while len(segs) > n:
            gaps = [segs[i + 1][0] - segs[i][1] for i in range(len(segs) - 1)]
            i = gaps.index(min(gaps))
            segs[i] = [segs[i][0], segs[i + 1][1]]
            del segs[i + 1]
        if len(segs) == n:
            return segs
    return None


def transcribe(wav):
    if not os.path.exists(WHISPER):
        return ""
    tmp = wav + ".16k.wav"
    run("ffmpeg", "-v", "error", "-y", "-i", wav, "-ar", "16000", "-ac", "1", tmp)
    out = run("whisper-cli", "-m", WHISPER, "-l", "tr", "-f", tmp, "-nt").stdout
    os.remove(tmp)
    return re.sub(r"\s+", " ", out).strip()


def build_batch(name, k):
    voice, style, lines = BATCHES[name]
    raw = os.path.join(WORK, name + ".wav")
    if not os.path.exists(raw):
        print(f"[{name}] üretiliyor ({voice}, {len(lines)} satır)")
        audio = tts("\n".join(t for _, t in lines), voice, style, k)
        open(raw + ".bin", "wb").write(audio)
        r = run("ffmpeg", "-v", "error", "-y", "-i", raw + ".bin", "-ar", "24000", "-ac", "1", raw)
        if r.returncode or not os.path.exists(raw) or os.path.getsize(raw) < 1000:
            # kapsayıcısız ham PCM döndüyse
            run("ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", raw + ".bin", raw)
        os.remove(raw + ".bin")
    segs = segments(raw, len(lines))
    if not segs:
        print(f"[{name}] sessizlikten {len(lines)} parçaya bölünemedi")
        return False
    for (cid, text), (a, b) in zip(lines, segs):
        a, b = max(0, a - 0.06), b + 0.12
        clip = os.path.join(WORK, cid + ".wav")
        run("ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-i", raw,
            "-af", "afade=t=in:d=0.02,areverse,afade=t=in:d=0.06,areverse,loudnorm=I=-16:TP=-1.5:LRA=7",
            "-ar", "24000", "-ac", "1", clip)
        print(f"  {cid:16s} {b - a:4.2f} sn  [{text}]  duyulan: {transcribe(clip)}")
    return True


def write_js():
    clips = {}
    for _, (_, _, lines) in BATCHES.items():
        for cid, _ in lines:
            wav = os.path.join(WORK, cid + ".wav")
            if not os.path.exists(wav):
                continue
            mp3 = wav[:-4] + ".mp3"
            run("ffmpeg", "-v", "error", "-y", "-i", wav, "-c:a", "libmp3lame", "-b:a", "32k", "-ar", "24000", "-ac", "1", mp3)
            clips[cid] = base64.b64encode(open(mp3, "rb").read()).decode()
    body = ",\n".join(f"    {cid}: '{b}'" for cid, b in clips.items())
    js = ("/* Mutfak Kaosu sesli anonsları (Gemini TTS, dev/voice/gen.py ile üretildi). mp3, base64. */\n"
          "(function () {\n  'use strict';\n  window.FG = window.FG || {};\n"
          f"  window.FG.KitchenVoiceData = {{\n{body}\n  }};\n}})();\n")
    open(OUT_JS, "w").write(js)
    print(f"{OUT_JS}: {len(clips)} klip, {len(js) // 1024} KB")


def main():
    os.makedirs(WORK, exist_ok=True)
    names = sys.argv[1:] or list(BATCHES)
    k = key()
    for i, n in enumerate(names):
        if i and not os.path.exists(os.path.join(WORK, n + ".wav")):
            time.sleep(22)
        build_batch(n, k)
    write_js()


if __name__ == "__main__":
    main()
