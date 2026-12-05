// Exploration: sign in as each role and screenshot what they see (low DPR, for planning only).
import { launch, ensureUser, signedInPage, recorder, OWNER, VET } from './lib.mjs';

const step = process.argv[2] || 'start';
const rec = recorder('capture/explore');
const browser = await launch();
const owner = await ensureUser(OWNER);
const vet = await ensureUser(VET);

if (step === 'start') {
  const p = await signedInPage(browser, owner, 1);
  await rec.shot(p, 'owner-home');
  await p.getByRole('button', { name: /add a pet/i }).first().click();
  await rec.shot(p, 'owner-add');
  const v = await signedInPage(browser, vet, 1);
  await rec.shot(v, 'vet-home');
}
await browser.close();
