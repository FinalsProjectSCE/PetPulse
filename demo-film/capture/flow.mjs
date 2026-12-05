// The demo story, played on the real app against the throwaway demo DB:
//   node capture/flow.mjs <dpr> <outDir> [stopAfter]
// Every screenshot is a real state of PetPulse; element boxes go to <outDir>/manifest.json.
import { launch, ensureUser, signedInPage, recorder, api, OWNER, VET } from './lib.mjs';

const DPR = Number(process.argv[2] || 1);
const OUT = process.argv[3] || 'capture/explore';
const STOP = process.argv[4] || 'all';
const rec = recorder(OUT);
const browser = await launch();
const owner = await ensureUser(OWNER);
const vet = await ensureUser(VET);
const T = owner.tokens.access;

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
const daysAhead = (n) => daysAgo(-n);
const TODAY = daysAgo(0);
const stopAt = async (name) => { if (STOP === name) { await browser.close(); process.exit(0); } };
const tab = (p, label) => p.getByRole('tab', { name: new RegExp(`^${label}`, 'i') }).first().click().then(() => p.waitForTimeout(500));
const btn = (p, re) => p.locator('button:visible').filter({ hasText: re }).first();

// Scroll so an element sits at a given fraction of the viewport height (0.5 = centred).
const center = (p, sel, at = 0.5) => p.locator(sel).first().evaluate((el, at) => {
  const r = el.getBoundingClientRect();
  window.scrollBy(0, r.top + r.height / 2 - window.innerHeight * at);
}, at).then(() => p.waitForTimeout(300));

async function addPetViaForm(p, pet, prefix) {
  await btn(p, /add a pet/i).click();
  await p.locator('#pet-name').waitFor();
  const boxes = { form: 'form', avatar: 'form [class*=avatar], form .pet-avatar >> nth=0', photo: 'text=Add a photo', name: '#pet-name', species: '#pet-species', breed: '#pet-breed', birth: '#pet-birth', weight: '#pet-weight', save: 'button[type=submit]' };
  await rec.shot(p, `${prefix}-form-empty`, boxes);
  await p.fill('#pet-name', pet.name);
  await p.selectOption('#pet-species', pet.species);
  await p.fill('#pet-breed', pet.breed);
  await p.fill('#pet-birth', pet.birth);
  await p.fill('#pet-weight', pet.weight);
  await rec.shot(p, `${prefix}-form-filled`, boxes);
  await p.click('button[type=submit]');
  await p.waitForTimeout(900);
  await rec.shot(p, `${prefix}-passport`, { hero: 'section:has(:text("PASSPORT")) >> nth=0', name: `main :text-is("${pet.name}") >> nth=0`, chips: `main :text-is("${pet.breed}") >> nth=0`, tabs: '[role=tablist] >> nth=0' });
}

// ---- 1. The owner adds two pets ---------------------------------------------------------
const o = await signedInPage(browser, owner, DPR);
await rec.shot(o, 'owner-empty', { cta: o.locator('main button:visible').filter({ hasText: /^\s*Add a pet\s*$/ }).last(), empty: 'text=Add your first pet' });
await addPetViaForm(o, { name: 'Biscuit', species: 'DOG', breed: 'Beagle', birth: '2021-03-14', weight: '12.4' }, 'pet1');
await o.getByRole('button', { name: /my pets/i }).first().click();
await addPetViaForm(o, { name: 'Miso', species: 'CAT', breed: 'British Shorthair', birth: '2022-08-02', weight: '4.1' }, 'pet2');
await o.getByRole('button', { name: /my pets/i }).first().click();
await o.waitForTimeout(600);
await rec.shot(o, 'owner-two-pets', { card1: '.pet-card >> nth=0', card2: '.pet-card >> nth=1', side1: 'aside >> text=Biscuit', side2: 'aside >> text=Miso' });
await stopAt('pets');

// ---- 2. History a real owner builds up over months (same API the UI uses) --------------
const pets = await api('/api/pets/', { token: T });
const biscuit = pets.find((x) => x.name === 'Biscuit');
const miso = pets.find((x) => x.name === 'Miso');
const P = (pet, path) => `/api/pets/${pet.id}/${path}/`;
// today's weight (from the add form) is logged again later in the UI, so the history moves it back
const created = await api(P(biscuit, 'weights'), { token: T });
for (const [d, kg] of [[300, '11.1'], [240, '11.4'], [180, '11.6'], [120, '11.9'], [60, '12.2'], [21, '12.4']])
  await api(P(biscuit, 'weights'), { token: T, method: 'POST', body: { measured_on: daysAgo(d), weight_kg: kg } });
