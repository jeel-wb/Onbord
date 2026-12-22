# ONBOARDS — Optional Scroll-World Video Chain Pipeline

`public/js/scroll-world-engine.js` works immediately out-of-the-box using the 5 verified Indian/Gujarat educational photographs (`hero-campus.webp`, `stream-tuition.webp`, `stream-course.webp`, `stream-event.webp`, `stream-institution.webp`) with smooth scroll-scrubbed camera zoom, pan, and crossfades.

If you later choose to render full pre-rendered 3D fly-through MP4 clips locally using **Monid** (`seedance-2.0`) or **Higgsfield** (`seedance_2_0`), drop the encoded clips into `public/assets/world/` and add `clip: 'assets/world/<id>.mp4'` (and optionally `clipMobile: 'assets/world/<id>-m.mp4'`) to each scene entry in `public/js/home.js`.

## Recommended Encoding Settings (`ffmpeg`)
```bash
ffmpeg -i raw_scene.mp4 -an -vf "unsharp=5:5:0.8:5:5:0.0" \
  -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p \
  -g 8 -keyint_min 8 -sc_threshold 0 -movflags +faststart public/assets/world/tuition.mp4
```

## Shared Style Preamble (ONBOARDS Palette)
- Palette tokens: Warm Cream `#FDF0D5`, Deep Navy `#003049`, Muted Sky Blue `#669BBC`, Crimson Red `#C1121F`, Dark Maroon `#780000`.
- Camera grammar: Continuous forward walkthrough (Architecture A) — start each subsequent clip from the previous rendered clip's actual last frame (`ffmpeg -sseof -0.15 -i prev.mp4 -frames:v 1 last.png`) so every seam is pixel-locked without camera reversal.
