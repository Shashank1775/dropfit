// Server-only file storage: Vercel Blob when a store is connected, else .data/ on disk.
import { put, get, head, BlobNotFoundError } from "@vercel/blob";
import { mkdir, readFile, writeFile, stat } from "node:fs/promises";
import path from "node:path";

// shortcut: without a Blob store, files live in .data/ and are served by /api/files (one machine only); connect a public store on Vercel.
// A connected store gives BLOB_STORE_ID (OIDC, the SDK's default on Vercel) and/or BLOB_READ_WRITE_TOKEN; the SDK picks the credential.
const BLOB = !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const ROOT = path.join(process.cwd(), ".data");

function local(key: string) {
  const file = path.join(ROOT, key);
  if (!file.startsWith(ROOT + path.sep)) throw new Error(`Bad storage key: ${key}`);
  return file;
}

const missing = (e: NodeJS.ErrnoException) => {
  if (e.code === "ENOENT") return null;
  throw e;
};

/** Store bytes under `key`, overwriting. Returns a URL the browser can load. */
export async function saveFile(key: string, body: Buffer | string, contentType: string): Promise<string> {
  if (BLOB) return (await put(key, body, { access: "public", allowOverwrite: true, contentType })).url;
  await mkdir(path.dirname(local(key)), { recursive: true });
  await writeFile(local(key), body);
  return `/api/files/${key}`;
}

/** Latest bytes under `key` (bypasses the CDN cache), or null. */
export async function loadFile(key: string): Promise<Buffer | null> {
  if (!BLOB) return readFile(local(key)).catch(missing);
  const res = await get(key, { access: "public", useCache: false });
  return res?.statusCode === 200 ? Buffer.from(await new Response(res.stream).arrayBuffer()) : null;
}

/** URL of `key` if it exists, else null. Used for the content-addressed render cache. */
export async function fileUrl(key: string): Promise<string | null> {
  if (!BLOB) return stat(local(key)).then(() => `/api/files/${key}`, missing);
  return head(key).then(
    (b) => b.url,
    (e) => {
      if (e instanceof BlobNotFoundError) return null;
      throw e;
    },
  );
}

export const loadJson = async <T>(key: string) => {
  const bytes = await loadFile(key);
  return bytes && (JSON.parse(bytes.toString()) as T);
};

export const saveJson = (key: string, value: unknown) => saveFile(key, JSON.stringify(value), "application/json");

/** Bytes of a seed image under public/ (garment or shopper photo). Traced into the server bundle by next.config.ts. */
export const readAsset = (publicPath: string) => readFile(path.join(process.cwd(), "public", publicPath));