for (const w of created) await api(`${P(biscuit, 'weights')}${w.id}/`, { token: T, method: 'DELETE' });
for (const [d, kg] of [[200, '3.8'], [90, '4.0']]) await api(P(miso, 'weights'), { token: T, method: 'POST', body: { measured_on: daysAgo(d), weight_kg: kg } });
const care = [
  [biscuit, { category: 'VACCINE', name: 'DHPP booster', given_on: daysAgo(380), next_due: daysAgo(15), given_by: 'Carmel Vet Clinic' }],
  [biscuit, { category: 'VACCINE', name: 'Rabies', given_on: daysAgo(345), next_due: daysAhead(20), given_by: 'Carmel Vet Clinic' }],
  [biscuit, { category: 'FLEA_TICK', name: 'Bravecto', given_on: daysAgo(80), next_due: daysAhead(10) }],
  [biscuit, { category: 'DEWORMING', name: 'Drontal Plus', given_on: daysAgo(40), next_due: daysAhead(50) }],
  [miso, { category: 'VACCINE', name: 'FVRCP', given_on: daysAgo(150), next_due: daysAhead(215), given_by: 'Carmel Vet Clinic' }],
];
for (const [pet, body] of care) await api(P(pet, 'care'), { token: T, method: 'POST', body });
const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1); yesterday.setHours(18, 30, 0, 0);
await api(P(biscuit, 'symptoms'), { token: T, method: 'POST', body: { occurred_at: yesterday.toISOString(), description: 'Limping on front left leg after the park', severity: 'MODERATE', status: 'ONGOING' } });
await stopAt('seed');

// ---- 3. Medication + today's dose (UI) ---------------------------------------------------
await o.locator('aside').getByText('Biscuit', { exact: true }).click();
await o.waitForTimeout(700);
await tab(o, 'Meds');
await btn(o, /add medication/i).click();
await o.locator('#med-name').waitFor();
await o.fill('#med-name', 'Apoquel');
await o.fill('#med-dosage', '16 mg, 1 tablet');
await o.selectOption('#med-frequency', 'DAILY');
await o.locator('input[aria-label="Dose time 1"]').fill('08:00');
await o.locator('#med-start').fill(daysAgo(30));
await center(o, '#med-name', 0.4);
await rec.shot(o, 'med-form', { form: 'form:has(#med-name)', name: '#med-name', dosage: '#med-dosage', freq: '#med-frequency', save: 'form:has(#med-name) button[type=submit]' });
await o.click('form button[type=submit]');
await o.waitForTimeout(900);
await rec.shot(o, 'med-due', { mark: 'button:visible:has-text("Mark as given")', tile: 'div:has(> button:visible:has-text("Mark as given")) >> nth=-1', organizer: 'section:has-text("dose organizer") >> nth=-1', rx: 'text=PRESCRIPTIONS & COURSES' });
await btn(o, /Mark as given/).click();
await o.waitForTimeout(900);
await rec.shot(o, 'med-given', { undo: 'button:visible:has-text("Undo")', given: 'text=/Given \\d/ >> nth=0' });
await stopAt('meds');




// ---- 4. Weight (UI) ----------------------------------------------------------------------
await tab(o, 'Weight');
await center(o, '[aria-label="Weight summary"]', 0.42);
await rec.shot(o, 'weight-before', { summary: '[aria-label="Weight summary"]', add: 'button:has-text("Add") >> nth=0' });
await btn(o, /^\s*Add\s*$/).click();
await o.locator('#weight-kg').waitFor();
await o.locator('#weight-date').fill(TODAY);
await o.fill('#weight-kg', '12.6');
await center(o, '#weight-kg', 0.5);
await rec.shot(o, 'weight-form', { form: 'form:has(#weight-kg)', kg: '#weight-kg', save: 'form:has(#weight-kg) button[type=submit]' });
await o.click('form:has(#weight-kg) button[type=submit]');
await o.waitForTimeout(900);
await center(o, '[aria-label="Weight summary"]', 0.3);
await rec.shot(o, 'weight-after', { summary: '[aria-label="Weight summary"]', current: '[aria-label="Weight summary"] > * >> nth=0' });
await stopAt('weight');

