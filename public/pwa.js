(() => {
  const button = document.getElementById('btn-install-app');
  const hint = document.getElementById('pwa-install-hint');
  if (!button || !hint) return;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let offer;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    offer = event;
    if (!standalone) button.hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    offer = undefined;
    button.hidden = true;
    hint.hidden = true;
  });
  if (!standalone && ios) button.hidden = false;
  button.addEventListener('click', async () => {
    if (offer) {
      const pending = offer;
      offer = undefined;
      try {
        await pending.prompt();
        if ((await pending.userChoice).outcome === 'accepted') {
          button.hidden = true;
          hint.hidden = true;
          return;
        }
      } catch { /* Fall back to browser menu instructions. */ }
    }
    hint.textContent = ios
      ? 'Safari’de Paylaş → Ana Ekrana Ekle → Web Uygulaması Olarak Aç.'
      : 'Tarayıcı menüsünde Uygulamayı yükle veya Ana ekrana ekle seçeneğini kullan.';
    hint.hidden = false;
  });
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Çevrimdışı oyun hazırlanamadı.', error));
  }
})();
