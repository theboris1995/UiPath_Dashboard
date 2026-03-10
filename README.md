# PA Command Center

A unified dark-mode web dashboard for managing UiPath Orchestrator automations and ServiceNow incidents/tasks from a single interface. Built with plain HTML, CSS, and JavaScript — no frameworks, no build tools, no dependencies.

---

## Features

### UiPath Orchestrator

| Section | Description |
|---------|-------------|
| **Jobs Dashboard** | View recent job executions with status badges, process name, robot/machine, start/end timestamps, calculated duration, and info messages. |
| **Assets Browser** | Browse all Orchestrator assets. Credential-type assets include a **Reveal** button that fetches and displays the username and password in plain text. |
| **Logs Viewer** | Searchable, filterable log viewer with monospace formatting. Filter by log level (Info, Warn, Error, Fatal, Trace), process name, robot name, and date range. |
| **Packages** | Lists all published automation packages with version info. Includes a **one-click download** button that fetches the `.nupkg` file directly from Orchestrator. |
| **Releases** | View release configurations including the associated process key, package version, environment, and description. |
| **Processes** | Lists all automation processes with their current version, environment/folder, and feed information. |

### ServiceNow

| Section | Description |
|---------|-------------|
| **Incidents** | Lists incidents filtered by your team's assignment group. Displays number, priority, state, description, assignee, and creation date. |
| **Tasks** | Lists catalog/service tasks filtered by your team's assignment group with state, description, and assignee info. |
| **PA Process Linking** | Tag any incident or task with a UiPath process name. Select from a dropdown of live process names pulled from Orchestrator, or type a custom name. Links persist locally and display as tags in the table. |

### General

- Clean, modern **dark-mode UI** with a fixed sidebar navigation
- All credentials stored in **browser `localStorage` only** — never transmitted anywhere except the respective API endpoints
- **Settings page** with separate forms for UiPath and ServiceNow credentials, plus "Test Connection" buttons for each
- Toast notifications for success/error feedback
- Responsive layout that collapses the sidebar on smaller screens

---

## Screenshots

> Open `index.html` to see the dashboard in action. The app routes to the **Settings** page on first launch when no credentials are configured.

---

## Project Structure

```
UIPath_Dashboard/
├── index.html                 # App shell — sidebar, content area, modal
├── css/
│   └── styles.css             # Complete dark-mode theme and component styles
└── js/
    ├── app.js                 # Router and page navigation controller
    ├── pages.js               # All page renderers (HTML templates + init logic)
    ├── settings.js            # LocalStorage credential manager
    ├── uipath-api.js          # UiPath Orchestrator REST/OData API client
    ├── servicenow-api.js      # ServiceNow Table API client
    └── utils.js               # Toast notifications, date formatting, PA linking
```

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/theboris1995/UiPath_Dashboard.git
cd UiPath_Dashboard
```

### 2. Serve locally

Since the app makes API calls, it must be served over HTTP (not `file://`). Use any local server:

```bash
# Python
python3 -m http.server 8080

# Node.js (if http-server is installed)
npx http-server -p 8080

# PHP
php -S localhost:8080
```

Then open [http://localhost:8080](http://localhost:8080) in your browser.

### 3. Configure credentials

On first launch you'll land on the **Settings** page. Fill in your credentials for one or both platforms:

#### UiPath Orchestrator

| Field | Description |
|-------|-------------|
| **Base URL** | Your Orchestrator URL. Cloud example: `https://cloud.uipath.com/{org}/{tenant}/orchestrator_` |
| **Tenant Name** | The tenant name (e.g., `Default`) |
| **Client ID** | *(Cloud only)* OAuth application Client ID |
| **User Key** | *(Cloud only)* Your API access refresh token |
| **API Key** | *(On-prem only)* Bearer token for authentication |
| **Org Unit ID** | *(Optional)* Folder/Organization Unit ID to scope requests |

> Use **either** Cloud OAuth (Client ID + User Key) **or** an on-prem API Key — not both.

#### ServiceNow

| Field | Description |
|-------|-------------|
| **Instance URL** | Your instance URL, e.g., `https://yourcompany.service-now.com` |
| **Username** | ServiceNow account with table read access |
| **Password** | Account password (used for Basic auth) |
| **Assignment Group** | *(Optional)* Filter incidents and tasks to this group name |

Click **Test Connection** after saving to verify your credentials work.

---

## API Details

### UiPath Orchestrator API

The app communicates with UiPath Orchestrator's OData REST API. Endpoints used:

| Endpoint | Purpose |
|----------|---------|
| `POST https://account.uipath.com/oauth/token` | OAuth token exchange (Cloud) |
| `GET /odata/Jobs` | Fetch job execution history |
| `GET /odata/Assets` | List assets |
| `GET /odata/Assets({id})` | Fetch single asset (for credential reveal) |
| `GET /odata/RobotLogs` | Fetch robot execution logs |
| `GET /odata/Processes` | List processes and packages |
| `GET /odata/Releases` | List releases |
| `GET /odata/Processes/UiPath.Server.Configuration.OData.DownloadPackage` | Download `.nupkg` package file |

### ServiceNow Table API

The app uses ServiceNow's REST Table API with Basic authentication:

| Endpoint | Purpose |
|----------|---------|
| `GET /api/now/table/incident` | Fetch incidents |
| `GET /api/now/table/sc_task` | Fetch catalog tasks |

---

## CORS Considerations

Browsers enforce CORS (Cross-Origin Resource Sharing) policies. If your UiPath Orchestrator or ServiceNow instance doesn't include CORS headers for your local server origin, API calls will be blocked.

**Solutions:**

1. **Browser extension** — Install a CORS-unblock extension for development use (e.g., "CORS Unblock" for Chrome/Firefox)
2. **Reverse proxy** — Set up a local proxy (e.g., nginx, Caddy) that forwards requests and adds CORS headers
3. **Server-side configuration** — If you control the API server, add your local origin to the allowed CORS origins

---

## Security Notes

- All credentials are stored in your browser's `localStorage` and **never leave your machine** except when sent directly to the respective API endpoints (UiPath or ServiceNow)
- No analytics, telemetry, or third-party scripts are included
- The "Reveal" button for credential assets calls the UiPath API to fetch the plain-text value — use with caution in shared environments
- Consider using a dedicated service account with **read-only** permissions for both platforms

---

## Technology

- **HTML5** — Semantic markup, no templating engine
- **CSS3** — Custom properties (CSS variables), grid, flexbox, responsive design
- **Vanilla JavaScript** — ES6+, async/await, Fetch API, no frameworks or libraries
- **LocalStorage** — Client-side credential and PA link persistence

---

## License

MIT