// ---- 5. Share with the vet (UI) ----------------------------------------------------------
await tab(o, 'Sharing');
await btn(o, /share biscuit/i).click();
await o.locator('#access-email').waitFor();
await o.fill('#access-email', VET.email);
await center(o, '#access-email', 0.45);
await rec.shot(o, 'share-email', { form: 'form:has(#access-email)', email: '#access-email', find: 'button:has-text("Find")' });
await btn(o, /^\s*Find\s*$/).click();
await o.waitForTimeout(900);
await o.locator('input[name=access-level][value=EDIT]').check().catch(() => console.warn('  ! no EDIT level radio'));
await center(o, 'form:has(#access-email)', 0.5);
await rec.shot(o, 'share-found', { form: 'form:has(#access-email)', share: 'form:has(#access-email) button:text-is("Share")' });
await btn(o, /^\s*Share\s*$/).click();
await o.waitForTimeout(900);
await center(o, 'text=Dr. Amir Haddad >> nth=0', 0.5);
await rec.shot(o, 'share-done', { person: 'text=Dr. Amir Haddad >> nth=0' });
await stopAt('share');

// ---- 6. The owner asks the vet (UI) ------------------------------------------------------
await tab(o, 'Consults');
await btn(o, /Ask a vet|New consultation/).click();
await o.locator('#consult-body').waitFor();
await o.selectOption('#consult-vet', { index: 1 }).catch(() => {});
await o.fill('#consult-subject', 'Limping on his front left leg');
await o.fill('#consult-body', 'Biscuit started limping after the park yesterday. He still eats and plays, but avoids the stairs. Should we come in?');
await center(o, '#consult-body', 0.5);
await rec.shot(o, 'consult-form', { form: 'form:has(#consult-body)', vet: '#consult-vet', subject: '#consult-subject', body: '#consult-body', send: 'form:has(#consult-body) button[type=submit]' });
await o.click('form:has(#consult-body) button[type=submit]');
await o.waitForTimeout(1000);
await center(o, '[aria-label="Messages"]', 0.5);
await rec.shot(o, 'consult-sent', { messages: '[aria-label="Messages"]', status: 'text=WAITING FOR THE VET >> nth=0', title: 'text=Limping on his front left leg >> nth=0' });
await stopAt('ask');

// ---- 7. The vet's side -------------------------------------------------------------------
const v = await signedInPage(browser, vet, DPR);
await rec.shot(v, 'vet-home', { roster: '.ppv-patient-grid', card: '.ppv-patient-grid > * >> nth=0', consults: 'aside button:has-text("Consultations")' });
await btn(v, /Consultations/).click();
await v.waitForTimeout(900);
await rec.shot(v, 'vet-inbox', { card: 'main :is(button,a,li,article):has-text("Limping on his front left leg") >> nth=-1', badge: 'aside button:has-text("Consultations")', waiting: 'text=YOUR REPLY NEEDED' });
await stopAt('vet-inbox');

await v.locator('text=Limping on his front left leg').first().click();
await v.waitForTimeout(900);
await rec.shot(v, 'vet-thread', { messages: '[aria-label="Messages"]', reply: 'textarea[id^=reply-]', chart: 'button:visible:has-text("chart")' });
await v.fill('textarea[id^=reply-]', 'Thanks Maya. I checked his chart: the weight trend is fine, but the DHPP booster is overdue. Bring him in today at 18:00 and we will do both.');
await rec.shot(v, 'vet-thread-typed', { messages: '[aria-label="Messages"]', reply: 'textarea[id^=reply-]', send: 'button:has-text("Send reply")' });
await btn(v, /Send reply/).click();
await v.waitForTimeout(1000);
await center(v, '[aria-label="Messages"]', 0.45);
await rec.shot(v, 'vet-thread-sent', { messages: '[aria-label="Messages"]', status: 'text=ANSWERED >> nth=0', chart: 'button:visible:has-text("chart")' });

