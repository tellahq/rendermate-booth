# Kiwi Booth

Record five seconds of yourself, pick a look, and get a styled square MP4 back. A small example
app built on [Rendermate](https://rendermate.com): the browser records with
[`@rendermate/recorder`](https://rendermate.com/docs/recorder), and the server makes the video
with the [Rendermate API](https://rendermate.com/docs/api/overview).

## How it works

1. The page asks `/api/upload-token` for an upload token. The server makes one with your API key,
   limited to a folder of the visitor's own, so the key never reaches the browser.
2. The recorder records the camera and microphone for five seconds and uploads them as a file in
   your workspace.
3. `/api/clips` writes a [Rendermate document](https://rendermate.com/docs/documents) next to the
   recording (`lib/document.ts`: the look, the caption and the kiwi) and starts an MP4 export.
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

- Add a look: write its nodes in `lib/document.ts` and name it in `LOOKS`. The
  [document reference](https://rendermate.com/docs/documents) lists everything a document can draw.
- Change the length: `SECONDS` in `lib/document.ts`.
- Deploy it on Vercel with `RENDERMATE_API_KEY` and `CRON_SECRET` set. `vercel.json` schedules the
  hourly cleanup.

MIT licensed.
