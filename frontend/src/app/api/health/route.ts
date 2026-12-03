export const dynamic = "force-dynamic";

/** Application liveness only; this does not claim database connectivity. */
export function GET() {
  return Response.json(
    { status: "ok", service: "gospel-library-ai" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
