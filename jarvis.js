(() => {
  const launcher = document.getElementById('jarvis-launcher');
  const dialog = document.getElementById('jarvis-dialog');
  const transcript = document.getElementById('jarvis-transcript');
  const prompts = document.getElementById('jarvis-prompts');
  const form = document.getElementById('jarvis-form');
  const input = document.getElementById('jarvis-input');
  const sendButton = document.getElementById('jarvis-send');
  const micButton = document.getElementById('jarvis-mic');
  const voiceButton = document.getElementById('jarvis-voice');
  const status = document.getElementById('jarvis-status');
  const messages = [];
  let pendingJarvisOpen = false;
  let voiceEnabled = false;
  let recognition = null;

  function setStatus(message, state = '') {
    status.textContent = message;
    status.classList.toggle('is-error', state === 'error');
    status.classList.toggle('is-listening', state === 'listening');
  }

  function showAccountForJarvis() {
    pendingJarvisOpen = true;
    window.NexoAuth.openDialog();
  }

  function openJarvis() {
    if (!window.NexoAuth.user) {
      showAccountForJarvis();
      return;
    }
    if (!dialog.open) dialog.showModal();
    setStatus('');
    window.setTimeout(() => input.focus(), 0);
  }

  function appendMessage(role, text, action = null) {
    const article = document.createElement('article');
    article.className = `chat-message chat-message--${role}`;
    if (role === 'assistant') {
      const avatar = document.createElement('span');
      avatar.className = 'chat-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.textContent = 'J';
      article.append(avatar);
    }
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    article.append(paragraph);
    transcript.insertBefore(article, prompts);

    if (action?.kind === 'open_game' && typeof action.gameId === 'string') {
      const game = window.NEXO_GAMES?.find((entry) => entry.id === action.gameId);
      if (game) {
        const openButton = document.createElement('button');
        openButton.className = 'chat-action';
        openButton.type = 'button';
        openButton.textContent = `▶  Open ${game.title}`;
        openButton.setAttribute('aria-label', `Open ${game.title} now`);
        openButton.addEventListener('click', () => {
          window.location.assign(game.href);
        });
        transcript.insertBefore(openButton, prompts);
      }
    }
    transcript.scrollTop = transcript.scrollHeight;
  }

  function resetConversation() {
    messages.length = 0;
    prompts.hidden = false;
    const welcome = document.createElement('article');
    welcome.className = 'chat-message chat-message--assistant';
    const avatar = document.createElement('span');
    avatar.className = 'chat-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = 'J';
    const paragraph = document.createElement('p');
    paragraph.textContent = 'Hi! I’m Jarvis. Ask me about NEXO games, or ask me to open one. I’ll always ask you to confirm before opening a game.';
    welcome.append(avatar, paragraph);
    transcript.replaceChildren(welcome, prompts);
  }

  async function sendMessage(text) {
    const cleanText = text.trim();
    if (!cleanText || sendButton.disabled) return;
    if (!window.NexoAuth.user) {
      showAccountForJarvis();
      return;
    }

    prompts.hidden = true;
    messages.push({ role: 'user', content: cleanText });
    if (messages.length > 12) messages.splice(0, messages.length - 12);
    appendMessage('user', cleanText);
    input.value = '';
    input.disabled = true;
    sendButton.disabled = true;
    micButton.disabled = true;
    setStatus('Jarvis is thinking…');

    try {
      const response = await window.NexoAuth.askJarvis(messages);
      messages.push({ role: 'assistant', content: response.reply });
      if (messages.length > 12) messages.splice(0, messages.length - 12);
      appendMessage('assistant', response.reply, response.action);
      setStatus('');
      if (voiceEnabled && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(response.reply));
      }
    } catch (error) {
      setStatus(error.message || 'Jarvis could not answer right now. Please try again.', 'error');
    } finally {
      input.disabled = false;
      sendButton.disabled = false;
      micButton.disabled = !('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
      input.focus();
    }
  }

  launcher.addEventListener('click', openJarvis);
  document.querySelectorAll('[data-close-dialog="jarvis-dialog"]').forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    sendMessage(input.value);
  });
  prompts.addEventListener('click', (event) => {
    const button = event.target.closest('[data-prompt]');
    if (!button) return;
    sendMessage(button.dataset.prompt);
  });
  voiceButton.addEventListener('click', () => {
    voiceEnabled = !voiceEnabled;
    voiceButton.setAttribute('aria-pressed', String(voiceEnabled));
    voiceButton.textContent = voiceEnabled ? 'VOICE ON' : 'VOICE OFF';
    voiceButton.setAttribute('aria-label', voiceEnabled ? 'Turn off spoken replies' : 'Turn on spoken replies');
    if (!voiceEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  });

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRecognition) {
    micButton.disabled = false;
    micButton.addEventListener('click', () => {
      if (recognition) recognition.abort();
      recognition = new SpeechRecognition();
      recognition.lang = navigator.language || 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onstart = () => {
        micButton.classList.add('is-listening');
        setStatus('Listening… tap the microphone again to stop.', 'listening');
      };
      recognition.onresult = (event) => {
        const transcriptText = event.results?.[0]?.[0]?.transcript;
        if (transcriptText) {
          input.value = `${input.value}${input.value ? ' ' : ''}${transcriptText}`.slice(0, 1600);
          input.focus();
          setStatus('Voice captured. Review it and tap send when ready.');
        }
      };
      recognition.onerror = () => setStatus('Voice input was unavailable. You can type your message instead.', 'error');
      recognition.onend = () => micButton.classList.remove('is-listening');
      try {
        recognition.start();
      } catch {
        setStatus('Microphone could not start. Check browser microphone permission.', 'error');
      }
    });
  } else {
    micButton.disabled = true;
    micButton.title = 'Voice input is not supported in this browser.';
  }

  window.addEventListener('nexo-auth-changed', (event) => {
    if (event.detail?.user && pendingJarvisOpen) {
      pendingJarvisOpen = false;
      openJarvis();
    } else if (!event.detail?.user && dialog.open) {
      dialog.close();
      setStatus('Sign in is required to use Jarvis.');
    }
    if (!event.detail?.user) resetConversation();
  });
  document.getElementById('auth-dialog').addEventListener('close', () => {
    pendingJarvisOpen = false;
  });
})();
