import crypto from 'node:crypto';

export const STONE_OPTIONS = {
  'makrana-white': {
    label: 'Makrana White',
    prompt: 'luminous Makrana white Indian marble with delicate soft grey veining',
  },
  'banswara-ivory': {
    label: 'Banswara Ivory',
    prompt: 'warm Banswara ivory-cream marble with subtle golden-taupe natural veins',
  },
  'udaipur-green': {
    label: 'Udaipur Green',
    prompt: 'rich Udaipur emerald-green Indian marble with organic pale mineral veining',
  },
  'rainforest-brown': {
    label: 'Rainforest Brown',
    prompt: 'earthy Rainforest brown marble with natural dark branching veins',
  },
  'deep-charcoal': {
    label: 'Deep Charcoal',
    prompt: 'deep charcoal-black Indian stone with fine understated mineral grain',
  },
  'studio-choice': {
    label: 'Let Casa Shilp suggest',
    prompt: 'refined warm natural Indian marble chosen for architectural balance',
  },
};

export const FINISH_OPTIONS = {
  'honed-matte': {
    label: 'Honed matte',
    prompt: 'silky non-reflective honed matte stone finish',
  },
  fluted: {
    label: 'Fluted / carved',
    prompt: 'precision CNC-fluted and softly hand-finished ribbed stone surface',
  },
  'soft-polish': {
    label: 'Soft polish',
    prompt: 'subtle satin-polished marble surface catching gentle light',
  },
  natural: {
    label: 'Natural / chiseled',
    prompt: 'tactile hand-chiseled natural stone texture with crisp architectural edges',
  },
};

export const SIZE_PRESETS = {
  compact: 'compact intimate proportions',
  standard: 'balanced standard architectural proportions',
  statement: 'generous statement monolith proportions',
};

const ALLOWED_IMAGE_MIMES = new Map([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/webp', 'webp'],
]);

const MAX_IMAGE_BYTES = 3.5 * 1024 * 1024;
const RATE_COOKIE_NAME = 'casa-shilp_studio_rl';
const ipRateStore = new Map();

function normalizeKey(value, lookup, fallbackKey) {
  if (typeof value !== 'string') return fallbackKey;
  const trimmed = value.trim().toLowerCase();
  if (lookup[trimmed]) return trimmed;
  const byLabel = Object.entries(lookup).find(([, item]) => item.label.toLowerCase() === trimmed);
  return byLabel ? byLabel[0] : fallbackKey;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildMarblePrompt({
  category = 'Basin',
  description = '',
  stone = 'makrana-white',
  finish = 'honed-matte',
  size = 'standard',
  dimensions = '',
  placement = 'indoor',
  tweak = '',
  hasReference = false,
} = {}) {
  const cleanCategory = String(category || 'bespoke marble piece').trim().slice(0, 60);
  const cleanDesc = String(description || '').trim().slice(0, 400);
  const cleanDimensions = String(dimensions || '').trim().slice(0, 80);
  const cleanTweak = String(tweak || '').trim().slice(0, 200);
  const stoneKey = normalizeKey(stone, STONE_OPTIONS, 'makrana-white');
  const finishKey = normalizeKey(finish, FINISH_OPTIONS, 'honed-matte');
  const sizePrompt = SIZE_PRESETS[String(size || 'standard').toLowerCase()] || SIZE_PRESETS.standard;

  const parts = [
    hasReference
      ? `Reimagine the form and composition from the reference image as a bespoke handcrafted Indian marble ${cleanCategory} made in Rajasthan`
      : `Editorial architectural product photograph of a bespoke handcrafted Indian marble ${cleanCategory} made in Rajasthan`,
    STONE_OPTIONS[stoneKey].prompt,
    FINISH_OPTIONS[finishKey].prompt,
    sizePrompt,
  ];

  if (cleanDesc) parts.push(`design brief: ${cleanDesc}`);
  if (cleanTweak) parts.push(`refinement: ${cleanTweak}`);
  if (cleanDimensions) parts.push(`approximate scale ${cleanDimensions}`);
  if (placement === 'wet') parts.push('styled in a calm sunlit stone bathroom setting');
  else if (placement === 'outdoor') parts.push('styled in a quiet sunlit courtyard setting');
  else parts.push('styled in a serene minimalist limestone interior');

  parts.push(
    'solid CNC-carveable stone thickness and realistic joinery, warm natural daylight, quiet luxury photography, crisp stone grain, no text, no watermark, no logos'
  );

  return {
    prompt: parts.join(', '),
    stoneLabel: STONE_OPTIONS[stoneKey].label,
    finishLabel: FINISH_OPTIONS[finishKey].label,
  };
}

export function parseDataUrlImage(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    throw new Error('Invalid image format. Please upload a PNG, JPG, or WebP image.');
  }
  const mime = match[1].toLowerCase();
  const ext = ALLOWED_IMAGE_MIMES.get(mime);
  if (!ext) {
    throw new Error('Unsupported image type. Please use PNG, JPG, or WebP.');
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    throw new Error('Image is too large. Please keep reference images under 3.5 MB.');
  }
  return { mime, ext, buffer, base64: match[2] };
}

