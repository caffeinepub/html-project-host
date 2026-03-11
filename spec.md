# HTML Project Host

## Current State
New project with no existing implementation.

## Requested Changes (Diff)

### Add
- User authentication (login/signup) so changes are account-based
- Admin role: admin uploads/manages projects that are universally visible
- Per-user projects: logged-in users can upload and manage their own HTML projects
- Each uploaded HTML project gets a unique URL/slug (e.g. `/view/:projectId`)
- Project viewer page that serves the HTML inside a sandboxed iframe
- **CaffeineAPI bridge**: the viewer injects a script into the HTML before rendering it, exposing `window.caffeineAPI` with these methods:
  - `caffeineAPI.getData(key)` -- reads a key from the project's key-value store
  - `caffeineAPI.setData(key, value)` -- writes a value to the project's key-value store
  - `caffeineAPI.subscribe(key, callback)` -- polls for changes and calls callback when value changes
  - `caffeineAPI.getProjectId()` -- returns the current project ID
  - `caffeineAPI.getUserId()` -- returns the current logged-in user ID (or null)
- The bridge works via postMessage between the iframe and the parent viewer page
- The parent viewer page polls backend for data store changes and relays them to the iframe
- Real-time sync: viewer polls every 3 seconds for both HTML content changes and data store changes
- If the HTML content is updated (re-uploaded), the iframe auto-reloads without user refresh
- Dashboard: list of projects with upload, rename, delete, and copy-link actions
- Project data store: per-project key-value store backend API for arbitrary string data

### Modify
- N/A (new project)

### Remove
- N/A

## Implementation Plan
1. Backend: user auth, project CRUD (upload HTML as blob, metadata), per-project key-value store, versioning/hash for change detection
2. Select components: authorization, blob-storage
3. Frontend: Auth pages, dashboard, project viewer with postMessage bridge and API injection, real-time polling
