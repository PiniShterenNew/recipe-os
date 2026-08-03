import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const baseUrl = process.env.RECIPE_OS_URL ?? 'http://localhost:3000';
const browser = await chromium.launch({ headless: true });
const checks = [];

function passed(name) {
  checks.push(name);
}

async function preparedContext(viewport) {
  const context = await browser.newContext({ viewport, locale: 'he-IL' });
  await context.addInitScript(() => {
    localStorage.setItem('recipe-os:onboarded', 'true');
  });
  return context;
}

try {
  const context = await preparedContext({ width: 390, height: 844 });
  const page = await context.newPage();
  await page.goto(baseUrl);
  await page.locator('.recipe-card').first().waitFor();

  const navPositions = await page.evaluate(() => {
    const box = (selector) =>
      document.querySelector(selector).getBoundingClientRect().left;
    return {
      home: box('.nav-home'),
      search: box('.nav-search'),
      add: box('.nav-add'),
      mine: box('.nav-mine'),
    };
  });
  assert.ok(
    navPositions.home > navPositions.search &&
      navPositions.search > navPositions.add &&
      navPositions.add > navPositions.mine,
  );
  passed('סדר פיזי של הניווט התחתון');

  await page.getByRole('link', { name: 'הוספת מתכון' }).click();
  await page.getByText('ייבוא מקישור').waitFor();
  assert.equal(await page.locator('input[type=url]').count(), 1);
  await page.getByRole('button', { name: 'הזנה ידנית' }).click();
  await page.getByLabel('שם המתכון').fill('מרק בדיקה');
  await page.getByLabel('מספר מנות').fill('3');
  await page.getByLabel('שם מרכיב 1').fill('גזר');
  await page.getByLabel('כמות מרכיב 1').fill('2');
  await page.getByLabel('יחידת מרכיב 1').fill('יחידות');
  await page.getByLabel('שלב הכנה 1').fill('חותכים את הגזר');
  await page.getByRole('button', { name: 'הוספה' }).last().click();
  await page.getByLabel('שלב הכנה 2').fill('מבשלים במים');
  await page.getByRole('button', { name: 'העלאת שלב' }).last().click();
  await page.getByRole('button', { name: 'שמירת מתכון' }).click();
  await page.getByRole('heading', { name: 'מרק בדיקה' }).waitFor();
  let stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('recipe-os:custom-recipes')),
  );
  assert.equal(stored.length, 1);
  assert.equal(stored[0].steps[0].title, 'מבשלים במים');
  assert.equal(stored[0].isBuiltIn, false);
  assert.equal(
    await page.evaluate(() =>
      localStorage.getItem('recipe-os:cooking-session'),
    ),
    null,
  );
  const savedPath = new URL(page.url()).pathname;
  await page.reload();
  await page.getByRole('heading', { name: 'מרק בדיקה' }).waitFor();
  passed('יצירה ידנית, שינוי סדר, שמירה ושחזור');

  await page.goto(`${baseUrl}/search`);
  await page.locator('.search-input').fill('גזר');
  await page.getByRole('heading', { name: 'מרק בדיקה' }).waitFor();
  assert.equal(await page.locator('.recipe-card').count(), 1);
  await page.locator('.search-input').fill('מרק בדיקה');
  assert.equal(await page.locator('.recipe-card').count(), 1);
  passed('חיפוש לפי כותרת ומרכיב');

  await page.goto(`${baseUrl}${savedPath}`);
  await page.getByRole('link', { name: 'עריכה' }).click();
  await page.getByLabel('שם המתכון').fill('מרק גזר מעודכן');
  await page.getByRole('button', { name: 'שמירת מתכון' }).click();
  await page.getByRole('heading', { name: 'מרק גזר מעודכן' }).waitFor();
  stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('recipe-os:custom-recipes')),
  );
  assert.equal(stored[0].title, 'מרק גזר מעודכן');
  passed('עריכת מתכון');

  await page.goto(`${baseUrl}/my-recipes`);
  await page.getByRole('heading', { name: 'מרק גזר מעודכן' }).click();
  await page.getByRole('button', { name: /הכנה לבישול/ }).click();
  await page.getByRole('button', { name: /מתחילים לבשל/ }).click();
  await page.locator('.cooking-page').waitFor();
  await page.getByText('שלב 1 מתוך 2').waitFor();
  await page.locator('.cooking-exit').click();
  passed('פתיחה ובישול של מתכון מקומי');

  await page.getByRole('button', { name: 'מחיקה' }).click();
  await page
    .locator('.recipe-delete-confirm')
    .getByRole('button', { name: 'מחיקה' })
    .click();
  await page.waitForURL(`${baseUrl}/my-recipes`);
  await page.getByText('עדיין לא שמרתם מתכונים').waitFor();
  passed('מחיקה עם אישור');

  await page.route('**/api/import-recipe', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        recipe: {
          title: 'פסטה מיובאת',
          description: 'מתכון שיובא',
          image: '',
          servings: 2,
          ingredients: [
            { id: 'ingredient-1', name: 'פסטה', amount: '200', unit: 'גרם' },
          ],
          steps: [
            {
              id: 'step-1',
              title: 'מבשלים את הפסטה',
              note: '',
              ingredients: [],
            },
          ],
          sourceUrl: 'https://example.com/pasta',
          totalTime: '20 דקות',
        },
      }),
    });
  });
  await page.goto(`${baseUrl}/recipes/new`);
  await page.locator('input[type=url]').fill('https://example.com/pasta');
  await page.getByRole('button', { name: 'ייבוא מתכון' }).click();
  await page.getByLabel('שם המתכון').waitFor();
  assert.equal(await page.getByLabel('שם המתכון').inputValue(), 'פסטה מיובאת');
  assert.equal(
    (
      await page.evaluate(() =>
        JSON.parse(localStorage.getItem('recipe-os:custom-recipes')),
      )
    ).length,
    0,
  );
  await page.getByRole('button', { name: 'שמירת מתכון' }).click();
  await page.getByRole('heading', { name: 'פסטה מיובאת' }).waitFor();
  passed('ייבוא פותח בדיקה לפני שמירה');

  await page.unroute('**/api/import-recipe');
  const unsupported = await page.evaluate(async () => {
    const response = await fetch('/api/import-recipe', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url: 'ftp://example.com/recipe' }),
    });
    return { status: response.status, body: await response.json() };
  });
  assert.equal(unsupported.status, 400);
  assert.match(unsupported.body.error, /http או https/);
  passed('דחיית URL לא נתמך');

  await context.close();

  const desktopContext = await preparedContext({ width: 1440, height: 900 });
  const desktopPage = await desktopContext.newPage();
  await desktopPage.goto(`${baseUrl}/search`);
  await desktopPage.locator('.search-input').fill('שום');
  assert.equal(await desktopPage.locator('.recipe-card').count(), 3);
  await desktopPage.goto(`${baseUrl}/recipes/new`);
  await desktopPage.getByText('ייבוא מקישור').waitFor();
  const panelWidth = await desktopPage
    .locator('.import-panel')
    .evaluate((element) => element.getBoundingClientRect().width);
  assert.ok(panelWidth <= 520);
  passed('QA דסקטופ 1440×900');
  await desktopContext.close();

  process.stdout.write(JSON.stringify({ passed: checks }, null, 2));
} finally {
  await browser.close();
}
