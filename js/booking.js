/* ==========================================================================
   SKILLSWAP — Session Booking & Validation Engine
   Enforces all 5 mandatory booking rules in JavaScript
   ========================================================================== */

(function (global) {
  const SkillSwap = (global.SkillSwap = global.SkillSwap || {});
  const MAX_ACTIVE_BOOKINGS = 3;

  function intervalsOverlap(startA, durationAMin, startB, durationBMin) {
    const a0 = new Date(startA).getTime();
    const a1 = a0 + durationAMin * 60000;
    const b0 = new Date(startB).getTime();
    const b1 = b0 + durationBMin * 60000;
    return a0 < b1 && a1 > b0;
  }

  function validateBooking({ offerId, slotId, learnerId }) {
    const state = SkillSwap.Storage.getState();
    const offer = state.offers.find((o) => o.id === offerId);
    if (!offer) {
      return { ok: false, error: 'Selected skill offer could not be found.' };
    }

    // Rule 5: Block booking one's own skill offer
    if (offer.mentorId === learnerId) {
      return { ok: false, error: 'You cannot book your own skill offer.' };
    }

    const slot = offer.slots.find((s) => s.id === slotId);
    if (!slot) {
      return { ok: false, error: 'Please select a valid time slot.' };
    }

    // Rule 2: Block past or already-booked slots
    if (slot.bookedBy !== null) {
      return { ok: false, error: 'This time slot has already been booked by another learner.' };
    }
    if (new Date(slot.startTime).getTime() <= Date.now()) {
      return { ok: false, error: 'This time slot is in the past and can no longer be booked.' };
    }

    // Rule 1: Block booking if learner has insufficient credits
    const balance = SkillSwap.Wallet.getBalance(learnerId);
    if (balance < offer.credits) {
      return {
        ok: false,
        error: `Insufficient credits. This session costs ${offer.credits} credits, but you only have ${balance} credits.`
      };
    }

    // Rule 3: Block booking if learner already has 3 active bookings
    const activeLearnerBookings = state.bookings.filter(
      (b) => b.learnerId === learnerId && b.status === 'Booked'
    );
    if (activeLearnerBookings.length >= MAX_ACTIVE_BOOKINGS) {
      return {
        ok: false,
        error: `Booking limit reached. You already have ${MAX_ACTIVE_BOOKINGS} active upcoming sessions.`
      };
    }

    // Rule 4: Block sessions that overlap with another active session
    const activeMemberSessions = state.bookings.filter(
      (b) => (b.learnerId === learnerId || b.mentorId === learnerId) && b.status === 'Booked'
    );
    const overlapping = activeMemberSessions.find((b) =>
      intervalsOverlap(slot.startTime, offer.duration, b.startTime, b.duration)
    );
    if (overlapping) {
      return {
        ok: false,
        error: `Schedule conflict: overlaps with your active session "${overlapping.skillTitle}" (${overlapping.id}).`
      };
    }

    return { ok: true, offer, slot };
  }

  function bookSession({ offerId, slotId, learnerId }) {
    const check = validateBooking({ offerId, slotId, learnerId });
    if (!check.ok) {
      return check;
    }

    const state = SkillSwap.Storage.getState();
    const { offer, slot } = check;
    const mentor = SkillSwap.Storage.getMemberById(offer.mentorId);
    const learner = SkillSwap.Storage.getMemberById(learnerId);
    const bookingId = `BK-${state.nextBookingSeq++}`;

    slot.bookedBy = learnerId;
    slot.bookingId = bookingId;

    const booking = {
      id: bookingId,
      offerId: offer.id,
      slotId: slot.id,
      learnerId,
      mentorId: offer.mentorId,
      skillTitle: offer.title,
      startTime: slot.startTime,
      duration: offer.duration,
      credits: offer.credits,
      status: 'Booked',
      rating: null,
      createdAt: new Date().toISOString()
    };

    state.bookings.push(booking);

    // Deduct credits immediately via immutable ledger entry (mentor receives credits only on completion)
    SkillSwap.Wallet.recordTransaction({
      memberId: learnerId,
      type: 'Booking deduction',
      amount: -offer.credits,
      bookingId,
      description: `Booked "${offer.title}" with ${mentor ? mentor.name : 'Mentor'}`
    });

    SkillSwap.Storage.addNotification(
      learnerId,
      `Booking confirmed (${bookingId}): "${offer.title}" on ${SkillSwap.Utils.formatDateTime(slot.startTime)}.`
    );
    SkillSwap.Storage.addNotification(
      offer.mentorId,
      `${learner ? learner.name : 'A student'} booked "${offer.title}" (${bookingId}).`
    );

    SkillSwap.Storage.saveState(state);

    return { ok: true, booking };
  }

  SkillSwap.Booking = {
    validateBooking,
    bookSession
  };
})(window);
