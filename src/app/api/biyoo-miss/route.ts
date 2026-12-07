// Anonymous server-console logger for missed / low-confidence Ask Biyoo queries.
// Strictly records zero IP addresses, zero User-Agent headers, and zero persistent storage.

const MAX_BODY_BYTES = 2048;
const MAX_QUESTION_CHARS = 300;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;

let windowStart = Date.now();
let windowCount = 0;

function takeRateSlot(): boolean {
  const now = Date.now();
  if (now - windowStart >= RATE_WINDOW_MS) {
    windowStart = now;
    windowCount = 0;
  }
  if (windowCount >= RATE_MAX_REQUESTS) {
    return false;
  }
  windowCount += 1;
  return true;
}

export async function POST(req: Request) {
  try {
    const contentLength = req.headers.get('content-length');
    if (contentLength && parseInt(contentLength, 10) > MAX_BODY_BYTES) {
      return Response.json({ error: 'Payload too large' }, { status: 413 });
    }

    if (!takeRateSlot()) {
      return Response.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    const rawBody = await req.text();
    if (rawBody.length > MAX_BODY_BYTES) {
      return Response.json({ error: 'Payload too large' }, { status: 413 });
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return Response.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const rawQuestion = parsed?.question;
    if (typeof rawQuestion !== 'string') {
      return Response.json({ error: 'Missing question string' }, { status: 400 });
    }

    const cleanQuestion = rawQuestion
      .replace(/[\r\n\t]+/g, ' ')
      .trim()
      .slice(0, MAX_QUESTION_CHARS);

    if (!cleanQuestion) {
      return Response.json({ error: 'Empty question' }, { status: 400 });
    }

    const reason =
      typeof parsed?.reason === 'string'
        ? parsed.reason.replace(/[^a-z_-]/gi, '').slice(0, 24)
        : 'unknown';
    const score =
      typeof parsed?.score === 'number' && Number.isFinite(parsed.score)
        ? Number(parsed.score.toFixed(3))
        : 0;

    // Server console log ONLY — intentionally omits IP, headers, User-Agent, and any storage.
    console.info(
      '[biyoo-miss]',
      JSON.stringify({
        question: cleanQuestion,
        reason,
        score,
      })
    );

    return Response.json({ logged: true }, { status: 200 });
  } catch {
    return Response.json({ error: 'Unable to process miss log' }, { status: 500 });
  }
}
