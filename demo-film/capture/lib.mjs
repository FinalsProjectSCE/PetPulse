// Capture helpers: talk to the throwaway demo server (port 8010, demo.sqlite3) and screenshot the
// real PetPulse UI, recording the boxes of named elements so the film's camera can aim at them.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';

export const BASE = 'http://127.0.0.1:8010';
export const VIEW = { width: 1440, height: 900 };
export const PASSWORD = 'Demo-Passw0rd!';

export const OWNER = { username: 'maya', email: 'maya.cohen@petpulse.demo', first_name: 'Maya', last_name: 'Cohen', role: 'PET_OWNER' };
export const VET = { username: 'dr.haddad', email: 'amir.haddad@carmelvet.demo', first_name: 'Amir', last_name: 'Haddad', role: 'VETERINARIAN', clinic_name: 'Carmel Vet Clinic', license_number: 'IL-VET-20418' };

export async function api(path, { token, method = 'GET', body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${text}`);
  return data;
}

export async function ensureUser(u) {
  try {
    await api('/api/auth/register/', { method: 'POST', body: { ...u, password: PASSWORD, password_confirm: PASSWORD } });
  } catch (e) {
    if (!String(e).includes('400')) throw e; // already registered
  }
  return api('/api/auth/login/', { method: 'POST', body: { username: u.username, password: PASSWORD } });
}

/** A browser page signed in as the given login answer (tokens + user in localStorage, as the app stores them). */
export async function signedInPage(browser, login, dpr) {
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: dpr, reducedMotion: 'reduce', locale: 'en-US', timezoneId: 'Asia/Jerusalem' });
  await ctx.addInitScript(([access, refresh, user]) => {
    localStorage.setItem('petpulse_access_token', access);
    localStorage.setItem('petpulse_refresh_token', refresh);
    localStorage.setItem('petpulse_user', user);
  }, [login.tokens.access, login.tokens.refresh, JSON.stringify(login.user)]);
  const page = await ctx.newPage();
  await page.goto(BASE + '/');
  await page.waitForLoadState('networkidle');
  return page;
}

/** Shot recorder: PNG per shot + one manifest.json of element boxes (CSS px in the 1440x900 viewport). */
export function recorder(dir) {
  mkdirSync(dir, { recursive: true });
  const file = `${dir}/manifest.json`;
  const manifest = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  return {
    async shot(page, name, boxes = {}) {
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => document.fonts.ready);
      await page.mouse.move(-10, -10);
      await page.waitForTimeout(450);
      const rec = { file: `${name}.png`, scrollY: await page.evaluate(() => window.scrollY), boxes: {} };
      const auto = {
        sideAvatar: page.locator('aside [class*=avatar]').filter({ hasText: /^B$/ }).first(),
        logo: page.locator('aside svg').first(),
        mainAvatarB: page.locator('main [class*=avatar]:visible').filter({ hasText: /^B$/ }).first(),
      };
      for (const [key, loc] of Object.entries(auto)) {
        if (boxes[key]) continue;
        const box = await loc.boundingBox({ timeout: 300 }).catch(() => null);
        if (box) rec.boxes[key] = Object.fromEntries(Object.entries(box).map(([k, v]) => [k, Math.round(v * 10) / 10]));
      }
      for (const [key, sel] of Object.entries(boxes)) {
        const loc = typeof sel === 'string' ? page.locator(sel).first() : sel;
        const box = await loc.boundingBox({ timeout: 2000 }).catch(() => null);
        if (!box) console.warn(`  ! ${name}: no box for ${key}`);
        else rec.boxes[key] = Object.fromEntries(Object.entries(box).map(([k, v]) => [k, Math.round(v * 10) / 10]));
      }
      await page.screenshot({ path: `${dir}/${name}.png` });
      manifest[name] = rec;
      writeFileSync(file, JSON.stringify(manifest, null, 2));
      console.log(`  shot ${name}`);
    },
  };
}

export const launch = () => chromium.launch();
