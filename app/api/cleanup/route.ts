import {KIWI_PATH} from "@/lib/document";
import {filePath, rendermate} from "@/lib/rendermate";

// Every hour (vercel.json), deletes what a visitor left behind, such as a recording they never
// turned into a clip. Vercel sends CRON_SECRET as a bearer token.
export async function GET(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({error: "Unauthorized"}, {status: 401});
  }
  const hourAgo = Date.now() - 60 * 60 * 1000;
  let deleted = 0;
  let after: string | undefined;
  do {
    const page = await rendermate<{files: {path: string; created_at: string}[]; next?: string | null}>(
      `/v1/files?prefix=booth%2F&delimiter=&limit=100${after ? `&after=${encodeURIComponent(after)}` : ""}`,
    );
    for (const file of page.files) {
      if (file.path === KIWI_PATH || Date.parse(file.created_at) > hourAgo) continue;
      await rendermate(filePath(file.path), {method: "DELETE"}).catch(() => {});
      deleted++;
    }
    after = page.next ?? undefined;
  } while (after);
  return Response.json({deleted});
}
