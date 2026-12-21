import test from 'node:test';
import assert from 'node:assert/strict';
import { getInitialTab, getPreview } from '../src/web/detail-utils.js';

test('getInitialTab uses text tab when text body exists', () => {
  assert.equal(getInitialTab('hello', '<p>hi</p>'), 'text');
});

test('getInitialTab uses html tab when only html body exists', () => {
  assert.equal(getInitialTab('', '<p>hi</p>'), 'html');
});

test('getInitialTab falls back to text when both bodies are empty', () => {
  assert.equal(getInitialTab('   ', ''), 'text');
});

test('getPreview prefers plain text body', () => {
  assert.equal(getPreview('hello world', '<p>ignored</p>'), 'hello world');
});

test('getPreview strips markup from html-only body', () => {
  assert.equal(
    getPreview('', '<style>.x{}</style><p>Hello <b>there</b></p>'),
    'Hello there'
  );
});

test('getPreview shows placeholder when empty', () => {
  assert.equal(getPreview('', ''), '(no content)');
});

test('getPreview truncates long text with ellipsis', () => {
  assert.equal(getPreview('abcdefghijklmnopqrstuvwxyz', '', 10), 'abcdefghi…');
});
