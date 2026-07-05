export async function GET() {
  return Response.json({
    app: "jeevana-web",
    status: "ok",
    timestamp: new Date().toISOString(),
  });
}
