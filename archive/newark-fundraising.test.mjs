import { test } from 'node:test';
import assert from 'node:assert/strict';
import { previewCampaign } from './newark-fundraising/src/index.ts';
import { previewTestLetter } from './newark-fundraising/src/mailer.ts';
import { getRankedProspects } from './newark-fundraising/src/prospects.ts';
import { validateAddress } from './newark-fundraising/src/validation.ts';

const sender = {
  name: 'Example Volunteer', company: 'Fixture & Co', address_line1: '1 Test Lane',
  address_city: 'Example', address_state: 'NJ', address_zip: '00000-0000',
};
const config = { sender, donationUrl: 'https://example.invalid/support' };
const rows = Array.from({ length: 120 }, (_, i) => ({
  name: 'Fixture ' + i, address_line1: i + ' Sample Street', city: 'Newark', state: 'NJ', zip: '00000',
  category: ['corporate', 'foundation', 'healthcare', 'arts'][i % 4], anchor: i % 4 === 0,
}));

test('ranking keeps original IDs and all four tiers on synthetic data', () => {
  const ranked = getRankedProspects(rows);
  assert.equal(new Set(ranked.map((row) => row.id)).size, 120);
  assert.equal(ranked[0].tier, 'anchor');
  assert.deepEqual([...new Set(ranked.map((row) => row.tier))], ['anchor', 'impact', 'sponsor', 'supporter']);
  assert.ok(ranked.every((r, i) => r.score <= 100 && (i === 0 || r.score <= ranked[i - 1].score)));
});

test('address validation accepts ZIP+4 and rejects unusable addresses', () => {
  assert.ok(validateAddress(sender).valid);
  for (const change of [{ address_line1: '' }, { address_zip: '1234' }, { address_state: 'XX' }]) {
    assert.equal(validateAddress({ ...sender, ...change }).valid, false);
  }
});

test('previews skip duplicates and invalid rows without contacting a provider', (t) => {
  const network = t.mock.method(globalThis, 'fetch', () => assert.fail('unexpected external request'));
  const { previews, report } = previewCampaign([
    ...rows, { ...rows[0], name: '  FIXTURE 0 ' }, { ...rows[1], name: '' },
  ], config);
  assert.equal(report.totalProspects, 122);
  assert.equal(report.skipped, 2);
  assert.equal(report.dryRun, 120);
  assert.equal(report.sent, 0);
  assert.equal(previews[0].result.status, 'dry_run');
  assert.ok(previews[0].text.includes(config.donationUrl));
  assert.ok(previews[0].text.includes(rows[0].name));
  assert.match(previews[0].text, /\$25,000/);
  assert.match(previews.at(-1).text, /\$2,500/);
  assert.match(previewTestLetter(config).html, /Fixture &amp; Co/);
  assert.equal(network.mock.callCount(), 0);
});

test('letter HTML escapes recipient text and rejects non-HTTPS donation links', () => {
  const { previews } = previewCampaign([{ ...rows[0], name: '<b>Test</b>' }], config);
  assert.match(previews[0].html, /&lt;b&gt;Test&lt;\/b&gt;/);
  assert.throws(() => previewCampaign(rows, { ...config, donationUrl: 'http://example.invalid' }), /HTTPS/);
});
