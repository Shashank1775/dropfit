// Drop manifest for the console's live progress poll.
import { getDrop } from "@/lib/drops";

export async function GET(_req: Request, ctx: RouteContext<"/api/drops/[id]">) {
  const drop = await getDrop((await ctx.params).id);
  if (!drop) return Response.json({ message: "Drop not found." }, { status: 404 });
  return Response.json(drop, { headers: { "Cache-Control": "no-store" } });
}
