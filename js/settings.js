/* ── Settings / Credential Manager ─────────────────────────── */

const Settings = {
  KEYS: {
    uipath: 'pacc_uipath_creds',
    servicenow: 'pacc_servicenow_creds',
  },

  /** Get UiPath credentials */
  getUiPath() {
    try { return JSON.parse(localStorage.getItem(this.KEYS.uipath)) || {}; } catch { return {}; }
  },

  /** Save UiPath credentials */
  saveUiPath(creds) {
    localStorage.setItem(this.KEYS.uipath, JSON.stringify(creds));
  },

  /** Get ServiceNow credentials */
  getServiceNow() {
    try { return JSON.parse(localStorage.getItem(this.KEYS.servicenow)) || {}; } catch { return {}; }
  },

  /** Save ServiceNow credentials */
  saveServiceNow(creds) {
    localStorage.setItem(this.KEYS.servicenow, JSON.stringify(creds));
  },

  /** Check if UiPath is configured */
  isUiPathConfigured() {
    const c = this.getUiPath();
    return !!(c.baseUrl && c.tenantName && (c.apiKey || (c.clientId && c.userKey)));
  },

  /** Check if ServiceNow is configured */
  isServiceNowConfigured() {
    const c = this.getServiceNow();
    return !!(c.instanceUrl && c.username && c.password);
  }
};
