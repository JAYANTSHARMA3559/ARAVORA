import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMarblePrompt,
  evaluateRateLimit,
  generateConceptImage,
  parseDataUrlImage,
  resetRateLimitStore,
  submitStudioBrief,
} from '../lib/studio-service.js';

const SAMPLE_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

test('buildMarblePrompt resolves stone/finish labels and includes CNC-safe prompt cues', () => {
  const built = buildMarblePrompt({
    category: 'Basin',
    description: 'Fluted oval vessel sink',
    stone: 'udaipur-green',
    finish: 'fluted',
    size: 'statement',
    dimensions: '60 x 40 x 15 cm',
    placement: 'wet',
    tweak: 'thinner upper lip',
    hasReference: true,
  });
  assert.equal(built.stoneLabel, 'Udaipur Green');
  assert.equal(built.finishLabel, 'Fluted / carved');
  assert.match(built.prompt, /reference image/i);
  assert.match(built.prompt, /Udaipur emerald-green/);
  assert.match(built.prompt, /60 x 40 x 15 cm/);
  assert.match(built.prompt, /thinner upper lip/);
  assert.match(built.prompt, /CNC-carveable/);
});

test('parseDataUrlImage validates MIME types and rejects invalid payloads', () => {
  const parsed = parseDataUrlImage(SAMPLE_PNG_DATA_URL);
  assert.equal(parsed.mime, 'image/png');
  assert.equal(parsed.ext, 'png');
  assert.ok(parsed.buffer.length > 0);
  assert.throws(() => parseDataUrlImage('data:text/plain;base64,SGVsbG8='), /Invalid|Unsupported/);
});

test('generateConceptImage returns 503 when Cloudflare credentials are missing', async () => {
  const res = await generateConceptImage({ description: 'Carved temple arch' }, { env: {} });
  assert.equal(res.ok, false);
  assert.equal(res.configured, false);
  assert.equal(res.status, 503);
});

test('generateConceptImage calls flux-1-schnell with JSON for text-only requests', async () => {
  let calledUrl = '';
  let calledInit = null;
  const mockFetch = async (url, init) => {
    calledUrl = url;
    calledInit = init;
    return {
      ok: true,
      status: 200,
      json: async () => ({ success: true, result: { image: 'ZmFrZWltYWdl' } }),
    };
  };

  const res = await generateConceptImage(
    { category: 'Basin', description: 'Minimal stone basin', stone: 'makrana-white' },
    {
      env: { CLOUDFLARE_ACCOUNT_ID: 'acc-123', CLOUDFLARE_API_TOKEN: 'tok-xyz' },
      fetchImpl: mockFetch,
    }
  );

  assert.equal(res.ok, true);
  assert.match(calledUrl, /acc-123\/ai\/run\/@cf\/black-forest-labs\/flux-1-schnell$/);
  assert.equal(calledInit.headers.Authorization, 'Bearer tok-xyz');
  assert.equal(calledInit.headers['Content-Type'], 'application/json');
  assert.equal(res.imageDataUrl, 'data:image/png;base64,ZmFrZWltYWdl');
});

test('generateConceptImage calls flux-2-klein-4b with multipart FormData when referenceImage is provided', async () => {
  let calledUrl = '';
  let calledInit = null;
  const mockFetch = async (url, init) => {
    calledUrl = url;
    calledInit = init;
    return {
      ok: true,
      status: 200,
      json: async () => ({ success: true, result: { image: 'cmVmX2ltYWdl' } }),
    };
  };

  const res = await generateConceptImage(
    {
      category: 'Temple / Mandir',
      description: 'Carved arch mandir',
      stone: 'banswara-ivory',
      referenceImage: SAMPLE_PNG_DATA_URL,
    },
    {
      env: { CLOUDFLARE_ACCOUNT_ID: 'acc-123', CLOUDFLARE_API_TOKEN: 'tok-xyz' },
      fetchImpl: mockFetch,
    }
  );

  assert.equal(res.ok, true);
  assert.match(calledUrl, /@cf\/black-forest-labs\/flux-2-klein-4b$/);
  assert.ok(calledInit.body instanceof FormData);
  assert.ok(calledInit.body.get('input_image_0'));
  assert.equal(res.imageDataUrl, 'data:image/png;base64,cmVmX2ltYWdl');
});

test('evaluateRateLimit enforces max requests per window via IP and signed cookie', () => {
  resetRateLimitStore();
  const env = { STUDIO_RATE_LIMIT_MAX: '2', RATE_LIMIT_SECRET: 'test-secret' };

  const first = evaluateRateLimit({ ip: '1.2.3.4', env, now: 1_000_000 });
  assert.equal(first.allowed, true);
  assert.equal(first.remaining, 1);

  const cookiePair = first.setCookie.split(';')[0];
  const second = evaluateRateLimit({ headers: { cookie: cookiePair }, ip: '1.2.3.4', env, now: 1_001_000 });
  assert.equal(second.allowed, true);
  assert.equal(second.remaining, 0);

  const cookiePair2 = second.setCookie.split(';')[0];
  const third = evaluateRateLimit({ headers: { cookie: cookiePair2 }, ip: '9.9.9.9', env, now: 1_002_000 });
  assert.equal(third.allowed, false);
  assert.equal(third.remaining, 0);
});

test('submitStudioBrief sends Resend email with concept and reference attachments', async () => {
  let sentBody = null;
  const mockFetch = async (_url, init) => {
    sentBody = JSON.parse(init.body);
    return { ok: true, status: 200, json: async () => ({ id: 'email_123' }) };
  };

  const res = await submitStudioBrief(
    {
      type: 'studio',
      name: 'Aarav Mehta',
      email: 'aarav@example.com',
      whatsapp: '+91 9876543210',
      country: 'India',
      category: 'Basin',
      stone: 'makrana-white',
      finish: 'fluted',
      size: 'standard',
      dimensions: '55 x 40 x 14 cm',
      description: 'Fluted marble basin for powder room',
      conceptImage: SAMPLE_PNG_DATA_URL,
      referenceImage: SAMPLE_PNG_DATA_URL,
    },
    {
      env: {
        RESEND_API_KEY: 're_test_123',
        STUDIO_EMAIL_TO: 'studio@casashilp.com',
        STUDIO_EMAIL_FROM: 'Casa Shilp <noreply@casashilp.com>',
      },
      fetchImpl: mockFetch,
    }
  );

  assert.equal(res.ok, true);
  assert.equal(res.id, 'email_123');
  assert.deepEqual(sentBody.to, ['studio@casashilp.com']);
  assert.equal(sentBody.reply_to, 'aarav@example.com');
  assert.equal(sentBody.attachments.length, 2);
  assert.equal(sentBody.attachments[0].filename, 'casa-shilp-concept.png');
  assert.equal(sentBody.attachments[1].filename, 'customer-reference.png');
});
