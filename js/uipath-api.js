/* ── UiPath Orchestrator API Client ────────────────────────── */

const UiPathAPI = {
  _token: null,
  _tokenExpiry: 0,

  /** Get base config */
  _config() {
    const c = Settings.getUiPath();
    if (!c.baseUrl) throw new Error('UiPath not configured. Go to Settings.');
    // Normalize base URL
    c.baseUrl = c.baseUrl.replace(/\/+$/, '');
    return c;
  },

  /** Authenticate and get bearer token */
  async authenticate() {
    const c = this._config();

    // Cloud Orchestrator (OAuth)
    if (c.clientId && c.userKey) {
      const resp = await fetch('https://account.uipath.com/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grant_type: 'refresh_token',
          client_id: c.clientId,
          refresh_token: c.userKey,
        })
      });
      if (!resp.ok) throw new Error(`Auth failed: ${resp.status} ${resp.statusText}`);
      const data = await resp.json();
      this._token = data.access_token;
      this._tokenExpiry = Date.now() + (data.expires_in * 1000) - 60000;
      return;
    }

    // On-prem with API key — use as bearer directly
    if (c.apiKey) {
      this._token = c.apiKey;
      this._tokenExpiry = Date.now() + 3600000;
      return;
    }

    throw new Error('No valid UiPath credentials found.');
  },

  /** Ensure we have a valid token */
  async ensureAuth() {
    if (!this._token || Date.now() >= this._tokenExpiry) {
      await this.authenticate();
    }
  },

  /** Build headers for API calls */
  _headers() {
    const c = Settings.getUiPath();
    const headers = {
      'Authorization': `Bearer ${this._token}`,
      'Content-Type': 'application/json',
      'X-UIPATH-TenantName': c.tenantName || '',
    };
    if (c.orgUnitId) {
      headers['X-UIPATH-OrganizationUnitId'] = c.orgUnitId;
    }
    return headers;
  },

  /** Generic OData GET request */
  async get(endpoint, params = {}) {
    await this.ensureAuth();
    const c = this._config();
    const url = new URL(`${c.baseUrl}${endpoint}`);
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
    });

    const resp = await fetch(url.toString(), { headers: this._headers() });
    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`UiPath API error ${resp.status}: ${text}`);
    }
    return resp.json();
  },

  /* ── Jobs ──────────────────────────────────────────────── */
  async getJobs(top = 50, filter = '') {
    const params = {
      '$top': top,
      '$orderby': 'CreationTime desc',
    };
    if (filter) params['$filter'] = filter;
    const data = await this.get('/odata/Jobs', params);
    return data.value || [];
  },

  /* ── Assets ────────────────────────────────────────────── */
  async getAssets(top = 100) {
    const data = await this.get('/odata/Assets', { '$top': top, '$orderby': 'Name asc' });
    return data.value || [];
  },

  async getAssetById(id) {
    const data = await this.get(`/odata/Assets(${id})`);
    return data;
  },

  /* ── Logs ──────────────────────────────────────────────── */
  async getLogs(top = 200, filter = '') {
    const params = {
      '$top': top,
      '$orderby': 'TimeStamp desc',
    };
    if (filter) params['$filter'] = filter;
    const data = await this.get('/odata/RobotLogs', params);
    return data.value || [];
  },

  /* ── Processes / Process Schedules ─────────────────────── */
  async getProcesses(top = 100) {
    const data = await this.get('/odata/Processes', { '$top': top, '$orderby': 'Title asc' });
    return data.value || [];
  },

  /* ── Releases ──────────────────────────────────────────── */
  async getReleases(top = 100) {
    const data = await this.get('/odata/Releases', { '$top': top, '$orderby': 'Name asc' });
    return data.value || [];
  },

  /* ── Packages ──────────────────────────────────────────── */
  async getPackages(top = 100) {
    // Processes endpoint lists packages with versions
    const data = await this.get('/odata/Processes', { '$top': top });
    return data.value || [];
  },

  /** Download package (nupkg) */
  async downloadPackage(id, version) {
    await this.ensureAuth();
    const c = this._config();
    const url = `${c.baseUrl}/odata/Processes/UiPath.Server.Configuration.OData.DownloadPackage(key='${encodeURIComponent(id)}')`;
    const resp = await fetch(url, { headers: this._headers() });
    if (!resp.ok) throw new Error(`Download failed: ${resp.status}`);
    const blob = await resp.blob();
    // Trigger download
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${id}.${version}.nupkg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  },

  /** Get list of process names (for linking) */
  async getProcessNames() {
    const procs = await this.getProcesses();
    return procs.map(p => p.Title || p.Id || p.Name).filter(Boolean);
  }
};
