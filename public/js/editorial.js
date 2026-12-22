// Static and dynamically rendered images share a CSP-safe, one-shot fallback.
document.addEventListener('error', event => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || image.dataset.recovered) return;
  image.dataset.recovered = 'true';
  image.src = image.dataset.fallback || '/assets/images/hero-campus.webp';
}, true);