function getHmacSecret(env) {
  return env.RATE_LIMIT_SECRET || env.CLOUDFLARE_API_TOKEN || 'casa-shilp-local-dev-secret';
}

function signRatePayload(payload, secret) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyRateCookie(token, secret, now) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.count !== 'number' || typeof parsed.resetAt !== 'number') return null;
    if (now >= parsed.resetAt) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(headerValue) {
  const out = {};
  if (!headerValue || typeof headerValue !== 'string') return out;
  for (const part of headerValue.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}

export function evaluateRateLimit({ headers = {}, ip = 'unknown', env = process.env, now = Date.now() } = {}) {
  const maxRequests = Math.max(1, Number(env.STUDIO_RATE_LIMIT_MAX || 4));
  const windowMs = Math.max(60_000, Number(env.STUDIO_RATE_LIMIT_WINDOW_MS || 3600_000));
  const secret = getHmacSecret(env);

  const cookies = parseCookies(headers.cookie || headers.Cookie || '');
  const cookieState = verifyRateCookie(cookies[RATE_COOKIE_NAME], secret, now);
  const ipKey = String(ip || 'unknown').split(',')[0].trim();
  const ipEntry = ipRateStore.get(ipKey);
  const activeIpState = ipEntry && now < ipEntry.resetAt ? ipEntry : null;

  const currentCount = Math.max(cookieState?.count || 0, activeIpState?.count || 0);
  const resetAt = Math.max(cookieState?.resetAt || 0, activeIpState?.resetAt || 0) || now + windowMs;

  if (currentCount >= maxRequests) {
    return {
      allowed: false,
      limit: maxRequests,
      remaining: 0,
      resetAt,
      setCookie: null,
    };
  }

  const nextState = { count: currentCount + 1, resetAt };
  ipRateStore.set(ipKey, nextState);
  if (ipRateStore.size > 1000) {
    for (const [k, v] of ipRateStore.entries()) {
      if (now >= v.resetAt) ipRateStore.delete(k);
    }
  }

  const maxAge = Math.max(1, Math.ceil((resetAt - now) / 1000));
  const cookieVal = encodeURIComponent(signRatePayload(nextState, secret));
  const setCookie = `${RATE_COOKIE_NAME}=${cookieVal}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax`;

  return {
    allowed: true,
    limit: maxRequests,
    remaining: Math.max(0, maxRequests - nextState.count),
    resetAt,
    setCookie,
  };
}

export function resetRateLimitStore() {
  ipRateStore.clear();
}

export async function generateConceptImage(input, { env = process.env, fetchImpl = fetch } = {}) {
  const description = String(input?.description || '').trim();
  if (!description) {
    return { ok: false, status: 400, error: 'Please describe the piece you want to create.' };
  }

  const accountId = env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const apiToken = env.CLOUDFLARE_API_TOKEN?.trim();
  if (!accountId || !apiToken) {
    return {
      ok: false,
      configured: false,
      status: 503,
      error: 'Live AI rendering is not configured yet (missing Cloudflare Workers AI credentials).',
    };
  }

  let parsedRef = null;
  if (input?.referenceImage) {
    try {
      parsedRef = parseDataUrlImage(input.referenceImage);
    } catch (error) {
      return { ok: false, status: 400, error: error.message };
    }
  }

  const built = buildMarblePrompt({ ...input, hasReference: Boolean(parsedRef) });
  const textModel = env.CLOUDFLARE_TEXT2IMG_MODEL || '@cf/black-forest-labs/flux-1-schnell';
  const img2ImgModel = env.CLOUDFLARE_IMG2IMG_MODEL || '@cf/black-forest-labs/flux-2-klein-4b';
  const model = parsedRef ? img2ImgModel : textModel;
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${model}`;

  let response;
  if (parsedRef) {
    const form = new FormData();
    form.append('prompt', built.prompt);
    form.append('width', '1024');
    form.append('height', '1024');
    form.append('input_image_0', new Blob([parsedRef.buffer], { type: parsedRef.mime }), `reference.${parsedRef.ext}`);
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiToken}` },
      body: form,
    });
  } else {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt: built.prompt, steps: 4 }),
    });
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success || !payload?.result?.image) {
    const cfError = payload?.errors?.[0]?.message || `Cloudflare AI error (HTTP ${response.status})`;
    return {
      ok: false,
      configured: true,
      status: response.status === 429 ? 429 : 502,
      error: response.status === 429
        ? 'Daily free concept rendering limit reached. Please try again tomorrow or send your brief directly to our team.'
        : cfError,
    };
  }

  return {
    ok: true,
    configured: true,
    status: 200,
    model,
    stoneLabel: built.stoneLabel,
    finishLabel: built.finishLabel,
    prompt: built.prompt,
    imageDataUrl: `data:image/png;base64,${payload.result.image}`,
  };
}

