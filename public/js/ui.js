// ==========================================================================
// UI Utilities - Window management, context menus, taskbar clock
// ==========================================================================

const UI = (function() {
  // -- Taskbar clock --
  function updateClock() {
    const el = document.getElementById('taskbar-clock');
    if (!el) return;
    const now = new Date();
    let h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    el.textContent = `${h}:${m} ${ampm}`;
  }

  // -- Context menu --
  let contextTarget = null;

  function showContextMenu(e, screenName) {
    e.preventDefault();
    contextTarget = screenName;
    const menu = document.getElementById('context-menu');
    menu.classList.remove('hidden');
    menu.style.left = e.clientX + 'px';
    menu.style.top = e.clientY + 'px';

    // Adjust if off-screen
    const rect = menu.getBoundingClientRect();
    if (rect.right > window.innerWidth) {
      menu.style.left = (window.innerWidth - rect.width - 4) + 'px';
    }
    if (rect.bottom > window.innerHeight) {
      menu.style.top = (window.innerHeight - rect.height - 4) + 'px';
    }
  }

  function hideContextMenu() {
    const menu = document.getElementById('context-menu');
    menu.classList.add('hidden');
  }

  function getContextTarget() {
    return contextTarget;
  }

  // -- Modal helpers --
  function showModal(id) {
    document.getElementById(id).classList.remove('hidden');
  }

  function hideModal(id) {
    document.getElementById(id).classList.add('hidden');
  }

  // -- View switching --
  function showView(viewId) {
    // viewId: 'room-browser' or 'chatroom'
    document.getElementById('room-browser').classList.remove('active');
    document.getElementById('chatroom').classList.remove('active');
    document.getElementById(viewId).classList.add('active');
  }

  // -- Init --
  function init() {
    updateClock();
    setInterval(updateClock, 30000);

    // Click anywhere hides context menu
    document.addEventListener('click', function(e) {
      if (!e.target.closest('.win98-context-menu')) {
        hideContextMenu();
      }
    });

    // Context menu item clicks
    document.getElementById('context-menu').addEventListener('click', function(e) {
      const item = e.target.closest('.win98-context-item');
      if (!item) return;
      const action = item.dataset.action;
      const target = getContextTarget();
      if (action && target) {
        document.dispatchEvent(new CustomEvent('context-action', {
          detail: { action, screenName: target }
        }));
      }
      hideContextMenu();
    });
  }

  return {
    init,
    showContextMenu,
    hideContextMenu,
    getContextTarget,
    showModal,
    hideModal,
    showView
  };
})();
