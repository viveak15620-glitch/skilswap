/* ==========================================================================
   SKILLSWAP — Centralized State & LocalStorage Persistence
   ========================================================================== */

(function (global) {
  const SkillSwap = (global.SkillSwap = global.SkillSwap || {});
  const STORAGE_KEY = 'skillswap_platform_state_v1';

  let state = null;
  let storageAvailable = true;
  const listeners = new Set();

  function safeReadStorage() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.members) || !Array.isArray(parsed.offers)) {
        return null;
      }
      return parsed;
    } catch (err) {
      storageAvailable = false;
      return null;
    }
  }

  function safeWriteStorage(nextState) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
      return true;
    } catch (err) {
      storageAvailable = false;
      return false;
    }
  }

  function init() {
    const existing = safeReadStorage();
    if (existing) {
      state = existing;
    } else {
      state = SkillSwap.Data.createSeedState();
      safeWriteStorage(state);
    }
    return { ok: storageAvailable, state };
  }

  function getState() {
    if (!state) {
      init();
    }
    return state;
  }

  function saveState(nextState) {
    state = nextState;
    safeWriteStorage(state);
    listeners.forEach((fn) => {
      try {
        fn(state);
      } catch (e) {
        console.error('State subscriber error:', e);
      }
    });
  }

  function resetDemo() {
    const fresh = SkillSwap.Data.createSeedState();
    saveState(fresh);
    return fresh;
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function getMemberById(memberId) {
    return getState().members.find((m) => m.id === memberId) || null;
  }

  function getCurrentMember() {
    const s = getState();
    return getMemberById(s.currentMemberId) || s.members[0];
  }

  function setCurrentMember(memberId) {
    const s = getState();
    if (!s.members.some((m) => m.id === memberId)) return false;
    s.currentMemberId = memberId;
    saveState(s);
    return true;
  }

  function addNotification(memberId, message) {
    const s = getState();
    s.notifications.unshift({
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      memberId,
      message,
      timestamp: new Date().toISOString(),
      read: false
    });
    if (s.notifications.length > 40) {
      s.notifications = s.notifications.slice(0, 40);
    }
  }

  function markNotificationsRead(memberId) {
    const s = getState();
    let changed = false;
    s.notifications.forEach((n) => {
      if (n.memberId === memberId && !n.read) {
        n.read = true;
        changed = true;
      }
    });
    if (changed) saveState(s);
  }

  SkillSwap.Storage = {
    init,
    getState,
    saveState,
    resetDemo,
    subscribe,
    getMemberById,
    getCurrentMember,
    setCurrentMember,
    addNotification,
    markNotificationsRead
  };
})(window);