await btn(v, /chart/).click();
await v.waitForTimeout(1200);
await rec.shot(v, 'vet-chart-top', { hero: 'h1 >> nth=0', glance: '.ppp-glance' });
await center(v, 'text=EXAM-ROOM SUMMARY', 0.13);
await rec.shot(v, 'vet-glance', { glance: '.ppp-glance', meds: '.ppp-glance :text("ACTIVE MEDICINES")', care: '.ppp-glance :text("VACCINATIONS & CARE DUE")', overdue: '.ppp-glance :text("DHPP booster")', symptoms: '.ppp-glance :text("OPEN SYMPTOMS")', symptom: '.ppp-glance :text("Limping on front left leg")', latest: '.ppp-glance :text("LATEST IN THE FILE")', weight: '.ppp-glance :text("12.6 kg")' });
await stopAt('vet-glance');

// ---- 8. The vet writes the visit summary with a prescription (UI) -------------------------
await tab(v, 'Visits');
await btn(v, /Add (first )?visit/).click();
await v.locator('#visit-reason').waitFor();
await v.locator('#visit-date').fill(TODAY);
await v.fill('#visit-reason', 'Limping on the front left leg');
await v.fill('#visit-diagnosis', 'Mild sprain of the left carpus. No fracture on palpation.');
await v.fill('#visit-treatment', 'DHPP booster given. Rest and short leash walks.');
await v.fill('#visit-recommendations', 'Recheck in 10 days if he still favours the leg.');
await btn(v, /Add a medicine/).click().catch(() => console.warn('  ! no Add a medicine'));
await v.fill('#rx-0-name', 'Carprofen');
await v.fill('#rx-0-dosage', '25 mg, 1 tablet');
await v.locator('#rx-0-frequency').selectOption('DAILY').catch(() => {});
await v.fill('#rx-0-times', '08:00, 20:00').catch(() => {});
await v.fill('#rx-0-days', '7');
await center(v, '#visit-diagnosis', 0.35);
await rec.shot(v, 'visit-form', { form: 'form:has(#visit-reason)', diagnosis: '#visit-diagnosis', rx: '#rx-0-name' });
await center(v, '#rx-0-name', 0.5);
await rec.shot(v, 'visit-form-rx', { form: 'form:has(#visit-reason)', rx: '#rx-0-name', save: 'form:has(#visit-reason) button[type=submit]' });
await v.click('form:has(#visit-reason) button[type=submit]');
await v.waitForTimeout(1000);
await center(v, 'text=PRESCRIBED >> visible=true >> nth=0', 0.62);
await rec.shot(v, 'visit-saved', { title: 'h4:has-text("Limping on the front left leg") >> visible=true >> nth=0', rx: 'text=PRESCRIBED >> visible=true >> nth=0', diagnosis: 'text=Mild sprain >> visible=true >> nth=0' });
await stopAt('visit');

// ---- 9. Back home: the answer and the new medicine are already there -------------------
await o.reload(); await o.waitForLoadState('networkidle');
await o.locator('aside').getByText('Biscuit', { exact: true }).click();
await o.waitForTimeout(700);
await tab(o, 'Consults');
await o.locator('text=Limping on his front left leg').first().click().catch(() => {});
await o.waitForTimeout(800);
await center(o, '[aria-label="Messages"]', 0.5);
await rec.shot(o, 'owner-answered', { messages: '[aria-label="Messages"]', status: 'text=ANSWERED >> nth=0', reply: '[aria-label="Messages"] > * >> nth=-1' });
await tab(o, 'Meds');
await center(o, 'text=Today’s dose organizer >> nth=0', 0.3);
await rec.shot(o, 'owner-meds-after', { organizer: 'section:has-text("dose organizer") >> nth=-1', carprofen: 'text=Carprofen >> visible=true >> nth=0', fromVisit: 'text=/From visit/ >> nth=0', rxCard: 'article:has-text("From visit"), div:has(> :text("From visit")) >> nth=0' });
await tab(o, 'Timeline');
await center(o, '[role=tabpanel] >> nth=0', 0.2);
await rec.shot(o, 'owner-timeline', {});
await btn(o, /My pets/).click();
await o.waitForTimeout(800);
await rec.shot(o, 'owner-dashboard-rich', { card1: '.pet-card >> nth=0', card2: '.pet-card >> nth=1', doses: 'text=doses due now', greeting: 'text=Good evening, Maya.' });
