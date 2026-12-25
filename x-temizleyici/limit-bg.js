// X'in silme isteklerine verdiği yanıttaki sayaç başlıklarını okur. Yalnız izler: istek göndermez,
// değiştirmez, durdurmaz; çerez, oturum bilgisi ve içerik okunmaz.
'use strict';

const SITES = ['https://api.x.com/*', 'https://x.com/i/api/*'];

chrome.webRequest.onCompleted.addListener(
  async (details) => {
    const name = new URL(details.url).pathname.split('/').pop();
    if ((details.method !== 'POST' && details.method !== 'DELETE') || !/delete|destroy/i.test(name)) return;
    const header = (key) => details.responseHeaders?.find((h) => h.name.toLowerCase() === key)?.value;
    const xtLimit = {
      name,
      status: details.statusCode,
      limit: header('x-rate-limit-limit'),
      remaining: header('x-rate-limit-remaining'),
      reset: header('x-rate-limit-reset'),
    };
    const tabs =
      details.tabId >= 0 ? [details.tabId] : (await chrome.tabs.query({ url: 'https://x.com/*' })).map((t) => t.id);
    for (const id of tabs) chrome.tabs.sendMessage(id, { xtLimit }).catch(() => {});
  },
  { urls: SITES },
  ['responseHeaders'],
);
