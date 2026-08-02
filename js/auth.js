const LedgerAuth = (function () {
  let supabase = null;
  let currentUser = null;
  let ready = false;
  const listeners = [];

  function isConfigured() {
    const cfg = window.LedgerConfig || {};
    return Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey);
  }

  function init() {
    if (!isConfigured() || !window.supabase) return null;
    supabase = window.supabase.createClient(
      window.LedgerConfig.supabaseUrl,
      window.LedgerConfig.supabaseAnonKey
    );
    supabase.auth.onAuthStateChange((_event, session) => {
      currentUser = session?.user ?? null;
      notify();
    });
    return supabase.auth.getSession().then(({ data: { session } }) => {
      currentUser = session?.user ?? null;
      ready = true;
      notify();
      return currentUser;
    });
  }

  function onChange(fn) {
    listeners.push(fn);
    if (ready) fn(currentUser);
  }

  function notify() {
    listeners.forEach((fn) => fn(currentUser));
  }

  function getClient() {
    return supabase;
  }

  function getUser() {
    return currentUser;
  }

  function isLoggedIn() {
    return Boolean(currentUser);
  }

  async function signUp(email, password) {
    if (!supabase) throw new Error('Cloud sync is not configured');
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    return data;
  }

  async function signIn(email, password) {
    if (!supabase) throw new Error('Cloud sync is not configured');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
  }

  return {
    init,
    onChange,
    getClient,
    getUser,
    isLoggedIn,
    isConfigured,
    signUp,
    signIn,
    signOut,
  };
})();
