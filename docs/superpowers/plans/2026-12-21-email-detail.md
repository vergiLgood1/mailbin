# Email Detail View Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let users click a message in Mailbin and inspect its metadata, plain-text body, and sandboxed HTML body.

**Architecture:** Reuse `GET /api/inboxes/:address/messages`, which already returns `html_body`. Extend the vanilla JS frontend with a dedicated detail panel built via DOM APIs; render email HTML only inside a sandboxed iframe. Add a migration file for existing D1 databases.

**Tech Stack:** Cloudflare Workers, Hono, D1/SQLite, vanilla JS/CSS, no new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-21-email-detail-design.md`

## Global Constraints

- No new runtime dependencies.
- Do not render untrusted email metadata or text via `innerHTML`.
- Email HTML must never execute scripts: iframe `sandbox` attribute must remain empty (no `allow-scripts`, no `allow-same-origin`).
- Existing working-tree changes in `schema.sql`, `queries.ts`, `email-handler.ts`, and `wrangler.toml` are prerequisites; do not revert them.

## Review Focus

- Email HTML containing `<script>`, `onerror=`, or links must not execute or navigate the parent page inside the iframe.
- Subject/from/body containing `<img onerror=...>` must render as literal text in metadata and list.
- Message with only HTML body should open HTML tab; message with only text body should hide HTML tab.
- Very long body should scroll inside detail panel, not blow up layout.
- Existing D1 DB without `html_body` must fail visibly until migration runs; migration adds column once.

---

### Task 1: Add migration for existing databases

**Files:**
- Create: `src/db/migrations/0002_add_html_body.sql`

**Interfaces:**
- Produces: SQL migration adding `html_body TEXT DEFAULT ''` to `messages`.

- [ ] **Step 1: Create migration file**

```sql
ALTER TABLE messages ADD COLUMN html_body TEXT DEFAULT '';
```

- [ ] **Step 2: Verify SQL syntax locally**

Run: `npx wrangler d1 execute mailbin-db --local --command="SELECT 1"` only if local DB exists; otherwise inspect file. Expected: file contains single `ALTER TABLE` statement.

- [ ] **Step 3: Note migration command**

Document for user: `npx wrangler d1 execute mailbin-db --remote --file=src/db/migrations/0002_add_html_body.sql`.

- [ ] **Step 4: Commit only if user requests commits**

Skip commit; working tree already contains user's uncommitted backend changes.

### Task 2: Add detail panel markup and styles

**Files:**
- Modify: `src/web/index.html`
- Modify: `src/web/styles.css`

**Interfaces:**
- Produces DOM ids: `messageDetail`, `detailFrom`, `detailTo`, `detailSubject`, `detailReceived`, `detailText`, `detailHtml`, `detailHtmlFrame`, `detailTabs`, `tabText`, `tabHtml`, `closeDetailBtn`.

- [ ] **Step 1: Add detail panel markup after `#messageList`**

Add a `.message-detail.hidden` section containing: header row with Back button (`#closeDetailBtn`), metadata grid (`#detailFrom`, `#detailTo`, `#detailSubject`, `#detailReceived`), tab buttons (`#tabText`, `#tabHtml`), text panel (`#detailText`), and HTML panel (`#detailHtml`) containing `<iframe id="detailHtmlFrame" sandbox="" title="Email HTML content"></iframe>`.

- [ ] **Step 2: Add styles**

Style clickable `.message-item` (button reset, full width, text align left), `.message-detail`, metadata grid, tabs, active tab state, scrollable text body, iframe `width:100%; min-height:420px; border:0; background:#fff;`, and responsive adjustments.

- [ ] **Step 3: Verify markup**

Run: `node --check src/web/app.js` (still passes; no JS change yet). Inspect `src/web/index.html` contains all required ids.

- [ ] **Step 4: Commit only if user requests commits**

Skip commit; user's working tree has unrelated pending changes.

### Task 3: Render safe message list and detail view

**Files:**
- Modify: `src/web/app.js:1-21` (DOM refs/state)
- Modify: `src/web/app.js:98-117` (`loadMessages`)
- Modify: `src/web/app.js` (add detail helpers/listeners)

**Interfaces:**
- Consumes: DOM ids from Task 2; message objects `{ id, inbox_address, from_address, subject, body, html_body, received_at }`.
- Produces: `escape` not needed; helper `el(tag, className, text?)`, `renderDetail(msg)`, `showTab('text' | 'html')`.

- [ ] **Step 1: Cache new DOM elements and state**

Add const refs for detail elements and `let currentMessages = []; let selectedMessageId = null;`.

- [ ] **Step 2: Replace `loadMessages` rendering with DOM-based list**

For each message, create `<button type="button" class="message-item">` via `document.createElement`, fill from/subject/time/preview with `textContent`, add click listener to set selection and call `renderDetail(msg)`. Show empty state when no messages. Store `currentMessages = messages`.

- [ ] **Step 3: Implement detail view**

`renderDetail(msg)` fills metadata via `textContent`; sets text panel via `textContent` (or `(no text body)`); sets HTML iframe `srcdoc` property; toggles HTML tab visibility based on `msg.html_body`; defaults to HTML tab when `!msg.body.trim() && msg.html_body`, else Text tab. Reset detail and selection when inbox changes or deleted.

- [ ] **Step 4: Wire tabs and close button**

`tabText`/`tabHtml` toggle active classes and panel visibility. `closeDetailBtn` hides detail panel and clears selection.

- [ ] **Step 5: Verify syntax and types**

Run: `node --check src/web/app.js` and `npx tsc --noEmit`. Expected: both exit 0.

- [ ] **Step 6: Manual verification**

Run `npx wrangler dev`, open UI, create inbox, send/insert test message with text+HTML, click item, confirm metadata, both tabs, sandboxed HTML (no script execution), and mobile layout.

- [ ] **Step 7: Commit only if user requests commits**

Skip commit; user's working tree has unrelated pending changes.
