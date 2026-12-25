// X'in silme sayacı: limit-bg.js'in gördüklerini kaydeder ve panele tek satır olarak yazar.
(() => {
  'use strict';
  const XT = (window.XT = window.XT || {});
  const T = XT.t;
  const KEY = 'xt-limit';

  const read = () => {
    try {
      return JSON.parse(sessionStorage.getItem(KEY)) || [];
    } catch {
      return [];
    }
  };
  const clock = (seconds) =>
    new Date(seconds * 1000).toLocaleTimeString(XT.locale, { hour: '2-digit', minute: '2-digit' });

  function summary(list = read()) {
    const last = list[list.length - 1];
    if (!last) return '';
    const recent = list.filter((e) => Date.now() - e.at < 15 * 60000 && e.status < 300).length;
    const counter =
      last.remaining === undefined
        ? T`X bu istekte sayaç göndermiyor`
        : T`X sayacı (${last.name}): ${last.remaining} / ${last.limit ?? '?'} kaldı` +
          (last.reset ? T`, sıfırlanma ${clock(Number(last.reset))}` : '');
    return T`${counter}. Son 15 dakikada ${recent} silme isteği.`;
  }

  function note(info) {
    const list = read();
    const first = !list.some((e) => e.name === info.name);
    list.push({ at: Date.now(), ...info });
    sessionStorage.setItem(KEY, JSON.stringify(list.slice(-500)));
    XT.meter?.(summary());
    if (info.status >= 400) XT.log(T`X silme isteğini geri çevirdi (${info.name}, durum ${info.status}). ${summary()}`, 'err');
    else if (first || info.remaining === '0') XT.log(summary(), 'info');
  }

  globalThis.chrome?.runtime?.onMessage?.addListener((message) => {
    if (message?.xtLimit) note(message.xtLimit);
  });

  // Verilen andan sonraki silme istekleri: X reddetti mi (429), hak bitti mi, ne zaman yenilenecek?
  function since(time) {
    const list = read().filter((e) => e.at >= time);
    const full = list.filter((e) => e.status === 429 || e.remaining === '0');
    const refused = list.some((e) => e.status === 429);
    const until = Math.max(0, ...full.map((e) => Number(e.reset) || 0)) * 1000;
    return { refused, exhausted: !refused && full.length > 0, until };
  }

  XT.limit = { note, summary, since, clock };
})();
