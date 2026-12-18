const button = document.querySelector('#run-tests');
const results = document.querySelector('#test-results');
const summary = document.querySelector('#test-summary');
const frame = document.querySelector('.test-frame');
function check(name, fn) {
  try { fn(); results.insertAdjacentHTML('beforeend', `<div class="test-row"><strong class="pass">PASS</strong><span>${name}</span></div>`); return true; }
  catch (error) { results.insertAdjacentHTML('beforeend', `<div class="test-row"><strong class="fail">FAIL</strong><span>${name}: ${error.message}</span></div>`); return false; }
}
const assert = (condition, message) => { if (!condition) throw new Error(message); };
button.addEventListener('click', async () => {
  button.disabled = true; results.replaceChildren(); summary.textContent = 'Running homepage checks…';
  if (!frame.contentDocument?.querySelector('#home')) await new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
  const doc = frame.contentDocument;
  if (!doc) { summary.textContent = 'Could not load homepage. Open this page from the local dev server.'; button.disabled = false; return; }
  let passed = 0, total = 0;
  const run = (name, fn) => { total++; if (check(name, fn)) passed++; };
  run('Homepage title and hero content render', () => assert(doc.title.includes('Casa Shilp') && doc.querySelector('.hero h1'), 'missing title or hero'));
  run('All collection filters are available', () => assert(doc.querySelectorAll('.filter').length === 6, 'expected All plus five categories'));
  run('Collection filter hides and restores cards', () => { doc.querySelector('[data-filter="basins"]').click(); assert([...doc.querySelectorAll('.product-card')].filter(c => !c.hidden).every(c => c.dataset.category === 'basins'), 'basin filter mismatch'); doc.querySelector('[data-filter="all"]').click(); assert([...doc.querySelectorAll('.product-card')].every(c => !c.hidden), 'All did not restore cards'); });
  run('Enquiry dialog opens and closes', () => { doc.querySelector('[data-enquire]').click(); const m=doc.querySelector('#enquiry-modal'); assert(m.classList.contains('open'),'did not open'); m.querySelector('.modal-close').click(); assert(!m.classList.contains('open'),'did not close'); });
  run('Design studio opens and accepts a brief', () => { doc.querySelector('#open-studio').click(); const m=doc.querySelector('#design-modal'); assert(m.classList.contains('open'),'did not open'); m.querySelector('[name="description"]').value='Test basin'; m.querySelector('#design-form').requestSubmit(); assert(m.querySelector('.design-status').textContent.length>0,'no status feedback'); m.querySelector('.modal-close').click(); });
  run('Enquiry fields and reference upload exist', () => assert(doc.querySelectorAll('#enquiry-form [required]').length>=4 && doc.querySelector('#reference-upload'),'required controls missing'));
  summary.textContent = `${passed}/${total} checks passed.`; button.disabled = false;
});
