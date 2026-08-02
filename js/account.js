(function () {
  const signInForm = document.getElementById('sign-in-form');
  const signUpForm = document.getElementById('sign-up-form');
  if (!signInForm) return;

  const tabs = document.querySelectorAll('.auth-tab');
  const messageEl = document.getElementById('auth-message');
  const cloudNotice = document.getElementById('cloud-notice');

  if (!LedgerAuth.isConfigured()) {
    cloudNotice.innerHTML = `
      <p class="text-paperdim text-sm leading-relaxed">
        Cloud accounts are not configured yet. Data saves locally in your browser.
        To enable accounts, add Supabase credentials to <code class="text-gold">js/config.js</code> — see README.md.
      </p>`;
    signInForm.querySelector('button').disabled = true;
    signUpForm.querySelector('button').disabled = true;
    return;
  }

  cloudNotice.innerHTML = `
    <p class="text-paperdim text-sm leading-relaxed">
      Create a free account to sync your rates and invoices across devices.
      Guest mode still works — data saves locally until you sign in.
    </p>`;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const panel = tab.dataset.panel;
      signInForm.classList.toggle('hidden', panel !== 'sign-in');
      signUpForm.classList.toggle('hidden', panel !== 'sign-up');
      messageEl.innerHTML = '';
    });
  });

  function showMessage(text, type) {
    messageEl.className = type === 'error' ? 'auth-error' : 'auth-success';
    messageEl.textContent = text;
    messageEl.classList.remove('hidden');
  }

  signInForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = signInForm.email.value.trim();
    const password = signInForm.password.value;
    try {
      await LedgerAuth.signIn(email, password);
      showMessage('Signed in! Redirecting…', 'success');
      setTimeout(() => { window.location.href = 'history.html'; }, 800);
    } catch (err) {
      showMessage(err.message || 'Sign in failed', 'error');
    }
  });

  signUpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = signUpForm.email.value.trim();
    const password = signUpForm.password.value;
    if (password.length < 6) {
      showMessage('Password must be at least 6 characters', 'error');
      return;
    }
    try {
      const { user } = await LedgerAuth.signUp(email, password);
      if (user && !user.confirmed_at) {
        showMessage('Account created! Check your email to confirm, then sign in.', 'success');
      } else {
        showMessage('Account created! Redirecting…', 'success');
        setTimeout(() => { window.location.href = 'history.html'; }, 800);
      }
    } catch (err) {
      showMessage(err.message || 'Sign up failed', 'error');
    }
  });

  LedgerAuth.onChange((user) => {
    if (user) {
      window.location.href = 'history.html';
    }
  });
})();
