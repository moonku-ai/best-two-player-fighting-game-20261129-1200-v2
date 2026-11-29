# best-two-player-fighting-game-20261129-1200-v2

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/moonku-ai/best-two-player-fighting-game-20261129-1200-v2/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/moonku-ai/best-two-player-fighting-game-20261129-1200-v2/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Arena Senja — Duel Empat Petarung.** Game fighting dua pemain di satu layar, dimainkan offline di browser desktop dari file statisnya sendiri. Empat petarung dengan moveset berbeda (KALA si api seimbang, RIN si air tercepat, GUNTUR si petir terkuat, BAYU si angin dengan lompat ganda), tiga arena senja (Atap, Pantai, Candi), mode 1 pemain lawan CPU (tiga tingkat kesulitan) atau 2 pemain lokal. Ada meter jurus, kombo, proyektil, jurus super, ronde best-of-3 dengan timer 60 detik, efek hit-stop, screen shake, partikel, angka damage, dan efek suara asli (earshot) plus musik pentatonik.

## Run it

```sh
node serve.ts
```

Lalu buka http://localhost:8080 di browser desktop.

## Kontrol

| | P1 | P2 |
|---|---|---|
| Gerak | A / D | ← / → |
| Lompat | W | ↑ |
| Tahan (block) | S | ↓ |
| Jab / Tendang / Sapu | F / G / H | , / . / / |
| Jurus proyektil (25 meter) | J | M |
| Jurus super (meter penuh) | K | N |
| Dash | Shift kiri | Shift kanan |

Esc / P jeda, U suara, Enter konfirmasi, mouse untuk tombol menu.

## Struktur

- `game/index.html` + `game/style.css` — halaman dan gaya
- `game/src/config.js` — semua angka tuning, 4 petarung, 3 arena
- `game/src/random.js` — RNG berseme (mulberry32)
- `game/src/input.js` — keyboard + mouse sebagai state
- `game/src/audio.js` — SFX earshot (base64) + musik synth Web Audio
- `game/src/fighter.js` — state machine petarung + fisika
- `game/src/combat.js` — proyektil, hit, partikel, angka damage
- `game/src/ai.js` — CPU lawan (3 tingkat kesulitan)
- `game/src/render.js` — arena, petarung, HUD, semua layar
- `game/src/world.js` — alur tanding: menu, pilih petarung, ronde, skor
- `game/src/shots.js` — adegan screenshot yang dipentaskan
- `game/src/main.js` — boot + loop fixed-step 60 Hz

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
