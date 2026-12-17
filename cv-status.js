// Upload CV.pdf beside index.html to enable CV links.
fetch('CV.pdf', {method:'HEAD', cache:'no-store'})
  .then(response => {
    if (response.ok && /^application\/pdf/i.test(response.headers.get('content-type') || '')) {
      document.querySelectorAll('[data-cv]').forEach(item => item.hidden = false);
    }
  }).catch(() => {});
