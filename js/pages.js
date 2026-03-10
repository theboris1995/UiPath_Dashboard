/* ── Page Renderers ────────────────────────────────────────── */

const Pages = {

  /* ================================================================
   *  SETTINGS
   * ================================================================ */
  settings() {
    const up = Settings.getUiPath();
    const sn = Settings.getServiceNow();

    return `
      <div class="page-header">
        <div>
          <h1>Settings</h1>
          <div class="subtitle">Configure API credentials — stored locally in your browser only.</div>
        </div>
      </div>

      <div class="settings-grid">
        <!-- UiPath -->
        <div class="settings-section">
          <h3>UiPath Orchestrator</h3>
          <p class="section-desc">Cloud or On-Premise Orchestrator credentials.</p>
          <form id="uipathForm">
            <div class="form-group">
              <label>Orchestrator Base URL</label>
              <input class="form-control" name="baseUrl" placeholder="https://cloud.uipath.com/org/tenant/orchestrator_" value="${Utils.esc(up.baseUrl || '')}">
              <div class="form-hint">For cloud: https://cloud.uipath.com/{org}/{tenant}/orchestrator_</div>
            </div>
            <div class="form-group">
              <label>Tenant Name</label>
              <input class="form-control" name="tenantName" placeholder="Default" value="${Utils.esc(up.tenantName || '')}">
            </div>
            <div class="form-group">
              <label>Client ID (Cloud OAuth)</label>
              <input class="form-control" name="clientId" placeholder="xxxxxxxx-xxxx-..." value="${Utils.esc(up.clientId || '')}">
            </div>
            <div class="form-group">
              <label>User Key / Refresh Token (Cloud OAuth)</label>
              <input class="form-control" type="password" name="userKey" placeholder="••••••••" value="${Utils.esc(up.userKey || '')}">
            </div>
            <div class="form-group">
              <label>API Key (On-Prem)</label>
              <input class="form-control" type="password" name="apiKey" placeholder="••••••••" value="${Utils.esc(up.apiKey || '')}">
              <div class="form-hint">Use either OAuth (Client ID + User Key) or API Key.</div>
            </div>
            <div class="form-group">
              <label>Organization Unit ID (Folder ID)</label>
              <input class="form-control" name="orgUnitId" placeholder="Optional" value="${Utils.esc(up.orgUnitId || '')}">
            </div>
            <div style="display:flex;gap:10px;align-items:center;">
              <button type="submit" class="btn btn-primary">Save UiPath Settings</button>
              <button type="button" class="btn btn-secondary" id="testUiPath">Test Connection</button>
              <span id="uipathStatus"></span>
            </div>
          </form>
        </div>

        <!-- ServiceNow -->
        <div class="settings-section">
          <h3>ServiceNow</h3>
          <p class="section-desc">Instance credentials with table read access.</p>
          <form id="snowForm">
            <div class="form-group">
              <label>Instance URL</label>
              <input class="form-control" name="instanceUrl" placeholder="https://yourinstance.service-now.com" value="${Utils.esc(sn.instanceUrl || '')}">
            </div>
            <div class="form-group">
              <label>Username</label>
              <input class="form-control" name="username" placeholder="admin" value="${Utils.esc(sn.username || '')}">
            </div>
            <div class="form-group">
              <label>Password</label>
              <input class="form-control" type="password" name="password" placeholder="••••••••" value="${Utils.esc(sn.password || '')}">
            </div>
            <div class="form-group">
              <label>Assignment Group (Filter)</label>
              <input class="form-control" name="assignmentGroup" placeholder="My Team Name" value="${Utils.esc(sn.assignmentGroup || '')}">
              <div class="form-hint">Incidents and tasks will be filtered to this group.</div>
            </div>
            <div style="display:flex;gap:10px;align-items:center;">
              <button type="submit" class="btn btn-primary">Save ServiceNow Settings</button>
              <button type="button" class="btn btn-secondary" id="testSnow">Test Connection</button>
              <span id="snowStatus"></span>
            </div>
          </form>
        </div>
      </div>
    `;
  },

  settingsInit() {
    // UiPath form
    document.getElementById('uipathForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Settings.saveUiPath(Object.fromEntries(fd));
      UiPathAPI._token = null; // force re-auth
      Utils.toast('UiPath settings saved.', 'success');
    });

    document.getElementById('testUiPath').addEventListener('click', async () => {
      const el = document.getElementById('uipathStatus');
      el.innerHTML = '<span class="conn-status disconnected"><span class="spinner" style="width:14px;height:14px;border-width:2px;"></span> Testing...</span>';
      try {
        // Save first
        const fd = new FormData(document.getElementById('uipathForm'));
        Settings.saveUiPath(Object.fromEntries(fd));
        UiPathAPI._token = null;
        await UiPathAPI.getJobs(1);
        el.innerHTML = '<span class="conn-status connected"><span class="conn-dot"></span> Connected</span>';
      } catch (err) {
        el.innerHTML = '<span class="conn-status disconnected"><span class="conn-dot"></span> Failed</span>';
        Utils.toast(err.message, 'error');
      }
    });

    // ServiceNow form
    document.getElementById('snowForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Settings.saveServiceNow(Object.fromEntries(fd));
      Utils.toast('ServiceNow settings saved.', 'success');
    });

    document.getElementById('testSnow').addEventListener('click', async () => {
      const el = document.getElementById('snowStatus');
      el.innerHTML = '<span class="conn-status disconnected"><span class="spinner" style="width:14px;height:14px;border-width:2px;"></span> Testing...</span>';
      try {
        const fd = new FormData(document.getElementById('snowForm'));
        Settings.saveServiceNow(Object.fromEntries(fd));
        await ServiceNowAPI.testConnection();
        el.innerHTML = '<span class="conn-status connected"><span class="conn-dot"></span> Connected</span>';
      } catch (err) {
        el.innerHTML = '<span class="conn-status disconnected"><span class="conn-dot"></span> Failed</span>';
        Utils.toast(err.message, 'error');
      }
    });
  },

  /* ================================================================
   *  JOBS
   * ================================================================ */
  jobs() {
    return `
      <div class="page-header">
        <div>
          <h1>Jobs Dashboard</h1>
          <div class="subtitle">Recent UiPath job executions</div>
        </div>
        <button class="btn btn-primary" id="refreshJobs">Refresh</button>
      </div>
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Status</th>
                <th>Process</th>
                <th>Robot</th>
                <th>Started</th>
                <th>Ended</th>
                <th>Duration</th>
                <th>Info</th>
              </tr>
            </thead>
            <tbody id="jobsBody">
              <tr><td colspan="7"><div class="loading"><span class="spinner"></span> Loading jobs...</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  async jobsInit() {
    const load = async () => {
      const tbody = document.getElementById('jobsBody');
      try {
        const jobs = await UiPathAPI.getJobs(50);
        if (!jobs.length) {
          tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state"><p>No jobs found.</p></div></td></tr>';
          return;
        }
        tbody.innerHTML = jobs.map(j => {
          const dur = Utils.calcDuration(j.StartTime, j.EndTime);
          return `<tr>
            <td><span class="badge badge-${Utils.jobStateBadge(j.State)}">${Utils.esc(j.State)}</span></td>
            <td>${Utils.esc(j.ReleaseName || j.ProcessType || '—')}</td>
            <td>${Utils.esc(j.HostMachineName || '—')}</td>
            <td>${Utils.formatDate(j.StartTime)}</td>
            <td>${Utils.formatDate(j.EndTime)}</td>
            <td>${Utils.formatDuration(dur)}</td>
            <td title="${Utils.esc(j.Info || '')}">${Utils.esc((j.Info || '').substring(0, 60))}</td>
          </tr>`;
        }).join('');
      } catch (err) {
        tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><p>${Utils.esc(err.message)}</p></div></td></tr>`;
      }
    };
    await load();
    document.getElementById('refreshJobs').addEventListener('click', () => {
      document.getElementById('jobsBody').innerHTML = '<tr><td colspan="7"><div class="loading"><span class="spinner"></span> Loading...</div></td></tr>';
      load();
    });
  },

  /* ================================================================
   *  ASSETS
   * ================================================================ */
  assets() {
    return `
      <div class="page-header">
        <div>
          <h1>Assets Browser</h1>
          <div class="subtitle">Orchestrator assets and credentials</div>
        </div>
        <button class="btn btn-primary" id="refreshAssets">Refresh</button>
      </div>
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Value</th>
                <th>Scope</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="assetsBody">
              <tr><td colspan="5"><div class="loading"><span class="spinner"></span> Loading assets...</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  async assetsInit() {
    const load = async () => {
      const tbody = document.getElementById('assetsBody');
      try {
        const assets = await UiPathAPI.getAssets();
        if (!assets.length) {
          tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><p>No assets found.</p></div></td></tr>';
          return;
        }
        tbody.innerHTML = assets.map(a => {
          const isCredential = a.ValueType === 'Credential';
          const displayVal = isCredential
            ? '<span style="color:var(--text-muted)">••••••••</span>'
            : `<span class="credential-value">${Utils.esc(a.Value ?? a.StringValue ?? '—')}</span>`;

          return `<tr>
            <td><strong>${Utils.esc(a.Name)}</strong></td>
            <td><span class="badge badge-${isCredential ? 'warning' : 'neutral'}">${Utils.esc(a.ValueType)}</span></td>
            <td class="asset-value-cell" data-id="${a.Id}" data-type="${a.ValueType}">${displayVal}</td>
            <td>${Utils.esc(a.ValueScope || 'Global')}</td>
            <td>${isCredential ? `<button class="btn btn-sm btn-secondary reveal-btn" data-id="${a.Id}">Reveal</button>` : ''}</td>
          </tr>`;
        }).join('');

        // Reveal buttons
        tbody.querySelectorAll('.reveal-btn').forEach(btn => {
          btn.addEventListener('click', async () => {
            const id = btn.dataset.id;
            try {
              btn.textContent = '...';
              const asset = await UiPathAPI.getAssetById(id);
              const cell = tbody.querySelector(`.asset-value-cell[data-id="${id}"]`);
              if (asset.CredentialUsername || asset.CredentialPassword) {
                cell.innerHTML = `
                  <div><small style="color:var(--text-muted)">User:</small> <span class="credential-value">${Utils.esc(asset.CredentialUsername)}</span></div>
                  <div><small style="color:var(--text-muted)">Pass:</small> <span class="credential-value">${Utils.esc(asset.CredentialPassword)}</span></div>`;
              } else {
                cell.innerHTML = `<span class="credential-value">${Utils.esc(asset.Value ?? '—')}</span>`;
              }
              btn.textContent = 'Revealed';
              btn.disabled = true;
            } catch (err) {
              btn.textContent = 'Error';
              Utils.toast(err.message, 'error');
            }
          });
        });
      } catch (err) {
        tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><p>${Utils.esc(err.message)}</p></div></td></tr>`;
      }
    };
    await load();
    document.getElementById('refreshAssets').addEventListener('click', () => {
      document.getElementById('assetsBody').innerHTML = '<tr><td colspan="5"><div class="loading"><span class="spinner"></span> Loading...</div></td></tr>';
      load();
    });
  },

  /* ================================================================
   *  LOGS
   * ================================================================ */
  logs() {
    return `
      <div class="page-header">
        <div>
          <h1>Logs Viewer</h1>
          <div class="subtitle">UiPath robot execution logs</div>
        </div>
      </div>
      <div class="filter-bar">
        <div class="form-group">
          <label>Level</label>
          <select class="form-control" id="logLevel">
            <option value="">All Levels</option>
            <option value="Info">Info</option>
            <option value="Warn">Warn</option>
            <option value="Error">Error</option>
            <option value="Fatal">Fatal</option>
            <option value="Trace">Trace</option>
          </select>
        </div>
        <div class="form-group">
          <label>Process</label>
          <input class="form-control" id="logProcess" placeholder="Process name...">
        </div>
        <div class="form-group">
          <label>Robot</label>
          <input class="form-control" id="logRobot" placeholder="Robot name...">
        </div>
        <div class="form-group">
          <label>From</label>
          <input class="form-control" type="date" id="logFrom">
        </div>
        <div class="form-group">
          <label>To</label>
          <input class="form-control" type="date" id="logTo">
        </div>
        <div class="form-group" style="align-self:flex-end;">
          <button class="btn btn-primary" id="applyLogFilter">Apply</button>
        </div>
      </div>
      <div class="card" style="padding:0;">
        <div id="logsContainer" style="max-height:65vh;overflow-y:auto;">
          <div class="loading"><span class="spinner"></span> Loading logs...</div>
        </div>
      </div>
    `;
  },

  async logsInit() {
    const loadLogs = async () => {
      const container = document.getElementById('logsContainer');
      const filters = [];
      const level = document.getElementById('logLevel').value;
      const process = document.getElementById('logProcess').value.trim();
      const robot = document.getElementById('logRobot').value.trim();
      const from = document.getElementById('logFrom').value;
      const to = document.getElementById('logTo').value;

      if (level) filters.push(`Level eq '${level}'`);
      if (process) filters.push(`contains(ProcessName, '${process}')`);
      if (robot) filters.push(`contains(RobotName, '${robot}')`);
      if (from) filters.push(`TimeStamp ge ${from}T00:00:00Z`);
      if (to) filters.push(`TimeStamp le ${to}T23:59:59Z`);

      try {
        const logs = await UiPathAPI.getLogs(300, filters.join(' and '));
        if (!logs.length) {
          container.innerHTML = '<div class="empty-state"><p>No logs found.</p></div>';
          return;
        }
        container.innerHTML = logs.map(l => {
          const lvl = (l.Level || 'info').toLowerCase();
          const ts = new Date(l.TimeStamp).toLocaleString('en-US', {
            month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
          });
          return `<div class="log-entry">
            <span class="log-timestamp">${Utils.esc(ts)}</span>
            <span class="log-level ${lvl}">${Utils.esc(l.Level)}</span>
            <span class="log-robot" title="${Utils.esc(l.RobotName)}">${Utils.esc(l.RobotName || '—')}</span>
            <span class="log-message">${Utils.esc(l.Message)}</span>
          </div>`;
        }).join('');
      } catch (err) {
        container.innerHTML = `<div class="empty-state"><p>${Utils.esc(err.message)}</p></div>`;
      }
    };

    await loadLogs();
    document.getElementById('applyLogFilter').addEventListener('click', () => {
      document.getElementById('logsContainer').innerHTML = '<div class="loading"><span class="spinner"></span> Loading...</div>';
      loadLogs();
    });
  },

  /* ================================================================
   *  PACKAGES
   * ================================================================ */
  packages() {
    return `
      <div class="page-header">
        <div>
          <h1>Packages</h1>
          <div class="subtitle">Published automation packages</div>
        </div>
        <button class="btn btn-primary" id="refreshPkgs">Refresh</button>
      </div>
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Package ID</th>
                <th>Title</th>
                <th>Version</th>
                <th>Authors</th>
                <th>Published</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="pkgsBody">
              <tr><td colspan="6"><div class="loading"><span class="spinner"></span> Loading packages...</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  async packagesInit() {
    const load = async () => {
      const tbody = document.getElementById('pkgsBody');
      try {
        const pkgs = await UiPathAPI.getPackages();
        if (!pkgs.length) {
          tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state"><p>No packages found.</p></div></td></tr>';
          return;
        }
        tbody.innerHTML = pkgs.map(p => `<tr>
          <td><strong>${Utils.esc(p.Id || p.Key || '—')}</strong></td>
          <td>${Utils.esc(p.Title || p.Id || '—')}</td>
          <td><span class="badge badge-info">${Utils.esc(p.Version || '—')}</span></td>
          <td>${Utils.esc(p.Authors || '—')}</td>
          <td>${Utils.formatDate(p.Published || p.Created)}</td>
          <td><button class="btn btn-sm btn-secondary download-pkg" data-id="${Utils.esc(p.Id || p.Key)}" data-version="${Utils.esc(p.Version)}">Download</button></td>
        </tr>`).join('');

        tbody.querySelectorAll('.download-pkg').forEach(btn => {
          btn.addEventListener('click', async () => {
            try {
              btn.textContent = 'Downloading...';
              await UiPathAPI.downloadPackage(btn.dataset.id, btn.dataset.version);
              btn.textContent = 'Done';
              Utils.toast('Package download started.', 'success');
            } catch (err) {
              btn.textContent = 'Error';
              Utils.toast(err.message, 'error');
            }
          });
        });
      } catch (err) {
        tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><p>${Utils.esc(err.message)}</p></div></td></tr>`;
      }
    };
    await load();
    document.getElementById('refreshPkgs').addEventListener('click', () => {
      document.getElementById('pkgsBody').innerHTML = '<tr><td colspan="6"><div class="loading"><span class="spinner"></span> Loading...</div></td></tr>';
      load();
    });
  },

  /* ================================================================
   *  RELEASES
   * ================================================================ */
  releases() {
    return `
      <div class="page-header">
        <div>
          <h1>Releases</h1>
          <div class="subtitle">Process releases and package versions</div>
        </div>
        <button class="btn btn-primary" id="refreshReleases">Refresh</button>
      </div>
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Process Key</th>
                <th>Package Version</th>
                <th>Environment</th>
                <th>Description</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody id="releasesBody">
              <tr><td colspan="6"><div class="loading"><span class="spinner"></span> Loading releases...</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  async releasesInit() {
    const load = async () => {
      const tbody = document.getElementById('releasesBody');
      try {
        const releases = await UiPathAPI.getReleases();
        if (!releases.length) {
          tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state"><p>No releases found.</p></div></td></tr>';
          return;
        }
        tbody.innerHTML = releases.map(r => `<tr>
          <td><strong>${Utils.esc(r.Name)}</strong></td>
          <td>${Utils.esc(r.ProcessKey || '—')}</td>
          <td><span class="badge badge-info">${Utils.esc(r.ProcessVersion || '—')}</span></td>
          <td>${Utils.esc(r.EnvironmentName || r.EntryPointPath || '—')}</td>
          <td title="${Utils.esc(r.Description || '')}">${Utils.esc((r.Description || '—').substring(0, 80))}</td>
          <td>${Utils.formatDate(r.CreationTime)}</td>
        </tr>`).join('');
      } catch (err) {
        tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><p>${Utils.esc(err.message)}</p></div></td></tr>`;
      }
    };
    await load();
    document.getElementById('refreshReleases').addEventListener('click', () => {
      document.getElementById('releasesBody').innerHTML = '<tr><td colspan="6"><div class="loading"><span class="spinner"></span> Loading...</div></td></tr>';
      load();
    });
  },

  /* ================================================================
   *  PROCESSES
   * ================================================================ */
  processes() {
    return `
      <div class="page-header">
        <div>
          <h1>Processes</h1>
          <div class="subtitle">Automation processes with environment and version info</div>
        </div>
        <button class="btn btn-primary" id="refreshProcs">Refresh</button>
      </div>
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Key / ID</th>
                <th>Version</th>
                <th>Environment</th>
                <th>Feed</th>
                <th>Published</th>
              </tr>
            </thead>
            <tbody id="procsBody">
              <tr><td colspan="6"><div class="loading"><span class="spinner"></span> Loading processes...</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  async processesInit() {
    const load = async () => {
      const tbody = document.getElementById('procsBody');
      try {
        const procs = await UiPathAPI.getProcesses();
        if (!procs.length) {
          tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state"><p>No processes found.</p></div></td></tr>';
          return;
        }
        tbody.innerHTML = procs.map(p => `<tr>
          <td><strong>${Utils.esc(p.Title || p.Id)}</strong></td>
          <td>${Utils.esc(p.Key || p.Id || '—')}</td>
          <td><span class="badge badge-info">${Utils.esc(p.Version || '—')}</span></td>
          <td>${Utils.esc(p.EnvironmentName || p.FeedId || '—')}</td>
          <td>${Utils.esc(p.FeedId || '—')}</td>
          <td>${Utils.formatDate(p.Published || p.Created)}</td>
        </tr>`).join('');
      } catch (err) {
        tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><p>${Utils.esc(err.message)}</p></div></td></tr>`;
      }
    };
    await load();
    document.getElementById('refreshProcs').addEventListener('click', () => {
      document.getElementById('procsBody').innerHTML = '<tr><td colspan="6"><div class="loading"><span class="spinner"></span> Loading...</div></td></tr>';
      load();
    });
  },

  /* ================================================================
   *  INCIDENTS (ServiceNow)
   * ================================================================ */
  incidents() {
    return `
      <div class="page-header">
        <div>
          <h1>Incidents</h1>
          <div class="subtitle">ServiceNow incidents for your assignment group</div>
        </div>
        <button class="btn btn-primary" id="refreshInc">Refresh</button>
      </div>
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Number</th>
                <th>Priority</th>
                <th>State</th>
                <th>Short Description</th>
                <th>Assigned To</th>
                <th>Created</th>
                <th>PA Link</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="incBody">
              <tr><td colspan="8"><div class="loading"><span class="spinner"></span> Loading incidents...</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  async incidentsInit() {
    const load = async () => {
      const tbody = document.getElementById('incBody');
      try {
        const incidents = await ServiceNowAPI.getIncidents();
        if (!incidents.length) {
          tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state"><p>No incidents found.</p></div></td></tr>';
          return;
        }
        tbody.innerHTML = incidents.map(inc => {
          const num = inc.number || inc.sys_id;
          const paLink = Utils.getPALink('incident', num);
          const paHtml = paLink
            ? `<span class="pa-tag">${Utils.esc(paLink)}<button class="remove-tag" data-type="incident" data-id="${Utils.esc(num)}">&times;</button></span>`
            : '<span style="color:var(--text-muted)">—</span>';

          const priorityBadge = { '1': 'danger', '2': 'danger', '3': 'warning', '4': 'info', '5': 'neutral' };
          const priClass = priorityBadge[inc.priority] || 'neutral';

          return `<tr>
            <td><strong>${Utils.esc(num)}</strong></td>
            <td><span class="badge badge-${priClass}">P${Utils.esc(inc.priority)}</span></td>
            <td><span class="badge badge-${Utils.incidentStateBadge(inc.state)}">${Utils.esc(typeof inc.state === 'string' && inc.state.length > 1 ? inc.state : Utils.incidentStateLabel(inc.state))}</span></td>
            <td title="${Utils.esc(inc.short_description)}">${Utils.esc((inc.short_description || '').substring(0, 70))}</td>
            <td>${Utils.esc(inc.assigned_to || '—')}</td>
            <td>${Utils.formatDate(inc.sys_created_on)}</td>
            <td class="pa-link-cell">${paHtml}</td>
            <td><button class="btn btn-sm btn-secondary link-pa-btn" data-type="incident" data-id="${Utils.esc(num)}">Link PA</button></td>
          </tr>`;
        }).join('');

        _bindLinkButtons(tbody, load);
      } catch (err) {
        tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><p>${Utils.esc(err.message)}</p></div></td></tr>`;
      }
    };
    await load();
    document.getElementById('refreshInc').addEventListener('click', () => {
      document.getElementById('incBody').innerHTML = '<tr><td colspan="8"><div class="loading"><span class="spinner"></span> Loading...</div></td></tr>';
      load();
    });
  },

  /* ================================================================
   *  TASKS (ServiceNow)
   * ================================================================ */
  tasks() {
    return `
      <div class="page-header">
        <div>
          <h1>Tasks</h1>
          <div class="subtitle">ServiceNow tasks for your assignment group</div>
        </div>
        <button class="btn btn-primary" id="refreshTasks">Refresh</button>
      </div>
      <div class="card">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Number</th>
                <th>State</th>
                <th>Short Description</th>
                <th>Assigned To</th>
                <th>Created</th>
                <th>PA Link</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="tasksBody">
              <tr><td colspan="7"><div class="loading"><span class="spinner"></span> Loading tasks...</div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  async tasksInit() {
    const load = async () => {
      const tbody = document.getElementById('tasksBody');
      try {
        const tasks = await ServiceNowAPI.getTasks();
        if (!tasks.length) {
          tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state"><p>No tasks found.</p></div></td></tr>';
          return;
        }
        tbody.innerHTML = tasks.map(t => {
          const num = t.number || t.sys_id;
          const paLink = Utils.getPALink('task', num);
          const paHtml = paLink
            ? `<span class="pa-tag">${Utils.esc(paLink)}<button class="remove-tag" data-type="task" data-id="${Utils.esc(num)}">&times;</button></span>`
            : '<span style="color:var(--text-muted)">—</span>';

          const stateLabel = typeof t.state === 'string' && t.state.length > 1 ? t.state : `State ${t.state}`;

          return `<tr>
            <td><strong>${Utils.esc(num)}</strong></td>
            <td><span class="badge badge-neutral">${Utils.esc(stateLabel)}</span></td>
            <td title="${Utils.esc(t.short_description)}">${Utils.esc((t.short_description || '').substring(0, 70))}</td>
            <td>${Utils.esc(t.assigned_to || '—')}</td>
            <td>${Utils.formatDate(t.sys_created_on)}</td>
            <td class="pa-link-cell">${paHtml}</td>
            <td><button class="btn btn-sm btn-secondary link-pa-btn" data-type="task" data-id="${Utils.esc(num)}">Link PA</button></td>
          </tr>`;
        }).join('');

        _bindLinkButtons(tbody, load);
      } catch (err) {
        tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><p>${Utils.esc(err.message)}</p></div></td></tr>`;
      }
    };
    await load();
    document.getElementById('refreshTasks').addEventListener('click', () => {
      document.getElementById('tasksBody').innerHTML = '<tr><td colspan="7"><div class="loading"><span class="spinner"></span> Loading...</div></td></tr>';
      load();
    });
  },
};

