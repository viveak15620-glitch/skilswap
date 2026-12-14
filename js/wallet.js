/* ==========================================================================
   SKILLSWAP — Credit Wallet & Immutable Ledger Engine
   CRITICAL: Balance always equals STARTING_CREDITS (10) + sum(ledger amounts)
   ========================================================================== */

(function (global) {
  const SkillSwap = (global.SkillSwap = global.SkillSwap || {});

  const VALID_TYPES = ['Booking deduction', 'Cancellation refund', 'Teaching earnings'];

  function getMemberTransactions(memberId) {
    const state = SkillSwap.Storage.getState();
    return state.ledger
      .filter((tx) => tx.memberId === memberId)
      .slice()
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }

  function getBalance(memberId) {
    const state = SkillSwap.Storage.getState();
    const net = state.ledger
      .filter((tx) => tx.memberId === memberId)
      .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
    return SkillSwap.Data.STARTING_CREDITS + net;
  }

  function getSummary(memberId) {
    const transactions = getMemberTransactions(memberId);
    const balance = getBalance(memberId);

    const earned = transactions
      .filter((tx) => tx.type === 'Teaching earnings')
      .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

    const totalDeducted = transactions
      .filter((tx) => tx.type === 'Booking deduction')
      .reduce((sum, tx) => sum + Math.abs(Number(tx.amount || 0)), 0);

    const totalRefunded = transactions
      .filter((tx) => tx.type === 'Cancellation refund')
      .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

    const spent = Math.max(0, totalDeducted - totalRefunded);

    return {
      balance,
      earned,
      spent,
      transactions
    };
  }

  function recordTransaction({ memberId, type, amount, bookingId, description }) {
    if (!VALID_TYPES.includes(type)) {
      throw new Error(`Invalid transaction type: ${type}`);
    }
    const state = SkillSwap.Storage.getState();
    const txId = `TX-${state.nextTxSeq++}`;

    const entry = {
      id: txId,
      memberId,
      type,
      amount: Number(amount),
      bookingId: bookingId || null,
      description,
      timestamp: new Date().toISOString()
    };

    state.ledger.push(entry);
    return entry;
  }

  function renderWallet() {
    const member = SkillSwap.Storage.getCurrentMember();
    const summary = getSummary(member.id);
    const filterEl = document.getElementById('wallet-type-filter');
    const selectedType = filterEl ? filterEl.value : 'all';

    document.getElementById('wallet-balance').textContent = `${summary.balance} Credits`;
    document.getElementById('wallet-earned').textContent = `${summary.earned} Credits`;
    document.getElementById('wallet-spent').textContent = `${summary.spent} Credits`;

    const filtered =
      selectedType === 'all'
        ? summary.transactions
        : summary.transactions.filter((tx) => tx.type === selectedType);

    const tbody = document.getElementById('wallet-ledger-body');
    const emptyEl = document.getElementById('wallet-empty-state');
    const tableEl = document.getElementById('wallet-ledger-table');

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      tableEl.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      emptyEl.innerHTML = `
        <div class="empty-state-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>
          </svg>
        </div>
        <h4>No transactions yet</h4>
        <p>${selectedType === 'all'
          ? 'You currently have your 10 starting credits. Book a session or host one in Mentor Desk to see ledger activity.'
          : 'No transactions match this filter.'}</p>
      `;
      return;
    }

    tableEl.classList.remove('hidden');
    emptyEl.classList.add('hidden');

    tbody.innerHTML = filtered
      .map((tx) => {
        const amt = Number(tx.amount);
        const amtClass = amt > 0 ? 'tx-positive' : amt < 0 ? 'tx-negative' : 'tx-neutral';
        const amtLabel = amt > 0 ? `+${amt}` : `${amt}`;
        const badgeClass =
          tx.type === 'Teaching earnings'
            ? 'badge-completed'
            : tx.type === 'Cancellation refund'
            ? 'badge-booked'
            : 'badge-cancelled';

        return `
          <tr>
            <td><span class="badge ${badgeClass}">${SkillSwap.Utils.escapeHTML(tx.type)}</span></td>
            <td>${SkillSwap.Utils.escapeHTML(tx.description)}</td>
            <td>${tx.bookingId ? `<span class="mono-id">${SkillSwap.Utils.escapeHTML(tx.bookingId)}</span>` : '—'}</td>
            <td>${SkillSwap.Utils.formatDateTime(tx.timestamp)}</td>
            <td class="text-right tx-amount ${amtClass}">${amtLabel} cr</td>
          </tr>
        `;
      })
      .join('');
  }

  SkillSwap.Wallet = {
    getMemberTransactions,
    getBalance,
    getSummary,
    recordTransaction,
    renderWallet
  };
})(window);
