// ==========================================================================
// Private IM Window Manager
// ==========================================================================

const IMManager = (function() {
  // Map<screenName, { element, messagesEl, inputEl }>
  const openIMs = new Map();
  let imZIndex = 500;
  let imOffsetX = 40;
  let imOffsetY = 40;
  let imCount = 0;

  function openIM(screenName, socket, myName) {
    if (openIMs.has(screenName.toLowerCase())) {
      // Focus existing window
      const existing = openIMs.get(screenName.toLowerCase());
      existing.element.style.zIndex = ++imZIndex;
      existing.inputEl.focus();
      return;
    }

    const offsetX = 100 + (imCount % 6) * 30;
    const offsetY = 80 + (imCount % 6) * 30;
    imCount++;

    const win = document.createElement('div');
    win.className = 'win98-window aol-im-window';
    win.style.left = offsetX + 'px';
    win.style.top = offsetY + 'px';
    win.style.zIndex = ++imZIndex;

    win.innerHTML = `
      <div class="win98-titlebar im-titlebar">
        <span class="win98-titlebar-text">Instant Message - ${escapeHtml(screenName)}</span>
        <div class="win98-titlebar-buttons">
          <button class="win98-titlebar-btn im-close-btn">X</button>
        </div>
      </div>
      <div class="aol-im-body">
        <div class="win98-field aol-im-messages"></div>
        <div class="aol-im-input-area">
          <textarea class="win98-input aol-im-input" placeholder="Type message..."></textarea>
          <button class="win98-button aol-im-send-btn">Send</button>
        </div>
      </div>
    `;

    const container = document.getElementById('im-container');
    container.appendChild(win);

    const messagesEl = win.querySelector('.aol-im-messages');
    const inputEl = win.querySelector('.aol-im-input');
    const sendBtn = win.querySelector('.aol-im-send-btn');
    const closeBtn = win.querySelector('.im-close-btn');
    const titlebar = win.querySelector('.im-titlebar');

    const imData = {
      element: win,
      messagesEl,
      inputEl,
      screenName
    };
    openIMs.set(screenName.toLowerCase(), imData);

    // Send message
    function sendMessage() {
      const text = inputEl.value.trim();
      if (!text) return;
      socket.emit('private-message', { to: screenName, text });
      inputEl.value = '';
      inputEl.focus();
    }

    sendBtn.addEventListener('click', sendMessage);
    inputEl.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    // Close
    closeBtn.addEventListener('click', function() {
      container.removeChild(win);
      openIMs.delete(screenName.toLowerCase());
    });

    // Drag
    let isDragging = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;

    titlebar.addEventListener('mousedown', function(e) {
      if (e.target.closest('.win98-titlebar-btn')) return;
      isDragging = true;
      dragOffsetX = e.clientX - win.offsetLeft;
      dragOffsetY = e.clientY - win.offsetTop;
      win.style.zIndex = ++imZIndex;
    });

    document.addEventListener('mousemove', function(e) {
      if (!isDragging) return;
      win.style.left = (e.clientX - dragOffsetX) + 'px';
      win.style.top = (e.clientY - dragOffsetY) + 'px';
    });

    document.addEventListener('mouseup', function() {
      isDragging = false;
    });

    // Focus on click
    win.addEventListener('mousedown', function() {
      win.style.zIndex = ++imZIndex;
    });

    inputEl.focus();
  }

  function addMessage(screenName, fromName, text, timestamp) {
    // Determine which IM window to add to
    // If I sent it, the window is for the "to" person
    // If someone sent to me, the window is for the "from" person
    const key = screenName.toLowerCase();
    const im = openIMs.get(key);
    if (!im) return false; // no window open for this person

    const msgEl = document.createElement('div');
    msgEl.className = 'aol-chat-message';

    const time = new Date(timestamp);
    const timeStr = time.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

    msgEl.innerHTML = `<span class="username" style="color:#0000cc">${escapeHtml(fromName)}:</span> ${escapeHtml(text)}`;
    im.messagesEl.appendChild(msgEl);
    im.messagesEl.scrollTop = im.messagesEl.scrollHeight;
    return true;
  }

  function isOpen(screenName) {
    return openIMs.has(screenName.toLowerCase());
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  return {
    openIM,
    addMessage,
    isOpen
  };
})();
