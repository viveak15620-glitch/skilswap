/* ==========================================================================
   SKILLSWAP — My Sessions, Cancellation Refunds & Rating Engine
   ========================================================================== */

(function (global) {
  const SkillSwap = (global.SkillSwap = global.SkillSwap || {});

  let activeTab = 'Booked';

  function calculateRefund(booking) {
    const hoursLeft = SkillSwap.Utils.hoursUntil(booking.startTime);
    if (hoursLeft >= 2) {
      return {
        amount: booking.credits,
        percentage: 100,
        reason: 'Cancelled at least 2 hours before start time (100% refund).'
      };
    }
    const partial = Math.floor(booking.credits * 0.5);
    return {
      amount: partial,
      percentage: 50,
      reason: 'Cancelled less than 2 hours before start time (50% refund, rounded down).'
    };
  }

  function cancelSession(bookingId, actorId) {
    const state = SkillSwap.Storage.getState();
    const booking = state.bookings.find((b) => b.id === bookingId);

    if (!booking) {
      return { ok: false, error: 'Booking not found.' };
    }
    if (booking.learnerId !== actorId) {
      return { ok: false, error: 'Only the learner who booked this session can cancel it.' };
    }
    if (booking.status === 'Completed') {
      return { ok: false, error: 'A Completed session cannot be cancelled.' };
    }
    if (booking.status !== 'Booked') {
      return { ok: false, error: `Cannot cancel a session with status "${booking.status}".` };
    }

    const refund = calculateRefund(booking);
    booking.status = 'Cancelled';
    booking.cancelledAt = new Date().toISOString();
    booking.refundAmount = refund.amount;

    // Release the time slot so other learners can book it
    const offer = state.offers.find((o) => o.id === booking.offerId);
    if (offer) {
      const slot = offer.slots.find((s) => s.id === booking.slotId);
      if (slot) {
        slot.bookedBy = null;
        slot.bookingId = null;
      }
    }

    // Record refund in wallet ledger
    SkillSwap.Wallet.recordTransaction({
      memberId: actorId,
      type: 'Cancellation refund',
      amount: refund.amount,
      bookingId: booking.id,
      description: `Refund (${refund.percentage}%) for cancelled "${booking.skillTitle}"`
    });

    const learner = SkillSwap.Storage.getMemberById(actorId);
    SkillSwap.Storage.addNotification(
      actorId,
      `Session ${booking.id} cancelled. ${refund.amount} credit(s) refunded to your wallet.`
    );
    SkillSwap.Storage.addNotification(
      booking.mentorId,
      `${learner ? learner.name : 'Learner'} cancelled "${booking.skillTitle}" (${booking.id}). Slot reopened.`
    );

    SkillSwap.Storage.saveState(state);
    return { ok: true, refund };
  }

  function rateSession(bookingId, actorId, stars) {
    const numericStars = Number(stars);
    if (!Number.isInteger(numericStars) || numericStars < 1 || numericStars > 5) {
      return { ok: false, error: 'Rating must be a whole number between 1 and 5.' };
    }

    const state = SkillSwap.Storage.getState();
    const booking = state.bookings.find((b) => b.id === bookingId);

    if (!booking) {
      return { ok: false, error: 'Session not found.' };
    }
    if (booking.learnerId !== actorId) {
      return { ok: false, error: 'Only the learner can rate this session.' };
    }
    if (booking.status !== 'Completed') {
      return { ok: false, error: 'You can only rate a session after it is Completed.' };
    }
    if (booking.rating !== null) {
      return { ok: false, error: 'You have already rated this session.' };
    }

    booking.rating = numericStars;

    const offer = state.offers.find((o) => o.id === booking.offerId);
    if (offer) {
      offer.ratingSum = Number(offer.ratingSum || 0) + numericStars;
      offer.ratingCount = Number(offer.ratingCount || 0) + 1;
    }

    SkillSwap.Storage.saveState(state);
    return { ok: true, rating: numericStars };
  }

  function setActiveTab(tab) {
    activeTab = tab;
    document.querySelectorAll('[data-session-tab]').forEach((btn) => {
      const isSelected = btn.getAttribute('data-session-tab') === tab;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });
    renderSessions();
  }

  function renderSessions() {
    const state = SkillSwap.Storage.getState();
    const member = SkillSwap.Storage.getCurrentMember();
    const myBookings = state.bookings
      .filter((b) => b.learnerId === member.id)
      .slice()
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

    const counts = { Booked: 0, Completed: 0, Cancelled: 0 };
    myBookings.forEach((b) => {
      if (counts[b.status] !== undefined) counts[b.status]++;
    });

    document.getElementById('tab-count-booked').textContent = counts.Booked;
    document.getElementById('tab-count-completed').textContent = counts.Completed;
    document.getElementById('tab-count-cancelled').textContent = counts.Cancelled;

    const filtered = myBookings.filter((b) => b.status === activeTab);
    const listEl = document.getElementById('sessions-list');

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="card empty-state">
          <div class="empty-state-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
            </svg>
          </div>
          <h4>No ${activeTab === 'Booked' ? 'upcoming' : activeTab.toLowerCase()} sessions</h4>
          <p>${
            activeTab === 'Booked'
              ? 'Explore the Skill Marketplace to book a peer-taught session with your credits.'
              : `You don't have any ${activeTab.toLowerCase()} sessions yet.`
          }</p>
          ${
            activeTab === 'Booked'
              ? '<button type="button" class="btn btn-primary btn-sm" id="empty-explore-market-btn">Browse Marketplace</button>'
              : ''
          }
        </div>
      `;
      const exploreBtn = document.getElementById('empty-explore-market-btn');
      if (exploreBtn) {
        exploreBtn.addEventListener('click', () => SkillSwap.App.navigateTo('marketplace'));
      }
      return;
    }

    listEl.innerHTML = filtered
      .map((b) => {
        const mentor = SkillSwap.Storage.getMemberById(b.mentorId);
        const statusBadge = SkillSwap.Utils.getStatusBadgeClass(b.status);
        const statusLabel = b.status === 'Booked' ? 'Upcoming (Booked)' : b.status;

        let actionsHtml = '';
        if (b.status === 'Booked') {
          actionsHtml = `
            <button type="button" class="btn btn-danger-outline btn-sm" data-cancel-booking="${SkillSwap.Utils.escapeHTML(b.id)}">
              Cancel Session
            </button>
          `;
        } else if (b.status === 'Completed') {
          if (b.rating === null) {
            actionsHtml = `
              <div class="rating-box" aria-label="Rate this session">
                <span style="font-size:0.78rem;color:var(--text-muted);margin-right:4px;">Rate:</span>
                ${[1, 2, 3, 4, 5]
                  .map(
                    (star) => `
                    <button type="button" class="star-btn" data-rate-booking="${SkillSwap.Utils.escapeHTML(b.id)}" data-stars="${star}" title="Rate ${star} star${star > 1 ? 's' : ''}">
                      <svg viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                      </svg>
                    </button>
                  `
                  )
                  .join('')}
              </div>
            `;
          } else {
            actionsHtml = `
              <span class="badge badge-completed">Rated ${b.rating}/5 ★</span>
            `;
          }
        } else if (b.status === 'Cancelled') {
          actionsHtml = `
            <span class="badge badge-category">Refunded ${b.refundAmount ?? 0} cr</span>
          `;
        }

        return `
          <article class="session-card">
            <div class="session-main">
              <div class="session-top-row">
                <span class="mono-id">${SkillSwap.Utils.escapeHTML(b.id)}</span>
                <span class="badge ${statusBadge}">${statusLabel}</span>
              </div>
              <h4 class="session-title">${SkillSwap.Utils.escapeHTML(b.skillTitle)}</h4>
              <div class="session-meta-row">
                <span>Mentor: <strong>${SkillSwap.Utils.escapeHTML(mentor ? mentor.name : 'Unknown')}</strong></span>
                <span>${SkillSwap.Utils.formatDateTime(b.startTime)}</span>
                <span>${b.duration} mins</span>
                <span><strong>${b.credits}</strong> credit${b.credits > 1 ? 's' : ''}</span>
              </div>
            </div>
            <div class="session-actions">
              ${actionsHtml}
            </div>
          </article>
        `;
      })
      .join('');

    // Wire cancel buttons
    listEl.querySelectorAll('[data-cancel-booking]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bookingId = btn.getAttribute('data-cancel-booking');
        const booking = state.bookings.find((x) => x.id === bookingId);
        if (!booking) return;
        const preview = calculateRefund(booking);

        SkillSwap.Utils.showConfirmDialog({
          title: 'Cancel Booked Session?',
          message: `Are you sure you want to cancel "${booking.skillTitle}" (${booking.id})? The time slot will be released.`,
          detail: `${preview.reason} Refund amount: ${preview.amount} credit(s).`,
          confirmText: 'Confirm Cancellation',
          danger: true,
          onConfirm: () => {
            const res = cancelSession(bookingId, member.id);
            if (!res.ok) {
              SkillSwap.Utils.showToast(res.error, 'error');
            } else {
              SkillSwap.Utils.showToast(
                `Session ${bookingId} cancelled. ${res.refund.amount} credit(s) refunded.`
              );
            }
          }
        });
      });
    });

    // Wire star rating buttons
    listEl.querySelectorAll('[data-rate-booking]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bookingId = btn.getAttribute('data-rate-booking');
        const stars = Number(btn.getAttribute('data-stars'));
        const res = rateSession(bookingId, member.id, stars);
        if (!res.ok) {
          SkillSwap.Utils.showToast(res.error, 'error');
        } else {
          SkillSwap.Utils.showToast(`Thank you! Rated ${stars}/5 stars — offer rating updated.`);
        }
      });
    });
  }

  SkillSwap.Sessions = {
    calculateRefund,
    cancelSession,
    rateSession,
    setActiveTab,
    renderSessions
  };
})(window);
