/* ==========================================================================
   SKILLSWAP — Skill Marketplace & Offer Booking Modal
   ========================================================================== */

(function (global) {
  const SkillSwap = (global.SkillSwap = global.SkillSwap || {});

  let selectedOfferId = null;
  let selectedSlotId = null;

  function getOpenSlots(offer) {
    const now = Date.now();
    return offer.slots
      .filter((s) => s.bookedBy === null && new Date(s.startTime).getTime() > now)
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
  }

  function getAverageRating(offer) {
    if (!offer.ratingCount || offer.ratingCount === 0) return 0;
    return offer.ratingSum / offer.ratingCount;
  }

  function populateCategoryFilter() {
    const select = document.getElementById('filter-category');
    if (!select) return;
    const current = select.value || 'all';
    const state = SkillSwap.Storage.getState();
    const categories = Array.from(new Set([...SkillSwap.Data.CATEGORIES, ...state.offers.map((o) => o.category)]));

    select.innerHTML =
      '<option value="all">All Categories</option>' +
      categories.map((c) => `<option value="${SkillSwap.Utils.escapeHTML(c)}">${SkillSwap.Utils.escapeHTML(c)}</option>`).join('');
    select.value = categories.includes(current) || current === 'all' ? current : 'all';

    const chipsWrap = document.getElementById('market-category-chips');
    if (chipsWrap) {
      const activeCat = select.value;
      const chipItems = ['all', ...categories];
      chipsWrap.innerHTML = chipItems
        .map((c) => {
          const label = c === 'all' ? 'All Skills' : c;
          const isActive = activeCat === c;
          return `<button type="button" class="category-chip ${isActive ? 'active' : ''}" data-chip-cat="${SkillSwap.Utils.escapeHTML(c)}">${SkillSwap.Utils.escapeHTML(label)}</button>`;
        })
        .join('');

      chipsWrap.querySelectorAll('[data-chip-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          select.value = btn.getAttribute('data-chip-cat');
          renderMarketplace();
        });
      });
    }
  }

  function getFilteredOffers() {
    const state = SkillSwap.Storage.getState();
    const query = (document.getElementById('market-search')?.value || '').trim().toLowerCase();
    const category = document.getElementById('filter-category')?.value || 'all';
    const level = document.getElementById('filter-level')?.value || 'all';
    const sortBy = document.getElementById('sort-offers')?.value || 'rating-desc';

    let list = state.offers.filter((offer) => {
      const mentor = SkillSwap.Storage.getMemberById(offer.mentorId);
      const mentorName = mentor ? mentor.name.toLowerCase() : '';
      const matchesQuery =
        !query ||
        offer.title.toLowerCase().includes(query) ||
        mentorName.includes(query) ||
        offer.category.toLowerCase().includes(query);

      const matchesCategory = category === 'all' || offer.category === category;
      const matchesLevel = level === 'all' || offer.level === level;

      return matchesQuery && matchesCategory && matchesLevel;
    });

    list.sort((a, b) => {
      if (sortBy === 'credits-asc') return a.credits - b.credits;
      if (sortBy === 'credits-desc') return b.credits - a.credits;
      if (sortBy === 'slots-desc') return getOpenSlots(b).length - getOpenSlots(a).length;
      return getAverageRating(b) - getAverageRating(a);
    });

    return list;
  }

  function renderMarketplace() {
    populateCategoryFilter();
    const state = SkillSwap.Storage.getState();
    const member = SkillSwap.Storage.getCurrentMember();
    const offers = getFilteredOffers();

    const totalOpenSlots = state.offers.reduce((sum, o) => sum + getOpenSlots(o).length, 0);
    document.getElementById('stat-total-offers').textContent = state.offers.length;
    document.getElementById('stat-open-slots').textContent = totalOpenSlots;
    document.getElementById('marketplace-results-count').textContent = `Showing ${offers.length} of ${state.offers.length} skill offers`;

    const grid = document.getElementById('marketplace-grid');
    if (offers.length === 0) {
      grid.innerHTML = `
        <div class="card empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
            </svg>
          </div>
          <h4>No skill offers match your filters</h4>
          <p>Try clearing your search query or switching category and difficulty filters.</p>
          <button type="button" class="btn btn-outline btn-sm" id="empty-reset-filters-btn">Reset Filters</button>
        </div>
      `;
      const resetBtn = document.getElementById('empty-reset-filters-btn');
      if (resetBtn) resetBtn.addEventListener('click', clearFilters);
      return;
    }

    grid.innerHTML = offers
      .map((offer, index) => {
        const mentor = SkillSwap.Storage.getMemberById(offer.mentorId);
        const openSlots = getOpenSlots(offer);
        const isFullyBooked = openSlots.length === 0;
        const isOwnOffer = offer.mentorId === member.id;
        const avg = getAverageRating(offer);
        const ratingText = offer.ratingCount > 0 ? avg.toFixed(1) : 'New';
        const isFeatured = index === 0 || (index % 5 === 0 && offers.length > 3);
        const delayMs = Math.min(index * 45, 360);

        let statusBadge = '';
        if (isOwnOffer) {
          statusBadge = '<span class="badge badge-own">Your Offer</span>';
        } else if (isFullyBooked) {
          statusBadge = '<span class="badge badge-full">Fully Booked</span>';
        }

        const btnDisabled = isFullyBooked || isOwnOffer;
        const btnLabel = isOwnOffer
          ? 'Your Offer'
          : isFullyBooked
          ? 'Fully Booked'
          : 'View & Book';

        return `
          <article class="offer-card ${isFeatured ? 'is-featured' : ''}" style="--card-delay:${delayMs}ms" data-offer-card="${SkillSwap.Utils.escapeHTML(offer.id)}">
            <div class="offer-card-top">
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <span class="badge badge-category">${SkillSwap.Utils.escapeHTML(offer.category)}</span>
                <span class="badge ${SkillSwap.Utils.getLevelBadgeClass(offer.level)}">${SkillSwap.Utils.escapeHTML(offer.level)}</span>
              </div>
              ${statusBadge}
            </div>

            <h4 class="offer-title">${SkillSwap.Utils.escapeHTML(offer.title)}</h4>
            <p class="offer-desc-preview">${SkillSwap.Utils.escapeHTML(offer.description)}</p>

            <div class="offer-mentor-row">
              <span class="mentor-mini-avatar">${SkillSwap.Utils.escapeHTML(mentor ? mentor.avatar : '?')}</span>
              <span class="offer-mentor-name">${SkillSwap.Utils.escapeHTML(mentor ? mentor.name : 'Mentor')}</span>
              <span class="offer-rating" title="Average rating">
                <svg class="star-icon" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
                ${ratingText}
                ${offer.ratingCount > 0 ? `<span class="offer-rating-count">(${offer.ratingCount})</span>` : ''}
              </span>
            </div>

            <div class="offer-meta-row">
              <span class="offer-meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
                </svg>
                ${offer.duration} mins
              </span>
              <span class="offer-meta-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
                </svg>
                ${isFullyBooked ? '0 open slots' : `${openSlots.length} open slot${openSlots.length > 1 ? 's' : ''}`}
              </span>
            </div>

            <div class="offer-card-footer">
              <div class="offer-cost">
                <span class="offer-cost-num">${offer.credits}</span>
                <span class="offer-cost-lbl">credit${offer.credits > 1 ? 's' : ''}</span>
              </div>
              <button
                type="button"
                class="btn ${btnDisabled ? 'btn-outline' : 'btn-primary'} btn-sm"
                data-open-offer="${SkillSwap.Utils.escapeHTML(offer.id)}"
                ${btnDisabled ? 'disabled' : ''}
              >
                ${btnLabel}
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-offer-card]').forEach((card) => {
      card.addEventListener('click', () => {
        openOfferModal(card.getAttribute('data-offer-card'));
      });

      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        const rotX = (-y * 7).toFixed(2);
        const rotY = (x * 7).toFixed(2);
        card.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-6px)`;
      });

      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  function openOfferModal(offerId) {
    const state = SkillSwap.Storage.getState();
    const offer = state.offers.find((o) => o.id === offerId);
    if (!offer) return;

    selectedOfferId = offer.id;
    selectedSlotId = null;

    const mentor = SkillSwap.Storage.getMemberById(offer.mentorId);
    const member = SkillSwap.Storage.getCurrentMember();
    const isOwnOffer = offer.mentorId === member.id;
    const avg = getAverageRating(offer);

    document.getElementById('offer-modal-badges').innerHTML = `
      <span class="badge badge-category">${SkillSwap.Utils.escapeHTML(offer.category)}</span>
      <span class="badge ${SkillSwap.Utils.getLevelBadgeClass(offer.level)}">${SkillSwap.Utils.escapeHTML(offer.level)}</span>
      ${isOwnOffer ? '<span class="badge badge-own">Your Offer</span>' : ''}
    `;
    document.getElementById('offer-modal-title').textContent = offer.title;

    const sortedSlots = offer.slots
      .filter((s) => new Date(s.startTime).getTime() > Date.now() || s.bookedBy !== null)
      .slice()
      .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

    const bodyEl = document.getElementById('offer-modal-body');
    bodyEl.innerHTML = `
      <p style="color:var(--text-secondary);font-size:0.94rem;">${SkillSwap.Utils.escapeHTML(offer.description)}</p>

      <div class="offer-detail-summary">
        <div class="offer-detail-metric">
          <span>Mentor</span>
          <strong>${SkillSwap.Utils.escapeHTML(mentor ? mentor.name : 'Mentor')}</strong>
        </div>
        <div class="offer-detail-metric">
          <span>Duration &amp; Cost</span>
          <strong>${offer.duration} mins · ${offer.credits} credit${offer.credits > 1 ? 's' : ''}</strong>
        </div>
        <div class="offer-detail-metric">
          <span>Rating</span>
          <strong>${offer.ratingCount > 0 ? `${avg.toFixed(1)} ★ (${offer.ratingCount})` : 'New Offer'}</strong>
        </div>
      </div>

      <div>
        <strong style="font-size:0.9rem;">Select an Available Time Slot (Next 7 Days)</strong>
        <div class="slots-grid" id="modal-slots-grid">
          ${
            sortedSlots.length === 0
              ? '<p style="color:var(--text-muted);font-size:0.86rem;">No upcoming slots available.</p>'
              : sortedSlots
                  .map((slot) => {
                    const isPast = new Date(slot.startTime).getTime() <= Date.now();
                    const isBooked = slot.bookedBy !== null;
                    const disabled = isPast || isBooked || isOwnOffer;
                    const statusLabel = isBooked ? 'Booked' : isPast ? 'Past' : 'Available';

                    return `
                      <button
                        type="button"
                        class="slot-option"
                        data-slot-id="${SkillSwap.Utils.escapeHTML(slot.id)}"
                        ${disabled ? 'disabled' : ''}
                      >
                        <span class="slot-option-date">${SkillSwap.Utils.formatDateOnly(slot.startTime)}</span>
                        <span class="slot-option-time">${SkillSwap.Utils.formatTimeRange(slot.startTime, offer.duration)} · ${statusLabel}</span>
                      </button>
                    `;
                  })
                  .join('')
          }
        </div>
      </div>

      <div id="offer-modal-error" class="inline-error hidden" style="margin-top:14px;" role="alert"></div>

      <div style="margin-top:20px;display:flex;justify-content:flex-end;gap:10px;">
        <button type="button" class="btn btn-ghost" data-close-modal="offer-modal">Close</button>
        <button type="button" id="confirm-book-btn" class="btn btn-primary" ${isOwnOffer ? 'disabled' : ''}>
          ${isOwnOffer ? 'Cannot Book Own Offer' : `Confirm Booking (${offer.credits} cr)`}
        </button>
      </div>
    `;

    bodyEl.querySelectorAll('[data-close-modal="offer-modal"]').forEach((btn) => {
      btn.addEventListener('click', () => SkillSwap.Utils.closeModal('offer-modal'));
    });

    bodyEl.querySelectorAll('.slot-option:not(:disabled)').forEach((btn) => {
      btn.addEventListener('click', () => {
        bodyEl.querySelectorAll('.slot-option').forEach((el) => el.classList.remove('selected'));
        btn.classList.add('selected');
        selectedSlotId = btn.getAttribute('data-slot-id');
        document.getElementById('offer-modal-error').classList.add('hidden');
      });
    });

    document.getElementById('confirm-book-btn').addEventListener('click', () => {
      const errorEl = document.getElementById('offer-modal-error');
      errorEl.classList.add('hidden');

      const res = SkillSwap.Booking.bookSession({
        offerId: selectedOfferId,
        slotId: selectedSlotId,
        learnerId: member.id
      });

      if (!res.ok) {
        errorEl.textContent = res.error;
        errorEl.classList.remove('hidden');
        SkillSwap.Utils.showToast(res.error, 'error');
        return;
      }

      SkillSwap.Utils.closeModal('offer-modal');
      showBookingSuccess(res.booking, mentor);
    });

    SkillSwap.Utils.openModal('offer-modal');
  }

  function showBookingSuccess(booking, mentor) {
    const body = document.getElementById('booking-success-body');
    body.innerHTML = `
      <div class="success-icon-circle">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
          <path d="M20 6L9 17l-5-5"/>
        </svg>
      </div>
      <h3 id="booking-success-title" class="modal-title" style="margin-bottom:6px;">Session Booked!</h3>
      <p style="color:var(--text-secondary);font-size:0.9rem;margin-bottom:16px;">
        Your time-credit exchange is confirmed.
      </p>
      <div class="confirm-detail" style="text-align:left;display:flex;flex-direction:column;gap:6px;margin-bottom:18px;">
        <div><strong>Booking ID:</strong> <span class="mono-id">${SkillSwap.Utils.escapeHTML(booking.id)}</span></div>
        <div><strong>Skill:</strong> ${SkillSwap.Utils.escapeHTML(booking.skillTitle)}</div>
        <div><strong>Mentor:</strong> ${SkillSwap.Utils.escapeHTML(mentor ? mentor.name : 'Mentor')}</div>
        <div><strong>When:</strong> ${SkillSwap.Utils.formatDateTime(booking.startTime)}</div>
        <div><strong>Credits Deducted:</strong> ${booking.credits} credit${booking.credits > 1 ? 's' : ''}</div>
      </div>
      <div style="display:flex;gap:10px;justify-content:center;">
        <button type="button" class="btn btn-outline" id="booking-done-close">Stay Here</button>
        <button type="button" class="btn btn-primary" id="booking-go-sessions">View My Sessions</button>
      </div>
    `;

    document.getElementById('booking-done-close').addEventListener('click', () => {
      SkillSwap.Utils.closeModal('booking-success-modal');
    });
    document.getElementById('booking-go-sessions').addEventListener('click', () => {
      SkillSwap.Utils.closeModal('booking-success-modal');
      SkillSwap.App.navigateTo('sessions');
    });

    SkillSwap.Utils.openModal('booking-success-modal');
  }

  function clearFilters() {
    document.getElementById('market-search').value = '';
    document.getElementById('filter-category').value = 'all';
    document.getElementById('filter-level').value = 'all';
    document.getElementById('sort-offers').value = 'rating-desc';
    renderMarketplace();
  }

  function initMarketplaceControls() {
    ['market-search', 'filter-category', 'filter-level', 'sort-offers'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener(id === 'market-search' ? 'input' : 'change', renderMarketplace);
      }
    });
    const clearBtn = document.getElementById('clear-filters-btn');
    if (clearBtn) clearBtn.addEventListener('click', clearFilters);
  }

  SkillSwap.Marketplace = {
    getOpenSlots,
    getAverageRating,
    renderMarketplace,
    openOfferModal,
    initMarketplaceControls
  };
})(window);
