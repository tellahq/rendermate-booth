import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {KIWI_PATH} from "./document";
import {filePath, rendermate} from "./rendermate";

type Put = {status: "recorded" | "upload_required"; upload?: {method: string; url: string; headers?: Record<string, string>}};

let uploaded: Promise<void> | undefined;

/** Puts the kiwi in the workspace once, for the documents to import. A file the workspace already
 * has (the same SHA-256) is recorded without uploading it again. */
export function ensureKiwi(): Promise<void> {
  uploaded ??= (async () => {
    const bytes = await readFile(path.join(process.cwd(), "public", "kiwi.png"));
    const body = {sha256: createHash("sha256").update(bytes).digest("hex"), size: bytes.length};
    const first = await rendermate<Put>(filePath(KIWI_PATH), {method: "PUT", body});
    if (first.status === "recorded" || !first.upload) return;
    const {method, url, headers} = first.upload;
    const response = await fetch(url, {method, headers, body: bytes});
    if (!response.ok) throw new Error(`Uploading the kiwi failed: ${response.status}`);
    await rendermate<Put>(filePath(KIWI_PATH), {method: "PUT", body});
  })().catch((error) => {
    uploaded = undefined;
    throw error;
  });
  return uploaded;
}
