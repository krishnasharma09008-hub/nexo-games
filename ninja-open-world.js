(() => {
  const BODY = document.body;
  BODY.classList.add('nxo-cinematic', 'nxo-enhanced');

  const utility = document.createElement('aside');
  utility.className = 'nxo-utility';
  utility.setAttribute('aria-label', 'Ninja Clash player tools');
  utility.innerHTML = `
    <div class="nxo-utility-header">
      <strong id="nxo-panel-title">PLAYER PROFILE</strong>
      <button class="nxo-close" type="button" aria-label="Close player tools">×</button>
    </div>
    <div class="nxo-utility-body" id="nxo-utility-body"></div>`;
  document.documentElement.append(utility);

  const closeButton = utility.querySelector('.nxo-close');
  const body = utility.querySelector('#nxo-utility-body');
  const title = utility.querySelector('#nxo-panel-title');
  closeButton.addEventListener('click', closeUtility);

  function closeUtility() {
    BODY.classList.remove('nxo-utility-open');
  }

  function readSave() {
    try {
      return JSON.parse(localStorage.getItem('realmSave') || '{}');
    } catch {
      return {};
    }
  }

  function writeSave(save) {
    try {
      localStorage.setItem('realmSave', JSON.stringify(save));
    } catch {
      // The panel still works in memory if browser storage is unavailable.
    }
  }

  const locations = ['Gaon (Village)', 'Raj Mahal (Castle)', 'Prachin Mandir', 'Jharna', 'Gufa', 'Jheel'];
  const languages = [
    ['en', 'English'],
    ['hi', 'Hindi'],
    ['hinglish', 'Hinglish'],
    ['bn', 'Bangla'],
    ['gu', 'Gujarati'],
    ['kn', 'Kannada'],
    ['ml', 'Malayalam'],
    ['mr', 'Marathi'],
    ['pa', 'Punjabi'],
    ['ta', 'Tamil'],
    ['te', 'Telugu']
  ];

  let selectedPanel = 'profile';

  function profilePanel() {
    const save = readSave();
    const kills = Number(save.kills || 0);
    const found = Array.isArray(save.found) ? save.found : [];
    const coins = Number(save.coins || 0);
    const level = Math.max(1, Math.floor((kills * 80 + found.length * 220 + coins) / 500) + 1);
    const xp = (kills * 80 + found.length * 220 + coins) % 500;
    body.innerHTML = `
      <div class="nxo-profile-card">
        <div class="nxo-profile-head">
          <span class="nxo-avatar">N</span>
          <div><small>SHADOW WARRIOR</small><br><b>Level ${level}</b></div>
        </div>
        <div class="nxo-profile-grid">
          <span><strong>${kills}</strong>KILLS</span>
          <span><strong>${coins}</strong>COINS</span>
          <span><strong>${found.length}/6</strong>LOCATIONS</span>
        </div>
        <label>Level XP <b>${xp}/500</b></label>
        <progress max="500" value="${xp}" style="width:100%;accent-color:#69dfff"></progress>
      </div>
      <button type="button" id="nxo-castle-teleport" class="nxo-castle-teleport">
        <span>🏰</span>
        <div><b>RAJ MAHAL</b><small>Furnished royal throne hall, dining hall, bedroom, bath and balcony</small></div>
        <strong>GO</strong>
      </button>
      <div class="nxo-bundle-grid" aria-label="Distinct character bundles">
        <div class="nxo-bundle-card" data-bundle="spidy"><b>SPIDER NOIR</b><small>BLACK / WHITE</small></div>
        <div class="nxo-bundle-card" data-bundle="reaper"><b>HADAR VOID</b><small>VOID REAPER</small></div>
        <div class="nxo-bundle-card" data-bundle="rifer"><b>RIFER NEON</b><small>SPIRIT SCOUT</small></div>
        <div class="nxo-bundle-card" data-bundle="himalayan"><b>HIMALAYAN</b><small>HUNTER</small></div>
        <div class="nxo-bundle-card" data-bundle="altaria"><b>ALTARIA</b><small>GOLD KNIGHT</small></div>
        <div class="nxo-bundle-card" data-bundle="morbius"><b>MORBIUS</b><small>LEGION</small></div>
      </div>
      <div class="nxo-spider-card">
        <div class="nxo-spider-preview" aria-hidden="true"></div>
        <b>Spider Noir Bundle</b>
        <small>Black & white stealth character, katana and shadow cape.</small>
        <button type="button" id="nxo-spider-equip">EQUIP SPIDER NOIR</button>
      </div>`;

    body.querySelector('#nxo-spider-equip').addEventListener('click', () => {
      const next = readSave();
      next.skin = 'spidy';
      next.cape = 'cspidy';
      next.weapon = 'katana';
      next.own = Array.from(new Set([...(Array.isArray(next.own) ? next.own : []), 'spidy', 'cspidy', 'katana']));
      writeSave(next);
      if (window.__realm?.store) {
        window.__realm.store.skin = 'spidy';
        window.__realm.store.cape = 'cspidy';
        window.__realm.store.weapon = 'katana';
        window.__realm.store.own = next.own;
        window.__realm.lobby?.changed();
        window.__realm.store && writeSave(window.__realm.store);
      }
      title.textContent = 'SPIDER NOIR EQUIPPED';
      setTimeout(() => { title.textContent = 'PLAYER PROFILE'; }, 1600);
    });

    body.querySelector('#nxo-castle-teleport').addEventListener('click', () => {
      closeUtility();
      const play = document.getElementById('play');
      if (document.body.classList.contains('lob') && play) play.click();
      window.setTimeout(() => {
        if (window.__realm) {
          window.__realm.teleport(-95, -60, 0, .18);
          window.__realm.toast?.('Raj Mahal: Sabha, Raja-ka-kamra, Bhojan Kaksh, Snan Kaksh aur Balcony');
        }
      }, 80);
    });
  }

  function languagePanel() {
    const save = readSave();
    const selected = save.lang || 'en';
    body.innerHTML = `
      <div class="nxo-language-card">
        <b>GAME LANGUAGE</b>
        <label for="nxo-language">Choose interface language</label>
        <select id="nxo-language">
          ${languages.map(([code, name]) => `<option value="${code}"${code === selected ? ' selected' : ''}>${name}</option>`).join('')}
        </select>
        <small>Hindi, Hinglish and regional Indian languages are supported in enhanced interface labels.</small>
      </div>`;
    body.querySelector('#nxo-language').addEventListener('change', (event) => {
      const next = readSave();
      next.lang = event.target.value;
      writeSave(next);
      document.documentElement.lang = event.target.value === 'en' ? 'en' : event.target.value;
    });
  }

  function collectionPanel() {
    const save = readSave();
    const found = new Set(Array.isArray(save.found) ? save.found : []);
    body.innerHTML = `
      <div class="nxo-collection-card">
        <b>WORLD DISCOVERIES</b>
        <div class="nxo-collection-list">
          ${locations.map((name, index) => `<span class="${found.has(index) ? 'found' : ''}">${found.has(index) ? '✓ ' : ''}${name}</span>`).join('')}
        </div>
      </div>
      <div class="nxo-music-card">
        <b>ORIGINAL CINEMATIC TRACKS</b>
        <small>Royalty-free Indian-inspired ambience. Copyrighted Bollywood files are not bundled.</small>
        <div class="nxo-track-list" id="nxo-track-list"></div>
      </div>`;
    renderTracks();
  }

  let audioContext = null;
  let master = null;
  let activeNodes = [];
  let activeTrack = -1;

  function stopTrack() {
    activeNodes.forEach((node) => {
      try { node.stop?.(); } catch {}
      try { node.disconnect?.(); } catch {}
    });
    activeNodes = [];
    activeTrack = -1;
  }

  function startTrack(index) {
    stopTrack();
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audioContext = audioContext || new AudioContext();
    master = master || audioContext.createGain();
    master.gain.value = 0.038;
    master.disconnect();
    master.connect(audioContext.destination);
    activeTrack = index;

    const roots = [55, 65.41, 73.42];
    const root = roots[index % roots.length];
    [root, root * 1.25, root * 1.5].forEach((frequency, lane) => {
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const filter = audioContext.createBiquadFilter();
      osc.type = lane === 0 ? 'triangle' : 'sine';
      osc.frequency.value = frequency;
      gain.gain.value = lane === 0 ? 0.5 : 0.18;
      filter.type = 'lowpass';
      filter.frequency.value = index === 2 ? 950 : 620;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start();
      activeNodes.push(osc);
    });

    if (index === 1) {
      const drum = audioContext.createOscillator();
      const drumGain = audioContext.createGain();
      drum.type = 'sine';
      drum.frequency.value = 82;
      drumGain.gain.value = 0.045;
      drum.connect(drumGain);
      drumGain.connect(master);
      drum.start();
      activeNodes.push(drum);
    }
  }

  function renderTracks() {
    const list = body.querySelector('#nxo-track-list');
    if (!list) return;
    const tracks = ['Rang-e-Raas', 'Monsoon Beat', 'Royal Dhol'];
    list.innerHTML = tracks.map((track, index) =>
      `<button class="nxo-track" type="button" data-nxo-track="${index}"><span>${activeTrack === index ? '■ STOP' : '▶ PLAY'}</span><b>${track}</b></button>`
    ).join('');
    list.querySelectorAll('[data-nxo-track]').forEach((button) => {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.nxoTrack);
        if (activeTrack === index) stopTrack();
        else startTrack(index);
        renderTracks();
      });
    });
  }

  function showPanel(panel) {
    selectedPanel = panel;
    title.textContent = panel === 'profile' ? 'PLAYER PROFILE' : panel === 'language' ? 'LANGUAGE' : 'COLLECTION';
    if (panel === 'profile') profilePanel();
    if (panel === 'language') languagePanel();
    if (panel === 'collection') collectionPanel();
    BODY.classList.add('nxo-utility-open');
  }

  function addLobbyTabs() {
    const tabs = document.getElementById('tabs');
    const lobby = document.getElementById('lobby');
    if (!tabs || !lobby || lobby.hidden) return;
    if (tabs.querySelectorAll('[data-nxo-tab]').length === 3) return;
    tabs.querySelectorAll('[data-nxo-tab]').forEach((tab) => tab.remove());
    [
      ['profile', 'PROFILE'],
      ['collection', 'COLLECTION'],
      ['language', 'LANGUAGE']
    ].forEach(([panel, label]) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.dataset.nxoTab = panel;
      tab.textContent = label;
      tab.setAttribute('aria-selected', String(selectedPanel === panel && BODY.classList.contains('nxo-utility-open')));
      tab.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        tabs.querySelectorAll('button').forEach((button) => button.setAttribute('aria-selected', 'false'));
        tab.setAttribute('aria-selected', 'true');
        showPanel(panel);
      });
      tabs.append(tab);
    });
  }

  const observer = new MutationObserver(() => addLobbyTabs());
  observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true });
  addLobbyTabs();

  window.addEventListener('pagehide', () => {
    stopTrack();
    observer.disconnect();
  });
})();
