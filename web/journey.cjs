// Run after node web/build.mjs with Playwright installed.
const { chromium } = require('playwright');
const path = require('node:path');
const assert = require('node:assert/strict');
const unit = require('../content/unit.json');
const target =
  process.argv[2] || require('node:url').pathToFileURL(path.join(__dirname, '../dist/index.html')).href;
async function journey(browser, width) {
  const touch = width < 600;
  const page = await browser.newPage({
    hasTouch: touch,
    isMobile: touch,
    viewport: { width, height: touch ? 844 : 768 },
  });
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(target);
  const hit = (selector) => (touch ? page.locator(selector).tap() : page.locator(selector).click());
  const has = async (re) => assert.match(await page.locator('main').innerText(), re);
  const answer = (i) => hit('input[name=answer][value="' + i + '"]'),
    submit = () => hit('form button');
  const verify = async (name) => {
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
      name,
    );
    assert.deepEqual(errors, []);
    if (process.env.SHOTS) {
      await page.screenshot({
        path: path.join(process.env.SHOTS, width + '-' + name + '.png'),
        fullPage: true,
      });
      await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
      const violations = await page.evaluate(async () =>
        (await axe.run()).violations.map((v) => [v.id, v.nodes[0].target]),
      );
      assert.deepEqual(violations, [], name);
    }
  };
  const q = unit.lessons[5].check;
  await has(/14 min/);
  await has(/32 min/);
  await page.selectOption('#budget','5');
  await has(/9 min over/);
  await page.selectOption('#budget','10');
  await page.reload();
  await has(/4 min over/);
  assert.equal(await page.locator('.meter .extra').evaluate(e => e.style.flexGrow), '4');
  await verify('budget');
  await hit('.evidence summary');
  await has(/18.57/);
  await verify('evidence');
  await hit('.evidence summary');
  if (touch) await hit('#jump');
  await hit('#go');
  await has(/3x \+ 5/);
  await verify('check');
  await answer(q.answer);
  await submit();
  await has(/Quick check/);
  await hit('input[name=reason][value="0"]');
  await submit();
  await has(/review the reasoning/);
  await has(/x \+ 9/);
  await hit('#unsure');
  await has(/One-step equations/);
  await hit('.note summary');
  await has(/missed the reason/);
  await page.reload();
  await has(/How it works/);
  await verify('lesson');
  for (const i of [4, 5]) {
    const p = unit.lessons[i].practice;
    await answer((p.answer + 1) % 4);
    await submit();
    await has(/Try again/);
    await answer(p.answer);
    await submit();
  }
  await verify('board');
  const move = (i) => hit('[data-choice="' + i + '"]');
  await move(1);
  await has(/only the left/);
  await move(0);
  await has(/7 = 4x − 5/);
  await page.reload();
  await has(/Step 2 of 3/);
  await hit('#undo');
  await move(2);
  await has(/7 − 4x = −5/);
  await move(0);
  await has(/Check the signs/);
  await move(1);
  await verify('division');
  const solve = async (value) => {
    await page.fill('#value', value);
    await submit();
  };
  await solve('x=3');
  await has(/Enter a number/);
  await solve('-3');
  await has(/left side is 16/);
  await solve('3');
  await has(/You solved it/);
  await verify('complete');
  const downloading = page.waitForEvent('download');
  await hit('#download');
  const file = await downloading;
  assert.equal(file.suggestedFilename(), 'Re-entry-lesson-9.txt');
  const text = require('node:fs').readFileSync(await file.path(),'utf8');
  assert.match(text,/missed the reason/);
  assert.match(text,/with x = 3/);
  assert.doesNotMatch(text,/Still to review/);
  await page.emulateMedia({ media: 'print' });
  assert.equal(await page.locator('.sheet').isVisible(),false);
  assert.equal(await page.locator('#noteText').isVisible(),true);
  await page.emulateMedia({ media: 'screen' });
  await page.reload();
  await has(/You solved it/);
  await hit('#another');
  await has(/5x \+ 2 = 2x \+ 20/);
  await move(0);
  await move(1);
  await solve('6');
  await has(/You solved it/);
  await hit('#carry');
  await has(/9 min/);
  await has(/2 of 9 selected/);
  assert.deepEqual(await page.locator('input:checked').evaluateAll((es) => es.map((e) => e.value)), [
    '7',
    '8',
  ]);
  await hit('#clear');
  await has(/No catch-up/);
  await hit('#demo');
  await hit('#go');
  await answer(q.answer);
  await hit('input[name=reason][value="' + q.correctReason + '"]');
  await submit();
  await has(/Covered by a later check/);
  await has(/Try tomorrow/);
  await hit('#teacher');
  await has(/Sam and Jo/);
  await verify('teacher');
  await hit('#project');
  await has(/Solve 3x/);
  assert.doesNotMatch(await page.locator('body').innerText(), /Sam|Jo|−4/);
  await hit('.project summary');
  await has(/Subtract 5/);
  await verify('projector');
  await page.keyboard.press('Escape');
  await has(/Sam and Jo/);
  await hit('[data-pupil="1"]');
  await verify('editing');
  await page.selectOption('[data-lesson="6"]', 'passed');
  await hit('#viewGroup');
  await has(/would help Sam\./);
  await has(/Warm-up · 1 of 4/);
  await hit('#project');
  await has(/Solve x \+ 9/);
  await hit('#closeProject');
  await page.selectOption('#classTarget', '1');
  await has(/No shared review needed/);
  await hit('#restore');
  await has(/Sam and Jo/);
  await hit('#return');
  await has(/Try tomorrow/);
  await hit('#edit');
  await page.selectOption('#tomorrow', '10');
  await has(/23 min/);
  await hit('#skip');
  await has(/One-step equations/);
  await hit('#edit');
  await hit('#clear');
  await hit('input[value="7"]');
  await has(/9 min/);
  await hit('#go');
  await has(/2\(x − 3\)/);
  await hit('#edit');
  await page.selectOption('#tomorrow', '1');
  await has(/No catch-up/);
  await hit('#go');
  await has(/−6 −/);
  await answer(1);
  await submit();
  await has(/You solved it/);
  await hit('#reset');
  await page.selectOption('#tomorrow', '11');
  for (let i = 1; i <= 10; i++) await hit('input[value="' + i + '"]');
  await verify('all');
  await hit('#go');
  await has(/5x − 4/);
  const demo = new URL(target);
  demo.searchParams.set('demo', '1');
  await page.goto(demo.toString());
  await has(/Example session/);
  await has(/14 min/);
  await hit('#clear');
  await page.reload();
  await has(/14 min/);
  await page.goto(target);
  await has(/5x − 4/);
  await page.evaluate(() => localStorage.setItem('reentry-linear-v2', '{broken'));
  await page.reload();
  await has(/What did you miss/);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(width, 'passed');
}
(async () => {
  const browser = await chromium.launch();
  try {
    for (const w of [1366, 390, 320]) await journey(browser, w);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
