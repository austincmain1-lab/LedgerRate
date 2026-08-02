const LedgerStorage = (function () {
  const RATE_KEY = 'ledgerrate_rates';
  const INVOICE_KEY = 'ledgerrate_invoices';
  const SYNCED_KEY = 'ledgerrate_cloud_synced';

  function readLocal(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function writeLocal(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function getClient() {
    return LedgerAuth.getClient();
  }

  function getUserId() {
    return LedgerAuth.getUser()?.id ?? null;
  }

  function isCloudActive() {
    return LedgerAuth.isConfigured() && LedgerAuth.isLoggedIn() && getClient();
  }

  async function fetchCloudRates() {
    const { data, error } = await getClient()
      .from('rate_snapshots')
      .select('id, saved_at, data')
      .order('saved_at', { ascending: false });
    if (error) throw error;
    return (data || []).map((row) => ({
      id: row.id,
      savedAt: row.saved_at,
      ...row.data,
    }));
  }

  async function fetchCloudInvoices() {
    const { data, error } = await getClient()
      .from('invoices')
      .select('id, saved_at, data')
      .order('saved_at', { ascending: false });
    if (error) throw error;
    return (data || []).map((row) => ({
      id: row.id,
      savedAt: row.saved_at,
      ...row.data,
    }));
  }

  async function syncLocalToCloud() {
    if (!isCloudActive()) return;
    const userId = getUserId();
    const synced = localStorage.getItem(SYNCED_KEY);
    if (synced === userId) return;

    const localRates = readLocal(RATE_KEY);
    const localInvoices = readLocal(INVOICE_KEY);
    const client = getClient();

    if (localRates.length) {
      const rows = localRates.map((r) => ({
        id: r.id,
        user_id: userId,
        saved_at: r.savedAt,
        data: {
          expenses: r.expenses,
          savingsPct: r.savingsPct,
          taxPct: r.taxPct,
          hoursWeek: r.hoursWeek,
          weeksOff: r.weeksOff,
          hourlyRate: r.hourlyRate,
          annualHours: r.annualHours,
        },
      }));
      await client.from('rate_snapshots').upsert(rows, { onConflict: 'id' });
    }

    if (localInvoices.length) {
      const rows = localInvoices.map((inv) => {
        const { id, savedAt, ...rest } = inv;
        return { id, user_id: userId, saved_at: savedAt, data: rest };
      });
      await client.from('invoices').upsert(rows, { onConflict: 'id' });
    }

    localStorage.setItem(SYNCED_KEY, userId);
  }

  async function getRateHistory() {
    if (isCloudActive()) {
      await syncLocalToCloud();
      return fetchCloudRates();
    }
    return readLocal(RATE_KEY);
  }

  async function addRateSnapshot(snapshot) {
    const entry = {
      id: generateId(),
      savedAt: new Date().toISOString(),
      ...snapshot,
    };

    if (isCloudActive()) {
      const { error } = await getClient().from('rate_snapshots').insert({
        id: entry.id,
        user_id: getUserId(),
        saved_at: entry.savedAt,
        data: {
          expenses: entry.expenses,
          savingsPct: entry.savingsPct,
          taxPct: entry.taxPct,
          hoursWeek: entry.hoursWeek,
          weeksOff: entry.weeksOff,
          hourlyRate: entry.hourlyRate,
          annualHours: entry.annualHours,
        },
      });
      if (error) throw error;
      return entry;
    }

    const history = readLocal(RATE_KEY);
    history.unshift(entry);
    writeLocal(RATE_KEY, history);
    return entry;
  }

  async function getLastRate() {
    const history = await getRateHistory();
    return history.length > 0 ? history[0] : null;
  }

  async function deleteRateSnapshot(id) {
    if (isCloudActive()) {
      const { error } = await getClient()
        .from('rate_snapshots')
        .delete()
        .eq('id', id)
        .eq('user_id', getUserId());
      if (error) throw error;
      return;
    }
    writeLocal(RATE_KEY, readLocal(RATE_KEY).filter((r) => r.id !== id));
  }

  async function getInvoices() {
    if (isCloudActive()) {
      await syncLocalToCloud();
      return fetchCloudInvoices();
    }
    return readLocal(INVOICE_KEY);
  }

  async function saveInvoice(invoice) {
    const entry = {
      id: generateId(),
      savedAt: new Date().toISOString(),
      ...invoice,
    };

    if (isCloudActive()) {
      const { id, savedAt, ...rest } = entry;
      const { error } = await getClient().from('invoices').insert({
        id,
        user_id: getUserId(),
        saved_at: savedAt,
        data: rest,
      });
      if (error) throw error;
      return entry;
    }

    const invoices = readLocal(INVOICE_KEY);
    invoices.unshift(entry);
    writeLocal(INVOICE_KEY, invoices);
    return entry;
  }

  async function deleteInvoice(id) {
    if (isCloudActive()) {
      const { error } = await getClient()
        .from('invoices')
        .delete()
        .eq('id', id)
        .eq('user_id', getUserId());
      if (error) throw error;
      return;
    }
    writeLocal(INVOICE_KEY, readLocal(INVOICE_KEY).filter((inv) => inv.id !== id));
  }

  function isUsingCloud() {
    return isCloudActive();
  }

  return {
    getRateHistory,
    addRateSnapshot,
    getLastRate,
    deleteRateSnapshot,
    getInvoices,
    saveInvoice,
    deleteInvoice,
    isUsingCloud,
    syncLocalToCloud,
  };
})();
