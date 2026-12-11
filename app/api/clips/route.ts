import {boothDocument, CAPTION_MAX, LOOKS, type Look} from "@/lib/document";
import {ensureKiwi} from "@/lib/kiwi";
import {type Export, filePath, RendermateError, rendermate} from "@/lib/rendermate";

// Turns a recording into a clip: writes the document next to the recording and starts its MP4
// export. The page follows the export at /api/clips/<id>; /api/cleanup deletes both an hour later.
export async function POST(request: Request) {
  const visitor = request.headers.get("cookie")?.match(/booth=([a-z0-9]{16})/)?.[1];
  const {camera, look, caption} = (await request.json()) as {camera?: string; look?: string; caption?: string};
  const folder = camera?.match(/^booth\/([a-z0-9]{16})\/(rec_[a-z0-9]+)\/camera\.(mp4|webm)$/);
  if (!visitor || !folder || folder[1] !== visitor || !look || !(look in LOOKS)) {
    return Response.json({error: "That isn't your recording."}, {status: 400});
  }
  const text = (caption ?? "").trim().slice(0, CAPTION_MAX) || "Greetings from Kiwi Booth";

  try {
    await ensureKiwi();
    const path = `booth/${visitor}/${folder[2]}/clip.rmate`;
    await rendermate(filePath(path), {
      method: "PUT",
      body: {content: boothDocument({camera: camera!, look: look as Look, caption: text}), description: "Made in Kiwi Booth."},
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
