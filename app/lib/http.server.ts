const MAX_BODY = 16_384;

export class BodyError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** Reads a JSON or form-encoded body into a plain object, capped at 16 KB. */
export async function readBody(request: Request): Promise<Record<string, unknown>> {
  const type = request.headers.get('Content-Type') ?? '';
  const text = await request.text();
  if (text.length > MAX_BODY) throw new BodyError('Request body too large', 413);
  if (type.includes('application/json')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new BodyError('Body is not valid JSON', 400);
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new BodyError('Body must be a JSON object', 400);
    }
    return parsed as Record<string, unknown>;
  }
  return Object.fromEntries(new URLSearchParams(text));
}

export const noStore = { 'Cache-Control': 'no-store' };

export function json(body: unknown, status = 200, headers: HeadersInit = {}) {
  return Response.json(body, { status, headers: { ...noStore, ...headers } });
}

export function methodNotAllowed(allow: string) {
  return json({ status: 'error', message: 'Method not allowed' }, 405, { Allow: allow });
}

export function bodyError(error: unknown) {
  if (error instanceof BodyError)
    return json({ status: 'error', message: error.message }, error.status);
  throw error;
}
