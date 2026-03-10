/* ── ServiceNow API Client ─────────────────────────────────── */

const ServiceNowAPI = {
  /** Get base config */
  _config() {
    const c = Settings.getServiceNow();
    if (!c.instanceUrl) throw new Error('ServiceNow not configured. Go to Settings.');
    c.instanceUrl = c.instanceUrl.replace(/\/+$/, '');
    return c;
  },

  /** Build auth headers (Basic auth) */
  _headers() {
    const c = this._config();
    return {
      'Authorization': 'Basic ' + btoa(`${c.username}:${c.password}`),
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
  },

  /** Generic GET request */
  async get(table, params = {}) {
    const c = this._config();
    const url = new URL(`${c.instanceUrl}/api/now/table/${table}`);
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
    });

    const resp = await fetch(url.toString(), { headers: this._headers() });
    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`ServiceNow API error ${resp.status}: ${text}`);
    }
    const data = await resp.json();
    return data.result || [];
  },

  /* ── Incidents ─────────────────────────────────────────── */
  async getIncidents(limit = 50) {
    const c = this._config();
    const params = {
      sysparm_limit: limit,
      sysparm_order_by: 'sys_created_on',
      sysparm_order_direction: 'desc',
      sysparm_display_value: 'true',
    };
    // Filter by assignment group if configured
    if (c.assignmentGroup) {
      params.sysparm_query = `assignment_group.name=${c.assignmentGroup}`;
    }
    return this.get('incident', params);
  },

  /* ── Tasks ─────────────────────────────────────────────── */
  async getTasks(limit = 50) {
    const c = this._config();
    const params = {
      sysparm_limit: limit,
      sysparm_order_by: 'sys_created_on',
      sysparm_order_direction: 'desc',
      sysparm_display_value: 'true',
    };
    if (c.assignmentGroup) {
      params.sysparm_query = `assignment_group.name=${c.assignmentGroup}`;
    }
    return this.get('sc_task', params);
  },

  /** Test connection */
  async testConnection() {
    await this.get('incident', { sysparm_limit: 1 });
    return true;
  }
};
