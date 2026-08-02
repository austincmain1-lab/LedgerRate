(function () {
  const form = document.getElementById('calculator-form');
  if (!form) return;

  const expensesSlider = document.getElementById('expenses');
  const expensesDisplay = document.getElementById('expenses-display');
  const savingsSlider = document.getElementById('savings');
  const savingsDisplay = document.getElementById('savings-display');
  const taxSlider = document.getElementById('tax');
  const taxDisplay = document.getElementById('tax-display');
  const hoursInput = document.getElementById('hours');
  const weeksOffInput = document.getElementById('weeks-off');
  const tape = document.getElementById('ledger-tape');
  const saveBtn = document.getElementById('save-rate-btn');
  const stamp = document.getElementById('stamp');

  function fmt(n) {
    return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
  }

  function calculate() {
    const expenses = Number(expensesSlider.value);
    const savingsPct = Number(savingsSlider.value);
    const taxPct = Number(taxSlider.value);
    const hoursWeek = Number(hoursInput.value) || 0;
    const weeksOff = Number(weeksOffInput.value) || 0;

    expensesDisplay.textContent = fmt(expenses);
    savingsDisplay.textContent = savingsPct + '%';
    taxDisplay.textContent = taxPct + '%';

    const annualExpenses = expenses * 12;
    const savingsAmount = annualExpenses * (savingsPct / 100);
    const billableWeeks = 52 - weeksOff;
    const annualHours = hoursWeek * billableWeeks;

    let hourlyRate = 0;
    if (annualHours > 0) {
      const preTax = (annualExpenses + savingsAmount) / annualHours;
      hourlyRate = preTax / (1 - taxPct / 100);
    }

    tape.innerHTML = `
      <div class="stamp" id="stamp">Saved</div>
      <div class="tape-row"><span>Monthly expenses</span><span>${fmt(expenses)}</span></div>
      <div class="tape-row"><span>Annual expenses</span><span>${fmt(annualExpenses)}</span></div>
      <div class="tape-row"><span>Savings (${savingsPct}%)</span><span>${fmt(savingsAmount)}</span></div>
      <div class="tape-row"><span>Tax rate</span><span>${taxPct}%</span></div>
      <div class="tape-row"><span>Billable hours/yr</span><span>${annualHours.toLocaleString()}</span></div>
      <div class="tape-total"><span>Hourly rate</span><span class="rate-value">${fmt(hourlyRate)}</span></div>
    `;

    return { expenses, savingsPct, taxPct, hoursWeek, weeksOff, hourlyRate, annualHours };
  }

  [expensesSlider, savingsSlider, taxSlider, hoursInput, weeksOffInput].forEach((el) => {
    el.addEventListener('input', calculate);
  });

  saveBtn.addEventListener('click', async () => {
    const result = calculate();
    try {
      await LedgerStorage.addRateSnapshot(result);
      const s = document.getElementById('stamp');
      if (s) {
        s.classList.remove('stamped');
        void s.offsetWidth;
        s.classList.add('stamped');
      }
      const msg = LedgerStorage.isUsingCloud() ? 'Rate saved & synced to your account' : 'Rate saved to history';
      showToast(msg);
    } catch (e) {
      showToast('Could not save — try again');
    }
  });

  calculate();
})();
