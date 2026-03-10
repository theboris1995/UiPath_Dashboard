/* ── Utility Functions ─────────────────────────────────────── */

const Utils = {
  /** Show a toast notification */
  toast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => { el.remove(); }, 4000);
  },

  /** Format ISO date to readable string */
  formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  },

  /** Format duration in ms to human readable */
  formatDuration(ms) {
    if (!ms && ms !== 0) return '—';
    if (ms < 1000) return `${ms}ms`;
    const s = Math.floor(ms / 1000);
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    if (m < 60) return `${m}m ${rem}s`;
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  },

  /** Calculate duration between two ISO dates */
  calcDuration(start, end) {
    if (!start || !end) return null;
    return new Date(end) - new Date(start);
  },

  /** Get badge class from UiPath job state */
  jobStateBadge(state) {
    const map = {
      'Successful': 'success',
      'Running': 'info',
      'Pending': 'warning',
      'Faulted': 'danger',
      'Stopped': 'danger',
      'Suspended': 'warning',
      'Resumed': 'info',
    };
    return map[state] || 'neutral';
  },

  /** Get badge class from ServiceNow incident state */
  incidentStateBadge(state) {
    const map = {
      '1': 'danger',    // New
      '2': 'info',      // In Progress
      '3': 'warning',   // On Hold
      '6': 'success',   // Resolved
      '7': 'neutral',   // Closed
    };
    return map[String(state)] || 'neutral';
  },

  /** Incident state label */
  incidentStateLabel(state) {
    const map = {
      '1': 'New',
      '2': 'In Progress',
      '3': 'On Hold',
      '6': 'Resolved',
      '7': 'Closed',
    };
    return map[String(state)] || `State ${state}`;
  },

  /** Sanitize text for HTML injection */
  esc(str) {
    if (str == null) return '';
    const div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML;
  },

  /** Open the modal */
  openModal(title, bodyHtml) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = bodyHtml;
    document.getElementById('modalOverlay').classList.add('open');
  },

  /** Close the modal */
  closeModal() {
    document.getElementById('modalOverlay').classList.remove('open');
  },

  /** Get PA links from localStorage */
  getPALinks() {
    try { return JSON.parse(localStorage.getItem('pa_links') || '{}'); } catch { return {}; }
  },

  /** Save a PA link: key = "incident_INC001" or "task_TASK001", value = process name */
  savePALink(type, id, processName) {
    const links = this.getPALinks();
    links[`${type}_${id}`] = processName;
    localStorage.setItem('pa_links', JSON.stringify(links));
  },

  /** Remove a PA link */
  removePALink(type, id) {
    const links = this.getPALinks();
    delete links[`${type}_${id}`];
    localStorage.setItem('pa_links', JSON.stringify(links));
  },

  /** Get PA link for an item */
  getPALink(type, id) {
    return this.getPALinks()[`${type}_${id}`] || null;
  }
};

// Modal close handlers
document.getElementById('modalClose').addEventListener('click', Utils.closeModal);
document.getElementById('modalOverlay').addEventListener('click', (e) => {
  if (e.target === document.getElementById('modalOverlay')) Utils.closeModal();
});
