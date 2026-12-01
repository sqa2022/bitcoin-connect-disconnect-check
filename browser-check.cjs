const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const puppeteer = require('puppeteer-core');

const label = process.argv[2];
if (!['before', 'after'].includes(label)) throw new Error('Use before or after');

async function main() {
  const bundle = fs.readFileSync(path.join(__dirname, `${label}.js`));
  const server = http.createServer((request, response) => {
    if (request.url === '/fixture.js') return response.writeHead(200, {'Content-Type': 'text/javascript'}).end(bundle);
    if (!request.url.startsWith('/?')) return response.writeHead(404).end();
    const dark = request.url.includes('dark');
    const html = `<!doctype html><html${dark ? ' class="dark"' : ''}><meta name="viewport" content="width=device-width, initial-scale=1"><title>Bitcoin Connect footer</title><style>html{font-size:16px}body{margin:0;display:grid;place-items:center;min-height:100vh;background:${dark ? '#242424' : '#eee'}}main{width:min(312px,90vw);padding:24px;border-radius:16px;background:${dark ? '#111' : '#fff'}}</style><main></main><script src="/fixture.js"></script></html>`;
    response.writeHead(200, {'Content-Type': 'text/html'}).end(html);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    const port = server.address().port;
    const origin = `http://127.0.0.1:${port}`;
    browser = await puppeteer.launch({
      executablePath: process.env.CHROME_BIN || (process.platform === 'win32'
        ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'),
      headless: true,
      userDataDir: fs.mkdtempSync(path.join(__dirname, 'chrome-')),
      args: ['--disable-sync','--disable-component-update','--disable-background-networking'],
    });
    const checks = [];
    for (const width of [390, 1000]) for (const theme of ['light', 'dark']) for (const mode of ['connected', 'connecting']) {
      const page = await browser.newPage();
      await page.setViewport({width, height: 420});
      await page.emulateMediaFeatures([{name:'prefers-color-scheme',value:theme}]);
      await page.setRequestInterception(true);
      page.on('request', (r) => r.url().startsWith(origin + '/') || r.url().startsWith('data:') ? r.continue() : r.abort());
      page.on('pageerror', (e) => console.error('fixture error', e.message));
      await page.goto(`${origin}/?${theme}&${mode}`);
      await page.waitForFunction(() => {
        const root = document.querySelector('main > *')?.shadowRoot;
        return !!root && [...root.querySelectorAll('bci-button, button')].some((b) => b.textContent.includes('Disconnect'));
      });
      const data = await page.evaluate(() => {
        const root = document.querySelector('main > *').shadowRoot;
        const control = [...root.querySelectorAll('bci-button, button')].find((el) => el.textContent.includes('Disconnect'));
        const button = control.shadowRoot?.querySelector('button') || control;
        const icon = control.querySelector('svg');
        const text = [...control.querySelectorAll('span')].find((s) => s.textContent.trim() === 'Disconnect') || control;
        const section = control.parentElement;
        const detail = section.querySelector('span');
        const line = detail && detail.textContent.includes('Connected through') ? detail : null;
        const b = button.getBoundingClientRect(), i = icon.getBoundingClientRect(), t = text.getBoundingClientRect();
        button.focus();
        return {
          iconWidth: i.width, iconHeight:i.height, gap:Math.round((t.left - i.right)*100)/100,
          labelGap:line ? Math.round((b.top - line.getBoundingClientRect().bottom)*100)/100 : null,
          targetHeight:b.height, textColor:getComputedStyle(text).color,
          focus:button.getRootNode().activeElement === button,
        };
      });
      if (width === 390 && mode === 'connected') {
        const surface=await page.$('main');
        await surface.screenshot({path:path.join(__dirname, `${label}-${theme}.png`)});
      }
      assert.equal(data.focus,true);
      assert.ok(data.targetHeight >= 40);
      if (label === 'after') {
        assert.equal(data.iconWidth,12);assert.equal(data.iconHeight,12);
        assert.equal(data.gap,2);
        if (mode === 'connected') assert.equal(data.labelGap,8);
      }
      await page.keyboard.press(width === 390 ? 'Enter' : 'Space');
      await page.waitForFunction(() => {
        const {connected,connecting,modalOpen} = window.fixtureStore.getState();
        return !connected && !connecting && !modalOpen;
      });
      checks.push({width,theme,mode,...data,keyboardActivation:true});
      await page.close();
    }
    const report={browser:await browser.version(),revision:label,checks};
    fs.writeFileSync(path.join(__dirname, `${label}-results.json`),JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify(report));
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve)=>server.close(resolve));
  }
}
main().catch((error)=>{console.error(error);process.exitCode=1;});
