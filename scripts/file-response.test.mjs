import test from 'node:test';
import assert from 'node:assert/strict';
import { notionFileResponseHeaders } from '../src/lib/security/fileResponse.ts';
import { isAllowedNotionFileUrl } from '../src/lib/notion/imageProxy.ts';

test('uploaded active documents cannot execute in the blog origin', () => {
  for (const type of ['text/html; charset=utf-8', 'image/svg+xml', 'application/xhtml+xml', null]) {
    const headers = notionFileResponseHeaders(type);
    assert.equal(headers.get('Content-Disposition'), 'attachment');
    assert.equal(headers.get('Content-Security-Policy'), "default-src 'none'; sandbox");
    assert.equal(headers.get('X-Content-Type-Options'), 'nosniff');
  }
});

test('normal images, media and PDF remain viewable inline with a sandbox', () => {
  for (const type of ['image/png', 'image/jpeg', 'video/mp4', 'audio/mpeg', 'application/pdf']) {
    const headers = notionFileResponseHeaders(type);
    assert.equal(headers.get('Content-Type'), type);
    assert.equal(headers.get('Content-Disposition'), 'inline');
    assert.ok(headers.get('Content-Security-Policy').includes('sandbox'));
  }
});

test('Notion upstream URLs reject credentials, custom ports and host lookalikes', () => {
  assert.equal(isAllowedNotionFileUrl('https://prod-files-secure.s3.us-west-2.amazonaws.com/file'), true);
  for (const value of [
    'https://www.notion.so.attacker.example/file',
    'https://user:password@www.notion.so/file',
    'https://www.notion.so:8443/file',
    'http://www.notion.so/file',
  ]) assert.equal(isAllowedNotionFileUrl(value), false);
});
