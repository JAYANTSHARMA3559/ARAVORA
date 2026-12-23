const analyticsId = import.meta.env.VITE_GA_MEASUREMENT_ID?.trim();
const panel = document.querySelector('#analytics-consent');
const key = 'casashilp-analytics-consent';
let started = false;

function readChoice() {
  try { return window.localStorage.getItem(key); }
  catch { return null; }
}

function saveChoice(choice) {
  try { window.localStorage.setItem(key, choice); }
  catch { /* Apply the visitor's choice for this page view even if storage is blocked. */ }
}

function startAnalytics() {
  if (!/^G-[A-Z0-9]+$/.test(analyticsId || '') || started) return;
  started = true;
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

if (/^G-[A-Z0-9]+$/.test(analyticsId || '')) {
  const choice = readChoice();
  if (choice === 'granted') startAnalytics();
  else if (!choice) panel.hidden = false;
}

document.querySelector('#analytics-allow').addEventListener('click', () => {
  saveChoice('granted');
  panel.hidden = true;
  startAnalytics();
});
document.querySelector('#analytics-decline').addEventListener('click', () => {
  saveChoice('denied');
  panel.hidden = true;
});
