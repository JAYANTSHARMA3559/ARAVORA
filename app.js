const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');
const enquiryModal = document.querySelector('#enquiry-modal');
const designModal = document.querySelector('#design-modal');
const enquiryForm = document.querySelector('#enquiry-form');
const designForm = document.querySelector('#design-form');

document.querySelector('#year').textContent = new Date().getFullYear();

menuButton.addEventListener('click', () => {
  const expanded = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!expanded));
  menuButton.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');
  nav.classList.toggle('open', !expanded);
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open'); menuButton.setAttribute('aria-expanded', 'false');
}));

function openModal(modal) {
  modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  modal.querySelector('input,textarea,select,button')?.focus();
}
function closeModal(modal) {
  modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true');
  if (!document.querySelector('.modal-backdrop.open')) document.body.style.overflow = '';
}
function openEnquiry(topic = '') {
  const message = enquiryForm.elements.message;
  if (topic && !message.value) message.value = `I'm interested in ${topic}. `;
  openModal(enquiryModal);
}

document.querySelectorAll('[data-enquire]').forEach(button => button.addEventListener('click', () => openEnquiry(button.dataset.enquire)));
document.querySelectorAll('.modal-close').forEach(button => button.addEventListener('click', () => closeModal(button.closest('.modal-backdrop'))));
document.querySelectorAll('.modal-backdrop').forEach(backdrop => backdrop.addEventListener('click', event => {
  if (event.target === backdrop) closeModal(backdrop);
}));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') document.querySelectorAll('.modal-backdrop.open').forEach(closeModal);
});

document.querySelectorAll('.filter').forEach(filter => filter.addEventListener('click', () => {
  document.querySelector('.filter.active')?.classList.remove('active'); filter.classList.add('active');
  document.querySelectorAll('.product-card').forEach(card => {
    card.hidden = filter.dataset.filter !== 'all' && card.dataset.category !== filter.dataset.filter;
  });
}));

enquiryForm.addEventListener('submit', event => {
  event.preventDefault();
  const status = enquiryForm.querySelector('.form-status');
  status.textContent = 'Your note is ready. This demo has no enquiry service connected yet—please email hello@aravora.com to reach the studio.';
  enquiryForm.reset();
});

document.querySelector('#open-studio').addEventListener('click', () => openModal(designModal));
const upload = document.querySelector('#reference-upload');
const preview = document.querySelector('.reference-preview');
let previewUrl;
upload.addEventListener('change', () => {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  const file = upload.files?.[0];
  if (!file) { preview.hidden = true; preview.innerHTML = ''; return; }
  if (!file.type.startsWith('image/')) { upload.value = ''; preview.hidden = true; return; }
  previewUrl = URL.createObjectURL(file);
  preview.innerHTML = `<img src="${previewUrl}" alt="Your uploaded reference image preview">`;
  preview.hidden = false;
});

designForm.addEventListener('submit', event => {
  event.preventDefault();
  const submit = designForm.querySelector('button[type="submit"]');
  const status = designForm.querySelector('.design-status');
  const formData = new FormData(designForm);
  submit.disabled = true; submit.textContent = 'Preparing your concept…';
  status.textContent = 'Putting your design notes together…';
  window.setTimeout(() => {
    const description = String(formData.get('description')).trim();
    const category = formData.get('category');
    document.querySelector('.result-description').textContent = `${category} · ${formData.get('tone')} stone · ${formData.get('finish')}. Your brief: “${description}”`;
    document.querySelector('.concept-result').hidden = false;
    status.textContent = 'Concept preview ready. This is an illustrative local placeholder, not an AI-generated image.';
    submit.disabled = false; submit.innerHTML = 'Generate another direction <span>↗</span>';
  }, 700);
});
document.querySelector('.result-enquire').addEventListener('click', () => {
  const info = document.querySelector('.result-description').textContent;
  closeModal(designModal); enquiryForm.elements.message.value = `I'd like to discuss this concept: ${info}`; openEnquiry();
});
