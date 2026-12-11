# Kiwi Booth

Photo Booth for video: pick an effect from the grid of live previews, record five seconds, and
get the clip back as an MP4. A small example app built on [Rendermate](https://rendermate.com): the browser records with
[`@rendermate/recorder`](https://rendermate.com/docs/recorder), and the server makes the video
with the [Rendermate API](https://rendermate.com/docs/api/overview).

## How it works

1. The page asks `/api/upload-token` for an upload token. The server makes one with your API key,
   limited to a folder of the visitor's own, so the key never reaches the browser.
2. The recorder records the camera and microphone for five seconds and uploads them as a file in
   your workspace.
3. `/api/clips` writes a [Rendermate document](https://rendermate.com/docs/documents) next to the
   recording (`lib/document.ts`): the camera with the effect's shader run over it, and starts an
   MP4 export.
4. The page follows the export at `/api/clips/<id>` and plays the clip when it's ready.
5. Every hour, `/api/cleanup` deletes recordings and documents older than an hour.

## Run it

You need a Rendermate API key: sign in at [rendermate.com](https://rendermate.com/dashboard) and
create one under **api keys**.

```bash
cp .env.example .env.local   # then fill in RENDERMATE_API_KEY
bun install
bun run dev
```

Open http://localhost:3000 in Chrome, Edge, Safari or Firefox, and allow the camera.

## Make it your own

- Add an effect: write its shader in `lib/effects.ts`. Each effect is written once and runs both
  as SkSL in the clip ([shaders](https://rendermate.com/docs/documents#shaders)) and as WebGL in
  the live preview, so the preview shows what Rendermate renders.
- Change the length: `SECONDS` in `lib/effects.ts`.
- Deploy it on Vercel with `RENDERMATE_API_KEY` and `CRON_SECRET` set. `vercel.json` schedules the
  hourly cleanup.

MIT licensed.
