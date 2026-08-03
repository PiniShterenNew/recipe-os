import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const baseUrl = process.env.RECIPE_OS_URL ?? 'http://localhost:3000';
const browser = await chromium.launch({ headless: true });
const checks = [];

function passed(name) {
  checks.push(name);
}

try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: 'he-IL',
  });
  await context.addInitScript(() => {
    localStorage.setItem('recipe-os:onboarded', 'true');
  });
  const page = await context.newPage();

  await page.goto(`${baseUrl}/recipe/thai-green-curry`);
  await page.getByRole('button', { name: 'הכנה לבישול' }).click();
  await page.locator('.prep-page').waitFor();
  assert.match(await page.locator('.prep-progress').innerText(), /0 מתוך 5/);

  await page.getByRole('button', { name: 'הוספת מנה' }).click();
  await page.locator('.prep-ingredient').first().click();
  assert.match(
    await page.locator('.prep-ingredient-amount').first().innerText(),
    /500/,
  );
  let session = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('recipe-os:cooking-session')),
  );
  assert.equal(session.version, 2);
  assert.equal(session.phase, 'prep');
  assert.equal(session.selectedServings, 5);
  assert.equal(session.checkedIngredientIds.length, 1);

  await page.reload();
  await page.locator('.prep-page').waitFor();
  assert.equal(
    await page.locator('.prep-ingredient input').first().isChecked(),
    true,
  );
  assert.match(await page.locator('.prep-progress').innerText(), /1 מתוך 5/);
  passed('שמירת מנות ו-checklist במסך ההכנה');

  await page.getByRole('button', { name: /מתחילים לבשל/ }).click();
  await page.locator('.cooking-page').waitFor();
  session = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('recipe-os:cooking-session')),
  );
  assert.equal(session.phase, 'cooking');
  assert.equal(session.selectedServings, 5);

  await page.locator('.cook-action-next').click();
  await page.getByText('שלב 2 מתוך 5').waitFor();
  assert.match(
    await page.locator('.cooking-ingredient-amount').first().innerText(),
    /2[.,]5/,
  );
  passed('התאמת כמויות נשמרת בתוך מצב הבישול');

  await page.locator('.cooking-exit').click();
  await page.getByRole('button', { name: 'המשך בישול' }).waitFor();
  await page.goto(`${baseUrl}/recipe/shakshuka`);
  await page.getByRole('button', { name: 'הכנה לבישול' }).click();
  await page.getByText('יש בישול פעיל במתכון אחר').waitFor();
  await page.getByRole('button', { name: 'חזרה לבישול' }).click();
  await page.getByText('שלב 2 מתוך 5').waitFor();
  passed('הגנה על סשן פעיל במעבר למתכון אחר');

  for (let index = 0; index < 4; index += 1) {
    await page.locator('.cook-action-next').click();
  }
  await page.getByText('סיימתם לבשל?').waitFor();
  await page.getByRole('button', { name: 'כן, סיימנו' }).click();
  await page.locator('.cooking-complete-page').waitFor();
  assert.equal(
    await page.evaluate(() =>
      localStorage.getItem('recipe-os:cooking-session'),
    ),
    null,
  );
  assert.deepEqual(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('recipe-os:recently-cooked')),
    ),
    ['thai-green-curry'],
  );

  await page.goto(baseUrl);
  await page.locator('.home-recent').getByText('קארי ירוק תאילנדי').waitFor();
  passed('סיום קצר ועדכון בושלו לאחרונה');

  await page.goto(`${baseUrl}/settings`);
  await page.getByRole('heading', { name: 'הפרופיל שלי' }).waitFor();
  await page.getByRole('radio', { name: /בהיר/ }).click();
  assert.equal(
    await page.evaluate(() => document.documentElement.dataset.theme),
    'light',
  );
  assert.equal(
    await page.evaluate(() =>
      localStorage.getItem('recipe-os:theme-preference'),
    ),
    'light',
  );
  await page.reload();
  assert.equal(
    await page.evaluate(() => document.documentElement.dataset.theme),
    'light',
  );
  passed('פרופיל מלא ושמירת מראה בהיר');

  await context.close();
  process.stdout.write(JSON.stringify({ passed: checks }, null, 2));
} finally {
  await browser.close();
}
