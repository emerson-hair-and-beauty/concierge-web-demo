export async function GET() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://concierge-jzf8.onrender.com';

  try {
    await fetch(`${apiUrl}/health`, {
      method: 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    return Response.json({ ok: true });
  } catch {
    // Always return 200 so a waking backend never triggers client errors.
    return Response.json({ ok: false });
  }
}
