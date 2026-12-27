import {boothDocument} from "@/lib/document";
import {EFFECTS, type Effect} from "@/lib/effects";
import {refuse} from "@/lib/guard";
import {type Export, filePath, RendermateError, rendermate} from "@/lib/rendermate";

// Turns a recording into a clip: writes the document (the camera through the chosen effect) next to
// the recording and starts its MP4 export. The page follows the export at /api/clips/<id>;
// /api/cleanup deletes both an hour later.
export async function POST(request: Request) {
  const refused = await refuse(request);
  if (refused) return refused;

  const visitor = request.headers.get("cookie")?.match(/booth=([a-z0-9]{16})/)?.[1];
  const {camera, effect} = (await request.json()) as {camera?: string; effect?: string};
  const folder = camera?.match(/^booth\/([a-z0-9]{16})\/(rec_[a-z0-9]+)\/camera\.(mp4|webm)$/);
  if (!visitor || !folder || folder[1] !== visitor || !effect || !(effect in EFFECTS)) {
    return Response.json({error: "That isn't your recording."}, {status: 400});
  }

  try {
    const path = `booth/${visitor}/${folder[2]}/clip.rmate`;
    await rendermate(filePath(path), {
      method: "PUT",
      body: {content: boothDocument({camera: camera!, effect: effect as Effect}), description: "Made in Kiwi Booth."},
    });
    const started = await rendermate<Export>("/v1/exports", {body: {path, format: "mp4"}});
    return Response.json({id: started.id});
  } catch (error) {
    if (error instanceof RendermateError && error.code === "credits.empty") {
      return Response.json({error: "out_of_film"}, {status: 503});
    }
    throw error;
  }
}
