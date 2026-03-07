// ==========================================================================
// GM Control Panel — VB-era FFE Host Window
// Sends //battle commands via the existing chat-message socket pipeline
// ==========================================================================

(function() {
  'use strict';

  // Panel state
  let socket = null;
  let panelOpen = false;
  let classicMode = localStorage.getItem('ffe-classic') === 'true';
  let selectedRosterChar = null;
  let selectedShopItem = null;
  let shopCategory = 'item';
  let roster = []; // Parsed from status responses

  // Shop catalogs (populated on init from server or hardcoded)
  const SHOP_ITEMS = {
    item: [
      { key: 'tonic', name: 'Tonic', cost: 50 },
      { key: 'potion', name: 'Potion', cost: 300 },
      { key: 'driedmeat', name: 'Dried Meat', cost: 150 },
      { key: 'antidote', name: 'Antidote', cost: 50 },
      { key: 'eyedrop', name: 'Eyedrop', cost: 50 },
      { key: 'echoscreen', name: 'Echo Screen', cost: 250 },
      { key: 'greencherry', name: 'Green Cherry', cost: 500 },
      { key: 'fenixdown', name: 'Fenix Down', cost: 500 },
      { key: 'remedy', name: 'Remedy', cost: 1000 },
      { key: 'tincture', name: 'Tincture', cost: 1500 },
      { key: 'ether', name: 'Ether', cost: 2000 },
      { key: 'xpotion', name: 'X-Potion', cost: 3000 },
      { key: 'xether', name: 'X-Ether', cost: 4500 },
      { key: 'elixir', name: 'Elixir', cost: 6000 },
      { key: 'megalixir', name: 'Megalixir', cost: 15000 },
      { key: 'shuriken', name: 'Shuriken', cost: 30 },
      { key: 'ninjastar', name: 'Ninja Star', cost: 500 },
      { key: 'boltedge', name: 'Bolt Edge', cost: 500 },
      { key: 'fireskean', name: 'Fire Skean', cost: 500 },
      { key: 'wateredge', name: 'Water Edge', cost: 500 },
      { key: 'tackstar', name: 'Tack Star', cost: 2000 },
      { key: 'superball', name: 'Super Ball', cost: 10000 },
      { key: 'invizedge', name: 'Inviz Edge', cost: 200 }
    ],
    weapon: [
      { key: 'dirk', name: 'Dirk', cost: 150 },
      { key: 'mithrilknife', name: 'MithrilKnife', cost: 300 },
      { key: 'mithrilblade', name: 'MithrilBlade', cost: 450 },
      { key: 'ashura', name: 'Ashura', cost: 500 },
      { key: 'mithrilrod', name: 'Mithril Rod', cost: 500 },
      { key: 'chocobobrsh', name: 'ChocoboBrsh', cost: 600 },
      { key: 'kotetsu', name: 'Kotetsu', cost: 800 },
      { key: 'mithrilpike', name: 'Mithril Pike', cost: 800 },
      { key: 'mithrilclaw', name: 'MithrilClaw', cost: 800 },
      { key: 'forged', name: 'Forged', cost: 1200 },
      { key: 'poisonrod', name: 'Poison Rod', cost: 1500 },
      { key: 'trident', name: 'Trident', cost: 1700 },
      { key: 'firerod', name: 'Fire Rod', cost: 3000 },
      { key: 'icerod', name: 'Ice Rod', cost: 3000 },
      { key: 'thunderrod', name: 'Thunder Rod', cost: 3000 },
      { key: 'flamesabre', name: 'Flame Sabre', cost: 7000 },
      { key: 'thunderblade', name: 'ThunderBlade', cost: 7000 },
      { key: 'magusrod', name: 'Magus Rod', cost: 8000 },
      { key: 'enhancer', name: 'Enhancer', cost: 10000 },
      { key: 'excalibur', name: 'Excalibur', cost: 18500 },
      { key: 'ragnarok', name: 'Ragnarok', cost: 19000 },
      { key: 'atmaweapon', name: 'Atma Weapon', cost: 20000 },
      { key: 'illumina', name: 'Illumina', cost: 25000 }
    ]
  };

  const CHARACTER_LIST = [
    'terra', 'locke', 'edgar', 'sabin', 'celes', 'setzer',
    'shadow', 'cyan', 'gau', 'mog', 'strago', 'relm'
  ];

  // Character portrait path lookup
  const PORTRAITS = {};
  CHARACTER_LIST.forEach(function(c) {
    PORTRAITS[c] = '/img/ffe/char_' + c + '.png';
  });

  // DOM refs
  const panel = document.getElementById('gm-panel');
  const ffeBtn = document.getElementById('toolbar-ffe');
  const closeBtn = document.getElementById('gm-panel-close');

  // Tabs
  const tabs = panel.querySelectorAll('.gm-tab');
  const panes = panel.querySelectorAll('.gm-tab-pane');

  // Setup tab
  const createName = document.getElementById('gm-create-name');
  const createType = document.getElementById('gm-create-type');
  const btnCreate = document.getElementById('gm-btn-create');
  const loadName = document.getElementById('gm-load-name');
  const loadPassword = document.getElementById('gm-load-password');
  const btnLoad = document.getElementById('gm-btn-load');
  const saveName = document.getElementById('gm-save-name');
  const btnSave = document.getElementById('gm-btn-save');
  const passwordDisplay = document.getElementById('gm-password-display');
  const btnRemove = document.getElementById('gm-btn-remove');
  const btnClear = document.getElementById('gm-btn-clear');
  const btnStart = document.getElementById('gm-btn-start');
  const btnEnd = document.getElementById('gm-btn-end');

  // Teams tab
  const teamRoster = document.getElementById('gm-team-roster');
  const teamNumber = document.getElementById('gm-team-number');
  const btnAssignTeam = document.getElementById('gm-btn-assign-team');

  // Shop tab
  const shopCharSelect = document.getElementById('gm-shop-char');
  const shopCats = panel.querySelectorAll('.gm-shop-cat');
  const shopList = document.getElementById('gm-shop-list');
  const btnBuy = document.getElementById('gm-btn-buy');

  // Status tab
  const statusRoster = document.getElementById('gm-status-roster');
  const btnRefreshStatus = document.getElementById('gm-btn-refresh');

  // Statusbar
  const gmStatusBar = document.getElementById('gm-statusbar-text');

  // -----------------------------------------------------------------------
  // Drag-by-titlebar utility
  // -----------------------------------------------------------------------
  function makeDraggable(windowEl, handleEl) {
    let isDragging = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;

    handleEl.addEventListener('mousedown', function(e) {
      // Don't drag when clicking buttons inside the titlebar
      if (e.target.closest('button')) return;
      isDragging = true;
      dragOffsetX = e.clientX - windowEl.offsetLeft;
      dragOffsetY = e.clientY - windowEl.offsetTop;
      e.preventDefault();
    });

    document.addEventListener('mousemove', function(e) {
      if (!isDragging) return;
      windowEl.style.left = (e.clientX - dragOffsetX) + 'px';
      windowEl.style.top = (e.clientY - dragOffsetY) + 'px';
      // Clear right/bottom so left/top take effect
      windowEl.style.right = 'auto';
      windowEl.style.bottom = 'auto';
    });

    document.addEventListener('mouseup', function() {
      isDragging = false;
    });
  }

  // -----------------------------------------------------------------------
  // Core: send a battle command
  // -----------------------------------------------------------------------
  function sendCmd(text) {
    if (!socket) return;
    socket.emit('chat-message', { text: text });
    setStatus('Sent: ' + text);
  }

  function setStatus(msg) {
    if (gmStatusBar) gmStatusBar.textContent = msg;
  }

  // -----------------------------------------------------------------------
  // Panel toggle
  // -----------------------------------------------------------------------
  function togglePanel() {
    panelOpen = !panelOpen;
    panel.classList.toggle('active', panelOpen);
    ffeBtn.classList.toggle('active', panelOpen);
    if (panelOpen) {
      applyMode();
      refreshStatus();
    } else {
      // Close all classic dialogs when closing panel
      closeAllDialogs();
    }
  }

  // -----------------------------------------------------------------------
  // Tab switching
  // -----------------------------------------------------------------------
  function switchTab(tabName) {
    tabs.forEach(t => t.classList.toggle('active', t.dataset.tab === tabName));
    panes.forEach(p => p.classList.toggle('active', p.dataset.tab === tabName));
  }

  // -----------------------------------------------------------------------
  // Setup tab actions
  // -----------------------------------------------------------------------
  function doCreate() {
    const name = createName.value.trim();
    const type = createType.value;
    if (!name) { setStatus('Enter a screen name'); return; }
    sendCmd('//battle create ' + name + ' ' + type);
    createName.value = '';
  }

  function doLoad() {
    const name = loadName.value.trim();
    const pw = loadPassword.value.trim();
    if (!name || !pw) { setStatus('Enter name and password'); return; }
    sendCmd('//battle load ' + name + ' ' + pw);
    loadName.value = '';
    loadPassword.value = '';
  }

  function doSave() {
    const name = saveName.value.trim();
    if (!name) { setStatus('Enter name to save'); return; }
    sendCmd('//battle save ' + name);
  }

  function doStart() {
    if (!confirm('Do you wish to enter battle?')) return;
    sendCmd('//battle start');
  }
  function doEnd() { sendCmd('//battle end'); }

  function doRemove() {
    const name = saveName.value.trim();
    if (!name) { setStatus('Enter name to remove'); return; }
    sendCmd('//battle remove ' + name);
    setStatus('Character Removed: ' + name);
  }

  function doClear() {
    if (!confirm('This will clear all current players from memory. Continue?')) return;
    sendCmd('//battle clear');
    roster = [];
    renderStatusRoster();
    renderTeamRoster();
    updateShopCharSelect();
    setStatus('Characters cleared');
  }

  // -----------------------------------------------------------------------
  // Teams tab
  // -----------------------------------------------------------------------
  function selectRosterChar(name) {
    selectedRosterChar = name;
    teamRoster.querySelectorAll('.gm-roster-item').forEach(el => {
      el.classList.toggle('selected', el.dataset.name === name);
    });
  }

  function doAssignTeam() {
    if (!selectedRosterChar) { setStatus('Select a character first'); return; }
    const team = teamNumber.value;
    sendCmd('//battle team ' + selectedRosterChar + ' ' + team);
    refreshStatus();
  }

  // -----------------------------------------------------------------------
  // Shop tab
  // -----------------------------------------------------------------------
  function switchShopCategory(cat) {
    shopCategory = cat;
    shopCats.forEach(c => c.classList.toggle('active', c.dataset.cat === cat));
    renderShopList();
  }

  function renderShopList() {
    const items = SHOP_ITEMS[shopCategory] || [];
    shopList.innerHTML = '';
    selectedShopItem = null;
    for (const item of items) {
      const div = document.createElement('div');
      div.className = 'gm-shop-item win98-listbox-item';
      div.dataset.key = item.key;
      div.innerHTML = '<span>' + item.name + '</span><span class="gm-shop-price">' + item.cost + ' GP</span>';
      div.addEventListener('click', function() {
        selectedShopItem = item;
        shopList.querySelectorAll('.gm-shop-item').forEach(el => el.classList.remove('selected'));
        div.classList.add('selected');
      });
      shopList.appendChild(div);
    }
  }

  function doBuy() {
    const charName = shopCharSelect.value;
    if (!charName) { setStatus('Select a character'); return; }
    if (!selectedShopItem) { setStatus('Select an item to buy'); return; }
    const buyType = shopCategory === 'item' ? 'item' : 'weapon';
    sendCmd('//battle buy ' + charName + ' ' + buyType + ' ' + selectedShopItem.key);
  }

  // -----------------------------------------------------------------------
  // Status tab — parse battle status messages
  // -----------------------------------------------------------------------
  function refreshStatus() {
    sendCmd('//battle status');
  }

  function updateRosterFromMessages(messages) {
    // Parse "--- Battle Status ---" followed by team/char lines
    roster = [];
    let parsing = false;
    for (const msg of messages) {
      const text = typeof msg === 'string' ? msg : (msg.text || '');
      if (text.includes('Battle Status')) { parsing = true; continue; }
      if (!parsing) continue;

      // Match: "  Name - Type LvN HP:X/Y MP:X/Y"
      const match = text.match(/^\s*(.+?) - (\w+) Lv(\d+) HP:(\d+)\/(\d+) MP:(\d+)\/(\d+)(.*)/);
      if (match) {
        roster.push({
          name: match[1],
          type: match[2],
          level: parseInt(match[3]),
          hp: parseInt(match[4]),
          maxHp: parseInt(match[5]),
          mp: parseInt(match[6]),
          maxMp: parseInt(match[7]),
          dead: text.includes('(deceased)')
        });
      }

      // Match team headers: "Team N:"
      if (/^Team \d+:/.test(text)) continue;
    }

    renderStatusRoster();
    renderTeamRoster();
    updateShopCharSelect();
  }

  function renderStatusRoster() {
    statusRoster.innerHTML = '';
    if (roster.length === 0) {
      statusRoster.innerHTML = '<div style="padding:4px;font-size:10px;color:#6a6a9a">No battle active. Click Start to begin.</div>';
      return;
    }
    for (const c of roster) {
      const hpPct = c.maxHp > 0 ? (c.hp / c.maxHp * 100) : 0;
      const mpPct = c.maxMp > 0 ? (c.mp / c.maxMp * 100) : 0;
      const hpClass = hpPct > 50 ? '' : (hpPct > 25 ? ' mid' : ' low');
      const portrait = PORTRAITS[c.type] || '';

      const div = document.createElement('div');
      div.className = 'gm-roster-item' + (c.dead ? ' dead' : '');
      div.innerHTML =
        (portrait ? '<img class="gm-char-portrait" src="' + portrait + '" alt="' + c.type + '" />' : '') +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-size:10px;font-weight:bold;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
            c.name + ' <span style="font-weight:normal;color:#8a8ab0">Lv' + c.level + ' ' + c.type + '</span>' +
          '</div>' +
          '<div style="display:flex;gap:2px;align-items:center;margin-top:1px">' +
            '<span style="font-size:8px;width:16px;color:#33cc33">HP</span>' +
            '<div class="gm-hp-bar"><div class="gm-hp-bar-fill' + hpClass + '" style="width:' + hpPct + '%"></div></div>' +
            '<span style="font-size:8px;width:36px;text-align:right">' + c.hp + '/' + c.maxHp + '</span>' +
          '</div>' +
          '<div style="display:flex;gap:2px;align-items:center;margin-top:1px">' +
            '<span style="font-size:8px;width:16px;color:#3399ff">MP</span>' +
            '<div class="gm-mp-bar"><div class="gm-mp-bar-fill" style="width:' + mpPct + '%"></div></div>' +
            '<span style="font-size:8px;width:36px;text-align:right">' + c.mp + '/' + c.maxMp + '</span>' +
          '</div>' +
        '</div>';;
      statusRoster.appendChild(div);
    }
  }

  function renderTeamRoster() {
    teamRoster.innerHTML = '';
    for (const c of roster) {
      const div = document.createElement('div');
      div.className = 'gm-roster-item win98-listbox-item';
      div.dataset.name = c.name;
      const portrait = PORTRAITS[c.type] || '';
      div.innerHTML = (portrait ? '<img class="gm-char-portrait" src="' + portrait + '" alt="" />' : '') +
        c.name + ' (' + c.type + ' Lv' + c.level + ')';
      div.addEventListener('click', function() { selectRosterChar(c.name); });
      teamRoster.appendChild(div);
    }
  }

  function updateShopCharSelect() {
    const prev = shopCharSelect.value;
    shopCharSelect.innerHTML = '<option value="">-- Select --</option>';
    for (const c of roster) {
      const opt = document.createElement('option');
      opt.value = c.name;
      opt.textContent = c.name + ' (' + c.type + ')';
      shopCharSelect.appendChild(opt);
    }
    if (prev) shopCharSelect.value = prev;
  }

  // -----------------------------------------------------------------------
  // Listen for battle messages to auto-update status
  // -----------------------------------------------------------------------
  function hookSocket(s) {
    socket = s;

    // System messages carry battle output (OnlineHost messages)
    socket.on('system-message', function(data) {
      if (!data || !data.text) return;

      // Collect password display
      if (data.text.includes('Password for ')) {
        waitingForPassword = true;
      } else if (waitingForPassword && data.text.length > 10) {
        passwordDisplay.textContent = data.text;
        passwordDisplay.style.display = 'block';
        waitingForPassword = false;
      }

      // Accumulate status messages with timeout-based flush
      if (data.text.includes('Battle Status')) {
        statusBuffer = [data.text];
        statusBuffering = true;
        clearTimeout(statusFlushTimer);
        statusFlushTimer = setTimeout(flushStatusBuffer, 300);
      } else if (statusBuffering) {
        statusBuffer.push(data.text);
        clearTimeout(statusFlushTimer);
        statusFlushTimer = setTimeout(flushStatusBuffer, 300);
      }

      // Character creation triggers a delayed refresh
      if (data.text.includes('created as ')) {
        clearTimeout(statusRefreshTimer);
        statusRefreshTimer = setTimeout(refreshStatus, 500);
      }
    });
  }

  function flushStatusBuffer() {
    statusBuffering = false;
    if (statusBuffer.length > 1) {
      updateRosterFromMessages(statusBuffer);
    }
    statusBuffer = [];
  }

  let waitingForPassword = false;
  let statusBuffering = false;
  let statusBuffer = [];
  let statusRefreshTimer = null;
  let statusFlushTimer = null;

  // -----------------------------------------------------------------------
  // Classic Mode
  // -----------------------------------------------------------------------
  const modeToggle = document.getElementById('gm-mode-toggle');
  const classicPlayerList = document.getElementById('gm-classic-playerlist');
  const classicPasswordDisplay = document.getElementById('gm-classic-password');

  function applyMode() {
    panel.classList.toggle('classic', classicMode);
    modeToggle.textContent = classicMode ? 'Modern' : 'Classic';
    if (classicMode) renderClassicPlayerList();
  }

  function toggleMode() {
    classicMode = !classicMode;
    localStorage.setItem('ffe-classic', classicMode);
    applyMode();
    closeAllDialogs();
  }

  function renderClassicPlayerList() {
    if (!classicPlayerList) return;
    classicPlayerList.innerHTML = '';
    for (var i = 0; i < roster.length; i++) {
      var c = roster[i];
      var portrait = PORTRAITS[c.type] || '';
      var div = document.createElement('div');
      div.className = 'gm-roster-item' + (selectedRosterChar === c.name ? ' selected' : '');
      div.dataset.name = c.name;
      div.innerHTML = (portrait ? '<img class="gm-char-portrait" src="' + portrait + '" alt="" />' : '') +
        c.name + ' - ' + c.type + ' Lv' + c.level + ' HP:' + c.hp + '/' + c.maxHp + ' MP:' + c.mp + '/' + c.maxMp;
      div.addEventListener('click', (function(name) {
        return function() { selectRosterChar(name); renderClassicPlayerList(); };
      })(c.name));
      classicPlayerList.appendChild(div);
    }
    if (roster.length === 0) {
      classicPlayerList.innerHTML = '<div style="padding:4px;font-size:10px;color:#888">No players. Click New Char to begin.</div>';
    }
  }

  // -----------------------------------------------------------------------
  // Classic VB3 Dialogs
  // -----------------------------------------------------------------------
  var dialogIds = ['gm-dlg-newchar', 'gm-dlg-loadchar', 'gm-dlg-equipshop', 'gm-dlg-itemshop'];

  function openDialog(id) {
    var dlg = document.getElementById(id);
    if (dlg) dlg.classList.add('active');
    // Populate shop lists when opening shop dialogs
    if (id === 'gm-dlg-equipshop') populateShopDialog('equipshop', 'weapon');
    if (id === 'gm-dlg-itemshop') populateShopDialog('itemshop', 'item');
  }

  function closeDialog(name) {
    var dlg = document.getElementById('gm-dlg-' + name);
    if (dlg) dlg.classList.remove('active');
  }

  function closeAllDialogs() {
    dialogIds.forEach(function(id) {
      var dlg = document.getElementById(id);
      if (dlg) dlg.classList.remove('active');
    });
  }

  function populateShopDialog(dialogKey, category) {
    var charSelect = document.getElementById('gm-dlg-' + dialogKey + '-char');
    var listEl = document.getElementById('gm-dlg-' + dialogKey + '-list');
    // Populate character dropdown
    if (charSelect) {
      charSelect.innerHTML = '<option value="">-- Select --</option>';
      roster.forEach(function(c) {
        var opt = document.createElement('option');
        opt.value = c.name;
        opt.textContent = c.name + ' (' + c.type + ')';
        charSelect.appendChild(opt);
      });
    }
    // Populate item list
    var items = SHOP_ITEMS[category] || [];
    if (listEl) {
      listEl.innerHTML = '';
      items.forEach(function(item) {
        var div = document.createElement('div');
        div.className = 'vb3-listbox-item';
        div.dataset.key = item.key;
        div.textContent = item.name + ' (' + item.cost + 'g)';
        div.addEventListener('click', function() {
          listEl.querySelectorAll('.vb3-listbox-item').forEach(function(el) { el.classList.remove('selected'); });
          div.classList.add('selected');
        });
        listEl.appendChild(div);
      });
    }
  }



  // Classic dialog button handlers
  function classicNewCharCreate() {
    var name = document.getElementById('gm-dlg-newchar-name').value.trim();
    var type = document.getElementById('gm-dlg-newchar-class').value;
    if (!name) { setStatus('Please enter a screen name'); return; }
    sendCmd('//battle create ' + name + ' ' + type);
    document.getElementById('gm-dlg-newchar-name').value = '';
    setStatus('Player Added: ' + name + ' as ' + type);
  }

  function classicLoadCharConfirm() {
    var name = document.getElementById('gm-dlg-loadchar-name').value.trim();
    var pass = document.getElementById('gm-dlg-loadchar-pass').value.trim();
    if (!name) { setStatus('Please enter a screen name'); return; }
    if (!pass) { setStatus('Please enter a password'); return; }
    sendCmd('//battle load ' + name + ' ' + pass);
    setStatus('Loading character: ' + name);
  }

  function classicShopBuy(dialogKey) {
    var charEl = document.getElementById('gm-dlg-' + dialogKey + '-char');
    var listEl = document.getElementById('gm-dlg-' + dialogKey + '-list');
    var charName = charEl ? charEl.value : '';
    var selected = listEl ? listEl.querySelector('.vb3-listbox-item.selected') : null;
    if (!charName) { setStatus('Please select a player'); return; }
    if (!selected) { setStatus('No item selected'); return; }
    sendCmd('//battle buy ' + charName + ' ' + selected.dataset.key);
    setStatus('Buy Item: ' + selected.textContent + ' for ' + charName);
  }

  function classicSaveChar() {
    if (!selectedRosterChar) { setStatus('Please select a player'); return; }
    sendCmd('//battle save ' + selectedRosterChar);
    setStatus('Saving password for ' + selectedRosterChar);
  }

  function classicTeamIncrement() {
    if (!selectedRosterChar) { setStatus('Please select a player'); return; }
    sendCmd('//battle team ' + selectedRosterChar);
    setStatus('Team changed for ' + selectedRosterChar);
  }

  // -----------------------------------------------------------------------
  // Watch chat for status updates (via MutationObserver on chat-messages)
  // -----------------------------------------------------------------------
  function setupChatObserver() {
    const chatMessages = document.getElementById('chat-messages');
    if (!chatMessages) return;

    const observer = new MutationObserver(function(mutations) {
      // Look at newly added system messages
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (!node.classList) continue;
          if (!node.classList.contains('aol-system-message')) continue;

          // Extract text without the "OnlineHost:" prefix
          const text = node.textContent.replace(/^OnlineHost:\s*/, '').trim();

          if (text.includes('Battle Status')) {
            statusBuffer = [text];
            statusBuffering = true;
          } else if (statusBuffering) {
            if (text.startsWith('Team ') || text.match(/^\s*.+ - \w+ Lv\d+/)) {
              statusBuffer.push(text);
            } else {
              statusBuffering = false;
              updateRosterFromMessages(statusBuffer);
            }
          }
        }
      }
    });

    observer.observe(chatMessages, { childList: true });
  }

  // -----------------------------------------------------------------------
  // Init
  // -----------------------------------------------------------------------
  function init() {
    // Toolbar toggle
    ffeBtn.addEventListener('click', togglePanel);
    closeBtn.addEventListener('click', togglePanel);

    // Mode toggle
    modeToggle.addEventListener('click', toggleMode);

    // Tab switching
    tabs.forEach(t => {
      t.addEventListener('click', function() { switchTab(t.dataset.tab); });
    });

    // Setup tab
    btnCreate.addEventListener('click', doCreate);
    btnLoad.addEventListener('click', doLoad);
    btnSave.addEventListener('click', doSave);
    btnRemove.addEventListener('click', doRemove);
    btnClear.addEventListener('click', doClear);
    btnStart.addEventListener('click', doStart);
    btnEnd.addEventListener('click', doEnd);

    // Teams tab
    btnAssignTeam.addEventListener('click', doAssignTeam);

    // Shop tab
    shopCats.forEach(c => {
      c.addEventListener('click', function() { switchShopCategory(c.dataset.cat); });
    });
    btnBuy.addEventListener('click', doBuy);
    renderShopList();

    // Status tab
    btnRefreshStatus.addEventListener('click', refreshStatus);

    // Chat observer for auto-updates
    setupChatObserver();

    // --- Classic mode buttons ---
    var el;
    el = document.getElementById('gm-classic-newchar');
    if (el) el.addEventListener('click', function() { openDialog('gm-dlg-newchar'); });
    el = document.getElementById('gm-classic-loadchar');
    if (el) el.addEventListener('click', function() { openDialog('gm-dlg-loadchar'); });
    el = document.getElementById('gm-classic-equipshop');
    if (el) el.addEventListener('click', function() { openDialog('gm-dlg-equipshop'); });
    el = document.getElementById('gm-classic-itemshop');
    if (el) el.addEventListener('click', function() { openDialog('gm-dlg-itemshop'); });
    el = document.getElementById('gm-classic-savechar');
    if (el) el.addEventListener('click', classicSaveChar);
    el = document.getElementById('gm-classic-removechar');
    if (el) el.addEventListener('click', doRemove);
    el = document.getElementById('gm-classic-clearall');
    if (el) el.addEventListener('click', doClear);
    el = document.getElementById('gm-classic-team');
    if (el) el.addEventListener('click', classicTeamIncrement);

    el = document.getElementById('gm-classic-credits');
    if (el) el.addEventListener('click', function() { setStatus('Created by the FFE Team, 1998-2000'); });
    el = document.getElementById('gm-classic-exit');
    if (el) el.addEventListener('click', togglePanel);

    // Classic dialog buttons
    el = document.getElementById('gm-dlg-newchar-create');
    if (el) el.addEventListener('click', classicNewCharCreate);
    el = document.getElementById('gm-dlg-loadchar-confirm');
    if (el) el.addEventListener('click', classicLoadCharConfirm);
    el = document.getElementById('gm-dlg-equipshop-buy');
    if (el) el.addEventListener('click', function() { classicShopBuy('equipshop'); });
    el = document.getElementById('gm-dlg-itemshop-buy');
    if (el) el.addEventListener('click', function() { classicShopBuy('itemshop'); });

    // Dialog close buttons (all buttons with data-close)
    document.querySelectorAll('[data-close]').forEach(function(btn) {
      btn.addEventListener('click', function() { closeDialog(btn.dataset.close); });
    });


    // Make the panel and all VB3 dialogs draggable by their titlebars
    makeDraggable(panel, panel.querySelector('.gm-panel-titlebar'));
    dialogIds.forEach(function(id) {
      var dlg = document.getElementById(id);
      if (dlg) {
        var titlebar = dlg.querySelector('.gm-vb3-dialog-titlebar');
        if (titlebar) makeDraggable(dlg, titlebar);
      }
    });

    // Apply saved mode
    applyMode();

    setStatus('Ready');
  }

  // Also re-render classic player list when roster updates
  var origRenderStatusRoster = renderStatusRoster;
  renderStatusRoster = function() {
    origRenderStatusRoster();
    if (classicMode) renderClassicPlayerList();
  };

  // Expose init for chat.js to call with socket
  window.initGMPanel = function(s) {
    hookSocket(s);
    init();
  };
})();
