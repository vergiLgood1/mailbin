# Email Detail View Design

## Intent

Make received email content inspectable from the Mailbin web UI: metadata plus both plain-text and HTML bodies.

## Goals

- Clicking a message in the list opens a detail view.
- Detail view shows From, To, Subject, Received time, text body, and HTML body.
- HTML body renders in a sandboxed `<iframe>` with no scripts.
- Message metadata and text body are escaped via DOM APIs (`textContent`).
- Existing D1 databases get the `html_body` column through a one-time migration.

## Non-goals

- Attachments, CC/BCC, raw headers, raw MIME storage.
- Editing or replying to messages.

## Constraints

- Existing API endpoint `GET /api/inboxes/:address/messages` is reused unchanged.
- `messages.html_body` is already added to `schema.sql`, queries, and email handler in the working tree.
- Frontend remains vanilla JS with no new dependencies.

## Approaches

1. **Detail panel with tabs and sandboxed HTML iframe (chosen).** Keep list compact; selected message renders in a dedicated detail section with Text/HTML tabs. Trades a little UI code for safety and readability.
2. **Expand all messages inline.** Simpler, but HTML emails and long bodies make the list unusable.
3. **Render HTML directly into the main DOM.** Fast to build, rejected: untrusted email HTML can execute scripts or steal session state.

## Design

- Message list items are buttons showing from, subject, time, and a short plain-text preview.
- Selecting an item opens a detail panel under the list with a Back/Close action.
- Metadata grid: From, To (`inbox_address`), Subject, Received (`received_at`).
- Body tabs: `Text` and `HTML`, with HTML tab hidden when `html_body` is empty. Default to HTML when present and text body is empty; otherwise Text.
- HTML tab contains `<iframe sandbox="">` with `srcdoc` set to the email HTML. Sandbox has no `allow-scripts`, `allow-same-origin`, or navigation permissions.
- Text tab renders `body` with `textContent` and `white-space: pre-wrap`.
- Empty text body shows `(no text body)`. Empty HTML body defaults to text tab.
- A migration file `src/db/migrations/0002_add_html_body.sql` runs `ALTER TABLE messages ADD COLUMN html_body TEXT DEFAULT '';` for existing databases.
- Fresh databases get `html_body` from `src/db/schema.sql` already.
