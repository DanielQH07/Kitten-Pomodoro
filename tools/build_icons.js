// Chụp các biểu tượng trong tools/art/icons.html ra PNG trong suốt 192px: node tools/build_icons.js <đường dẫn playwright-core> <chrome.exe> <thư mục ra>
// Sau đó: python tools/build_icons.py <thư mục ra> để đổi sang kitten2/assets/ic-*.webp
const [, , pw, exe, out] = process.argv, path = require('path');
(async () => {
  const b = await require(pw).chromium.launch({ executablePath: exe }), p = await b.newPage({ viewport: { width: 1300, height: 900 } });
  await p.goto('file:///' + path.join(__dirname, 'art', 'icons.html').replace(/\\/g, '/'));
  for (const id of await p.evaluate(() => [...document.querySelectorAll('#all svg')].map((s) => s.id))) await p.locator('#' + id).screenshot({ path: path.join(out, id + '.png'), omitBackground: true });
  await b.close();
})();
