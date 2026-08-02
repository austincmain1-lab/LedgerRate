(function () {
  const ratesSection = document.getElementById('rates-section');
  const invoicesSection = document.getElementById('invoices-section');
  if (!ratesSection || !invoicesSection) return;

  function fmt(n) {
    return Number(n || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
  }

  function fmtDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  async function renderRates() {
    const rates = await LedgerStorage.getRateHistory();
    if (rates.length === 0) {
      ratesSection.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon" aria-hidden="true">📋</div>
          <p>No saved rates yet. Use the <a href="index.html" class="text-gold hover:text-goldbright">Rate Calculator</a> and click "Save to history."</p>
        </div>`;
      return;
    }

    ratesSection.innerHTML = `
      <div class="overflow-x-auto">
        <table class="history-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Expenses/mo</th>
              <th>Tax</th>
              <th>Hours/wk</th>
              <th>Hourly Rate</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${rates.map((r) => `
              <tr data-id="${r.id}">
                <td class="font-mono num text-sm">${fmtDate(r.savedAt)}</td>
                <td class="font-mono num">${fmt(r.expenses)}</td>
                <td class="font-mono num">${r.taxPct}%</td>
                <td class="font-mono num">${r.hoursWeek}</td>
                <td class="font-mono num text-greenbright font-medium">${fmt(r.hourlyRate)}</td>
                <td><button type="button" class="btn-danger delete-rate-btn" data-id="${r.id}">Delete</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;

    ratesSection.querySelectorAll('.delete-rate-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await LedgerStorage.deleteRateSnapshot(btn.dataset.id);
        await renderRates();
        showToast('Rate deleted');
      });
    });
  }

  async function renderInvoices() {
    const invoices = await LedgerStorage.getInvoices();
    if (invoices.length === 0) {
      invoicesSection.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon" aria-hidden="true">🧾</div>
          <p>No saved invoices yet. Create one on the <a href="invoice.html" class="text-gold hover:text-goldbright">Invoice</a> page.</p>
        </div>`;
      return;
    }

    invoicesSection.innerHTML = `
      <div class="overflow-x-auto">
        <table class="history-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Invoice #</th>
              <th>Client</th>
              <th>Total</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${invoices.map((inv) => `
              <tr data-id="${inv.id}">
                <td class="font-mono num text-sm">${fmtDate(inv.savedAt)}</td>
                <td class="font-mono num">${inv.invoiceNumber || '—'}</td>
                <td>${inv.clientName || '—'}</td>
                <td class="font-mono num text-greenbright font-medium">${fmt(inv.grandTotal)}</td>
                <td><button type="button" class="btn-danger delete-invoice-btn" data-id="${inv.id}">Delete</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;

    invoicesSection.querySelectorAll('.delete-invoice-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await LedgerStorage.deleteInvoice(btn.dataset.id);
        await renderInvoices();
        showToast('Invoice deleted');
      });
    });
  }

  async function refresh() {
    await renderRates();
    await renderInvoices();
  }

  refresh();
  document.addEventListener('ledger:auth-change', refresh);
})();
