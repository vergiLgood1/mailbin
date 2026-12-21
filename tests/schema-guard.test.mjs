import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const queries = readFileSync(new URL('../src/db/queries.ts', import.meta.url), 'utf8');
const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

test('getMessages selects explicit columns including html_body', () => {
  const fn = queries.match(/export async function getMessages[\s\S]*?\n}/);
  assert.ok(fn, 'getMessages function not found');
  assert.match(
    fn[0],
    /SELECT id, inbox_address, from_address, subject, body, html_body, received_at FROM messages/
  );
});

test('package scripts expose html_body migration for mailbin-db', () => {
  assert.equal(
    packageJson.scripts['db:migrate:html-body'],
    'wrangler d1 execute mailbin-db --file=src/db/migrations/0002_add_html_body.sql'
  );
  assert.equal(
    packageJson.scripts['db:migrate:html-body:local'],
    'wrangler d1 execute mailbin-db --local --file=src/db/migrations/0002_add_html_body.sql'
  );
});

test('README documents html_body migration command', () => {
  assert.match(readme, /0002_add_html_body\.sql/);
  assert.match(readme, /mailbin-db/);
});
