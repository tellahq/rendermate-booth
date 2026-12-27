import {checkRateLimit} from "@vercel/firewall";
import {checkBotId} from "botid/server";

// Anyone can call the booth's routes, and each call spends its credits. This refuses scripts (Vercel
// BotID), and everyone once the whole booth is busier than the `booth` rate limit in the project's
// Vercel Firewall allows: a limit per address alone misses someone who changes address every request.
export async function refuse(request: Request) {
  if ((await checkBotId()).isBot) {
    return Response.json({error: "The booth couldn't tell you're a person. Reload the page and try again."}, {status: 403});
  }
  // Preview deployments sit behind Vercel's sign-in, which the rate limit's own request can't pass.
  if (process.env.VERCEL_ENV !== "production") return;
  const {rateLimited} = await checkRateLimit("booth", {request, rateLimitKey: new URL(request.url).pathname});
  if (rateLimited) return Response.json({error: "The booth is busy. Try again in a few minutes."}, {status: 429});
}
