import {initBotId} from "botid/client/core";

// The routes that spend the booth's credits: Vercel BotID adds its proof to these requests, and
// lib/guard.ts checks it.
initBotId({
  protect: [
    {path: "/api/upload-token", method: "POST"},
    {path: "/api/clips", method: "POST"},
  ],
});
