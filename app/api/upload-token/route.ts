import {randomBytes} from "node:crypto";
import {refuse} from "@/lib/guard";
import {RendermateError, rendermate} from "@/lib/rendermate";

// The recorder asks for an upload token whenever it needs one. Each visitor gets a random folder of
// their own under `booth/`, so nobody can write over anyone else's clip, and only small files.
export async function POST(request: Request) {
  const refused = await refuse(request);
  if (refused) return refused;

  const cookie = request.headers.get("cookie")?.match(/booth=([a-z0-9]{16})/)?.[1];
  const visitor = cookie ?? randomBytes(8).toString("hex");
  let token;
  try {
    token = await rendermate("/v1/upload-tokens", {
      body: {prefix: `booth/${visitor}/`, max_size: 100 * 1024 ** 2, expires_in: 600},
    });
  } catch (error) {
    if (error instanceof RendermateError && error.code === "credits.empty") {
      return Response.json({error: "out_of_film"}, {status: 503});
    }
    throw error;
  }
  const response = Response.json(token);
  response.headers.set("set-cookie", `booth=${visitor}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600`);
  return response;
}
