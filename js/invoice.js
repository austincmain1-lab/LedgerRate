(function () {
  const form = document.getElementById('invoice-form');
  if (!form) return;

  const lineItemsBody = document.getElementById('line-items-body');
  const previewEl = document.getElementById('invoice-preview');
  const taxPctInput = document.getElementById('tax-pct');
  const subtotalEl = document.getElementById('subtotal-display');
  const taxAmountEl = document.getElementById('tax-amount-display');
  const grandTotalEl = document.getElementById('grand-total-display');
  const pullRateBtn = document.getElementById('pull-rate-btn');
  const addRowBtn = document.getElementById('add-row-btn');
  const printBtn = document.getElementById('print-btn');
  const saveBtn = document.getElementById('save-invoice-btn');

  function fmt(n) {
    return Number(n || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }

  function getFormData() {
    return {
      clientName: document.getElementById('client-name').value.trim(),
      clientEmail: document.getElementById('client-email').value.trim(),
      clientAddress: document.getElementById('client-address').value.trim(),
      invoiceNumber: document.getElementById('invoice-number').value.trim(),
      issueDate: document.getElementById('issue-date').value,
      dueDate: document.getElementById('due-date').value,
      taxPct: Number(taxPctInput.value) || 0,
    };
  }

  function getLineItems() {
    const rows = lineItemsBody.querySelectorAll('tr');
    const items = [];
    rows.forEach((row) => {
      const desc = row.querySelector('.item-desc').value.trim();
      const qty = Number(row.querySelector('.item-qty').value) || 0;
      const rate = Number(row.querySelector('.item-rate').value) || 0;
      if (desc || qty || rate) {
        items.push({ description: desc, quantity: qty, rate, total: qty * rate });
      }
    });
    return items;
  }

  function calculateTotals(items, taxPct) {
    const subtotal = items.reduce((sum, i) => sum + i.total, 0);
    const taxAmount = subtotal * (taxPct / 100);
    const grandTotal = subtotal + taxAmount;
    return { subtotal, taxAmount, grandTotal };
  }

  function updateLineTotal(row) {
    const qty = Number(row.querySelector('.item-qty').value) || 0;
    const rate = Number(row.querySelector('.item-rate').value) || 0;
    row.querySelector('.line-total').textContent = fmt(qty * rate);
  }

  function createRow(desc = '', qty = '', rate = '') {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><input type="text" class="field-input item-desc" placeholder="Description"></td>
      <td><input type="number" class="field-input font-mono num item-qty" placeholder="0" min="0" step="0.25"></td>
      <td><input type="number" class="field-input font-mono num item-rate" placeholder="0.00" min="0" step="0.01"></td>
      <td><span class="font-mono num line-total">${fmt(Number(qty) * Number(rate))}</span></td>
      <td><button type="button" class="btn-danger remove-row-btn" aria-label="Remove row">&times;</button></td>
    `;
    tr.querySelector('.item-desc').value = desc;
    if (qty !== '') tr.querySelector('.item-qty').value = qty;
    if (rate !== '') tr.querySelector('.item-rate').value = rate;

    tr.querySelectorAll('.item-qty, .item-rate').forEach((input) => {
      input.addEventListener('input', () => {
        updateLineTotal(tr);
        refresh();
      });
    });

    tr.querySelector('.item-desc').addEventListener('input', refresh);

    tr.querySelector('.remove-row-btn').addEventListener('click', () => {
      if (lineItemsBody.children.length > 1) {
        tr.remove();
        refresh();
      }
    });

    return tr;
  }

  function renderPreview() {
    const data = getFormData();
    const items = getLineItems();
    const { subtotal, taxAmount, grandTotal } = calculateTotals(items, data.taxPct);

    subtotalEl.textContent = fmt(subtotal);
    taxAmountEl.textContent = fmt(taxAmount);
    grandTotalEl.textContent = fmt(grandTotal);

    const rowsHtml = items.length
      ? items.map((i) => `
          <tr>
            <td>${escapeHtml(i.description)}</td>
            <td class="font-mono num">${i.quantity}</td>
            <td class="font-mono num">${fmt(i.rate)}</td>
            <td class="font-mono num">${fmt(i.total)}</td>
          </tr>`).join('')
      : '<tr><td colspan="4" style="color:#999;text-align:center;padding:1.5rem;">No line items yet</td></tr>';

    previewEl.innerHTML = `
      <div class="preview-header">
        <div>
          <div class="preview-title">INVOICE</div>
        </div>
        <div class="preview-meta">
          <div><strong>Invoice #</strong> <span class="font-mono num">${escapeHtml(data.invoiceNumber) || '—'}</span></div>
          <div><strong>Issue date</strong> <span class="font-mono num">${fmtDate(data.issueDate)}</span></div>
          <div><strong>Due date</strong> <span class="font-mono num">${fmtDate(data.dueDate)}</span></div>
        </div>
      </div>

      <div class="preview-parties">
        <div>
          <div class="party-label">Bill To</div>
          <div style="font-weight:600;">${escapeHtml(data.clientName) || '—'}</div>
          ${data.clientEmail ? `<div>${escapeHtml(data.clientEmail)}</div>` : ''}
          ${data.clientAddress ? `<div style="white-space:pre-line;margin-top:0.25rem;">${escapeHtml(data.clientAddress)}</div>` : ''}
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Description</th>
            <th>Qty / Hours</th>
            <th>Rate</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>

      <div class="preview-totals">
        <div class="totals-row"><span>Subtotal</span><span class="font-mono num">${fmt(subtotal)}</span></div>
        ${data.taxPct > 0 ? `<div class="totals-row"><span>Tax (${data.taxPct}%)</span><span class="font-mono num">${fmt(taxAmount)}</span></div>` : ''}
        <div class="totals-row grand-total"><span>Total Due</span><span class="font-mono num">${fmt(grandTotal)}</span></div>
      </div>
    `;
  }

  function refresh() {
    renderPreview();
  }

  addRowBtn.addEventListener('click', () => {
    lineItemsBody.appendChild(createRow());
  });

  pullRateBtn.addEventListener('click', async () => {
    const last = await LedgerStorage.getLastRate();
    if (!last) {
      showToast('No saved rate found — calculate one first');
      return;
    }
    const row = createRow('Professional services', 1, last.hourlyRate.toFixed(2));
    lineItemsBody.appendChild(row);
    refresh();
    showToast('Rate pulled from history');
  });

  printBtn.addEventListener('click', () => window.print());

  saveBtn.addEventListener('click', async () => {
    const data = getFormData();
    const items = getLineItems();
    if (!data.clientName || items.length === 0) {
      showToast('Add a client name and at least one line item');
      return;
    }
    const { subtotal, taxAmount, grandTotal } = calculateTotals(items, data.taxPct);
    try {
      await LedgerStorage.saveInvoice({ ...data, items, subtotal, taxAmount, grandTotal });
      const msg = LedgerStorage.isUsingCloud() ? 'Invoice saved & synced' : 'Invoice saved to history';
      showToast(msg);
    } catch (e) {
      showToast('Could not save — try again');
    }
  });

  form.querySelectorAll('input, textarea').forEach((el) => {
    el.addEventListener('input', refresh);
  });

  taxPctInput.addEventListener('input', refresh);

  // Set default dates
  const today = new Date();
  const due = new Date(today);
  due.setDate(due.getDate() + 30);
  document.getElementById('issue-date').value = today.toISOString().slice(0, 10);
  document.getElementById('due-date').value = due.toISOString().slice(0, 10);
  document.getElementById('invoice-number').value = 'INV-' + today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + String(Math.floor(Math.random() * 900) + 100);

  lineItemsBody.appendChild(createRow());
  refresh();
})();
