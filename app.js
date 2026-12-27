const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');
const enquiryModal = document.querySelector('#enquiry-modal');
const designModal = document.querySelector('#design-modal');
const workLightbox = document.querySelector('#work-lightbox');
const enquiryForm = document.querySelector('#enquiry-form');
const designForm = document.querySelector('#design-form');
const studioLeadForm = document.querySelector('#studio-lead-form');

const heroSlideshow = document.querySelector('#hero-slideshow');
if (heroSlideshow) {
  const slides = [...heroSlideshow.querySelectorAll('.hero-slide')];
  const previousButton = document.querySelector('[data-hero-prev]');
  const nextButton = document.querySelector('[data-hero-next]');
  const toggleButton = document.querySelector('[data-hero-toggle]');
  const count = document.querySelector('[data-hero-count]');
  const caption = document.querySelector('[data-hero-caption]');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeSlide = 0;
  let timer;
  let userPaused = false;

  function showSlide(index) {
    activeSlide = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      const isActive = slideIndex === activeSlide;
      slide.classList.toggle('is-active', isActive);
      slide.setAttribute('aria-hidden', String(!isActive));
    });
    count.textContent = `${String(activeSlide + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    caption.textContent = slides[activeSlide].dataset.caption;
  }

  function stopTimer() {
    window.clearInterval(timer);
    timer = undefined;
  }

  function startTimer() {
    stopTimer();
    if (userPaused || reduceMotion.matches || document.hidden) return;
    timer = window.setInterval(() => showSlide(activeSlide + 1), 5600);
  }

  previousButton.addEventListener('click', () => { showSlide(activeSlide - 1); startTimer(); });
  nextButton.addEventListener('click', () => { showSlide(activeSlide + 1); startTimer(); });
  toggleButton.addEventListener('click', () => {
    userPaused = !userPaused;
    toggleButton.setAttribute('aria-pressed', String(userPaused));
    toggleButton.setAttribute('aria-label', userPaused ? 'Play slideshow' : 'Pause slideshow');
    toggleButton.textContent = userPaused ? '▶' : 'Ⅱ';
    startTimer();
  });
  reduceMotion.addEventListener?.('change', startTimer);
  document.addEventListener('visibilitychange', startTimer);
  heroSlideshow.addEventListener('mouseenter', stopTimer);
  heroSlideshow.addEventListener('mouseleave', startTimer);
  heroSlideshow.addEventListener('focusin', stopTimer);
  heroSlideshow.addEventListener('focusout', event => {
    if (!heroSlideshow.contains(event.relatedTarget)) startTimer();
  });
  startTimer();
}

// Load GA4 only after a visitor opts in. Set VITE_GA_MEASUREMENT_ID at build time.
const analyticsId = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim();
const consentPanel = document.querySelector('#analytics-consent');
const analyticsSettings = document.querySelector('#analytics-settings');
const consentKey = 'casashilp-analytics-consent';
let analyticsReady = false;
function readAnalyticsConsent() {
  try { return window.localStorage.getItem(consentKey); }
  catch { return null; }
}
function saveAnalyticsConsent(value) {
  try { window.localStorage.setItem(consentKey, value); }
  catch { /* The choice still applies for this page session when storage is blocked. */ }
}
function startAnalytics() {
  if (!/^G-[A-Z0-9]+$/.test(analyticsId || '') || analyticsReady) return;
  analyticsReady = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(){ window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('consent', 'update', { analytics_storage: 'granted' });
  window.gtag('config', analyticsId);
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(analyticsId)}`;
  document.head.append(script);
}
function track(eventName, params = {}) {
  if (analyticsReady) window.gtag('event', eventName, params);
}
if (/^G-[A-Z0-9]+$/.test(analyticsId || '')) {
  analyticsSettings.hidden = false;
  const savedConsent = readAnalyticsConsent();
  if (savedConsent === 'granted') startAnalytics();
  else if (!savedConsent) consentPanel.hidden = false;
}
document.querySelector('#analytics-allow').addEventListener('click', () => {
  saveAnalyticsConsent('granted');
  consentPanel.hidden = true;
  startAnalytics();
});
document.querySelector('#analytics-decline').addEventListener('click', () => {
  saveAnalyticsConsent('denied');
  consentPanel.hidden = true;
});
analyticsSettings.addEventListener('click', () => { consentPanel.hidden = false; });
document.querySelectorAll('[data-open-studio]').forEach(button => button.addEventListener('click', () => track('begin_custom_design')));

document.querySelector('#year').textContent = new Date().getFullYear();

menuButton.addEventListener('click', () => {
  const expanded = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!expanded));
  menuButton.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');
  nav.classList.toggle('open', !expanded);
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
}));

