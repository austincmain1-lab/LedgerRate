(function () {
  const menuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  const menuIcon = document.getElementById('menu-icon');
  const closeIcon = document.getElementById('close-icon');

  if (menuBtn && mobileMenu) {
    function toggleMenu() {
      const isOpen = mobileMenu.classList.toggle('hidden') === false;
      menuBtn.setAttribute('aria-expanded', isOpen);
      if (menuIcon) menuIcon.classList.toggle('hidden', isOpen);
      if (closeIcon) closeIcon.classList.toggle('hidden', !isOpen);
    }

    menuBtn.addEventListener('click', toggleMenu);

    mobileMenu.querySelectorAll('a, button').forEach((el) => {
      el.addEventListener('click', () => {
        if (!mobileMenu.classList.contains('hidden')) toggleMenu();
      });
    });
  }

  window.showToast = function (msg) {
    let toast = document.getElementById('toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toast';
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2800);
  };

  function renderAuthNav(user) {
    const desktop = document.getElementById('auth-nav-desktop');
    const mobile = document.getElementById('auth-nav-mobile');
    if (!desktop && !mobile) return;

    const cloudBadge = LedgerStorage.isUsingCloud()
      ? '<span class="cloud-badge" title="Synced to your account">☁</span>'
      : '';

    if (user) {
      const email = user.email || 'Account';
      const short = email.length > 18 ? email.slice(0, 16) + '…' : email;
      const html = `
        ${cloudBadge}
        <span class="auth-email font-mono num text-xs text-paperdim hidden sm:inline">${short}</span>
        <button type="button" id="sign-out-btn" class="btn-ghost text-xs py-1.5 px-3">Sign out</button>`;
      if (desktop) desktop.innerHTML = html;
      if (mobile) mobile.innerHTML = html;
      document.getElementById('sign-out-btn')?.addEventListener('click', async () => {
        await LedgerAuth.signOut();
        showToast('Signed out');
        if (window.location.pathname.includes('account.html')) {
          window.location.href = 'index.html';
        }
      });
    } else if (LedgerAuth.isConfigured()) {
      const html = `<a href="account.html" class="btn-ghost text-xs py-1.5 px-3">Sign in</a>`;
      if (desktop) desktop.innerHTML = html;
      if (mobile) mobile.innerHTML = html;
    } else {
      const html = `<span class="text-xs text-paperdim/60 hidden lg:inline">Local only</span>`;
      if (desktop) desktop.innerHTML = html;
      if (mobile) mobile.innerHTML = '';
    }
  }

  if (typeof LedgerAuth !== 'undefined') {
    LedgerAuth.onChange(async (user) => {
      if (user) {
        try {
          await LedgerStorage.syncLocalToCloud();
        } catch (e) {
          console.warn('Cloud sync failed:', e);
        }
      }
      renderAuthNav(user);
      document.dispatchEvent(new CustomEvent('ledger:auth-change', { detail: { user } }));
    });
  }
})();
