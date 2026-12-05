# PetPulse demo film

A 78-second walkthrough of PetPulse for the SCE 2026 final-project presentation, made with Remotion (cinetic skill).

- **Idea:** one record, two sides. What the owner logs at home is what the vet sees, and the vet's prescription lands back home.
- **Device:** Biscuit's medallion (the app's pet avatar). It starts as the "?" of an unnamed pet, gets its "B" while the name is typed, is the door between the owner's and the vet's portals, and turns into the PetPulse pulse badge at the end.
- **Grid:** 100 BPM at 60 fps (beat 36 f, bar 144 f), 33 bars + 1 s tail. All timing is in `src/timeline.ts`.
- **Material:** every UI pixel is the real app. `capture/flow.mjs` drives the built frontend with Playwright against a throwaway SQLite DB and saves 33 screenshots at 3x density, plus element boxes (`src/app/manifest.json`). The film directs those screens: camera, cursor, and before/after regions swapped on the beat.

## Files

| Path | What it is |
|---|---|
| `out/film.mp4` | the master (1920x1080, 60 fps, H.264 + AAC) |
| `out/captions.srt` | captions, from the same `COPY` the film burns in |
| `BRIEF.md`, `TREATMENT.md` | the brief (with the brand exceptions) and the beat sheet |
| `src/timeline.ts` | acts, cues, copy: the one source of timing |
| `src/acts/*.tsx` | one act per chapter (Open, Pets, Care, Share, Vet, Home, Lockup) |
| `src/app/` | the stage: plates and boxes, anchor camera, regions, cursor, captions |
| `capture/` | the Playwright capture (`lib.mjs`, `flow.mjs`) |

## Re-capture the screens

From the repo root, with the frontend built (`npm --prefix frontend run build`):

```bash
export DATABASE_URL="sqlite:///$(pwd)/demo-film/capture/demo.sqlite3" DJANGO_DEBUG=True
.venv/Scripts/python.exe backend/manage.py migrate --noinput
.venv/Scripts/python.exe backend/manage.py runserver 127.0.0.1:8010 --noreload   # in another shell
.venv/Scripts/python.exe backend/manage.py flush --noinput
cd demo-film && node capture/flow.mjs 3 capture/plates
cp capture/plates/*.png public/plates/ && cp capture/plates/manifest.json src/app/manifest.json
```

Your own `backend/db.sqlite3` is never touched: `DATABASE_URL` points the server at `capture/demo.sqlite3`.

## Render

```bash
npm run check                 # tsc, lint, grid check
npx tsx scripts/export-cues.ts && python3 scripts/audio/score.py --cues out/cues.json --score audio/score.json --out public/audio/soundtrack.wav --stems out/stems --json out/qa/score.json
bash scripts/render.sh Film out/preview.mp4 --preview --audio public/audio/soundtrack.wav
bash scripts/render.sh Film out/film.mp4 --audio public/audio/soundtrack.wav   # sharp master
npx tsx scripts/srt.ts
```

The scripts need ffmpeg and a Python with numpy, scipy, soundfile, opencv, pyloudnorm, fontTools and uharfbuzz on `python3`.

## Known limits

- The sound effects are cinetic's synth fallback: earshot (the skill's sound kit) was not installed.
- The real UI includes a purple 3D collar tag and a blue "Send reply" button on the vet side. They are product truth; the camera keeps away from the tag.