/* ── Shared: PA link/unlink logic ─────────────────────────── */
function _bindLinkButtons(tbody, reloadFn) {
  // Remove tag buttons
  tbody.querySelectorAll('.remove-tag').forEach(btn => {
    btn.addEventListener('click', () => {
      Utils.removePALink(btn.dataset.type, btn.dataset.id);
      Utils.toast('PA link removed.', 'info');
      reloadFn();
    });
  });

  // Link PA buttons
  tbody.querySelectorAll('.link-pa-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const type = btn.dataset.type;
      const id = btn.dataset.id;

      let processOptions = '';
      try {
        if (Settings.isUiPathConfigured()) {
          const names = await UiPathAPI.getProcessNames();
          processOptions = names.map(n => `<option value="${Utils.esc(n)}">${Utils.esc(n)}</option>`).join('');
        }
      } catch { /* ignore — user can type manually */ }

      const body = `
        <div class="form-group">
          <label>PA Process Name</label>
          ${processOptions
            ? `<select class="form-control" id="paSelectProcess">
                <option value="">— Select a process —</option>
                ${processOptions}
                <option value="__custom__">Custom (type below)...</option>
              </select>`
            : ''}
          <input class="form-control" id="paCustomProcess" placeholder="Type process name..."
                 style="margin-top:8px;${processOptions ? 'display:none;' : ''}">
        </div>
        <button class="btn btn-primary" id="savePALink" style="margin-top:8px;">Save Link</button>
      `;

      Utils.openModal(`Link PA Process to ${id}`, body);

      const select = document.getElementById('paSelectProcess');
      const custom = document.getElementById('paCustomProcess');
      if (select) {
        select.addEventListener('change', () => {
          custom.style.display = select.value === '__custom__' ? '' : 'none';
        });
      }

      document.getElementById('savePALink').addEventListener('click', () => {
        let name = '';
        if (select && select.value && select.value !== '__custom__') {
          name = select.value;
        } else {
          name = custom.value.trim();
        }
        if (!name) {
          Utils.toast('Please enter a process name.', 'error');
          return;
        }
        Utils.savePALink(type, id, name);
        Utils.closeModal();
        Utils.toast(`Linked ${id} to ${name}`, 'success');
        reloadFn();
      });
    });
  });
}
