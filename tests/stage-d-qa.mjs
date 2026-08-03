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
    localStorage.setItem('recipe-os:theme-preference', 'light');
  });
  const page = await context.newPage();

  await page.goto(baseUrl);
  const badgeColor = await page
    .locator('.card-badge')
    .first()
    .evaluate((element) => getComputedStyle(element).color);
  assert.equal(badgeColor, 'rgb(243, 241, 233)');
  passed('ניגודיות תגית קושי במראה בהיר');

  await page.goto(`${baseUrl}/recipes/new`);
  await page.getByRole('button', { name: 'הזנה ידנית' }).click();
  await page.getByLabel('שם המתכון').fill('מרק שלבים');
  await page.getByLabel('מספר מנות').fill('2');
  await page.getByLabel('שם מרכיב 1').fill('גזר');
  await page.getByLabel('כמות מרכיב 1').fill('2');
  await page.getByLabel('יחידת מרכיב 1').fill('יחידות');
  await page.getByLabel('שלב הכנה 1').fill('חותכים את הגזר');
  await page
    .getByRole('button', { name: /מה צריך בשלב הזה/ })
    .click();
  await page.locator('.step-ingredient-option').click();
  await page.getByLabel('טיפ לשלב 1').fill('חותכים לקוביות שוות');
  await page.getByLabel('טיימר לשלב 1').fill('2');
  await page.getByRole('button', { name: 'שמירת מתכון' }).click();
  await page
    .getByRole('heading', { name: 'מרק שלבים' })
    .waitFor({ timeout: 5_000 })
    .catch(async (error) => {
      const formError = await page.locator('.form-error').textContent();
      const currentUrl = page.url();
      process.stderr.write(
        `${JSON.stringify({ currentUrl, formError }, null, 2)}\n`,
      );
      throw error;
    });

  let stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('recipe-os:custom-recipes')),
  );
  assert.deepEqual(stored[0].steps[0].ingredientIds, [
    stored[0].ingredients[0].id,
  ]);
  assert.equal(stored[0].steps[0].note, 'חותכים לקוביות שוות');
  assert.equal(stored[0].steps[0].timerSeconds, 120);
  passed('שמירת קשרי מרכיבים, טיפ וטיימר');

  await page.getByRole('link', { name: 'עריכה' }).click();
  await page.getByLabel('שם מרכיב 1').fill('גזר כתום');
  await page.getByLabel('כמות מרכיב 1').fill('3');
  await page.getByRole('button', { name: 'שמירת מתכון' }).click();
  await page.getByRole('heading', { name: 'מרק שלבים' }).waitFor();

  stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('recipe-os:custom-recipes')),
  );
  assert.deepEqual(stored[0].steps[0].ingredientIds, [
    stored[0].ingredients[0].id,
  ]);

  await page.getByRole('button', { name: /הכנה לבישול/ }).click();
  await page.getByRole('button', { name: /מתחילים לבשל/ }).click();
  await page.locator('.cooking-page').waitFor();
  await page.getByText('חותכים לקוביות שוות').waitFor();
  await page.locator('.cooking-ingredient-name').getByText('גזר כתום').waitFor();
  assert.match(
    await page.locator('.cooking-ingredient-amount').innerText(),
    /3\s*יחידות/,
  );
  assert.equal(await page.locator('.timer-value').innerText(), '02:00');
  passed('פתרון נתוני המרכיב העדכניים במצב בישול');

  await context.close();
  process.stdout.write(JSON.stringify({ passed: checks }, null, 2));
} finally {
  await browser.close();
}
