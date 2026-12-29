(() => {
  const shareButton = document.getElementById('share-nexo');
  const copyButton = document.getElementById('copy-nexo');
  const url = 'https://krishnasharma09008-hub.github.io/nexo-games/';
  const title = 'NEXO GAMES — PLAY BEYOND LIMITS';

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      copyButton.classList.add('is-copied');
      copyButton.innerHTML = '<span aria-hidden="true">✓</span> LINK COPIED';
      setTimeout(() => {
        copyButton.classList.remove('is-copied');
        copyButton.innerHTML = '<span aria-hidden="true">⧉</span> COPY LINK';
      }, 1800);
    } catch {
      const input = document.createElement('textarea');
      input.value = url;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.append(input);
      input.select();
      document.execCommand('copy');
      input.remove();
      copyButton.innerHTML = '<span aria-hidden="true">✓</span> LINK COPIED';
    }
  }

  shareButton?.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text: 'Play free games on NEXO GAMES.', url });
        return;
      } catch (error) {
        if (error?.name === 'AbortError') return;
      }
    }
    await copyLink();
  });
  copyButton?.addEventListener('click', copyLink);
})();
