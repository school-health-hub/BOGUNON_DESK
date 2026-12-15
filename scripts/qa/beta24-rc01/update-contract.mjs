import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { compareUpdateVersions, validateUpdateFeed, verifyUpdateManifest } from '../../../electron-p0/main/update-contract.ts';

const version = '2.0.0-beta.24';
const previous = Array.from({ length: 23 }, (_, index) => `2.0.0-beta.${index + 1}`);
const config = validateUpdateFeed(JSON.parse(await readFile('config/production-electron-update.json', 'utf8')));
assert.ok(config && config.enabled && config.channel === 'beta');
assert.ok(previous.every(value => compareUpdateVersions(version, value) > 0));
assert.equal(compareUpdateVersions(version, version), 0);

const entries = JSON.parse(await readFile('envelope/CANDIDATES.json', 'utf8'));
const file = `BOGUNON-DESK-Setup-${version}-x64.exe`;
const entry = entries.find(candidate => candidate.file === file);
assert.ok(entry && entry.sourceSha === process.env.RC_PRODUCT_SHA);
const hash = createHash('sha256');
let size = 0;
for await (const chunk of createReadStream(join(process.env.RC_PRIVATE, 'files', file))) {
  hash.update(chunk);
  size += chunk.length;
}
const sha256 = hash.digest('hex');
assert.equal(sha256, entry.sha256.toLowerCase());
assert.equal(size, entry.bytes);

// Ephemeral test key. This produces no operational manifest and keeps the production config intact.
const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const isolated = { ...config, publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }).toString() };
const manifest = {
  schema: 2, channel: 'beta', version, notes: 'Isolated verification only',
  url: `https://github.com/school-health-hub/BOGUNON_DESK/releases/download/v${version}/${file}`,
  size, sha256, issuedAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 3600000).toISOString(),
};
const payload = JSON.stringify([manifest.schema,manifest.channel,manifest.version,manifest.notes,manifest.url,manifest.size,manifest.sha256,manifest.issuedAt,manifest.expiresAt]);
const signed = { ...manifest, signature: sign(null, Buffer.from(payload), privateKey).toString('base64') };
for (const value of previous) assert.equal(verifyUpdateManifest(signed, isolated, value).version, version);
assert.throws(() => verifyUpdateManifest(signed, config, previous.at(-1)));
assert.throws(() => verifyUpdateManifest({ ...signed, sha256: '1'.repeat(64) }, isolated, previous.at(-1)));
assert.throws(() => verifyUpdateManifest({ ...signed, signature: 'x' }, isolated, previous.at(-1)));
// A valid same-version manifest is authenticated; the service reports current without a download.
assert.equal(verifyUpdateManifest(signed, isolated, version).version, version);
assert.throws(() => verifyUpdateManifest(signed, isolated, '2.0.0-beta.25'));
const result = { status:'PASS', version, previous, size, sha256, isolatedManifestAccepted:true, productionTrustRejectsSyntheticSignature:true, modifiedDigestRejected:true, downgradeRejected:true, operationalManifest:'NOT CREATED', actualAutomaticUpdate:'NOT RUN' };
await writeFile(join(process.env.RC_EVIDENCE,'UPDATE-CONTRACT.json'), JSON.stringify(result,null,2));