function openModal(modal) {
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  modal.querySelector('input:not([type="hidden"]),textarea,select,button:not(.modal-close)')?.focus();
}

function closeModal(modal) {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  if (!document.querySelector('.modal-backdrop.open')) document.body.style.overflow = '';
}

function openEnquiry(topic = '') {
  const message = enquiryForm.elements.message;
  if (topic && !message.value) message.value = `I'm interested in ${topic}. `;
  openModal(enquiryModal);
}

function openDesignStudio(event) {
  event.preventDefault();
  if (workLightbox.classList.contains('open')) closeModal(workLightbox);
  nav.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
  openModal(designModal);
}

document.querySelectorAll('[data-open-studio]').forEach(button => {
  button.addEventListener('click', openDesignStudio);
});

document.querySelectorAll('[data-enquire]').forEach(button => {
  button.addEventListener('click', () => openEnquiry(button.dataset.enquire));
});
document.querySelectorAll('.modal-close').forEach(button => {
  button.addEventListener('click', () => closeModal(button.closest('.modal-backdrop')));
});
document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
  backdrop.addEventListener('click', event => {
    if (event.target === backdrop) closeModal(backdrop);
  });
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') document.querySelectorAll('.modal-backdrop.open').forEach(closeModal);
});

document.querySelectorAll('.filter').forEach(filter => filter.addEventListener('click', () => {
  document.querySelector('.filter.active')?.classList.remove('active');
  filter.classList.add('active');
  document.querySelectorAll('.product-card').forEach(card => {
    card.hidden = filter.dataset.filter !== 'all' && card.dataset.category !== filter.dataset.filter;
  });
}));

// Commissioned work gallery: category folders keep the archive easy to grow.
const workAssets = import.meta.glob('./src/assets/work/**/*.webp', { eager: true, query: '?url', import: 'default' });
const workItems = Object.entries(workAssets).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true })).map(([path, src], index) => {
  const category = path.split('/').at(-2);
  const slug = path.split('/').at(-1).replace(/\.webp$/, '').replace(/^\d+-/, '');
  const title = slug ? slug.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ') : `Piece ${String(index + 1).padStart(2, '0')}`;
  return { src, category, title, index };
});
const workGrid = document.querySelector('#work-grid');
const categoryNames = { 'sacred-reliefs': 'Sacred & Reliefs', sculptures: 'Sculptures', 'objects-decor': 'Objects & Decor' };
workGrid.innerHTML = workItems.map(item => `
  <article class="work-card" data-category="${item.category}">
    <button class="work-image" type="button" data-work-item="${item.index}" aria-label="View ${item.title}, ${categoryNames[item.category]}">
      <img src="${item.src}" alt="${item.title}, handcrafted Indian marble ${categoryNames[item.category].toLowerCase()} piece" loading="lazy" width="1200" height="1600">
      <span class="work-view">View piece <span aria-hidden="true">↗</span></span>
    </button>
    <div class="work-meta"><h3>${item.title}</h3><span>${categoryNames[item.category]}</span></div>
  </article>`).join('');

document.querySelectorAll('[data-work-filter]').forEach(filter => filter.addEventListener('click', () => {
  const activeFilter = document.querySelector('.work-filter.active');
  activeFilter?.classList.remove('active');
  activeFilter?.setAttribute('aria-pressed', 'false');
  filter.classList.add('active');
  filter.setAttribute('aria-pressed', 'true');
  workGrid.querySelectorAll('.work-card').forEach(card => { card.hidden = filter.dataset.workFilter !== 'all' && card.dataset.category !== filter.dataset.workFilter; });
}));

const lightboxImage = document.querySelector('#work-dialog-image');
const lightboxTitle = document.querySelector('#work-dialog-title');
workGrid.addEventListener('click', event => {
  const trigger = event.target.closest('[data-work-item]');
  if (!trigger) return;
  const item = workItems[Number(trigger.dataset.workItem)];
  lightboxImage.src = item.src;
  lightboxImage.alt = trigger.querySelector('img').alt;
  lightboxTitle.textContent = item.title;
  openModal(workLightbox);
});

// Pill button groups inside Design Studio (category & scale)
document.querySelectorAll('[data-pill-target]').forEach(group => {
  const targetName = group.dataset.pillTarget;
  const hiddenInput = designForm.elements[targetName];
  group.querySelectorAll('.studio-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      group.querySelector('.studio-pill.active')?.classList.remove('active');
      pill.classList.add('active');
      if (hiddenInput) hiddenInput.value = pill.dataset.value;
    });
  });
});

