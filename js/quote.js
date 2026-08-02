(function () {
  const form = document.getElementById('quote-form');
  if (!form) return;

  const hoursInput = document.getElementById('quote-hours');
  const rateInput = document.getElementById('quote-rate');
  const bufferInput = document.getElementById('quote-buffer');
  const bufferDisplay = document.getElementById('buffer-display');
  const tape = document.getElementById('quote-tape');
  const pullRateBtn = document.getElementById('pull-rate-quote');

  function fmt(n) {
    return Number(n || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
  }

  function calculate() {
    const hours = Number(hoursInput.value) || 0;
    const rate = Number(rateInput.value) || 0;
    const bufferPct = Number(bufferInput.value);
    bufferDisplay.textContent = bufferPct + '%';

    const subtotal = hours * rate;
    const buffer = subtotal * (bufferPct / 100);
    const total = subtotal + buffer;

    tape.innerHTML = `
      <div class="tape-row"><span>Estimated hours</span><span>${hours.toLocaleString()}</span></div>
      <div class="tape-row"><span>Hourly rate</span><span>${fmt(rate)}</span></div>
      <div class="tape-row"><span>Base quote</span><span>${fmt(subtotal)}</span></div>
      <div class="tape-row"><span>Buffer (${bufferPct}%)</span><span>${fmt(buffer)}</span></div>
      <div class="tape-total"><span>Project quote</span><span class="rate-value">${fmt(total)}</span></div>
    `;
  }

  [hoursInput, rateInput, bufferInput].forEach((el) => {
    el.addEventListener('input', calculate);
  });

  pullRateBtn.addEventListener('click', async () => {
    const last = await LedgerStorage.getLastRate();
    if (!last) {
      showToast('No saved rate — use the calculator first');
      return;
    }
    rateInput.value = last.hourlyRate.toFixed(2);
    calculate();
    showToast('Rate applied');
  });

  calculate();
})();
