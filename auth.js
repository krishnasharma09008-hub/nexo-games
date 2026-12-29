(() => {
  const config = window.NEXO_SUPABASE_CONFIG || {};
  const accountButton = document.getElementById('account-button');
  const accountLabel = accountButton.querySelector('.account-label');
  const authDialog = document.getElementById('auth-dialog');
  const authForm = document.getElementById('auth-form');
  const authSocial = document.getElementById('auth-social');
  const oauthButtons = [...document.querySelectorAll('[data-oauth-provider]')];
  const authEmail = document.getElementById('auth-email-input');
  const authPassword = document.getElementById('auth-password-input');
  const authSubmit = document.getElementById('auth-submit');
  const authMessage = document.getElementById('auth-message');
  const authConfigNote = document.getElementById('auth-config-note');
  const authTablist = document.querySelector('.auth-tabs');
  const authTabs = [...document.querySelectorAll('[data-auth-mode]')];
  const signedInPanel = document.getElementById('auth-signed-in');
  const userEmail = document.getElementById('auth-user-email');
  const signOutButton = document.getElementById('sign-out-button');
  const jarvisLock = document.getElementById('jarvis-lock');
  const jarvisLauncher = document.getElementById('jarvis-launcher');

  let projectUrl = '';
  try {
    const parsedUrl = new URL(String(config.url || '').trim());
    const isHttps = parsedUrl.protocol === 'https:';
    const isLocalDevelopment = parsedUrl.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(parsedUrl.hostname);
    if ((isHttps || isLocalDevelopment) && !parsedUrl.username && !parsedUrl.password) {
      projectUrl = parsedUrl.origin.replace(/\/+$/, '');
    }
  } catch {
    projectUrl = '';
  }
  const anonKey = typeof config.anonKey === 'string' ? config.anonKey.trim() : '';
  const configured = Boolean(projectUrl && anonKey && !anonKey.startsWith('YOUR_'));
  let mode = 'signin';
  let session = null;
  let currentUser = null;

  function showMessage(message, type = '') {
    authMessage.textContent = message;
    authMessage.classList.toggle('is-error', type === 'error');
    authMessage.classList.toggle('is-success', type === 'success');
  }

  function readSession() {
    try {
      const saved = sessionStorage.getItem('nexo-auth-session');
      if (!saved) return null;
      const value = JSON.parse(saved);
      if (typeof value.access_token !== 'string' || typeof value.refresh_token !== 'string') {
        sessionStorage.removeItem('nexo-auth-session');
        return null;
      }
      return value;
    } catch {
      return null;
    }
  }

  function storeSession(value) {
    if (!value.access_token || !value.refresh_token) {
      throw new Error('Supabase did not return a usable sign-in session.');
    }
    const expiresAt = typeof value.expires_at === 'number'
      ? value.expires_at * 1000
      : Date.now() + Math.max(60, Number(value.expires_in) || 3600) * 1000;
    session = {
      access_token: value.access_token,
      refresh_token: value.refresh_token,
      expires_at: expiresAt
    };
    try {
      sessionStorage.setItem('nexo-auth-session', JSON.stringify(session));
    } catch {
      session = null;
      throw new Error('This browser blocked temporary session storage. Enable it and try again.');
    }
  }

  function clearSession() {
    session = null;
    currentUser = null;
    try {
      sessionStorage.removeItem('nexo-auth-session');
    } catch {
      showMessage('Could not clear the local session storage. Close this tab after signing out.', 'error');
    }
    renderAccount();
    window.dispatchEvent(new CustomEvent('nexo-auth-changed', { detail: { user: null } }));
  }

  function friendlyError(payload, status) {
    const message = String(payload.msg || payload.message || payload.error_description || payload.error || '');
    if (/invalid login credentials/i.test(message)) return 'That email and password combination did not match.';
    if (/already registered|user already exists/i.test(message)) return 'An account already uses this email. Try signing in instead.';
    if (/email not confirmed/i.test(message)) return 'Verify your email first, then sign in.';
    if (/password should be at least|weak password/i.test(message)) return 'Choose a stronger password with at least 8 characters.';
    if (/rate limit|too many requests/i.test(message)) return 'Too many attempts. Wait a little and try again.';
    if (status === 429) return 'Too many attempts. Wait a little and try again.';
    if (status >= 500) return 'The account service is temporarily unavailable. Try again shortly.';
    return 'The account request could not be completed. Check your details and try again.';
  }

  async function authRequest(path, { method = 'GET', body, accessToken } = {}) {
    if (!configured) throw new Error('The site owner has not connected the Supabase account service yet.');
    const headers = { apikey: anonKey };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    const response = await fetch(`${projectUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      credentials: 'omit',
      signal: AbortSignal.timeout(12_000)
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(friendlyError(payload, response.status));
    return payload;
  }

  function renderAccount() {
    const signedIn = Boolean(currentUser);
    accountLabel.textContent = signedIn ? 'ACCOUNT' : 'SIGN IN';
    accountButton.setAttribute('aria-label', signedIn ? `Account: ${currentUser.email}` : 'Sign in or create an account');
    jarvisLock.hidden = signedIn;
    jarvisLauncher.setAttribute('aria-label', signedIn ? 'Open Jarvis AI assistant' : 'Sign in to unlock Jarvis AI');
    authConfigNote.hidden = configured;
    authForm.hidden = signedIn;
    authSocial.hidden = signedIn;
    signedInPanel.hidden = !signedIn;
    authTablist.hidden = signedIn;
    authEmail.disabled = !configured || signedIn;
    authPassword.disabled = !configured || signedIn;
    authSubmit.disabled = !configured || signedIn;
    oauthButtons.forEach((button) => { button.disabled = !configured || signedIn; });
    userEmail.textContent = signedIn ? currentUser.email || 'Signed in' : '';
  }

  function setMode(nextMode) {
    mode = nextMode;
    authTabs.forEach((tab) => tab.setAttribute('aria-selected', String(tab.dataset.authMode === mode)));
    authSubmit.innerHTML = mode === 'signup'
      ? 'CREATE ACCOUNT <span aria-hidden="true">→</span>'
      : 'SIGN IN <span aria-hidden="true">→</span>';
    authPassword.autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
    document.getElementById('auth-title').innerHTML = mode === 'signup'
      ? 'Join <span class="gradient-text">NEXO.</span>'
      : 'Welcome <span class="gradient-text">back.</span>';
  }

  function openDialog() {
    renderAccount();
    if (!authDialog.open) authDialog.showModal();
    if (!configured) showMessage('Setup is required before account details can be submitted.', 'error');
    else showMessage('');
  }

  function publishUser(user) {
    currentUser = user;
    renderAccount();
    window.dispatchEvent(new CustomEvent('nexo-auth-changed', { detail: { user: currentUser } }));
  }

  function rememberAuthResult(payload) {
    storeSession(payload);
    const user = payload.user || null;
    publishUser(user);
    authDialog.close();
    showMessage('', '');
  }

  function oauthCallbackParams() {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const query = new URLSearchParams(window.location.search);
    if (fragment.has('access_token') || fragment.has('error') || fragment.has('error_description')) return fragment;
    if (query.has('error') || query.has('error_description')) return query;
    return null;
  }

  async function restoreOAuthCallback() {
    const params = oauthCallbackParams();
    if (!params) return false;
    window.history.replaceState(null, '', window.location.pathname);
    const oauthError = params.get('error_description') || params.get('error');
    if (oauthError) {
      openDialog();
      showMessage('Social sign-in was not completed. Try again or use email and password.', 'error');
      return true;
    }

    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    if (!accessToken || !refreshToken) {
      openDialog();
      showMessage('Social sign-in did not return a complete session. Please try again.', 'error');
      return true;
    }
    try {
      const sessionValue = {
        access_token: accessToken,
        refresh_token: refreshToken,
        expires_in: Number(params.get('expires_in')) || 3600
      };
      storeSession(sessionValue);
      currentUser = await authRequest('/auth/v1/user', { accessToken });
      renderAccount();
      window.dispatchEvent(new CustomEvent('nexo-auth-changed', { detail: { user: currentUser } }));
      if (authDialog.open) authDialog.close();
    } catch (error) {
      clearSession();
      openDialog();
      showMessage(error.message || 'Social sign-in could not be completed. Please try again.', 'error');
    }
    return true;
  }

  function startOAuth(provider) {
    if (!configured) {
      showMessage('The site owner has not connected the Supabase account service yet.', 'error');
      return;
    }
    const redirectTo = new URL(window.location.href);
    redirectTo.hash = '';
    redirectTo.search = '';
    const authorizeUrl = new URL('/auth/v1/authorize', projectUrl);
    authorizeUrl.searchParams.set('provider', provider);
    authorizeUrl.searchParams.set('redirect_to', redirectTo.toString());
    authorizeUrl.searchParams.set('flow_type', 'implicit');
    oauthButtons.forEach((button) => { button.disabled = true; });
    showMessage('Connecting to your provider…');
    window.location.assign(authorizeUrl.toString());
  }

  async function getValidSession() {
    if (!session) throw new Error('Sign in to use Jarvis.');
    if (session.expires_at > Date.now() + 60_000) return session;
    const refreshed = await authRequest('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: { refresh_token: session.refresh_token }
    });
    storeSession(refreshed);
    return session;
  }

  async function restoreSession() {
    session = readSession();
    if (!session || !configured) {
      renderAccount();
      return;
    }
    try {
      const validSession = await getValidSession();
      currentUser = await authRequest('/auth/v1/user', { accessToken: validSession.access_token });
      renderAccount();
      window.dispatchEvent(new CustomEvent('nexo-auth-changed', { detail: { user: currentUser } }));
    } catch {
      clearSession();
      showMessage('Your saved sign-in expired. Sign in again to use Jarvis.', 'error');
    }
  }

  accountButton.addEventListener('click', openDialog);
  authTabs.forEach((tab) => tab.addEventListener('click', () => {
    setMode(tab.dataset.authMode);
    if (configured) showMessage('');
  }));
  oauthButtons.forEach((button) => {
    button.addEventListener('click', () => startOAuth(button.dataset.oauthProvider));
  });
  document.querySelectorAll('[data-close-dialog="auth-dialog"]').forEach((button) => {
    button.addEventListener('click', () => authDialog.close());
  });
  authDialog.addEventListener('click', (event) => {
    if (event.target === authDialog) authDialog.close();
  });

  authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!configured) {
      showMessage('The site owner has not connected the Supabase account service yet.', 'error');
      return;
    }
    const email = authEmail.value.trim();
    const password = authPassword.value;
    if (password.length < 8) {
      showMessage('Use a password with at least 8 characters.', 'error');
      return;
    }
    authSubmit.disabled = true;
    authSubmit.textContent = mode === 'signup' ? 'CREATING ACCOUNT…' : 'SIGNING IN…';
    showMessage('');
    try {
      if (mode === 'signup') {
        const result = await authRequest('/auth/v1/signup', {
          method: 'POST',
          body: { email, password }
        });
        if (result.access_token && result.refresh_token) {
          rememberAuthResult(result);
        } else {
          setMode('signin');
          showMessage('Account created. Check your email to verify it, then sign in.', 'success');
        }
      } else {
        const result = await authRequest('/auth/v1/token?grant_type=password', {
          method: 'POST',
          body: { email, password }
        });
        rememberAuthResult(result);
      }
    } catch (error) {
      showMessage(error.message || 'The account request failed. Please try again.', 'error');
    } finally {
      renderAccount();
      if (configured && !currentUser) authSubmit.disabled = false;
      setMode(mode);
    }
  });

  signOutButton.addEventListener('click', async () => {
    signOutButton.disabled = true;
    try {
      const validSession = await getValidSession();
      await authRequest('/auth/v1/logout', { method: 'POST', accessToken: validSession.access_token });
      clearSession();
      showMessage('You are signed out.', 'success');
    } catch (error) {
      clearSession();
      showMessage(`Signed out on this device. ${error.message || 'Remote session revocation could not be confirmed.'}`, 'error');
    } finally {
      signOutButton.disabled = false;
    }
  });

  async function askJarvis(messages) {
    const validSession = await getValidSession();
    let response;
    try {
      response = await fetch(`${projectUrl}/functions/v1/jarvis`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${validSession.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ messages }),
        cache: 'no-store',
        credentials: 'omit',
        signal: AbortSignal.timeout(25_000)
      });
    } catch {
      throw new Error('Jarvis server se connection nahi hua. Supabase par Jarvis Edge Function deploy aur configure hona zaroori hai.');
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('Jarvis Edge Function abhi deploy nahi hai. Supabase setup complete hone ke baad chat chalegi.');
      }
      const message = payload && typeof payload.error === 'string' ? payload.error : 'Jarvis could not answer right now.';
      throw new Error(message);
    }
    if (!payload || typeof payload.reply !== 'string') throw new Error('Jarvis returned an invalid response.');
    return payload;
  }

  window.NexoAuth = Object.freeze({
    get configured() { return configured; },
    get user() { return currentUser; },
    openDialog,
    askJarvis
  });
  setMode('signin');
  renderAccount();
  restoreOAuthCallback().then((handled) => {
    if (!handled) return restoreSession();
  });
})();
