// Silme temposu: iki silme arasında rastgele bekleme, isteğe bağlı mola ve X'in "bekle" uyarısı.
(() => {
  'use strict';
  const XT = window.XT;
  const { sleep, $$, shown } = XT.u;
  const T = XT.t;

  // X'in uyarı kutuları. Metni sınırlama bildiriyorsa durup beklenir.
  const NOTICE =
    '[data-testid="toast"], [role="alert"], [role="alertdialog"], [role="dialog"], [data-slot="xds-modal-surface"]';
  const LIMIT =
    /bekle(?!yen)|sonra (tekrar|yeniden) dene|(günlük|hız) sınır|sınıra ulaş|ters gitti|rate limit|limit reached|over the .{0,30}limit|too (many|fast|often)|try again|wait a|please wait|went wrong/i;

  const textOf = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim();
  const isLimit = (el) => textOf(el).length < 400 && LIMIT.test(textOf(el));
  const notices = () => $$(NOTICE).filter((el) => shown(el) && isLimit(el));

  // min/max: iki silme arası (ms). every: kaç silmede bir mola (0: yok). rest: mola (dakika).
  function create({ min, max, every, rest }) {
    const before = new Set(notices()); // işten önce ekranda duranlar uyarı sayılmaz
    let seen = '';
    let since = 0;
    let hits = 0;
    let refusals = 0; // arada başarı olmadan üst üste gelen 429
    let mark = Date.now();
    const look = () => {
      const notice = !seen && notices().find((n) => !before.has(n));
      if (notice) seen = textOf(notice).slice(0, 120);
    };
    // Uyarı kısa süre görünüp kaybolabilir: iş boyunca izlenir.
    const timer = setInterval(look, 400);

    async function pause(minutes, why) {
      const end = Date.now() + minutes * 60000;
      XT.log(T`${why} ${minutes >= 1 ? Math.ceil(minutes) : +minutes.toFixed(2)} dk bekleniyor.`, 'info');
      while (!XT.job.stop && Date.now() < end) {
        const left = Math.ceil((end - Date.now()) / 1000);
        XT.status(T`Mola: ${`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`} kaldı. Sekmeyi açık tut.`);
        await sleep(Math.min(1000, end - Date.now()));
      }
      XT.status(T`Çalışıyor…`);
    }

    return {
      // Her denemeden sonra: aralıktan rastgele bir süre bekler. X'in uyarı yazısını ve sayacın
      // söylediğini döndürür.
      async wait() {
        await sleep(min + Math.random() * (max - min));
        look();
        const counter = XT.limit?.since(mark);
        mark = Date.now();
        return { warning: seen, ...counter };
      },
      // X'in sayacı doldu: yazdığı yenilenme saatine kadar bekler. Yenilendikten sonra da üst
      // üste reddediyorsa false.
      async untilReset(until, refused) {
        refusals = refused ? refusals + 1 : 0;
        if (refusals > 3) return false;
        const known = until > 0;
        const ms = known ? Math.max(XT.pace.floor, until - Date.now() + XT.pace.margin) : rest * 60000 * Math.max(1, refusals);
        const why = known ? T`X'in silme hakkı doldu, ${XT.limit.clock(until / 1000)} saatinde yenileniyor.` : T`X'in silme hakkı doldu.`;
        await pause(ms / 60000, why);
        since = 0;
        hits = 0;
        seen = '';
        return true;
      },
      // Başarılı silme: mola sırası geldiyse mola verir.
      async success(more) {
        hits = 0;
        refusals = 0;
        since++;
        if (every && since >= every && more) {
          since = 0;
          await pause(rest, T`${every} silme oldu.`);
        }
      },
      // X engelledi: giderek uzayan molalar. Üç mola üst üste sonuç vermezse false.
      async blocked(why) {
        if (++hits > 3) return false;
        document.body.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, composed: true, cancelable: true }),
        );
        await pause(rest * hits, why);
        since = 0;
        seen = '';
        return true;
      },
      off: () => clearInterval(timer),
    };
  }

  // Yenilenme saatine eklenen pay ve en az bekleme (saat farkına karşı).
  XT.pace = { create, isLimit, margin: 15000, floor: 30000 };
})();
