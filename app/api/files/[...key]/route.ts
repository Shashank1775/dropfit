// Serves .data/ renders when no Blob store is connected (see lib/storage.ts). Manifests stay server-side.
import { loadFile } from "@/lib/storage";

export async function GET(_req: Request, ctx: RouteContext<"/api/files/[...key]">) {
  const name = (await ctx.params).key.join("/");
  const body = name.startsWith("renders/") && (await loadFile(name).catch(() => null)); // bad keys throw in storage; answer 404 either way
  if (!body) return new Response("Not found", { status: 404 });
  // Renders are content-addressed, so they cache for good.
  return new Response(new Uint8Array(body), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" } });
}
