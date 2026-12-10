import assert from 'node:assert/strict';
import { test } from 'node:test';

import { appJsonLd, appMarkdown, htmlToText } from '../../modules/apps/agent.ts';
import { sitemapXml } from '../../modules/help/pages.server.ts';
import type { AppPage } from '../../modules/apps/types.ts';

const ORIGIN = 'https://example.test';

const app = {
  ident: 'org.example.app',
  name: 'Example',
  icon: 'data:image/png;base64,AAAA',
  summary: 'A small example.',
  about: '<p>First <a href="https://example.org/x">link</a> &amp; more.</p><ul><li>One</li><li>Two</li></ul>',
  images: ['https://cdn.example/shot.png'],
  repository: 'https://github.com/example/app',
  website: '',
  license: 'MIT',
  tags: ['tools', 'notes'],
  arches: ['arm64-v8a'],
  sha256: 'ab12',
  release: { version: '1.2.3', count: 1, sizeLabel: '4 MB', minAndroid: '8', certificate: 'c', apkUrl: 'https://cdn.example/a.apk', versionCode: 12 },
  publisher: { pubkey: 'p', npub: 'npub1x', name: 'Dev', picture: '', proof: { id: 'i', createdAt: 1, expiry: 2 } },
  security: { pills: [{ key: 'k', label: 'Open source', tone: 'good' }], flags: [], notice: '', body: '', permissions: [{ id: 'CAMERA', label: 'Camera', does: 'Takes photos.', note: '' }], source: true },
  releases: [{ version: '1.2.3', date: 1_700_000_000, notes: '<p>Fixed it.</p>' }],
  related: [{ ident: 'org.other', name: 'Other', icon: '', summary: 'Another.' }],
  social: { coordinates: ['32267:abc:org.example.app'] },
} as unknown as AppPage;

test('html becomes readable text with links and lists kept', () => {
  const text = htmlToText(app.about);
  assert.match(text, /First \[link\]\(https:\/\/example\.org\/x\) & more\./);
  assert.match(text, /\n- One\n- Two/);
  assert.doesNotMatch(text, /</);
});

test('the Markdown twin carries the facts an agent needs', () => {
  const md = appMarkdown(app, ORIGIN);
  assert.match(md, /^---\nid: org\.example\.app\nname: Example\nurl: https:\/\/example\.test\/apps\/org\.example\.app\n/);
  for (const fact of ['version: 1.2.3', 'sha256: ab12', 'apk: https://cdn.example/a.apk', 'license: MIT', 'nostr_address: 32267:abc:org.example.app']) {
    assert.ok(md.includes(fact), fact);
  }
  assert.match(md, /## Permissions\n\n- Camera: Takes photos\./);
  assert.match(md, /### 1\.2\.3 \(2023-11-14\)\n\nFixed it\./);
  assert.match(md, /\[Other\]\(https:\/\/example\.test\/apps\/org\.other\.md\)/);
});

test('structured data describes the app and drops what it lacks', () => {
  const ld = appJsonLd(app, ORIGIN);
  assert.equal(ld['@type'], 'SoftwareApplication');
  assert.equal(ld.operatingSystem, 'Android 8+');
  assert.equal(ld.image, 'https://cdn.example/shot.png');
  const json = JSON.parse(JSON.stringify(ld));
  assert.equal('sameAs' in json, true);
  assert.equal(json.softwareVersion, '1.2.3');
  const bare = JSON.parse(JSON.stringify(appJsonLd({ ...app, images: [], release: null, publisher: null, repository: '', tags: [] } as AppPage, ORIGIN)));
  assert.equal(bare.image, undefined);
  assert.equal(bare.operatingSystem, 'Android');
  assert.equal(bare.author, undefined);
});

test('the sitemap lists apps after the site pages', () => {
  const xml = sitemapXml(ORIGIN, ['/apps/org.example.app']);
  assert.ok(xml.includes('<loc>https://example.test/apps/org.example.app</loc>'));
});
