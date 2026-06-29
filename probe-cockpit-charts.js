const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/cockpit', { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForTimeout(5000);
  await page.evaluate(() => document.querySelectorAll('.systemTip button').forEach((b) => b.click()));

  async function chartSnapshot(label) {
    const data = await page.evaluate(() => {
      const charts = Array.from(document.querySelectorAll('div[_echarts_instance_]'));
      return charts.map((el, i) => {
        const inst = window.echarts?.getInstanceByDom?.(el);
        const opt = inst?.getOption?.();
        const series0 = opt?.series?.[0];
        return {
          i,
          w: el.getBoundingClientRect().width,
          h: el.getBoundingClientRect().height,
          title: opt?.title?.[0]?.text,
          xData: opt?.xAxis?.[0]?.data?.slice?.(0, 8),
          seriesType: series0?.type,
          seriesName: series0?.name,
          data: series0?.data?.slice?.(0, 8),
        };
      });
    });
    console.log(label, JSON.stringify(data, null, 2));
  }

  await chartSnapshot('initial');

  // click KPI 分公司
  await page.locator('text=分公司（件）').first().click();
  await page.waitForTimeout(1500);
  await chartSnapshot('after-kpi-branch');

  await page.goto('http://47.109.51.69:8121/#/cockpit', { waitUntil: 'networkidle' });
  await page.waitForTimeout(5000);
  await page.evaluate(() => document.querySelectorAll('.systemTip button').forEach((b) => b.click()));

  // click KPI 所属单位
  await page.locator('text=所属单位（家）').first().click();
  await page.waitForTimeout(1500);
  await chartSnapshot('after-kpi-unit');

  await page.goto('http://47.109.51.69:8121/#/cockpit', { waitUntil: 'networkidle' });
  await page.waitForTimeout(5000);

  // click first donut segment via echarts
  await page.evaluate(() => {
    const el = document.querySelectorAll('div[_echarts_instance_]')[1];
    const inst = window.echarts.getInstanceByDom(el);
    inst.dispatchAction({ type: 'highlight', seriesIndex: 1, dataIndex: 0 });
    inst.dispatchAction({ type: 'downplay', seriesIndex: 1, dataIndex: 0 });
    inst.getZr().handler.dispatch('click', { zrX: 200, zrY: 200, stop: () => {}, target: null });
  });
  await page.waitForTimeout(500);
  // click canvas center of donut chart 1
  const donut = page.locator('div[_echarts_instance_]').nth(1);
  const box = await donut.boundingBox();
  if (box) {
    await page.mouse.click(box.x + box.width * 0.65, box.y + box.height * 0.45);
    await page.waitForTimeout(1500);
    await chartSnapshot('after-donut-click');
  }

  await browser.close();
})();