// General enquiry submission via /api/submit-design with graceful fallback
enquiryForm.addEventListener('submit', async event => {
  event.preventDefault();
  const status = enquiryForm.querySelector('.form-status');
  const submit = enquiryForm.querySelector('button[type="submit"]');
  const formData = new FormData(enquiryForm);

  submit.disabled = true;
  status.textContent = 'Sending your note to our studio…';

  try {
    const res = await fetch('/api/submit-design', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'enquiry',
        name: formData.get('name'),
        email: formData.get('email'),
        country: formData.get('country'),
        message: formData.get('message'),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      status.textContent = 'Thank you. Your enquiry has been sent to our Udaipur studio.';
      track('generate_lead', { form_name: 'enquiry' });
      enquiryForm.reset();
    } else if (data.configured === false) {
      status.textContent = 'Your note is ready. Email delivery is not connected yet—please write to hello@casashilp.com or message us on Instagram.';
    } else {
      status.textContent = data.error || 'Could not send right now. Please email hello@casashilp.com.';
    }
  } catch {
    status.textContent = 'Connection error. Please email hello@casashilp.com or message us on Instagram.';
  } finally {
    submit.disabled = false;
  }
});

// Design Studio state & image compression
document.querySelector('#open-studio').addEventListener('click', () => openModal(designModal));

const upload = document.querySelector('#reference-upload');
const preview = document.querySelector('.reference-preview');
const clearUploadBtn = document.querySelector('#clear-reference');
const conceptResult = document.querySelector('.concept-result');
const conceptImg = document.querySelector('.concept-image');
const conceptFallback = document.querySelector('.concept-art');
const tweakInput = document.querySelector('#tweak-input');
const refineButton = document.querySelector('#refine-concept');
const rateHint = document.querySelector('.rate-hint');
const instagramLink = document.querySelector('#studio-instagram');
const instagramToast = document.querySelector('#instagram-copy-toast');
let instagramMessage = 'Hello Casa Shilp, I need a customized marble design. Can you help me bring my idea to life?';
let instagramToastTimer;

document.querySelectorAll('.instagram-chat').forEach(link => {
  link.addEventListener('click', async event => {
    event.preventDefault();
    window.open(link.href, '_blank', 'noopener,noreferrer');
    clearTimeout(instagramToastTimer);
    try {
      await navigator.clipboard.writeText(instagramMessage);
      instagramToast.textContent = 'Suggested message copied. Paste it into your Instagram DM with @casashilp.';
    } catch {
      instagramToast.textContent = `Instagram DM opened. Suggested message: “${instagramMessage}”`;
    }
    instagramToast.hidden = false;
    instagramToastTimer = window.setTimeout(() => { instagramToast.hidden = true; }, 7000);
  });
});

let referenceDataUrl = null;
let generatedConceptDataUrl = null;
let lastStudioPayload = null;

function compressImageFile(file, maxEdge = 1024) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.84));
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image.'));
    };
    img.src = objectUrl;
  });
}

function resetReferenceUpload() {
  upload.value = '';
  referenceDataUrl = null;
  preview.hidden = true;
  preview.replaceChildren();
  clearUploadBtn.hidden = true;
}

upload.addEventListener('change', async () => {
  const file = upload.files?.[0];
  if (!file || !file.type.startsWith('image/')) {
    resetReferenceUpload();
    return;
  }
  try {
    referenceDataUrl = await compressImageFile(file);
    const imgEl = document.createElement('img');
    imgEl.src = referenceDataUrl;
    imgEl.alt = 'Your uploaded reference image preview';
    preview.replaceChildren(imgEl);
    preview.hidden = false;
    clearUploadBtn.hidden = false;
  } catch {
    resetReferenceUpload();
  }
});

clearUploadBtn.addEventListener('click', resetReferenceUpload);

function readStudioPayload(tweak = '') {
  const formData = new FormData(designForm);
  return {
    category: String(formData.get('category') || 'Basin'),
    description: String(formData.get('description') || '').trim(),
    stone: String(formData.get('stone') || 'makrana-white'),
    finish: String(formData.get('finish') || 'honed-matte'),
    size: String(formData.get('size') || 'standard'),
    dimensions: String(formData.get('dimensions') || '').trim(),
    placement: String(formData.get('placement') || 'indoor'),
    tweak: String(tweak || '').trim(),
    referenceImage: referenceDataUrl,
  };
}

function updateInstagramMessage(payload, stoneLabel, finishLabel) {
  const lines = [
    'Hello Casa Shilp, I created a custom marble concept in your Design Studio:',
    `• Category: ${payload.category}`,
    `• Stone: ${stoneLabel || payload.stone}`,
    `• Finish: ${finishLabel || payload.finish}`,
    `• Scale: ${payload.size}${payload.dimensions ? ` (${payload.dimensions})` : ''}`,
    `• Brief: ${payload.description}`,
  ];
  if (payload.tweak) lines.push(`• Refinement: ${payload.tweak}`);
  instagramMessage = lines.join('\n');
  instagramLink.href = 'https://www.instagram.com/casashilp/';
}

