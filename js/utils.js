/* ==========================================================================
   SKILLSWAP — Utility Helpers
   ========================================================================== */

(function (global) {
  const SkillSwap = (global.SkillSwap = global.SkillSwap || {});

  function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateTime(isoString) {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return 'Invalid date';
    return d.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatDateOnly(isoString) {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  }

  function formatTimeRange(isoString, durationMinutes) {
    const start = new Date(isoString);
    if (Number.isNaN(start.getTime())) return '';
    const end = new Date(start.getTime() + durationMinutes * 60000);
    const opts = { hour: '2-digit', minute: '2-digit' };
    return `${start.toLocaleTimeString(undefined, opts)} – ${end.toLocaleTimeString(undefined, opts)}`;
  }

  function hoursUntil(isoString) {
    const target = new Date(isoString).getTime();
    return (target - Date.now()) / (1000 * 60 * 60);
  }

  function getLevelBadgeClass(level) {
    if (level === 'Beginner') return 'badge-beginner';
    if (level === 'Intermediate') return 'badge-intermediate';
    return 'badge-advanced';
  }

  function getStatusBadgeClass(status) {
    if (status === 'Booked') return 'badge-booked';
    if (status === 'Completed') return 'badge-completed';
    return 'badge-cancelled';
  }

  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'toast-error' : type === 'warning' ? 'toast-warning' : ''}`;
    toast.setAttribute('role', 'status');

    const iconSvg =
      type === 'error'
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>'
        : type === 'warning'
        ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/></svg>'
        : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#16a085" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><path d="M9 12l2 2 4-4"/></svg>';

    toast.innerHTML = `${iconSvg}<span>${escapeHTML(message)}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 180ms ease, transform 180ms ease';
      setTimeout(() => toast.remove(), 200);
    }, 3600);
  }

  function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (!el) return;
    el.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (!el) return;
    el.classList.add('hidden');
    const anyOpen = document.querySelector('.modal-overlay:not(.hidden)');
    if (!anyOpen) {
      document.body.style.overflow = '';
    }
  }

  function showConfirmDialog({ title, message, detail, confirmText = 'Confirm', danger = false, onConfirm }) {
    const titleEl = document.getElementById('confirm-modal-title');
    const msgEl = document.getElementById('confirm-modal-message');
    const detailEl = document.getElementById('confirm-modal-detail');
    const actionBtn = document.getElementById('confirm-modal-action');

    titleEl.textContent = title || 'Confirm Action';
    msgEl.textContent = message || 'Are you sure?';

    if (detail) {
      detailEl.textContent = detail;
      detailEl.classList.remove('hidden');
    } else {
      detailEl.classList.add('hidden');
    }

    actionBtn.textContent = confirmText;
    actionBtn.className = danger ? 'btn btn-danger' : 'btn btn-primary';

    const newBtn = actionBtn.cloneNode(true);
    actionBtn.parentNode.replaceChild(newBtn, actionBtn);

    newBtn.addEventListener('click', () => {
      closeModal('confirm-modal');
      if (typeof onConfirm === 'function') onConfirm();
    });

    openModal('confirm-modal');
  }

  SkillSwap.Utils = {
    escapeHTML,
    formatDateTime,
    formatDateOnly,
    formatTimeRange,
    hoursUntil,
    getLevelBadgeClass,
    getStatusBadgeClass,
    showToast,
    openModal,
    closeModal,
    showConfirmDialog
  };
})(window);
