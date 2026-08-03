import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baseUrl = process.env.RECIPE_OS_URL ?? 'http://localhost:3000';
const mobileScreenshot = path.join(projectRoot, 'stage-a-cooking-mobile.png');
const desktopScreenshot = path.join(projectRoot, 'stage-a-cooking-desktop.png');

const browser = await chromium.launch({ headless: true });
const checks = [];

function passed(name) {
  checks.push(name);
}

async function addCommonMocks(context) {
  await context.addInitScript(() => {
    localStorage.setItem('recipe-os:onboarded', 'true');
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      value: () => {
        window.__vibrationCount = (window.__vibrationCount ?? 0) + 1;
        return true;
      },
    });
    window.__audioStarts = 0;
    class FakeAudioContext {
      constructor() {
        this.state = 'running';
        this.currentTime = 0;
        this.destination = {};
      }
      createOscillator() {
        return {
          type: 'sine',
          frequency: { value: 0 },
          connect() {},
          start() {
            window.__audioStarts += 1;
          },
          stop() {},
        };
      }
      createGain() {
        return {
          gain: { value: 0 },
          connect() {},
        };
      }
      async resume() {
        this.state = 'running';
      }
      async close() {}
    }
    window.AudioContext = FakeAudioContext;
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
  });
}

try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: 'he-IL',
  });
  await addCommonMocks(context);
  const page = await context.newPage();
  await page.goto(baseUrl);
  await page.locator('.recipe-card').first().waitFor();

  assert.equal(await page.locator('.recipe-card').count(), 4);
  await page.getByRole('link', { name: /חיפוש/ }).click();
  await page.waitForURL(`${baseUrl}/search`);
  assert.equal(
    await page.locator('.search-input').evaluate((element) => element === document.activeElement),
    true,
  );
  await page.locator('.search-input').fill('שקשוקה');
  assert.equal(await page.locator('.recipe-card').count(), 1);
  assert.match(await page.locator('.section-title').innerText(), /1 תוצאות/);
  await page.locator('.search-input').fill('שום');
  assert.equal(await page.locator('.recipe-card').count(), 3);
  await page.locator('.search-input').fill('לא קיים');
  await page.getByText('לא מצאנו מתכון מתאים').waitFor();
  passed('חיפוש, סינון ורשימת תוצאות יחידה');

  await page.goto(baseUrl);
  await page.locator('.recipe-card').first().waitFor();
  await page.locator('.recipe-card').filter({ hasText: 'קארי ירוק תאילנדי' }).click();
  await page.getByRole('button', { name: /הכנה לבישול/ }).click();
  await page.locator('.prep-page').waitFor();
  await page.getByRole('button', { name: /מתחילים לבשל/ }).click();
  await page.locator('.cooking-page').waitFor();
  await page.screenshot({ path: mobileScreenshot, fullPage: true });

  const positions = await page.evaluate(() => {
    const next = document.querySelector('.cook-action-next').getBoundingClientRect();
    const voice = document.querySelector('.cook-action-voice').getBoundingClientRect();
    const back = document.querySelector('.cook-action-back').getBoundingClientRect();
    return {
      next: { left: next.left, right: next.right },
      voice: { left: voice.left, right: voice.right },
      back: { left: back.left, right: back.right },
      nextArrow: document.querySelector('.cook-action-next polyline')?.getAttribute('points'),
      backArrow: document.querySelector('.cook-action-back polyline')?.getAttribute('points'),
      template: getComputedStyle(document.querySelector('.cooking-actions')).gridTemplateAreas,
    };
  });
  assert.ok(positions.next.right <= positions.voice.left + 1);
  assert.ok(positions.voice.right <= positions.back.left + 1);
  assert.equal(positions.nextArrow, '12 5 5 12 12 19');
  assert.equal(positions.backArrow, '12 5 19 12 12 19');
  assert.match(positions.template, /next voice back/);
  passed('מיקום וכיוון הבא, קול וחזור במובייל');

  await page.locator('.cook-action-next').click();
  await page.getByRole('button', { name: 'הפעלת הטיימר' }).click();
  let session = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('recipe-os:cooking-session')),
  );
  assert.equal(session.recipeId, 'thai-green-curry');
  assert.equal(session.stepIndex, 1);
  assert.equal(session.timer.status, 'running');
  assert.equal(typeof session.timer.startedAt, 'number');
  assert.equal(typeof session.timer.dueAt, 'number');

  await page.evaluate(() => {
    const value = JSON.parse(localStorage.getItem('recipe-os:cooking-session'));
    value.timer.dueAt = Date.now() + 20_000;
    localStorage.setItem('recipe-os:cooking-session', JSON.stringify(value));
  });
  await page.reload();
  await page.locator('.cooking-page').waitFor();
  assert.match(await page.locator('.timer-value').innerText(), /00:(19|20)/);

  await page.locator('.cook-action-next').click();
  await page.getByText('יש טיימר פעיל. מה לעשות איתו?').waitFor();
  await page.getByRole('button', { name: 'להשאיר ולהמשיך' }).click();
  await page.getByText('שלב 3 מתוך 5').waitFor();
  await page.reload();
  await page.getByText('שלב 3 מתוך 5').waitFor();
  passed('שחזור recipeId, שלב וטיימר לאחר רענון');

  const beforeTabSwitch = Number(
    (await page.locator('.timer-value').innerText()).split(':')[1],
  );
  const otherTab = await context.newPage();
  await otherTab.goto('about:blank');
  await otherTab.bringToFront();
  await page.waitForTimeout(2200);
  await page.bringToFront();
  const afterTabSwitch = Number(
    (await page.locator('.timer-value').innerText()).split(':')[1],
  );
  assert.ok(afterTabSwitch <= beforeTabSwitch - 1);
  await otherTab.close();
  passed('חישוב זמן לאחר מעבר טאב וחזרה');

  await page.getByRole('button', { name: 'השהיית הטיימר' }).click();
  await page.getByText('מושהה').waitFor();
  const pausedValue = await page.locator('.timer-value').innerText();
  await page.waitForTimeout(1200);
  assert.equal(await page.locator('.timer-value').innerText(), pausedValue);
  await page.getByRole('button', { name: /המשך הטיימר/ }).click();
  const beforeMinute = await page.locator('.timer-value').innerText();
  await page.getByRole('button', { name: 'דקה' }).click();
  const afterMinute = await page.locator('.timer-value').innerText();
  assert.ok(
    Number(afterMinute.split(':')[0]) * 60 + Number(afterMinute.split(':')[1]) >=
      Number(beforeMinute.split(':')[0]) * 60 + Number(beforeMinute.split(':')[1]) + 59,
  );
  passed('השהיה ופלוס דקה');

  await page.evaluate(() => {
    const value = JSON.parse(localStorage.getItem('recipe-os:cooking-session'));
    value.timer.dueAt = Date.now() + 700;
    value.timer.status = 'running';
    localStorage.setItem('recipe-os:cooking-session', JSON.stringify(value));
  });
  await page.reload();
  await page.getByText('שלב 3 מתוך 5').waitFor();
  await page.getByText('הטיימר הסתיים').waitFor({ timeout: 5000 });
  assert.ok((await page.evaluate(() => window.__audioStarts)) > 0);
  assert.ok((await page.evaluate(() => window.__vibrationCount ?? 0)) > 0);
  passed('צליל, רטט והודעת סיום');

  await page.locator('.cook-action-voice').click();
  await page.getByText('הדפדפן הזה אינו תומך בזיהוי קולי').waitFor();
  assert.match(await page.locator('.cooking-step-count').innerText(), /שלב 3/);
  passed('fallback קולי ללא פעולה מדומה');

  await page.locator('.cooking-exit').click();
  await page.getByRole('button', { name: /המשך בישול/ }).waitFor();
  await page.goto(baseUrl);
  await page.getByText('המשך בישול').first().waitFor();
  await page.getByText('המשך בישול').first().click();
  await page.getByText('שלב 3 מתוך 5').waitFor();
  passed('המשיכו לבשל ושחזור השלב');

  await context.close();

  const voiceContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: 'he-IL',
  });
  await voiceContext.addInitScript(() => {
    localStorage.setItem('recipe-os:onboarded', 'true');
    window.__nextTranscript = 'הבא';
    class FakeSpeechRecognition {
      constructor() {
        window.__recognitionLang = '';
      }
      start() {
        window.__recognitionLang = this.lang;
        setTimeout(() => {
          this.onresult?.({
            results: [[{ transcript: window.__nextTranscript }]],
          });
          this.onend?.();
        }, 10);
      }
      stop() {
        this.onend?.();
      }
      abort() {}
    }
    window.SpeechRecognition = FakeSpeechRecognition;
  });
  const voicePage = await voiceContext.newPage();
  await voicePage.goto(`${baseUrl}/recipe/thai-green-curry`);
  await voicePage.getByRole('button', { name: /הכנה לבישול/ }).click();
  await voicePage.getByRole('button', { name: /מתחילים לבשל/ }).click();
  await voicePage.locator('.cook-action-voice').click();
  await voicePage.getByText('שלב 2 מתוך 5').waitFor();
  assert.equal(await voicePage.evaluate(() => window.__recognitionLang), 'he-IL');
  assert.match(
    await voicePage.locator('.cook-action-hint').innerText(),
    /זוהה: הבא/,
  );
  await voicePage.evaluate(() => {
    window.__nextTranscript = 'חזור';
  });
  await voicePage.locator('.cook-action-voice').click();
  await voicePage.getByText('שלב 1 מתוך 5').waitFor();
  await voicePage.evaluate(() => {
    window.__nextTranscript = 'הבא';
  });
  await voicePage.locator('.cook-action-voice').click();
  await voicePage.getByText('שלב 2 מתוך 5').waitFor();
  await voicePage.evaluate(() => {
    window.__nextTranscript = 'טיימר';
  });
  await voicePage.locator('.cook-action-voice').click();
  await voicePage.getByRole('button', { name: 'השהיית הטיימר' }).waitFor();
  await voicePage.getByRole('button', { name: 'ביטול' }).click();
  await voicePage.getByText('הטיימר בוטל').waitFor();
  passed('ביטול טיימר');
  passed('SpeechRecognition he-IL ופקודות הבא, חזור וטיימר');
  await voiceContext.close();

  const desktopContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'he-IL',
  });
  await addCommonMocks(desktopContext);
  const desktopPage = await desktopContext.newPage();
  await desktopPage.goto(`${baseUrl}/recipe/thai-green-curry`);
  await desktopPage.getByRole('button', { name: /הכנה לבישול/ }).click();
  await desktopPage.getByRole('button', { name: /מתחילים לבשל/ }).click();
  await desktopPage.locator('.cooking-page').waitFor();
  const desktopPositions = await desktopPage.evaluate(() => {
    const next = document.querySelector('.cook-action-next').getBoundingClientRect();
    const voice = document.querySelector('.cook-action-voice').getBoundingClientRect();
    const back = document.querySelector('.cook-action-back').getBoundingClientRect();
    return [next.left, voice.left, back.left];
  });
  assert.ok(
    desktopPositions[0] < desktopPositions[1] &&
      desktopPositions[1] < desktopPositions[2],
  );
  await desktopPage.screenshot({ path: desktopScreenshot, fullPage: true });
  passed('מצב בישול ומיקום ניווט בדסקטופ 1440×900');
  await desktopContext.close();

  process.stdout.write(
    JSON.stringify(
      {
        passed: checks,
        screenshots: [mobileScreenshot, desktopScreenshot],
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
