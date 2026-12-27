import {type Export, rendermate} from "@/lib/rendermate";

// The export's progress, for the visitor whose clip it is. Their recording and its document stay
// for an hour, so the download keeps working; then /api/cleanup deletes them.
export async function GET(request: Request, {params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  const visitor = request.headers.get("cookie")?.match(/booth=([a-z0-9]{16})/)?.[1];
  if (!visitor || !/^exp_[A-Z0-9]+$/.test(id)) return Response.json({error: "Not found"}, {status: 404});

  const clip = await rendermate<Export>(`/v1/exports/${id}`);
  const file = await rendermate<{path: string}>(`/v1/files/${clip.file_id}`).catch(() => undefined);
  if (!file?.path.startsWith(`booth/${visitor}/`)) return Response.json({error: "Not found"}, {status: 404});

  return Response.json({
    status: clip.status,
    url: clip.download_url,
    outOfFilm: clip.error?.includes("balance is empty") ?? false,
  });
}
