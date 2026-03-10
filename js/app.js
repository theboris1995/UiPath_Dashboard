/* ── PA Command Center — Main App ──────────────────────────── */

const App = {
  currentPage: 'jobs',

  /** Initialize the app */
  init() {
    this.bindNav();
    // Load initial page (or settings if nothing configured)
    if (!Settings.isUiPathConfigured() && !Settings.isServiceNowConfigured()) {
      this.navigate('settings');
    } else {
      this.navigate('jobs');
    }
  },

  /** Bind sidebar navigation */
  bindNav() {
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const page = link.dataset.page;
        if (page) this.navigate(page);
      });
    });
  },

  /** Navigate to a page */
  navigate(page) {
    this.currentPage = page;

    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    const activeLink = document.querySelector(`.nav-link[data-page="${page}"]`);
    if (activeLink) activeLink.classList.add('active');

    // Render page content
    const content = document.getElementById('content');
    const renderer = Pages[page];
    if (!renderer) {
      content.innerHTML = '<div class="empty-state"><p>Page not found.</p></div>';
      return;
    }
    content.innerHTML = renderer();
    content.scrollTop = 0;

    // Run page initializer (data loading, event binding)
    const initFn = Pages[page + 'Init'];
    if (initFn) {
      initFn.call(Pages);
    }
  }
};

// Boot
document.addEventListener('DOMContentLoaded', () => App.init());
