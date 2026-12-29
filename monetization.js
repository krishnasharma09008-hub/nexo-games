(() => {
  const config = window.NEXO_ADS_CONFIG || {};
  const client = typeof config.client === 'string' ? config.client.trim() : '';
  const validClient = /^ca-pub-\d{16,20}$/.test(client);
  if (!validClient) return;

  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
  document.head.append(script);

  const configurations = [
    ['nexo-home-leaderboard', config.leaderboardSlot, 'leaderboard'],
    ['nexo-library', config.rectangleSlot, 'rectangle']
  ];

  configurations.forEach(([key, slotId, format]) => {
    const slot = document.querySelector(`[data-ad-slot="${key}"]`);
    if (!slot || !/^\\d+$/.test(String(slotId || '').trim())) return;
    slot.classList.add('is-active');
    slot.replaceChildren();

    const ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.display = 'block';
    ins.style.width = '100%';
    ins.style.minHeight = format === 'rectangle' ? '250px' : '90px';
    ins.dataset.adClient = client;
    ins.dataset.adSlot = String(slotId).trim();
    ins.dataset.adFormat = 'auto';
    ins.dataset.fullWidthResponsive = 'true';
    slot.append(ins);
  });

  window.addEventListener('load', () => {
    document.querySelectorAll('.adsbygoogle:not([data-adsbygoogle-status])').forEach(() => {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // Ads are optional; failure must never affect game or account navigation.
      }
    });
  }, { once: true });
})();
