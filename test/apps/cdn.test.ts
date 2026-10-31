import assert from 'node:assert/strict';
import { test } from 'node:test';

import { iconClass, screenshotUrl } from '../../modules/apps/cdn.server.ts';

const HASH = '4f9c69e75fce39c7d9a679159223bed503844d82bf93897ed5f90923d1531e54';

test('iconClass asks our CDN for the icon preset', () => {
  assert.equal(
    iconClass(`https://cdn.zapstore.dev/${HASH}`),
    `https://cdn.zapstore.dev/${HASH}?class=icon`,
  );
  assert.equal(
    iconClass(`https://zsapk.b-cdn.net/blobs/${HASH}.webp`),
    `https://zsapk.b-cdn.net/blobs/${HASH}.webp?class=icon`,
  );
});

test('iconClass replaces an existing class and leaves other hosts alone', () => {
  assert.equal(
    iconClass(`https://cdn.zapstore.dev/${HASH}?class=iconsm&foo=1`),
    `https://cdn.zapstore.dev/${HASH}?class=icon&foo=1`,
  );
  assert.equal(iconClass('https://blossom.primal.net/62fe821a14e927c6abd3e0d79afbb26699dd43e5611469d1858a00c1cdd94410'), '');
  assert.equal(iconClass(''), '');
});

test('screenshotUrl uses the thumbnail class and no width or format', () => {
  assert.equal(
    screenshotUrl(`https://cdn.zapstore.dev/${HASH}`),
    `https://cdn.zapstore.dev/${HASH}?class=thumblg`,
  );
  assert.equal(screenshotUrl('https://example.com/shot.png'), 'https://example.com/shot.png');
  assert.equal(screenshotUrl(''), '');
});