async function runConceptGeneration({ tweak = '' } = {}) {
  const submit = designForm.querySelector('button[type="submit"]');
  const status = designForm.querySelector('.design-status');
  const payload = readStudioPayload(tweak);
  lastStudioPayload = payload;

  submit.disabled = true;
  refineButton.disabled = true;
  submit.textContent = 'Creating marble concept…';
  status.textContent = payload.referenceImage
    ? 'Transforming your reference into Indian marble…'
    : 'Rendering your marble concept…';

  try {
    const res = await fetch('/api/generate-concept', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));

    const stoneLabel = data.stoneLabel || designForm.querySelector('input[name="stone"]:checked')?.parentElement?.textContent?.trim() || payload.stone;
    const finishLabel = data.finishLabel || designForm.querySelector('select[name="finish"] option:checked')?.textContent || payload.finish;
    const dimText = payload.dimensions ? ` · ${payload.dimensions}` : '';

    document.querySelector('.result-description').textContent =
      `${payload.category} · ${stoneLabel} · ${finishLabel} · ${payload.size}${dimText}. Brief: “${payload.description}”`;
    updateInstagramMessage(payload, stoneLabel, finishLabel);

    if (typeof data.remaining === 'number' && typeof data.limit === 'number') {
      rateHint.textContent = `${data.remaining} of ${data.limit} previews left this hour`;
    }

    if (res.ok && data.ok && data.imageDataUrl) {
      generatedConceptDataUrl = data.imageDataUrl;
      conceptImg.src = data.imageDataUrl;
      conceptImg.hidden = false;
      conceptFallback.hidden = true;
      conceptResult.hidden = false;
      status.textContent = 'Concept preview ready. You can refine it or send it straight to our studio.';
    } else if (data.configured === false) {
      generatedConceptDataUrl = null;
      conceptImg.hidden = true;
      conceptFallback.hidden = false;
      conceptResult.hidden = false;
      status.textContent = 'Showing local illustrative preview (live AI rendering will activate once Cloudflare keys are connected).';
    } else {
      status.textContent = data.error || 'Could not generate preview right now. You can still send your brief directly below.';
      conceptResult.hidden = false;
      if (!generatedConceptDataUrl) {
        conceptImg.hidden = true;
        conceptFallback.hidden = false;
      }
    }
  } catch {
    status.textContent = 'Local preview mode: network unavailable or server offline.';
    conceptImg.hidden = true;
    conceptFallback.hidden = false;
    conceptResult.hidden = false;
    updateInstagramMessage(payload);
  } finally {
    submit.disabled = false;
    refineButton.disabled = false;
    submit.innerHTML = 'Create another concept <span>↗</span>';
  }
}

designForm.addEventListener('submit', event => {
  event.preventDefault();
  runConceptGeneration();
});

refineButton.addEventListener('click', () => {
  const tweak = tweakInput.value.trim();
  if (!tweak) {
    tweakInput.focus();
    return;
  }
  runConceptGeneration({ tweak });
});

studioLeadForm.addEventListener('submit', async event => {
  event.preventDefault();
  const status = studioLeadForm.querySelector('.lead-status');
  const submit = studioLeadForm.querySelector('button[type="submit"]');
  const leadData = new FormData(studioLeadForm);
  const current = lastStudioPayload || readStudioPayload(tweakInput.value);

  submit.disabled = true;
  status.textContent = 'Sending your concept and specs to our Udaipur studio…';

  try {
    const res = await fetch('/api/submit-design', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'studio',
        name: leadData.get('name'),
        email: leadData.get('email'),
        whatsapp: leadData.get('whatsapp'),
        country: leadData.get('country'),
        ...current,
        conceptImage: generatedConceptDataUrl,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      status.textContent = 'Design brief sent! Our Udaipur team will review dimensions, stone availability, and reply shortly.';
      track('generate_lead', { form_name: 'custom_design_brief' });
      studioLeadForm.reset();
    } else if (data.configured === false) {
      status.textContent = 'Email delivery is not connected yet. Please use Instagram or email hello@casashilp.com with your brief.';
    } else {
      status.textContent = data.error || 'Could not send brief right now. Please try Instagram or email hello@casashilp.com.';
    }
  } catch {
    status.textContent = 'Connection error. Please try Instagram or email hello@casashilp.com.';
  } finally {
    submit.disabled = false;
  }
});
