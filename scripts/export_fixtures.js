import fs from 'node:fs';
import path from 'node:path';

import { MOCK_PROFILES } from '../find-my-yojna/src/data/mock-profiles.ts';
import { MOCK_SCHEMES } from '../find-my-yojna/src/data/mock-schemes.ts';
import { REAL_SCHEMES } from '../find-my-yojna/src/data/real-schemes.ts';
import { MOCK_ELIGIBILITY_RESULTS } from '../find-my-yojna/src/data/mock-eligibility.ts';
import { MOCK_TRUST_SCAN_REPORTS } from '../find-my-yojna/src/data/mock-trust-scan.ts';
import { MOCK_PULSE_UPDATES } from '../find-my-yojna/src/data/mock-pulse.ts';
import { MOCK_DOCUMENTS } from '../find-my-yojna/src/data/mock-documents.ts';
import { MOCK_SIGNALS } from '../find-my-yojna/src/data/mock-signals.ts';
import { MOCK_APPLICATIONS } from '../find-my-yojna/src/data/mock-track.ts';

const outDir = path.resolve('backend/app/db/fixtures');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

function writeJson(filename, data) {
  const filePath = path.join(outDir, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  console.log(`Wrote ${filename} (${Array.isArray(data) ? data.length : Object.keys(data).length} records)`);
}

writeJson('profiles.json', MOCK_PROFILES);
writeJson('mock_schemes.json', MOCK_SCHEMES);
writeJson('real_schemes.json', REAL_SCHEMES);
writeJson('eligibility.json', MOCK_ELIGIBILITY_RESULTS);
writeJson('trust_scan.json', MOCK_TRUST_SCAN_REPORTS);
writeJson('pulse.json', MOCK_PULSE_UPDATES);
writeJson('documents.json', MOCK_DOCUMENTS);
writeJson('signals.json', MOCK_SIGNALS);
writeJson('applications.json', MOCK_APPLICATIONS);

console.log('All fixtures exported successfully!');
