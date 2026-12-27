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

## Before you make it public

Anyone who finds your booth can upload to your workspace and render on your credits, so
`lib/guard.ts` checks each request first. On Vercel:

- [BotID](https://vercel.com/docs/botid) refuses scripts. The basic check is on and free. Deep
  Analysis, a paid option under **Firewall → Rules**, also catches automated browsers.
- Add a [rate limit](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting-sdk) with the
  `@vercel/firewall` ID `booth`, such as 30 requests in 10 minutes, counted by the header
  `x-vercel-rate-limit-key` (not every Vercel plan counts by header). It covers the whole booth, once
  for upload tokens and once for clips. Vercel counts in each region, so `vercel.json` runs the booth
  in one. **Without this rule there is no limit.**
- Add a second rate limit by IP address for `POST` requests to `/api/upload-token` and `/api/clips`,
  so one visitor can't use up the booth's.

Hosting it elsewhere? Replace both checks in `lib/guard.ts` with your host's.

MIT licensed.
