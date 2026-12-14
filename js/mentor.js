/* ==========================================================================
   SKILLSWAP — Mentor Desk (Create Offers & Complete Eligible Sessions)
   ========================================================================== */

(function (global) {
  const SkillSwap = (global.SkillSwap = global.SkillSwap || {});

  let pendingSlots = [];

  function addPendingSlot(dateStr, timeStr) {
    if (!dateStr || !timeStr) {
      return { ok: false, error: 'Please select both a date and start time for the slot.' };
    }
    const iso = new Date(`${dateStr}T${timeStr}`).toISOString();
    if (Number.isNaN(new Date(iso).getTime())) {
      return { ok: false, error: 'Invalid date or time.' };
    }
    if (new Date(iso).getTime() <= Date.now()) {
      return { ok: false, error: 'Time slot must be in the future.' };
    }
    if (pendingSlots.some((s) => s === iso)) {
      return { ok: false, error: 'This exact time slot is already added.' };
    }
    pendingSlots.push(iso);
    pendingSlots.sort((a, b) => new Date(a) - new Date(b));
    renderPendingSlots();
    return { ok: true };
  }

  function removePendingSlot(index) {
    pendingSlots.splice(index, 1);
    renderPendingSlots();
  }

  function renderPendingSlots() {
    const container = document.getElementById('pending-slots-list');
    if (!container) return;
    if (pendingSlots.length === 0) {
      container.innerHTML = '<span style="font-size:0.78rem;color:var(--text-muted);">No time slots added yet.</span>';
      return;
    }
    container.innerHTML = pendingSlots
      .map(
        (iso, idx) => `
        <span class="slot-chip">
          ${SkillSwap.Utils.formatDateTime(iso)}
          <button type="button" data-remove-slot="${idx}" aria-label="Remove slot">&times;</button>
        </span>
      `
      )
      .join('');

    container.querySelectorAll('[data-remove-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        removePendingSlot(Number(btn.getAttribute('data-remove-slot')));
      });
    });
  }

  function createOffer({ title, category, level, duration, credits, description, slots, mentorId }) {
    const cleanTitle = (title || '').trim();
    if (!cleanTitle) {
      return { ok: false, error: 'Skill title is required.' };
    }
    if (!category) {
      return { ok: false, error: 'Please select a skill category.' };
    }
    if (!['Beginner', 'Intermediate', 'Advanced'].includes(level)) {
      return { ok: false, error: 'Please select a valid difficulty level.' };
    }
    const dur = Number(duration);
    if (![30, 60].includes(dur)) {
      return { ok: false, error: 'Duration must be 30 or 60 minutes.' };
    }
    const cred = Number(credits);
    if (!Number.isInteger(cred) || cred < 1 || cred > 5) {
      return { ok: false, error: 'Credit cost must be a whole number between 1 and 5.' };
    }
    if (!Array.isArray(slots) || slots.length === 0) {
      return { ok: false, error: 'Please add at least one valid future time slot.' };
    }
    const validSlots = slots.filter((iso) => new Date(iso).getTime() > Date.now());
    if (validSlots.length === 0) {
      return { ok: false, error: 'All time slots must be in the future.' };
    }

    const state = SkillSwap.Storage.getState();
    const offerId = `off-${Date.now()}`;

    const newOffer = {
      id: offerId,
      title: cleanTitle,
      mentorId,
      category,
      level,
      duration: dur,
      credits: cred,
      description: (description || '').trim() || `Interactive ${dur}-minute peer session on ${cleanTitle}.`,
      ratingSum: 0,
      ratingCount: 0,
      slots: validSlots.map((iso, i) => ({
        id: `slot-${offerId}-${i + 1}`,
        startTime: iso,
        bookedBy: null,
        bookingId: null
      }))
    };

    state.offers.unshift(newOffer);
    SkillSwap.Storage.saveState(state);
    return { ok: true, offer: newOffer };
  }

  function completeSession(bookingId, mentorId) {
    const state = SkillSwap.Storage.getState();
    const booking = state.bookings.find((b) => b.id === bookingId);

    if (!booking) {
      return { ok: false, error: 'Booking not found.' };
    }
    if (booking.mentorId !== mentorId) {
      return { ok: false, error: 'Only the assigned mentor can complete this session.' };
    }
    if (booking.status === 'Cancelled') {
      return { ok: false, error: 'Cannot complete a Cancelled session.' };
    }
    if (booking.status === 'Completed') {
      return { ok: false, error: 'This session has already been marked Completed.' };
    }
    if (Date.now() < new Date(booking.startTime).getTime()) {
      return {
        ok: false,
        error: `Cannot complete session before its scheduled start time (${SkillSwap.Utils.formatDateTime(booking.startTime)}).`
      };
    }

    booking.status = 'Completed';
    booking.completedAt = new Date().toISOString();

    const learner = SkillSwap.Storage.getMemberById(booking.learnerId);
    const mentor = SkillSwap.Storage.getMemberById(mentorId);

    // Mentor receives credits ONLY after session is marked Completed
    SkillSwap.Wallet.recordTransaction({
      memberId: mentorId,
      type: 'Teaching earnings',
      amount: booking.credits,
      bookingId: booking.id,
      description: `Taught "${booking.skillTitle}" to ${learner ? learner.name : 'Learner'}`
    });

    SkillSwap.Storage.addNotification(
      mentorId,
      `Session ${booking.id} completed! +${booking.credits} credit(s) added to your wallet.`
    );
    SkillSwap.Storage.addNotification(
      booking.learnerId,
      `${mentor ? mentor.name : 'Mentor'} marked "${booking.skillTitle}" (${booking.id}) Completed. You can now rate it in My Sessions.`
    );

    SkillSwap.Storage.saveState(state);
    return { ok: true, booking };
  }

  function renderMentorDesk() {
    const state = SkillSwap.Storage.getState();
    const member = SkillSwap.Storage.getCurrentMember();

    // Bookings on mentor's offers, sorted by session start time
    const mentorBookings = state.bookings
      .filter((b) => b.mentorId === member.id)
      .slice()
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

    document.getElementById('mentor-bookings-count').textContent = `${mentorBookings.length} booking${mentorBookings.length === 1 ? '' : 's'}`;

    const bookingsListEl = document.getElementById('mentor-bookings-list');
    if (mentorBookings.length === 0) {
      bookingsListEl.innerHTML = `
        <div class="empty-state">
          <h4>No learner bookings yet</h4>
          <p>When students book your skill offers, they will appear here sorted by start time.</p>
        </div>
      `;
    } else {
      bookingsListEl.innerHTML = mentorBookings
        .map((b) => {
          const learner = SkillSwap.Storage.getMemberById(b.learnerId);
          const statusBadge = SkillSwap.Utils.getStatusBadgeClass(b.status);
          const hasStarted = Date.now() >= new Date(b.startTime).getTime();

          let actionHtml = '';
          if (b.status === 'Booked') {
            actionHtml = `
              <button type="button" class="btn ${hasStarted ? 'btn-primary' : 'btn-outline'} btn-sm" data-complete-booking="${SkillSwap.Utils.escapeHTML(b.id)}">
                ${hasStarted ? 'Mark Completed' : 'Complete (Starts Later)'}
              </button>
            `;
          } else if (b.status === 'Completed') {
            actionHtml = `<span class="badge badge-completed">+${b.credits} cr earned</span>`;
          } else {
            actionHtml = `<span class="badge badge-cancelled">Cancelled</span>`;
          }

          return `
            <div class="mentor-booking-item">
              <div class="mentor-booking-info">
                <div class="session-top-row">
                  <span class="mono-id">${SkillSwap.Utils.escapeHTML(b.id)}</span>
                  <span class="badge ${statusBadge}">${b.status}</span>
                </div>
                <strong>${SkillSwap.Utils.escapeHTML(b.skillTitle)}</strong>
                <div class="session-meta-row">
                  <span>Learner: <strong>${SkillSwap.Utils.escapeHTML(learner ? learner.name : 'Student')}</strong></span>
                  <span>${SkillSwap.Utils.formatDateTime(b.startTime)}</span>
                  <span>${b.credits} cr</span>
                </div>
              </div>
              <div>${actionHtml}</div>
            </div>
          `;
        })
        .join('');

      bookingsListEl.querySelectorAll('[data-complete-booking]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const bookingId = btn.getAttribute('data-complete-booking');
          const res = completeSession(bookingId, member.id);
          if (!res.ok) {
            SkillSwap.Utils.showToast(res.error, 'error');
          } else {
            SkillSwap.Utils.showToast(
              `Session ${bookingId} marked Completed! +${res.booking.credits} credit(s) earned.`
            );
          }
        });
      });
    }

    // Mentor's published offers
    const myOffers = state.offers.filter((o) => o.mentorId === member.id);
    document.getElementById('mentor-offers-count').textContent = `${myOffers.length} offer${myOffers.length === 1 ? '' : 's'}`;

    const offersListEl = document.getElementById('mentor-offers-list');
    if (myOffers.length === 0) {
      offersListEl.innerHTML = `
        <div class="empty-state">
          <h4>No published offers</h4>
          <p>Use the form on the left to create your first skill offer.</p>
        </div>
      `;
    } else {
      offersListEl.innerHTML = myOffers
        .map((o) => {
          const openSlots = o.slots.filter((s) => s.bookedBy === null && new Date(s.startTime).getTime() > Date.now()).length;
          const avgRating = o.ratingCount > 0 ? (o.ratingSum / o.ratingCount).toFixed(1) : 'New';
          return `
            <div class="mentor-offer-item">
              <div class="mentor-offer-info">
                <div class="session-top-row">
                  <span class="badge badge-category">${SkillSwap.Utils.escapeHTML(o.category)}</span>
                  <span class="badge ${SkillSwap.Utils.getLevelBadgeClass(o.level)}">${SkillSwap.Utils.escapeHTML(o.level)}</span>
                </div>
                <strong>${SkillSwap.Utils.escapeHTML(o.title)}</strong>
                <div class="session-meta-row">
                  <span>${o.duration} mins</span>
                  <span>${o.credits} credit${o.credits > 1 ? 's' : ''}</span>
                  <span>Rating: ${avgRating}${o.ratingCount > 0 ? ` ★ (${o.ratingCount})` : ''}</span>
                </div>
              </div>
              <div>
                <span class="badge ${openSlots > 0 ? 'badge-completed' : 'badge-full'}">
                  ${openSlots > 0 ? `${openSlots} open slot${openSlots > 1 ? 's' : ''}` : 'Fully Booked'}
                </span>
              </div>
            </div>
          `;
        })
        .join('');
    }
  }

  function initMentorForm() {
    const form = document.getElementById('mentor-create-offer-form');
    const addSlotBtn = document.getElementById('add-slot-btn');
    const dateInput = document.getElementById('slot-date-input');
    const timeInput = document.getElementById('slot-time-input');
    const errorBox = document.getElementById('mentor-form-error');

    // Set sensible default date (tomorrow) & time
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    dateInput.value = tomorrow.toISOString().split('T')[0];
    timeInput.value = '16:00';
    renderPendingSlots();

    addSlotBtn.addEventListener('click', () => {
      errorBox.classList.add('hidden');
      const res = addPendingSlot(dateInput.value, timeInput.value);
      if (!res.ok) {
        errorBox.textContent = res.error;
        errorBox.classList.remove('hidden');
      }
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      errorBox.classList.add('hidden');

      const member = SkillSwap.Storage.getCurrentMember();
      const res = createOffer({
        title: document.getElementById('offer-title').value,
        category: document.getElementById('offer-category').value,
        level: document.getElementById('offer-level').value,
        duration: document.getElementById('offer-duration').value,
        credits: document.getElementById('offer-credits').value,
        description: document.getElementById('offer-description').value,
        slots: pendingSlots,
        mentorId: member.id
      });

      if (!res.ok) {
        errorBox.textContent = res.error;
        errorBox.classList.remove('hidden');
        SkillSwap.Utils.showToast(res.error, 'error');
        return;
      }

      form.reset();
      document.getElementById('offer-duration').value = '60';
      document.getElementById('offer-credits').value = '2';
      dateInput.value = tomorrow.toISOString().split('T')[0];
      timeInput.value = '16:00';
      pendingSlots = [];
      renderPendingSlots();

      SkillSwap.Utils.showToast(`Published "${res.offer.title}" to the Marketplace!`);
    });
  }

  SkillSwap.Mentor = {
    createOffer,
    completeSession,
    renderMentorDesk,
    initMentorForm
  };
})(window);