export async function submitStudioBrief(input, { env = process.env, fetchImpl = fetch } = {}) {
  const type = input?.type === 'enquiry' ? 'enquiry' : 'studio';
  const name = String(input?.name || '').trim();
  const email = String(input?.email || '').trim();
  const whatsapp = String(input?.whatsapp || '').trim();
  const country = String(input?.country || '').trim();
  const message = String(input?.message || input?.description || '').trim();

  if (!name || !country || (!email && !whatsapp) || !message) {
    return {
      ok: false,
      status: 400,
      error: 'Please provide your name, country, contact (email or WhatsApp), and project notes.',
    };
  }

  const resendKey = env.RESEND_API_KEY?.trim();
  const toEmail = (env.STUDIO_EMAIL_TO || 'hello@casashilp.com').trim();
  const fromEmail = (env.STUDIO_EMAIL_FROM || 'Casa Shilp Studio <onboarding@resend.dev>').trim();

  if (!resendKey) {
    return {
      ok: false,
      configured: false,
      status: 503,
      error: 'Email delivery is not configured yet. Please email hello@casashilp.com or use WhatsApp.',
    };
  }

  const attachments = [];
  try {
    if (input?.conceptImage) {
      const parsedConcept = parseDataUrlImage(input.conceptImage);
      if (parsedConcept) {
        attachments.push({ filename: `casa-shilp-concept.${parsedConcept.ext}`, content: parsedConcept.base64 });
      }
    }
    if (input?.referenceImage) {
      const parsedRef = parseDataUrlImage(input.referenceImage);
      if (parsedRef) {
        attachments.push({ filename: `customer-reference.${parsedRef.ext}`, content: parsedRef.base64 });
      }
    }
  } catch (error) {
    return { ok: false, status: 400, error: error.message };
  }

  const stoneKey = normalizeKey(input?.stone, STONE_OPTIONS, 'studio-choice');
  const finishKey = normalizeKey(input?.finish, FINISH_OPTIONS, 'honed-matte');
  const subject = type === 'studio'
    ? `New Casa Shilp Design Brief — ${input?.category || 'Custom Piece'} (${name})`
    : `New Casa Shilp Enquiry — ${name} (${country})`;

  const rows = [
    ['Type', type === 'studio' ? 'Custom Design Studio Brief' : 'General Enquiry'],
    ['Name', name],
    ['Email', email || '—'],
    ['WhatsApp', whatsapp || '—'],
    ['Country', country],
  ];
  if (type === 'studio') {
    rows.push(
      ['Category', input?.category || '—'],
      ['Stone', STONE_OPTIONS[stoneKey]?.label || input?.stone || '—'],
      ['Finish', FINISH_OPTIONS[finishKey]?.label || input?.finish || '—'],
      ['Scale / Size', input?.size || '—'],
      ['Dimensions', input?.dimensions || 'Not specified'],
      ['Placement', input?.placement || 'Indoor'],
      ['Tweak Notes', input?.tweak || '—']
    );
  }
  rows.push(['Brief / Notes', message]);

  const htmlRows = rows
    .map(([label, val]) => `<tr><td style="padding:8px 12px;border-bottom:1px solid #e6dfd3;color:#64645d;font-size:13px;vertical-align:top;"><strong>${escapeHtml(label)}</strong></td><td style="padding:8px 12px;border-bottom:1px solid #e6dfd3;color:#252622;font-size:13px;">${escapeHtml(val)}</td></tr>`)
    .join('');

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;color:#252622;background:#fbf9f5;padding:24px;border:1px solid #d8d2c8;">
      <p style="font-size:11px;letter-spacing:2px;color:#8d7952;margin:0 0 8px;">Casa Shilp · UDAIPUR STUDIO</p>
      <h2 style="font-weight:400;margin:0 0 18px;">${escapeHtml(subject)}</h2>
      <table style="width:100%;border-collapse:collapse;background:#fff;">${htmlRows}</table>
      <p style="font-size:12px;color:#77766e;margin:18px 0 0;">Attachments included: ${attachments.length} file(s).</p>
    </div>
  `;

  const emailBody = {
    from: fromEmail,
    to: [toEmail],
    subject,
    html,
  };
  if (email) emailBody.reply_to = email;
  if (attachments.length > 0) emailBody.attachments = attachments;

  const res = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(emailBody),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    return {
      ok: false,
      configured: true,
      status: 502,
      error: data?.message || `Email provider error (HTTP ${res.status})`,
    };
  }

  return {
    ok: true,
    configured: true,
    status: 200,
    id: data?.id || null,
  };
}
