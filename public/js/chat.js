// ==========================================================================
// Chatter98 - Main Chat Module
// Orchestrates Socket.IO, sign-on, rooms, messaging, profiles
// ==========================================================================

(function() {
  'use strict';

  const socket = io();

  // State
  let myScreenName = null;
  let currentRoom = null;
  let selectedUser = null;
  let ignoreList = [];
  let userColorMap = {};
  let userColorIndex = 0;
  let chatLog = [];

  // DOM refs
  const signonScreen = document.getElementById('signon-screen');
  const aolApp = document.getElementById('aol-app');
  const screennameInput = document.getElementById('screenname-input');
  const signonBtn = document.getElementById('signon-btn');
  const signonError = document.getElementById('signon-error');

  const roomList = document.getElementById('room-list');
  const chatMessages = document.getElementById('chat-messages');
  const chatInput = document.getElementById('chat-input');
  const btnSend = document.getElementById('btn-send');
  const btnLeaveRoom = document.getElementById('btn-leave-room');
  const peopleList = document.getElementById('people-list');
  const peopleCount = document.getElementById('people-count');
  const chatroomTitle = document.getElementById('chatroom-title');
  const chatroomUserCount = document.getElementById('chatroom-user-count');
  const mainTitleText = document.getElementById('main-title-text');
  const chatColor = document.getElementById('chat-color');
  const chatFontSize = document.getElementById('chat-font-size');

  // -----------------------------------------------------------------------
  // Helpers
  // -----------------------------------------------------------------------

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function formatChatText(text) {
    // Bold: *text*
    let formatted = text.replace(/\*([^*]+)\*/g, '<span class="chat-bold">$1</span>');
    // Italic: _text_
    formatted = formatted.replace(/_([^_]+)_/g, '<span class="chat-italic">$1</span>');
    return formatted;
  }

  function getUserColor(screenName) {
    const key = screenName.toLowerCase();
    if (!userColorMap[key]) {
      userColorMap[key] = userColorIndex++;
    }
    return 'user-color-' + (userColorMap[key] % 10);
  }

  function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function addChatLogEntry(from, text) {
    const time = new Date().toLocaleTimeString();
    chatLog.push(`[${time}] ${from}: ${text}`);
  }

  // -----------------------------------------------------------------------
  // Sign On
  // -----------------------------------------------------------------------

  function signOn() {
    const name = screennameInput.value.trim();
    if (!name) {
      signonError.textContent = 'Please enter a screen name.';
      return;
    }

    signonBtn.disabled = true;
    signonBtn.textContent = 'Connecting...';
    signonError.textContent = '';

    // Show dial-up connection screen
    const dialupScreen = document.getElementById('dialup-screen');
    const dialupStatus = document.getElementById('dialup-status');
    const dialupProgress = document.getElementById('dialup-progress-bar');
    const frames = [
      document.getElementById('dialup-frame-1'),
      document.getElementById('dialup-frame-2'),
      document.getElementById('dialup-frame-3')
    ];

    signonScreen.style.display = 'none';
    dialupScreen.style.display = 'flex';

    // Animate frames sequentially
    let frameIndex = 0;
    let cancelled = false;
    const frameInterval = setInterval(function() {
      frames.forEach(f => f.classList.remove('active'));
      frames[frameIndex].classList.add('active');
      frameIndex = (frameIndex + 1) % frames.length;
    }, 500);

    // Progress bar + status messages
    const statuses = [
      { at: 0, text: 'Dialing...', pct: 5 },
      { at: 500, text: 'Dialing 1-800-AOL-CHAT...', pct: 15 },
      { at: 1200, text: 'Checking password...', pct: 35 },
      { at: 2000, text: 'Connecting to America Online...', pct: 55 },
      { at: 2800, text: 'Loading AOL services...', pct: 75 },
      { at: 3500, text: 'Welcome!', pct: 100 }
    ];

    statuses.forEach(function(s) {
      setTimeout(function() {
        if (!cancelled) {
          dialupStatus.textContent = s.text;
          dialupProgress.style.width = s.pct + '%';
        }
      }, s.at);
    });

    // Track sign-on and modem completion
    let signedOn = false;
    let modemDone = false;
    let signOnResult = null;

    function tryFinishSignOn() {
      if (!signedOn || !modemDone || cancelled) return;
      if (signOnResult && signOnResult.ok) {
        myScreenName = signOnResult.screenName;
        clearInterval(frameInterval);
        dialupScreen.style.display = 'none';
        aolApp.classList.add('active');
        AOLSounds.welcome();
        UI.showView('room-browser');
      }
    }

    // Cancel button
    const cancelBtn = document.getElementById('dialup-cancel');
    function onCancel() {
      cancelled = true;
      clearInterval(frameInterval);
      dialupScreen.style.display = 'none';
      signonScreen.style.display = 'flex';
      signonBtn.disabled = false;
      signonBtn.textContent = 'Sign On';
      cancelBtn.removeEventListener('click', onCancel);
    }
    cancelBtn.addEventListener('click', onCancel);

    // Play real modem sound
    AOLSounds.modemConnect(function() {
      modemDone = true;
      tryFinishSignOn();
    });

    socket.emit('sign-on', { screenName: name }, function(result) {
      if (result.ok) {
        signOnResult = result;
        signedOn = true;
        tryFinishSignOn();
      } else {
        cancelled = true;
        clearInterval(frameInterval);
        dialupScreen.style.display = 'none';
        signonScreen.style.display = 'flex';
        signonError.textContent = result.error;
        signonBtn.disabled = false;
        signonBtn.textContent = 'Sign On';
      }
    });
  }

  signonBtn.addEventListener('click', signOn);
  screennameInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') signOn();
  });

  // -----------------------------------------------------------------------
  // Room Browser
  // -----------------------------------------------------------------------

  let selectedRoom = null;

  socket.on('room-list', function(rooms) {
    renderRoomList(rooms);
  });

  function renderRoomList(rooms) {
    roomList.innerHTML = '';
    rooms.forEach(function(room) {
      const item = document.createElement('div');
      item.className = 'win98-listbox-item aol-room-list-item';
      item.innerHTML = `
        <span>${escapeHtml(room.name)}</span>
        <span class="aol-room-list-item-count">(${room.userCount}/${room.maxUsers})</span>
      `;
      item.addEventListener('click', function() {
        // Deselect others
        roomList.querySelectorAll('.win98-listbox-item').forEach(el => el.classList.remove('selected'));
        item.classList.add('selected');
        selectedRoom = room.name;
      });
      item.addEventListener('dblclick', function() {
        joinRoom(room.name);
      });
      roomList.appendChild(item);
    });
  }

  // Join Room
  document.getElementById('btn-join-room').addEventListener('click', function() {
    if (selectedRoom) joinRoom(selectedRoom);
  });

  function joinRoom(roomName, isPrivate) {
    socket.emit('join-room', {
      roomName: roomName,
      isPrivate: !!isPrivate
    }, function(result) {
      if (result.ok) {
        currentRoom = result.roomName;
        chatMessages.innerHTML = '';
        chatLog = [];
        chatroomTitle.textContent = result.roomName;
        mainTitleText.textContent = 'AOL - ' + result.roomName;
        UI.showView('chatroom');
        chatInput.focus();
      } else {
        alert(result.error);
      }
    });
  }

  // Leave Room
  btnLeaveRoom.addEventListener('click', function() {
    socket.emit('leave-room');
    currentRoom = null;
    UI.showView('room-browser');
  });

  // Create Room
  document.getElementById('btn-create-room').addEventListener('click', function() {
    document.getElementById('new-room-name').value = '';
    document.getElementById('new-room-topic').value = '';
    document.getElementById('new-room-private').checked = false;
    document.getElementById('create-room-error').textContent = '';
    UI.showModal('create-room-modal');
    document.getElementById('new-room-name').focus();
  });

  document.getElementById('create-room-ok').addEventListener('click', function() {
    const name = document.getElementById('new-room-name').value.trim();
    const topic = document.getElementById('new-room-topic').value.trim();
    const isPrivate = document.getElementById('new-room-private').checked;

    if (!name) {
      document.getElementById('create-room-error').textContent = 'Please enter a room name.';
      return;
    }

    socket.emit('create-room', { roomName: name, topic: topic, isPrivate: isPrivate }, function(result) {
      if (result.ok) {
        UI.hideModal('create-room-modal');
        joinRoom(result.roomName, isPrivate);
      } else {
        document.getElementById('create-room-error').textContent = result.error;
      }
    });
  });

  document.getElementById('create-room-cancel').addEventListener('click', function() {
    UI.hideModal('create-room-modal');
  });
  document.getElementById('create-room-close').addEventListener('click', function() {
    UI.hideModal('create-room-modal');
  });

  // Private Room
  document.getElementById('btn-private-room').addEventListener('click', function() {
    document.getElementById('private-room-name').value = '';
    document.getElementById('private-room-error').textContent = '';
    UI.showModal('private-room-modal');
    document.getElementById('private-room-name').focus();
  });

  document.getElementById('private-room-ok').addEventListener('click', function() {
    const name = document.getElementById('private-room-name').value.trim();
    if (!name) {
      document.getElementById('private-room-error').textContent = 'Please enter a room name.';
      return;
    }
    UI.hideModal('private-room-modal');
    joinRoom(name, true);
  });

  document.getElementById('private-room-cancel').addEventListener('click', function() {
    UI.hideModal('private-room-modal');
  });
  document.getElementById('private-room-close').addEventListener('click', function() {
    UI.hideModal('private-room-modal');
  });

  // -----------------------------------------------------------------------
  // Chat Messages
  // -----------------------------------------------------------------------

  function sendMessage() {
    const text = chatInput.value.trim();
    if (!text || !currentRoom) return;

    socket.emit('chat-message', {
      text: text,
      color: chatColor.value !== '#000000' ? chatColor.value : null,
      fontSize: chatFontSize.value !== '12' ? chatFontSize.value : null
    });

    chatInput.value = '';
    chatInput.focus();
  }

  btnSend.addEventListener('click', sendMessage);
  chatInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  socket.on('chat-message', function(data) {
    // Check ignore list
    if (ignoreList.includes(data.from.toLowerCase())) return;

    const msgEl = document.createElement('div');
    msgEl.className = 'aol-chat-message';

    const colorClass = getUserColor(data.from);
    let textStyle = '';
    if (data.color) textStyle += `color:${escapeHtml(data.color)};`;
    if (data.fontSize) textStyle += `font-size:${escapeHtml(data.fontSize)}px;`;

    const formattedText = formatChatText(escapeHtml(data.text));

    msgEl.innerHTML = `<span class="username ${colorClass}">${escapeHtml(data.from)}:</span> <span class="msg-text" style="${textStyle}">${formattedText}</span>`;
    chatMessages.appendChild(msgEl);
    addChatLogEntry(data.from, data.text);
    scrollToBottom();
  });

  // System messages (OnlineHost)
  socket.on('system-message', function(data) {
    const msgEl = document.createElement('div');

    // Check if it's a roll result
    const isRoll = data.text && data.text.includes(' rolled ');
    if (isRoll) {
      msgEl.className = 'aol-roll-message';
    } else {
      msgEl.className = 'aol-system-message';
    }

    msgEl.innerHTML = `<span class="system-label">${escapeHtml(data.from)}:</span> ${escapeHtml(data.text)}`;
    chatMessages.appendChild(msgEl);
    addChatLogEntry(data.from, data.text);
    scrollToBottom();

    // Play door sounds
    if (data.text.includes('has entered the room')) {
      AOLSounds.doorOpen();
    } else if (data.text.includes('has left the room')) {
      AOLSounds.doorClose();
    }
  });

  // -----------------------------------------------------------------------
  // User List
  // -----------------------------------------------------------------------

  socket.on('user-list', function(users) {
    peopleList.innerHTML = '';
    peopleCount.textContent = users.length;
    chatroomUserCount.textContent = `(${users.length})`;

    users.forEach(function(user) {
      const item = document.createElement('div');
      item.className = 'win98-listbox-item aol-people-list-item';

      let warning = '';
      if (user.warningLevel > 0) {
        warning = ` <span class="aol-warning-badge">(${user.warningLevel}%)</span>`;
      }

      item.innerHTML = escapeHtml(user.screenName) + warning;

      item.addEventListener('click', function() {
        peopleList.querySelectorAll('.aol-people-list-item').forEach(el => el.classList.remove('selected'));
        item.classList.add('selected');
        selectedUser = user.screenName;
      });

      item.addEventListener('dblclick', function() {
        if (user.screenName !== myScreenName) {
          IMManager.openIM(user.screenName, socket, myScreenName);
          AOLSounds.imReceived();
        }
      });

      item.addEventListener('contextmenu', function(e) {
        if (user.screenName !== myScreenName) {
          selectedUser = user.screenName;
          UI.showContextMenu(e, user.screenName);
        }
      });

      peopleList.appendChild(item);
    });
  });

  // -----------------------------------------------------------------------
  // Private IMs
  // -----------------------------------------------------------------------

  socket.on('private-message', function(data) {
    // Determine the other person
    const otherPerson = data.from === myScreenName ? data.to : data.from;

    // If ignore
    if (ignoreList.includes(data.from.toLowerCase())) return;

    // Auto-open IM window if someone messages me
    if (data.from !== myScreenName && !IMManager.isOpen(otherPerson)) {
      IMManager.openIM(otherPerson, socket, myScreenName);
      AOLSounds.imReceived();
    }

    IMManager.addMessage(otherPerson, data.from, data.text, data.timestamp);
  });

  // -----------------------------------------------------------------------
  // People Panel Buttons
  // -----------------------------------------------------------------------

  document.getElementById('btn-get-info').addEventListener('click', function() {
    if (selectedUser) showProfile(selectedUser);
  });

  document.getElementById('btn-send-im').addEventListener('click', function() {
    if (selectedUser && selectedUser !== myScreenName) {
      IMManager.openIM(selectedUser, socket, myScreenName);
    }
  });

  document.getElementById('btn-ignore').addEventListener('click', function() {
    if (selectedUser && selectedUser !== myScreenName) {
      toggleIgnore(selectedUser);
    }
  });

  document.getElementById('btn-warn').addEventListener('click', function() {
    if (selectedUser && selectedUser !== myScreenName) {
      warnUser(selectedUser);
    }
  });

  // -----------------------------------------------------------------------
  // Context Menu Actions
  // -----------------------------------------------------------------------

  document.addEventListener('context-action', function(e) {
    const { action, screenName } = e.detail;
    switch (action) {
      case 'get-info':
        showProfile(screenName);
        break;
      case 'send-im':
        IMManager.openIM(screenName, socket, myScreenName);
        break;
      case 'ignore':
        toggleIgnore(screenName);
        break;
      case 'warn':
        warnUser(screenName);
        break;
    }
  });

  // -----------------------------------------------------------------------
  // Profiles
  // -----------------------------------------------------------------------

  function showProfile(screenName) {
    socket.emit('get-profile', { screenName: screenName }, function(result) {
      if (!result.ok) return;

      const body = document.getElementById('profile-body');
      document.getElementById('profile-title').textContent = 'Profile: ' + result.screenName;

      body.innerHTML = `
        <div class="aol-profile-field">
          <span class="aol-profile-label">Screen Name:</span>
          <span class="aol-profile-value">${escapeHtml(result.screenName)}</span>
        </div>
        <div class="aol-profile-field">
          <span class="aol-profile-label">Location:</span>
          <span class="aol-profile-value">${escapeHtml(result.profile.location) || '<i>Not specified</i>'}</span>
        </div>
        <div class="aol-profile-field">
          <span class="aol-profile-label">Hobbies:</span>
          <span class="aol-profile-value">${escapeHtml(result.profile.hobbies) || '<i>Not specified</i>'}</span>
        </div>
        <div class="aol-profile-field">
          <span class="aol-profile-label">Occupation:</span>
          <span class="aol-profile-value">${escapeHtml(result.profile.occupation) || '<i>Not specified</i>'}</span>
        </div>
        <div class="aol-profile-field">
          <span class="aol-profile-label">Quote:</span>
          <span class="aol-profile-value">${escapeHtml(result.profile.quote) || '<i>Not specified</i>'}</span>
        </div>
        <div class="aol-profile-field">
          <span class="aol-profile-label">Warning:</span>
          <span class="aol-profile-value">${result.warningLevel}%</span>
        </div>
      `;
      UI.showModal('profile-modal');
    });
  }

  document.getElementById('profile-ok').addEventListener('click', function() {
    UI.hideModal('profile-modal');
  });
  document.getElementById('profile-close').addEventListener('click', function() {
    UI.hideModal('profile-modal');
  });

  // My Profile (editable)
  document.getElementById('menu-my-profile').addEventListener('click', function() {
    document.getElementById('my-profile-name').textContent = myScreenName;
    UI.showModal('my-profile-modal');
  });

  document.getElementById('my-profile-save').addEventListener('click', function() {
    socket.emit('update-profile', {
      location: document.getElementById('my-profile-location').value,
      hobbies: document.getElementById('my-profile-hobbies').value,
      occupation: document.getElementById('my-profile-occupation').value,
      quote: document.getElementById('my-profile-quote').value
    });
    UI.hideModal('my-profile-modal');
  });

  document.getElementById('my-profile-cancel').addEventListener('click', function() {
    UI.hideModal('my-profile-modal');
  });
  document.getElementById('my-profile-close').addEventListener('click', function() {
    UI.hideModal('my-profile-modal');
  });

  // -----------------------------------------------------------------------
  // Ignore / Warn
  // -----------------------------------------------------------------------

  function toggleIgnore(screenName) {
    const key = screenName.toLowerCase();
    if (ignoreList.includes(key)) {
      ignoreList = ignoreList.filter(n => n !== key);
      socket.emit('unignore-user', { screenName: screenName });
    } else {
      ignoreList.push(key);
      socket.emit('ignore-user', { screenName: screenName });
    }
  }

  function warnUser(screenName) {
    if (!confirm(`Are you sure you want to warn ${screenName}?`)) return;
    socket.emit('warn-user', { screenName: screenName }, function(result) {
      if (!result.ok) {
        alert(result.error || 'Could not warn user.');
      }
    });
  }

  // -----------------------------------------------------------------------
  // Menu Actions
  // -----------------------------------------------------------------------

  // Save Chat Log
  document.getElementById('menu-save-log').addEventListener('click', function() {
    if (chatLog.length === 0) {
      alert('No chat history to save.');
      return;
    }
    const blob = new Blob([chatLog.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chatlog_${currentRoom || 'aol'}_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  });

  // Sign Off
  document.getElementById('menu-sign-off').addEventListener('click', function() {
    if (confirm('Sign off from AOL?')) {
      AOLSounds.goodbye();
      socket.disconnect();
      setTimeout(function() { window.location.reload(); }, 1500);
    }
  });

  // People Connection (back to room browser)
  document.getElementById('menu-people-connection').addEventListener('click', function() {
    if (currentRoom) {
      socket.emit('leave-room');
      currentRoom = null;
    }
    UI.showView('room-browser');
  });

  document.getElementById('menu-chat-room-list').addEventListener('click', function() {
    if (currentRoom) {
      socket.emit('leave-room');
      currentRoom = null;
    }
    UI.showView('room-browser');
  });

  document.getElementById('menu-private-room').addEventListener('click', function() {
    document.getElementById('private-room-name').value = '';
    document.getElementById('private-room-error').textContent = '';
    UI.showModal('private-room-modal');
  });

  // Toolbar shortcuts
  document.getElementById('toolbar-rooms').addEventListener('click', function() {
    if (currentRoom) {
      socket.emit('leave-room');
      currentRoom = null;
    }
    UI.showView('room-browser');
  });

  // -----------------------------------------------------------------------
  // Kicked
  // -----------------------------------------------------------------------

  socket.on('kicked', function(reason) {
    alert(reason || 'You have been disconnected.');
    window.location.reload();
  });

  // -----------------------------------------------------------------------
  // Connection status
  // -----------------------------------------------------------------------

  socket.on('disconnect', function() {
    // Show reconnection message
    const msgEl = document.createElement('div');
    msgEl.className = 'aol-system-message';
    msgEl.innerHTML = '<span class="system-label">OnlineHost:</span> Connection lost. Attempting to reconnect...';
    if (chatMessages) {
      chatMessages.appendChild(msgEl);
      scrollToBottom();
    }
  });

  socket.on('connect', function() {
    // If we were signed in and reconnected, we need to re-sign on
    if (myScreenName && !socket.connected) {
      // The socket.io client auto-reconnects, but we lose server state
    }
  });

  // -----------------------------------------------------------------------
  // Init
  // -----------------------------------------------------------------------

  UI.init();
  if (window.initGMPanel) window.initGMPanel(socket);
  screennameInput.focus();
})();
