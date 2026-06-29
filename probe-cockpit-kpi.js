const { chromium } = require('playwright');
const fs = require('fs');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/cockpit', { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForTimeout(6000);
  await page.evaluate(() => document.querySelectorAll('.systemTip button, button').forEach((b) => {
    if ((b.textContent || '').includes('知道了')) b.click();
  }));
  await page.waitForTimeout(1000);

  const kpi = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('.stats-item'));
    return items.map((el) => {
      const cs = getComputedStyle(el);
      return {
        className: el.className,
        text: el.innerText.trim(),
        bg: cs.backgroundImage,
        width: cs.width,
        height: cs.height,
        padding: cs.padding,
        borderRadius: cs.borderRadius,
      };
    });
  });
  console.log('KPI:', JSON.stringify(kpi, null, 2));

  const chartData = await page.evaluate(() => {
    const charts = Array.from(document.querySelectorAll('div[_echarts_instance_]'));
    return charts.map((el, i) => {
      const key = el.getAttribute('_echarts_instance_');
      const inst = window['echarts']?.getInstanceByDom?.(el)
        || (el.__echarts__ || null);
      let opt;
      try {
        opt = inst?.getOption?.();
      } catch (_) {}
      return {
        i,
        key,
        hasInst: !!inst,
        xLen: opt?.xAxis?.[0]?.data?.length,
        xSample: opt?.xAxis?.[0]?.data?.slice?.(0, 5),
        seriesDataLen: opt?.series?.[0]?.data?.length,
        dataZoom: opt?.dataZoom,
        barWidth: opt?.series?.[0]?.barWidth,
        barCategoryGap: opt?.series?.[0]?.barCategoryGap,
      };
    });
  });
  console.log('Charts:', JSON.stringify(chartData, null, 2));

  const css = await page.evaluate(() => {
    const rules = [];
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        for (const rule of Array.from(sheet.cssRules || [])) {
          if (rule.selectorText && /stats-item|stats-layout|stats-list/.test(rule.selectorText)) {
            rules.push(rule.cssText);
          }
        }
      } catch (_) {}
    }
    return rules;
  });
  console.log('CSS:', css.join('\n'));
  fs.writeFileSync('ui-ref/stats-item-css.txt', css.join('\n\n'));

  await browser.close();
})();
