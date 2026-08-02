(function () {
  const form = document.getElementById('goal-form');
  if (!form) return;

  const targetInput = document.getElementById('goal-target');
  const expensesInput = document.getElementById('goal-expenses');
  const savingsInput = document.getElementById('goal-savings');
  const savingsDisplay = document.getElementById('goal-savings-display');
  const taxInput = document.getElementById('goal-tax');
  const taxDisplay = document.getElementById('goal-tax-display');
  const hoursInput = document.getElementById('goal-hours');
  const weeksOffInput = document.getElementById('goal-weeks-off');
  const tape = document.getElementById('goal-tape');

  function fmt(n) {
    return Number(n || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
  }

  function calculate() {
    const target = Number(targetInput.value) || 0;
    const expenses = Number(expensesInput.value);
    const savingsPct = Number(savingsInput.value);
    const taxPct = Number(taxInput.value);
    const hoursWeek = Number(hoursInput.value) || 0;
    const weeksOff = Number(weeksOffInput.value) || 0;

    savingsDisplay.textContent = savingsPct + '%';
    taxDisplay.textContent = taxPct + '%';
    expensesInput.closest('div').querySelector('.slider-val').textContent = fmt(expenses);

    const annualExpenses = expenses * 12;
    const savingsAmount = annualExpenses * (savingsPct / 100);
    const billableWeeks = 52 - weeksOff;
    const annualHours = hoursWeek * billableWeeks;

    let requiredRate = 0;
    let gap = target - (annualExpenses + savingsAmount);

    if (annualHours > 0 && target > 0) {
      const preTaxPerHour = target / annualHours;
      requiredRate = preTaxPerHour / (1 - taxPct / 100);
    }

    tape.innerHTML = `
      <div class="tape-row"><span>Annual income goal</span><span>${fmt(target)}</span></div>
      <div class="tape-row"><span>Annual expenses</span><span>${fmt(annualExpenses)}</span></div>
      <div class="tape-row"><span>Savings (${savingsPct}%)</span><span>${fmt(savingsAmount)}</span></div>
      <div class="tape-row"><span>Billable hours/yr</span><span>${annualHours.toLocaleString()}</span></div>
      <div class="tape-row"><span>Gap to cover</span><span>${fmt(Math.max(0, gap))}</span></div>
      <div class="tape-total"><span>Rate needed</span><span class="rate-value">${fmt(requiredRate)}</span></div>
    `;
  }

  [targetInput, expensesInput, savingsInput, taxInput, hoursInput, weeksOffInput].forEach((el) => {
    el.addEventListener('input', calculate);
  });

  calculate();
})();
