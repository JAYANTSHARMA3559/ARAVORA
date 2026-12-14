import { evaluateRateLimit, generateConceptImage, submitStudioBrief } from './studio-service.js';

const MAX_BODY_BYTES = 8 * 1024 * 1024;

export async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');

  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', chunk => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request payload too large.'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(Object.assign(new Error('Invalid JSON request body.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

export function sendJson(res, status, payload, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  for (const [key, value] of Object.entries(extraHeaders)) {
    if (value !== undefined && value !== null) res.setHeader(key, value);
  }
  res.end(JSON.stringify(payload));
}

export function getClientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) return forwarded.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

export async function handleGenerateConcept(req, res, env = process.env) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed.' }, { Allow: 'POST' });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (error) {
    return sendJson(res, error.status || 400, { ok: false, error: error.message });
  }

  // Only consume rate-limit quota if Cloudflare credentials are actually configured.
  const hasCloudflare = Boolean(env.CLOUDFLARE_ACCOUNT_ID?.trim() && env.CLOUDFLARE_API_TOKEN?.trim());
  if (!hasCloudflare) {
    const result = await generateConceptImage(body, { env });
    return sendJson(res, result.status, result);
  }

  const rate = evaluateRateLimit({ headers: req.headers, ip: getClientIp(req), env });
  const headers = rate.setCookie ? { 'Set-Cookie': rate.setCookie } : {};
  if (!rate.allowed) {
    return sendJson(
      res,
      429,
      {
        ok: false,
        rateLimited: true,
        remaining: 0,
        limit: rate.limit,
        error: 'You have reached the preview limit for now. Send your brief directly to our studio and we will refine it with you.',
      },
      headers
    );
  }

  const result = await generateConceptImage(body, { env });
  return sendJson(
    res,
    result.status,
    { ...result, remaining: rate.remaining, limit: rate.limit },
    headers
  );
}

export async function handleSubmitDesign(req, res, env = process.env) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { ok: false, error: 'Method not allowed.' }, { Allow: 'POST' });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (error) {
    return sendJson(res, error.status || 400, { ok: false, error: error.message });
  }

  const result = await submitStudioBrief(body, { env });
  return sendJson(res, result.status, result);
}
