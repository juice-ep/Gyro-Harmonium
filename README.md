# G-Harmonium

A gyroscope-powered harmonium built on Gajraj Mohini's iHarmonium project — extended into a fully client-side, installable instrument.

---

**▶ 🎹 Play now!**

[juice-ep.github.io/Gyro-Harmonium](https://juice-ep.github.io/Gyro-Harmonium/)

---

## Install (PWA)

| Platform | Steps |
|----------|-------|
| Android Chrome/Edge | Menu (⋮) → Install app / Add to Home screen |
| iOS Safari | Share → Add to Home Screen |
| Desktop Chrome/Edge | Install icon (⊕) in address bar |

**Offline:** after the first session the app shell, fonts and all harmonium samples are stored on the device and the app runs with no connection.

**Updates:** the app checks for a new version each time you open it. When one has been installed, a *"Update installed — tap to reload"* banner appears; tap it when you're between notes. It never reloads by itself mid-performance.

**Not updating?** Clear the site's storage (browser site settings), or uninstall and reinstall the app once.

---

## Sound engine

Real CC0 harmonium recordings (Yale Euterpea Studio / Freesound) pitch-shifted across a sparse sample set. A bellows-driven lowpass filter maps air pressure to timbral brightness — soft pump = warm, full pump = bright and cutting. Short synthetic room reverb adds wooden-cabinet body.

**Reed stops** — pull-knob registers, same as a physical harmonium:

| Stop | Pitch | Character |
|------|-------|-----------|
| Bass | −1 octave | Deep, warm |
| Male | Unison | Natural — default |
| Female | +1 octave | Airy, bright |
| Coupler | +1 octave | Doubles any active stop |

At least one stop must stay active. Multiple stops layer simultaneously.

---

## Scales

**Diatonic** — full 7-note scale (Sa Re Ga Ma Pa Dha Ni Sa), 14 keys: 3 below tonic + octave + 3 above. Supports all 24 keys (12 major, 12 minor) via the root pill selector.

**Chromatic** — 19 keys, same range, all semitones filled in. Starts from the 6th degree of the selected root (relative minor). Scale tones marked with a dot. Shares the diatonic root selector — transpose both views together.

**Ragas** — Bhairav (dawn) and Yaman (evening) in Hindustani sargam notation.

---

## Key mapping

**Diatonic (14 keys)**

```
Keys:   Q  W  E  │  A  S  D  F  G  H  J  K  │  L  ;  Z
C maj:  G  A  B  │  C  D  E  F  G  A  B  C  │  D  E  F
                 ↑ tonic                     ↑ octave
```

**Chromatic (19 keys)**

```
White:  A  S  D  F  G  H  J  K  L  ;  Z
Black:  W  E  R  T  Y  U  I  O
```

**Octave shift** — `−` / `+` on screen · range 2–6

**Play modes** — Sustain (held) · Staccato (auto-cut 200ms) · Drone (holds indefinitely)

---

## Bellows

The bellows are an **air reservoir**, like the real thing:

- **Pumping fills it, and how hard you pump sets how full.** Gentle rocking gives a soft tone, vigorous rocking opens it fully.
- **Air is only used up by playing (or slowly leaks).** A held note tapers gently — roughly half-pressure after 14 s with one note, faster with chords, slower with nothing playing (about 43 s). It does not fade on a fixed timer.
- Keep pumping to hold the volume up, in any play mode.

The feel is set by four constants at the top of the bellows engine in `index.html` (`LEAK_IDLE_S`, `DRAIN_PLAY_S`, `PUMP_SPEED_FULL`, `PUMP_DEADZONE`).

| Device | Method | Notes |
|--------|--------|-------|
| Phone / tablet | Tilt or rock the device | Gyroscope required — all modern mobiles/tablets |
| Desktop / laptop | Hold **Space bar** | Longer hold = fuller bellows |
| Touch (no gyro) | On-screen PUMP button | Functional, not optimised |

**Gyro not responding?** Check browser site permissions — motion sensor access is sometimes denied by default. Go to site settings → Motion sensors → Allow, then reload. Brave browser blocks this by default: Settings → Site Settings → Motion Sensors.

**Best experience:** tablet + external Bluetooth keyboard. Rock the tablet for bellows with one hand, play keys with the other — close to the real split-hand technique.

---

## Audio debug panel

Tap **DBG** in the header (or press the backtick `` ` `` key) to open a live panel that compares what the instrument *thinks* it is doing with what is actually reaching the speakers: bellows level, master-gain target vs. actual, output RMS and peak (measured after the limiter), active/pending note counts, AudioContext state and output latency, plus a timestamped event log.

- **Pump** meter — how hard you are rocking / pumping right now (this sets the bellows level)
- **MISMATCH** — bellows is open and a note has fully sounded (>150 ms, i.e. past its attack) but the output is silent
- **CLIP** — output peak hit 0 dBFS
- Log entries explain *why* a note ended (`pointerup`, `pointercancel`, `lostcapture`, `keyup`…), flag a key **RETRIGGER**ed while still held, note that a held key's **auto-repeat was ignored**, and report if a sample **ENDED while held**, the AudioContext changing state, or the page being hidden

---

## Development

Plain static files, no build step. Serve the folder over HTTP(S) — service workers don't run from `file://`:

```bash
python3 -m http.server 8000      # then open http://localhost:8000
```

| File | Role |
|------|------|
| `index.html` | the whole app (markup, styles, audio engine) |
| `sw.js` | service worker — offline caching and updates |
| `manifest.json` | install metadata |
| `icon-192.png`, `icon-512.png` | standard icons |
| `icon-maskable-192.png`, `icon-maskable-512.png` | Android adaptive icons (artwork kept inside the safe zone) |
| `apple-touch-icon.png` | iOS home-screen icon (full-bleed, iOS rounds it) |

**Releasing a change:** bump `VERSION` at the top of `sw.js` whenever `index.html`, `manifest.json` or any icon changes, then commit and push. Samples and fonts live in a separate cache that survives version bumps, so users don't re-download audio.

---

## Credits

- Original concept: [Gajraj Mohini / iharmonium](https://github.com/gajraj-m/iharmonium) — MIT
- Samples: [donyaquick](https://freesound.org/people/donyaquick/) / [cabled_mess](https://freesound.org/people/cabled_mess/) — CC0
- G-Harmonium: this repo — MIT

