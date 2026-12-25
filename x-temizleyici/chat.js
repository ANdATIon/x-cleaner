// Açık sohbetteki mesajları siler: son ya da ilk mesajdan başlayarak, istenirse bir tarih aralığında.
// X Chat seçicileri MIT lisanslı github.com/LLLn-J/x-dm-bulk-delete bulgularına ve gerçek sayfa raporuna dayanır.
(() => {
  'use strict';
  const XT = window.XT;
  const { sleep, $, $$, shown, norm, hasLabel, waitFor, hover, openMenus, openDialogs, menuItems, openMenu, dismiss, remember } = XT.u;
  const L = XT.L;
  const T = XT.t;

  const scroller = () => $('[data-testid="dm-message-scroller"]');
  const rows = () => {
    const s = scroller();
    return s ? [...s.querySelectorAll('[data-dm-message-row]')] : [];
  };
  const rowId = (r) => r.getAttribute('data-dm-message-row');
  const findRow = (id) => rows().find((r) => rowId(r) === id) || null;
  const topOf = (el) => el.getBoundingClientRect().top;
  // Ekranda göründüğü sıra: en eski üstte.
  const ordered = () => rows().sort((a, b) => topOf(a) - topOf(b));

  // Kendi mesajların sağa yaslı. Emin olunamazsa null döner ve mesaja dokunulmaz.
  function isMine(row) {
    if (row.classList.contains('justify-end')) return true;
    if (row.classList.contains('justify-start')) return false;
    const j = getComputedStyle(row).justifyContent;
    if (j === 'flex-end' || j === 'end') return true;
    if (j === 'flex-start' || j === 'start') return false;
    return null;
  }

  const content = (row) => row.querySelector('[data-dm-message-focus-target$=":content"]') || row;
  const preview = (row) => content(row).textContent.replace(/\s+/g, ' ').trim().slice(0, 40) || T`(medya)`;

  // ---- Tarih ----
  // Mesaj satırının içindeki (ya da satırı saran) hiçbir yazı gün başlığı sayılmaz: yalnızca
  // "dün" yazan bir mesaj, sonraki mesajların tarihini kaydırıp yanlış mesajları sildirebilir.
  const ROW = '[data-dm-message-row]';
  const BUBBLE =
    '[data-message-content], [data-message-content-column], [data-message-text], [data-testid^="message-"], [data-dm-message-focus-target$=":content"]';

  function headers() {
    const s = scroller();
    if (!s) return [];
    const found = [];
    for (const el of s.querySelectorAll('div, span, time, h2, h3, li, p')) {
      const text = el.textContent.trim();
      if (!text || text.length > 40) continue;
      if (el.closest(ROW) || el.querySelector(ROW) || el.closest(BUBBLE) || !shown(el)) continue;
      const date = XT.parseDay(text);
      if (date) found.push({ el, date });
    }
    return found;
  }

  // Görünen mesajlara tarih yazar. Başlığı ekranda olmayan mesaj, üstündeki mesajın tarihini alır.
  function stamp(dates) {
    const items = rows().map((row) => ({ y: topOf(row), row }));
    for (const h of headers()) items.push({ y: topOf(h.el), date: h.date });
    items.sort((a, b) => a.y - b.y);
    let current = null;
    for (const item of items) {
      if (item.date) current = item.date;
      else if (current) dates.set(rowId(item.row), current);
      else current = dates.get(rowId(item.row)) || null;
    }
  }

  // ---- Kaydırma ----
  // X, sohbet en alttayken programla yapılan kaydırmayı bir kare sonra geri alıyor.
  // Öncesinde bir fare tekeri olayı gönderilince liste yerinde kalıyor.
  function unpin(s, delta) {
    s.dispatchEvent(new WheelEvent('wheel', { deltaY: delta, bubbles: true, cancelable: true, composed: true }));
  }

  // Gezinme arşivle aynı hızlı okumayı kullanır: çizili en uzak satıra atlanır, sabit bekleme yok.
  // direction: -1 eskiye, +1 yeniye. false: bu yönde başka bir şey yok.
  const scrollStep = async (direction) => !!scroller() && XT.archive.step(XT.archive.openChat(), direction);

  // Bir uca atlar. "enough" true dönerse erken durur.
  async function jump(direction, enough) {
    if (scroller()) await XT.archive.toEnd(XT.archive.openChat(), direction, enough);
  }

  async function scanDown(dates) {
    stamp(dates);
    while (!XT.job.stop && (await scrollStep(1))) stamp(dates);
    stamp(dates);
  }

  // Aranan mesaj ekranda değilse işin başladığı uçtan taranır (from: -1 en baş, +1 en alt): aranan
  // o uca yakındır. İleriye giden işte en alttan aramak uzun sohbette yarım saat sürüyordu.
  async function seek(match, path, from, note = T`Başlangıç mesajı aranıyor…`) {
    const hit = () => ordered().reverse().find((r) => match(rowId(r))) || null;
    if (hit()) return hit();
    XT.log(note, 'info');
    await jump(from, hit);
    const passed = new Set();
    while (!XT.job.stop && scroller() && location.pathname === path) {
      const row = hit();
      if (row) return row;
      rows().forEach((r) => passed.add(rowId(r)));
      XT.status(T`Aranıyor… ${passed.size} mesaj geçildi`);
      if (!(await scrollStep(-from))) return hit();
    }
    return null;
  }

  // ---- Arşivden silme ----
  // Hedefler arşivden, tam kimlikle bellidir: o listede olmayan hiçbir mesaja dokunulmaz.
  // list: eskiden yeniye. down: koddan yeniye doğru; değilse eskiye.
  function plan(list, code, down) {
    const path = down ? list : [...list].reverse(); // gidiş sırasında, sohbetin tamamı
    if (!code) return { path, start: 0 };
    const hits = [];
    path.forEach((m, i) => XT.index.code(m.id) === code && hits.push(i));
    if (hits.length === 1) return { path, start: hits[0] };
    return {
      error: hits.length
        ? T`"${code}" kodu arşivde ${hits.length} mesajda var; yanındaki mesajın kodunu yaz.`
        : T`"${code}" kodu bu arşivde yok; hiçbir şeye dokunulmadı.`,
    };
  }

  const rowHeight = () => {
    const list = ordered();
    return list.length > 1 ? (topOf(list.at(-1)) - topOf(list[0])) / (list.length - 1) : 60;
  };

  // Arşivdeki sıraya bakarak hedefe gider: uzaktaysa kestirip atlar, yaklaşınca örtüşen adımlar.
  // rank: kimlik → gidiş sırasındaki yeri. ahead: gidiş yönünün ekrandaki karşılığı (+1 aşağı).
  // 'var': satırı ekranda. 'yok': komşuları ekranda, kendisi sohbette değil. 'kayip': ulaşılamadı.
  // İşlev: sohbet o yönde bitti; işlevin doğru dediği sıradakilerin hiçbiri sohbette değil.
  async function approach(id, rank, ahead, stopped) {
    const at = rank.get(id);
    const shownRanks = () => rows().map((r) => rank.get(rowId(r))).filter((n) => n !== undefined);
    let best = Infinity;
    let idle = 0;
    let blind = 0; // ekranda arşivden hiçbir mesaj yokken atılan adım
    while (!stopped() && scroller()) {
      if (findRow(id)) return 'var';
      const seen = shownRanks();
      const low = Math.min(...seen);
      const high = Math.max(...seen);
      if (low < at && at < high) {
        await sleep(600); // satır geç çizilebilir
        if (findRow(id)) return 'var';
        const again = shownRanks();
        if (again.some((n) => n < at) && again.some((n) => n > at)) return 'yok';
        continue;
      }
      // Ekranda arşivden mesaj yoksa eskiye gidilir: arşivden sonra gelenler en alttadır.
      const direction = !seen.length ? -1 : at > high ? ahead : -ahead;
      const away = !seen.length ? 0 : at > high ? at - high : low - at;
      if (!seen.length) {
        if (++blind > 2000) return 'kayip';
      } else if (away < best) {
        best = away;
        idle = 0;
      } else if (++idle > 40) return 'kayip';

      const s = scroller();
      const edge = direction < 0 ? s.scrollTop < 5 : s.scrollTop + s.clientHeight > s.scrollHeight - 5;
      if (direction < 0 && away > 60) {
        // Eski mesajlar yükleniyor: hedefin hizasına gelene kadar doğrudan yukarı.
        const reached = () => shownRanks().some((n) => (n - at) * ahead <= 0);
        await jump(-1, reached);
        if (reached()) continue;
        // Yükleme bitti, hedefin hizasında mesaj yok: aşağıdaki "sohbet bitti" denetimine düşer.
      } else if (away > 30 && !edge) {
        await XT.archive.hop(XT.archive.openChat(), direction * away * rowHeight() * 0.8);
        continue;
      }
      if (stopped()) break;
      if (!(await scrollStep(direction)) && !(await scrollStep(direction))) {
        const end = shownRanks();
        if (!end.length || stopped()) return 'kayip';
        const first = Math.min(...end);
        const last = Math.max(...end);
        if (at < first) return (n) => n < first;
        if (at > last) return (n) => n > last;
      }
    }
    return 'kayip';
  }

  // Ekranda gerçekten görünen satırlar (çizili ama görüş dışında olanlar sayılmaz).
  function visible() {
    const view = scroller().getBoundingClientRect();
    return ordered().filter((row) => {
      const r = row.getBoundingClientRect();
      return r.bottom > view.top + 4 && r.top < view.bottom - 4;
    });
  }

  // ---- Silme ----
  const escape = () =>
    (document.activeElement || document.body).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, composed: true, cancelable: true }),
    );

  async function cancel(dialog) {
    const button = [...dialog.querySelectorAll('button')].find((b) => hasLabel(b, L.cancel));
    if (button) button.click();
    else await dismiss();
    await sleep(200);
  }

  // "Atlandı": X bu mesaj için istenen seçeneği sunmuyor. Arıza sayılmaz, mesaja dokunulmaz.
  // lasting: X bunda yalnız "benim için" sunuyor; bir daha denenmez.
  const skip = (reason, lasting = false) => ({ reason, skip: true, lasting });
  // "Dur": ne olacağı kesin değil. Silme tümden durur.
  const fatal = (reason) => ({ reason, fatal: true });

  // İki ayrı işaret de aynı şeyi söylemeli; biri bile farklıysa mesaja dokunulmaz.
  function side(row) {
    const column = row.querySelector('[data-message-content-column]')?.getAttribute('data-message-content-column');
    if (column === 'sent' && isMine(row) === true) return 'mine';
    if (column === 'received' && isMine(row) === false) return 'others';
    return null;
  }

  const controlsIn = (box) => [...box.querySelectorAll(XT.lock.CONTROL)].filter(shown);
  // Yazısı bütünüyle bu olan satır ("benim için" / "sadece ben" hiçbir koşulda değil).
  const exactly = (el, labels) => !XT.lock.isMe(el) && labels.map(norm).includes(norm(el.textContent));

  // X "Herkes"i kırmızı yazıyor. Renk, yazıdan bağımsız ikinci işarettir.
  let painter = null;
  function isRed(el) {
    painter = painter || document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    return [el, ...el.querySelectorAll('*')].some((node) => {
      const style = getComputedStyle(node);
      return [style.color, style.backgroundColor].some((color) => {
        painter.clearRect(0, 0, 1, 1);
        painter.fillStyle = 'transparent';
        painter.fillStyle = color;
        painter.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = painter.getImageData(0, 0, 1, 1).data;
        return a > 40 && r > 150 && r - g > 80 && b < 150;
      });
    });
  }

  // Menüsü açılan mesajdan eskiye doğru komşuları (yakından uzağa); yer imi için silmeden önce alınır.
  let olderIds = [];

  // Mesajın ⋯ menüsünü açar. want: 'mine' ya da 'others'.
  async function openRowMenu(id, want) {
    olderIds = [];
    let row = findRow(id);
    if (!row) return { error: { moved: true } };
    if (side(row) !== want) return { error: skip(T`kimin mesajı olduğu kesin değil`) };
    // Menü açılamadıysa ve mesaj artık görünmüyorsa ekran kaymıştır: başarısız sayılmaz, yeniden gidilir.
    const fail = (reason) => ({ error: visible().some((r) => rowId(r) === id) ? reason : { moved: true } });
    unpin(scroller(), -1);
    row.scrollIntoView({ block: 'center' });
    await sleep(200);
    await dismiss();
    row = findRow(id) || row;
    const around = ordered().map(rowId);
    olderIds = around.slice(0, Math.max(0, around.indexOf(id))).reverse().slice(0, 10);

    const selector = `[data-testid="message-overflow-button-${CSS.escape(id)}"]`;
    let button = null;
    for (let i = 0; i < 3 && !button; i++) {
      hover(content(row));
      button = await waitFor(() => $(selector), 900 + i * 600);
    }
    if (!button) return fail(T`⋯ düğmesi çıkmadı`);

    const menu = await openMenu(button);
    if (!menu) return fail(T`menü açılmadı`);
    const items = menuItems(menu);
    remember('menus', items);
    return { items, menu };
  }

  // Kendi mesajında "Sil"e basıp "Sadece ben / Herkes" seçimini açar; henüz hiçbir şey silinmez.
  // Basılabilecek satır ancak şu üçü birden tutarsa döner: yazısı tam "Herkes", tek, kırmızı.
  async function openChooser(id) {
    const { items, menu, error } = await openRowMenu(id, 'mine');
    if (error) return { error };
    const give = async (result) => {
      await dismiss();
      return { error: result };
    };
    // X'te kendi mesajının menüsünde "Sil", karşınınkinde "Benim için sil" yazar.
    if (items.some(XT.lock.isMe)) return give(skip(T`menüde "benim için sil" var, senin mesajın görünmüyor`, true));
    const del = items.filter((i) => exactly(i, L.del));
    if (del.length !== 1) return give(skip(T`"Sil" satırı yok`));

    const before = new Set(openDialogs());
    // Uyarı penceresinde yazı olur. Emoji tepki seçicisi de "dialog" sayılıyor: onda harf yoktur.
    const newDialog = () => openDialogs().find((d) => !before.has(d) && /\p{L}/u.test(d.textContent));
    // Seçim yalnız bu mesajın menüsünden (ya da onun yerine açılandan) okunur: başka mesajın açık
    // kalmış "Herkes" satırına basılırsa o mesaj silinirdi.
    const elsewhere = new Set(openMenus().filter((m) => m !== menu));
    const here = () => openMenus().filter((m) => !elsewhere.has(m)).flatMap(menuItems);
    del[0].click();
    const found = await waitFor(() => {
      if (here().some((i) => hasLabel(i, L.everyone) || hasLabel(i, L.justMe))) return 'chooser';
      if (newDialog()) return 'dialog';
      if (scroller() && !findRow(id)) return 'gone';
      return null;
    }, 3000);
    if (found === 'gone') return { error: fatal(T`"Sil"e basınca sormadan silindi; "herkes için" olduğu doğrulanamadı`) };
    if (found !== 'chooser') {
      if (found === 'dialog') {
        if (XT.pace.isLimit(newDialog())) return give(T`X uyarı penceresi açtı`);
        remember('dialogs', controlsIn(newDialog()));
      }
      return give(fatal(T`"Sil"den sonra "Herkes" seçimi çıkmadı`));
    }
    // "Herkes" geç çizilirse mesaj yanlışlıkla "herkes yok" diye kalıcı atlanmasın.
    await waitFor(() => here().some((i) => exactly(i, L.everyone)), 800);
    await sleep(100);
    const all = here();
    remember('menus', all);
    const choices = all.filter((i) => exactly(i, L.everyone));
    if (!choices.length) return give(skip(T`"herkes" seçeneği yok`, true));
    if (choices.length > 1) return give(fatal(T`birden çok "herkes" satırı var`));
    if (!isRed(choices[0])) return give(fatal(T`"Herkes" satırı kırmızı değil; X'in menüsü değişmiş olabilir`));
    return { choice: choices[0], newDialog };
  }

  // forAll: kendi mesajın, herkesten. Program yalnız iki satıra basar: "Sil", sonra "Herkes".
  // Değilse karşı tarafın mesajı, yalnız senden.
  async function deleteMessage(id, forAll) {
    const path = location.pathname;
    // Geri alınamaz tıklamadan hemen önce: Durdur'a basıldıysa, kilit devreye girdiyse ya da sohbet
    // değiştiyse basılmaz.
    const halted = () => XT.job.stop || location.pathname !== path;
    if (forAll) {
      const { error, choice, newDialog } = await openChooser(id);
      if (error) return error;
      if (halted()) {
        await dismiss();
        return { halted: true };
      }
      if (!choice.isConnected || !findRow(id)) {
        await dismiss();
        return { moved: true };
      }
      choice.click(); // X burada ikinci bir uyarı göstermeden siler
      // Açık kalan emoji seçici satırı ekranda tutabilir: Esc ile kapatılır. X satırı bazen geç kaldırır.
      const result = await waitFor(() => {
        if (newDialog()) return 'dialog';
        if (scroller() && !findRow(id)) return 'gone';
        if (openDialogs().some((d) => !/\p{L}/u.test(d.textContent))) escape();
        return null;
      }, 20000);
      if (result === 'dialog') {
        if (XT.pace.isLimit(newDialog())) return T`X uyarı penceresi açtı`;
        remember('dialogs', controlsIn(newDialog()));
        return fatal(T`"Herkes"ten sonra beklenmeyen bir pencere çıktı`);
      }
      return result ? '' : T`mesaj ekranda kaldı`;
    }

    const { items, error } = await openRowMenu(id, 'others');
    if (error) return error;
    // Düz "Sil" yalnız kendi mesajında çıkar: burada ona asla basılmaz.
    const first = items.find((i) => hasLabel(i, L.delForMe));
    if (!first) {
      await dismiss();
      return skip(T`"benim için sil" seçeneği yok`);
    }
    const before = new Set(openDialogs());
    const newDialog = () => openDialogs().find((d) => !before.has(d));
    if (halted()) {
      await dismiss();
      return { halted: true };
    }
    first.click();
    const next = await waitFor(() => (newDialog() ? 'dialog' : scroller() && !findRow(id) ? 'gone' : null), 3000);
    if (next === 'dialog') {
      const controls = controlsIn(newDialog());
      const ok = controls.find((el) => hasLabel(el, L.delForMe)) || controls.find((el) => hasLabel(el, [...L.del, ...L.confirm]));
      if (!ok) {
        await cancel(newDialog());
        return T`onay düğmesi bulunamadı`;
      }
      ok.click();
    } else if (!next) {
      await dismiss();
      return T`silme onayı görünmedi`;
    }
    return (await waitFor(() => scroller() && !findRow(id), 7000)) ? '' : T`mesaj ekranda kaldı`;
  }

  // Prova: en yeni mesajında programın basacağı satırı X'in kendi menüsünde gösterir, basmaz.
  // En alttakiler silinmiş olabilir: yukarı doğru, "Herkes"i olan ilk mesajına kadar gider.
  async function rehearse() {
    if (!scroller()) throw new Error(T`Açık sohbet bulunamadı.`);
    const path = location.pathname;
    const stopped = () => XT.job.stop || location.pathname !== path || !scroller();
    // Prova boyunca "Herkes" de kilitli: bu işte hiçbir silme satırına basılamaz.
    const lock = XT.lock.arm((el) => XT.lock.isMe(el) || hasLabel(el, L.everyone));
    try {
      await jump(1);
      const tried = await XT.index.skips(XT.index.chatKey()); // "Herkes"i olmadığı bilinenler
      let reason = '';
      let without = 0; // bakılıp "Herkes" bulunamayan
      let moved = 0;
      while (!stopped()) {
        const row = ordered()
          .reverse()
          .find((r) => side(r) === 'mine' && !tried.has(rowId(r)));
        if (!row) {
          XT.status(T`Prova: son mesajın aranıyor, yukarı çıkılıyor… (hiçbir şey silinmiyor)`);
          if (!(await scrollStep(-1))) break;
          continue;
        }
        const text = preview(row);
        const { error, choice } = await openChooser(rowId(row));
        if (error?.skip && without < 25) {
          tried.add(rowId(row));
          reason = error.reason;
          without++;
          continue;
        }
        if (error?.moved && moved++ < 5) continue;
        if (error) throw new Error(T`Prova durdu: ${error.moved ? T`ekran sürekli kayıyor` : error.reason || error}. Hiçbir şey silinmedi.`);
        XT.status(T`Prova: hiçbir şey silinmiyor. Menüye dokunma, sarı çerçeveye bak.`);
        const style = choice.style.cssText;
        choice.style.outline = '4px solid #ffd400';
        choice.style.outlineOffset = '-2px';
        XT.log(T`Prova: program “${choice.textContent.trim()}” satırına basacak (sarı çerçeve). Mesaj: ${text}`, 'ok');
        await sleep(5000);
        choice.style.cssText = style;
        await dismiss();
        if (openMenus().length) XT.log(T`Menü açık kaldı: Esc ile kapat.`, 'info');
        return true;
      }
      if (XT.job.stop || location.pathname !== path) return false;
      throw new Error(
        reason
          ? T`Prova yapılamadı: bakılan mesajlarının hiçbirinde "Herkes" yok (${reason}). Hiçbir şey silinmedi.`
          : T`Bu sohbette senin mesajın bulunamadı. Sohbete “deneme” yazıp tekrar dene.`,
      );
    } finally {
      lock.off();
    }
  }

  async function run(options) {
    // Kilit yalnız "herkesten sil" işinde: karşı tarafınkiler zaten yalnız senden silinebilir.
    if (options.dryRun || !options.mine) return work(options);
    const lock = XT.lock.arm();
    try {
      return await work(options);
    } finally {
      // Kodun niyetine göre değil, sayfaya ulaşan tıklamalara göre sayılır.
      const tally = {};
      for (const label of lock.pressed()) tally[label] = (tally[label] || 0) + 1;
      const list = Object.entries(tally).map(([label, n]) => `"${label}" ×${n}`).join(', ');
      if (list) XT.log(T`Programın bastığı menü satırları: ${list}. "Sadece ben": hiç.`, 'info');
      if (lock.tripped()) XT.log(T`KİLİT DEVREDE: "${lock.tripped()}" satırına basılması engellendi, silme durdu.`, 'err');
      lock.off();
    }
  }

  async function work(options) {
    const { mine, others, limit, dryRun, order = 'newest', from, to, code = '' } = options;
    if (!scroller()) {
      XT.log(T`Açık sohbet bulunamadı. Soldan bir sohbet aç.`, 'err');
      return;
    }
    if (!dryRun && mine === others) {
      XT.log(T`Silerken tek taraf seçilmeli.`, 'err');
      return;
    }
    if (from && to && from > to) {
      XT.log(T`Başlangıç tarihi bitiş tarihinden sonra.`, 'err');
      return;
    }

    const key = XT.index.chatKey();
    const path = location.pathname;
    const archive = order.startsWith('archive') ? options.archive : null;
    if (order.startsWith('archive') && !archive) {
      XT.log(T`Önce arşiv dosyasını seç.`, 'err');
      return;
    }
    if (archive?.chat && archive.chat !== key) {
      XT.log(T`Bu arşiv başka bir sohbetin; hiçbir şeye dokunulmadı.`, 'err');
      return;
    }
    const bookmark = order === 'resume' ? await XT.index.bookmark(key) : null;
    if (order === 'resume' && !bookmark && !code) {
      XT.log(T`Bu sohbette kayıtlı bir yer yok.`, 'err');
      return;
    }
    // Gidiş yönü eskiden yeniye mi?
    const oldestFirst = order === 'resume' ? !bookmark?.up : ['oldest', 'here-down', 'archive-down'].includes(order);
    const spot = !archive && (!!code || order === 'resume' || order.startsWith('here'));
    const dated = !!(from || to);
    if (dated && (spot || archive)) {
      XT.log(T`Tarih aralığı yalnız "Son mesajdan" ya da "İlk mesajdan" ile kullanılır. Tarihleri boşalt ya da sırayı değiştir.`, 'err');
      return;
    }
    if (code && !/^[0-9a-z]{6}$/.test(code)) {
      XT.log(T`Kod 6 harf/rakam olmalı (mesajın yanında ya da arşiv dosyasında yazar).`, 'err');
      return;
    }
    const dates = new Map();
    // Aralığın başlangıcından eski bir gün başlığı görülünce daha geriye gitmeye gerek yok.
    const pastStart = from ? () => headers().some((h) => h.date < from) : null;

    // ---- Sıra ----
    // Yalnız başlangıçtan beri kesintisiz izlenen, gidiş yönündeki mesajlara dokunulur; gerisi yasaktır.
    // rank: izinli mesaj → gidiş sırasındaki yeri. queue: o sırayla işlenecekler. Program hep sıradakine
    // gider; ekran kaymışsa (sen kaydırdın, X en alta attı, moladan dönüldü) önce oraya döner.
    const rank = new Map();
    const queue = [];
    const done = new Set();
    const passed = new Set(); // daha önce denenmiş, herkesten silinemeyenler
    const skips = mine ? await XT.index.skips(key) : new Set();
    // list: gidiş sırasında.
    const allow = (list) => {
      for (const row of list) {
        const id = rowId(row);
        if (rank.has(id)) continue;
        rank.set(id, rank.size);
        const m = isMine(row);
        if (!((m === true && mine) || (m === false && others))) continue;
        if (m === true && skips.has(id)) passed.add(id);
        else queue.push(id);
      }
    };
    // list: eskiden yeniye. Çizili liste bitişiktir: içinde izinli bir mesaj varsa ondan gidiş yönünde
    // kalanlar da izinlidir. Hiç izinli mesaj yoksa false.
    const admit = (list) => {
      const at = list.map((row, i) => (rank.has(rowId(row)) ? i : -1)).filter((i) => i >= 0);
      if (!at.length) return false;
      allow(oldestFirst ? list.slice(at[0]) : list.slice(0, at.at(-1) + 1).reverse());
      return true;
    };

    if (archive) {
      const { path: all, start, error } = plan(archive.list, code, oldestFirst);
      if (error) {
        XT.log(error, 'err');
        return;
      }
      const already = await XT.index.gone(key);
      all.forEach((m, i) => rank.set(m.id, i));
      let excluded = 0;
      for (const m of all.slice(start)) {
        if (!(m.own ? mine : others)) continue;
        if (m.gone || already.has(m.id) || (m.own && skips.has(m.id))) excluded++;
        else queue.push(m.id);
      }
      const total = queue.length;
      let summary;
      if (code) summary = oldestFirst ? T`Arşivden "${code}" kodundan yeniye doğru: ${total} mesaj.` : T`Arşivden "${code}" kodundan eskiye doğru: ${total} mesaj.`;
      else summary = oldestFirst ? T`Arşivden en eskiden yeniye doğru: ${total} mesaj.` : T`Arşivden en yeniden eskiye doğru: ${total} mesaj.`;
      if (excluded) summary += ` ${T`Daha önce silinen ya da atlanan ${excluded} hariç.`}`;
      XT.log(summary, total ? 'info' : 'ok');
      // "Say" yalnız dosyaya bakar: sohbette gezinmez.
      if (dryRun || !queue.length) return { deleted: 0, skipped: 0, failed: 0 };
    } else if (spot) {
      let start;
      if (code) start = await seek((id) => XT.index.code(id) === code, path, oldestFirst ? -1 : 1);
      else if (bookmark) start = await seek((id) => bookmark.ids.includes(id), path, oldestFirst ? -1 : 1);
      else start = oldestFirst ? visible()[0] : visible().at(-1);
      if (XT.job.stop || location.pathname !== path) return;
      if (!start) {
        XT.log(code ? T`"${code}" kodlu mesaj bu sohbette bulunamadı; hiçbir şeye dokunulmadı.` : T`Kalınan yer bulunamadı; "Son mesajdan" seçip yeniden başlat.`, 'err');
        return;
      }
      const list = ordered();
      const at = list.findIndex((row) => rowId(row) === rowId(start));
      if (at < 0) {
        XT.log(T`Başlangıç mesajı ekrandan kayboldu; hiçbir şeye dokunulmadı. Yeniden dene.`, 'err');
        return;
      }
      allow(oldestFirst ? list.slice(at) : list.slice(0, at + 1).reverse());
      // İleriye giderken yer imi geride kalan mesajdır: ona dokunulmaz (işin başladığı yerden eski olabilir).
      if (!code && bookmark && oldestFirst) done.add(rowId(start));
      XT.log(oldestFirst ? T`Buradan yeniye doğru: ${preview(start)}` : T`Buradan eskiye doğru: ${preview(start)}`, 'info');
    } else if (oldestFirst) {
      XT.log(from ? T`Aralığın başına gidiliyor…` : T`Sohbetin ilk mesajına gidiliyor…`, 'info');
      await jump(-1, pastStart);
    } else {
      await jump(1);
      if (dated) {
        // Sondan başlarken tarihler önceden okunur: gün başlığı mesajların üstünde durur.
        XT.log(T`Önce tarihler okunuyor…`, 'info');
        await jump(-1, pastStart);
        await scanDown(dates);
      }
    }

    if (!spot && !archive) {
      // Sıra, sohbetin gerçekten ucundayken kurulur: yoksa "en yeni / en eski" ortadan başlardı.
      const ready = () => {
        const s = scroller();
        if (!s) return false;
        if (!oldestFirst) return s.scrollTop + s.clientHeight > s.scrollHeight - 5;
        return s.scrollTop < 5 || !!pastStart?.();
      };
      await sleep(200);
      for (let i = 0; i < 3 && !XT.job.stop && !ready(); i++) {
        await jump(oldestFirst ? -1 : 1, oldestFirst ? pastStart : null);
        await sleep(200);
      }
      if (XT.job.stop || location.pathname !== path || !ready()) {
        XT.log(T`Sohbetin ucuna varılamadan durdu; hiçbir şeye dokunulmadı.`, 'err');
        return;
      }
      allow(oldestFirst ? ordered() : ordered().reverse());
    }

    const unknown = new Set();
    const seen = new Set(); // ekranda görülen tüm mesajlar (iki taraf)
    let head = 0; // queue içinde ilk işlenmemiş yer
    // Ekran kayması gibi geçici aksilikte sıradaki mesajdan hemen vazgeçilmez.
    const misses = new Map();
    const miss = (id) => {
      misses.set(id, (misses.get(id) || 0) + 1);
      return misses.get(id);
    };
    const drop = (id) => {
      done.add(id);
      XT.log(T`Sıradaki mesaja ulaşılamadı (kod ${XT.index.code(id)}); sohbette kalmamış olabilir, geçildi.`, 'err');
    };
    let reachedEnd = false;
    const tally = { mine: 0, others: 0 };
    let count = 0;
    let failed = 0;
    let streak = 0;
    let skipped = 0;
    let skipStreak = 0;
    let stall = 0; // aynı görünüme dönen kaydırma sayısı
    const recent = []; // son görünümler
    // Kalınan yer: son işlenen mesajın eski tarafında duran birkaç mesaj. Arşivden silerken
    // gerekmez: silinenler kayıtlıdır, aynı kodla yeniden başlatınca kalanlardan sürer.
    const keepPlace = async (ids) => {
      if (!archive && ids.length) await XT.index.setBookmark(key, { ids, up: !oldestFirst });
    };
    let absent = 0; // arşivde olup sohbette olmayan
    let lost = 0; // art arda ulaşılamayan
    const retry = []; // art arda başarısız olanlar: moladan sonra yeniden denenir
    const pace = dryRun ? null : XT.pace.create(options);

    while (!XT.job.stop && count < limit && scroller()) {
      if (location.pathname !== path) {
        XT.log(T`Sohbet değişti; silme durdu. Öteki sohbette hiçbir şeye dokunulmadı.`, 'err');
        break;
      }
      if (dated && oldestFirst) stamp(dates);
      const list = ordered();
      // Arşivden silerken sıra dosyadan gelir: ekrandan yeni hedef eklenmez.
      const anchored = !!archive || !list.length || admit(list);
      list.forEach((row) => seen.add(rowId(row)));

      // Sıradaki: kuyrukta henüz işlenmemiş ilk mesaj.
      let next = null;
      let finished = false;
      while (head < queue.length && done.has(queue[head])) head++;
      for (let i = head; i < queue.length; i++) {
        const id = queue[i];
        if (done.has(id) || skips.has(id)) continue;
        if (dated) {
          const date = dates.get(id);
          if (!date) {
            unknown.add(id);
            continue;
          }
          unknown.delete(id);
          if (from && date < from) {
            if (oldestFirst) continue;
            finished = true; // bundan yukarısı daha da eski
            break;
          }
          if (to && date > to) {
            if (!oldestFirst) continue;
            finished = true; // bundan aşağısı daha da yeni
            break;
          }
        }
        next = id;
        break;
      }
      if (finished) break;

      const target = next && findRow(next);
      if (!target && archive) {
        if (!next) break; // listedekilerin hepsine bakıldı
        const ahead = oldestFirst ? 1 : -1;
        XT.status(T`Arşivden: ${count} silindi, ${queue.length - head} sırada. Sıradakine gidiliyor…`);
        const found = await approach(next, rank, ahead, () => XT.job.stop || location.pathname !== path);
        rows().forEach((row) => seen.add(rowId(row)));
        if (XT.job.stop || location.pathname !== path) continue;
        if (found === 'var') {
          lost = 0;
          findRow(next)?.scrollIntoView({ block: 'center' });
        } else if (found === 'yok') {
          done.add(next);
          absent++;
          lost = 0;
        } else if (typeof found === 'function') {
          for (const id of queue) {
            if (done.has(id) || !found(rank.get(id))) continue;
            done.add(id);
            absent++;
          }
          lost = 0;
        } else if (miss(next) >= 3) {
          drop(next);
          if (++lost >= 3) {
            XT.log(T`Arşivdeki yere gidilemiyor; yanlış mesaja dokunmamak için durdum.`, 'err');
            break;
          }
        }
        continue;
      }
      if (!target) {
        const ahead = oldestFirst ? 1 : -1;
        const onScreen = list.map((row) => rank.get(rowId(row))).filter((n) => n !== undefined);
        const low = Math.min(...onScreen);
        const at = next ? rank.get(next) : -1;
        // Ekran kaymış (ya da sıradaki, görünenlerin arasında olması gerekirken yok): arayıp dön.
        if (!anchored || (next && at > low && at < Math.max(...onScreen))) {
          const near = next ? (id) => id === next : (id) => rank.get(id) >= rank.size - 10;
          const back = await seek(near, path, oldestFirst ? -1 : 1, T`Ekran başka yere kaydı; kaldığım yere dönüyorum…`);
          if (XT.job.stop || location.pathname !== path) continue;
          if (back) {
            unpin(scroller(), -1);
            back.scrollIntoView({ block: 'center' });
            await sleep(250);
          } else if (next) {
            if (miss(next) >= 3) drop(next);
          } else {
            XT.log(T`Kaldığım yeri bulamadım; yanlış mesaja dokunmamak için durdum.`, 'err');
            break;
          }
          continue;
        }
        // Sıradaki ekranın gerisinde kaldıysa geri, değilse gidiş yönünde kaydırılır.
        const moved = await scrollStep(next && at < low ? -ahead : ahead);
        rows().forEach((row) => seen.add(rowId(row)));
        XT.status(dryRun ? T`Kaydırılıyor… ${seen.size} mesaj görüldü, ${count} bulundu` : T`Kaydırılıyor… ${seen.size} mesaj görüldü, ${count} silindi`);
        const view = rows().map(rowId).sort().join();
        stall = recent.includes(view) ? stall + 1 : 0;
        recent.push(view);
        if (recent.length > 4) recent.shift();
        if (XT.job.stop) break;
        if (!moved && next) {
          if (miss(next) >= 3) drop(next);
          continue;
        }
        if (!moved || stall >= 40) {
          reachedEnd = true;
          break;
        }
        continue;
      }

      const id = next;
      const own = isMine(target);
      if (!((own === true && mine) || (own === false && others))) {
        done.add(id);
        continue;
      }
      const what = `${own ? T`sen` : T`karşı`}${dates.has(id) ? ' ' + dates.get(id) : ''}: ${preview(target)}`;
      done.add(id);

      if (dryRun) {
        count++;
        tally[own ? 'mine' : 'others']++;
        if (count <= 5) XT.log(T`Bulundu — ${what}`, 'info');
        else if (count % 50 === 0) XT.log(T`${count} mesaj sayıldı… (${what})`, 'info');
        continue;
      }

      let error = await deleteMessage(id, own);
      if (error?.halted) {
        done.delete(id);
        continue; // döngünün başı Durdur'u ya da sohbet değişikliğini yazar
      }
      if (error?.moved) {
        // Silme isteği gitmedi: ekranın durulması beklenip aynı mesaja yeniden gidilir.
        if (miss(id) < 12) {
          done.delete(id);
          await sleep(1000);
          continue;
        }
        error = T`ekran sürekli kayıyor`;
      }
      // Silme isteği gitmeyen atlamada uzun bekleme gerekmez.
      if (error?.skip) {
        skipped++;
        skipStreak++;
        XT.log(T`Atlandı (${error.reason}) — ${what}`, 'err');
        if (error.lasting) {
          skips.add(id);
          await XT.index.skip(key, skips);
        }
        await keepPlace([id, ...olderIds]);
        if (skipStreak >= 100) {
          XT.log(T`Art arda 100 mesajda "herkes" yoktu. Yeniden "Sil"e basarsan bunlar denenmeden geçilir.`, 'err');
          break;
        }
        await sleep(300 + Math.random() * 300);
        continue;
      }
      const { warning, refused, exhausted, until } = await pace.wait();
      // X isteği reddettiyse (429), ekrandan kaybolmuş olsa bile silinmemiştir.
      if (refused && !error?.fatal) {
        done.delete(id);
        XT.log(T`Silinmedi (X'in sınırı) — ${what}`, 'err');
        if (await pace.untilReset(until, true)) continue;
        XT.log(T`X yenilendikten sonra da reddediyor. Duruldu; daha sonra yeniden dene.`, 'err');
        break;
      }
      if (warning && error && !error.fatal) {
        done.delete(id);
        if (await pace.blocked(T`X uyardı: “${warning}”.`)) continue;
        XT.log(T`X üç moladan sonra da izin vermiyor. Duruldu; daha sonra yeniden dene.`, 'err');
        break;
      }
      if (error && error.fatal) {
        failed++;
        XT.log(T`DURDU: ${error.reason}. Başka mesaja dokunulmadı. "İncele" raporunu gönder. — ${what}`, 'err');
        break;
      }
      if (error) {
        failed++;
        streak++;
        retry.push(id);
        XT.log(T`Silinemedi (${error}) — ${what}`, 'err');
        if (streak >= 3) {
          if (options.every && (await pace.blocked(T`Art arda 3 hata.`))) {
            retry.forEach((x) => done.delete(x));
            head = 0;
            failed -= retry.length;
            retry.length = 0;
            streak = 0;
            continue;
          }
          XT.log(T`Art arda 3 hata. Duruldu: "İncele" raporu gönder ya da 15 dakika bekle.`, 'err');
          break;
        }
      } else {
        count++;
        streak = 0;
        retry.length = 0;
        skipStreak = 0;
        const data = XT.store.read();
        (data.chat[path] = data.chat[path] || []).push(id);
        XT.store.write(data);
        await XT.index.addGone(key, id); // arşivde "Bu mesaj silindi" diye işaretlenir
        XT.log(own ? T`Herkesten silindi — ${what}` : T`Senden silindi — ${what}`, 'ok');
        await keepPlace(olderIds);
        if (exhausted) {
          if (count < limit) await pace.untilReset(until);
        } else if (!warning) await pace.success(count < limit);
        else if (!(await pace.blocked(T`X uyardı: “${warning}”. Sonra sayfayı yenileyip son silineni kontrol et.`))) break;
      }
    }
    pace?.off();

    if (dated && !dates.size) XT.log(T`Gün başlıkları okunamadı, hiçbir şeye dokunulmadı. "İncele" raporu gönder.`, 'err');
    else if (unknown.size) XT.log(T`${unknown.size} mesajın tarihi okunamadı, onlara dokunulmadı.`, 'err');
    if (reachedEnd) XT.log(oldestFirst ? T`Sohbetin sonuna ulaşıldı.` : T`Sohbetin başına ulaşıldı.`, 'info');
    // Eskiye giderken başa varıldıysa kalan yer yoktur.
    if (reachedEnd && !oldestFirst && !dryRun && !dated) await XT.index.setBookmark(key, null);
    if (absent) XT.log(T`Arşivde olup sohbette bulunmayan: ${absent} (daha önce silinmiş olabilir); geçildi.`, 'info');
    if (passed.size) XT.log(T`Daha önce denenmiş ${passed.size} mesajda "herkes" yoktu; yeniden açılmadan geçildi.`, 'info');
    XT.log(T`Görülen toplam mesaj (iki taraf): ${seen.size}.`, 'info');
    if (dryRun) XT.log(T`Sayım bitti: ${tally.mine} senin, ${tally.others} karşı tarafın mesajı.`, 'ok');
    else XT.log(mine ? T`Bitti: ${count} herkesten silindi, ${skipped} atlandı, ${failed} silinemedi.` : T`Bitti: ${count} yalnız senden silindi, ${skipped} atlandı, ${failed} silinemedi.`, failed || skipped ? 'err' : 'ok');
    return { deleted: dryRun ? 0 : count, skipped, failed };
  }

  // Sayfayı yeniledikten sonra: silinen mesajlardan geri gelen var mı?
  async function verify() {
    const want = new Set(XT.store.read().chat[location.pathname] || []);
    if (!scroller() || !want.size) {
      XT.log(T`Bu sohbet için silme kaydı yok (ya da sohbet açık değil).`, 'info');
      return;
    }
    await jump(1);
    const seen = new Set();
    const back = new Set();
    let more = true;
    while (!XT.job.stop && more && scroller()) {
      rows().forEach((r) => {
        seen.add(rowId(r));
        if (want.has(rowId(r))) back.add(rowId(r));
      });
      more = await scrollStep(-1);
    }
    XT.log(
      T`${XT.job.stop ? T`Doğrulama yarıda kesildi` : T`Doğrulama`}: ${seen.size} mesaj tarandı, silinen ${want.size} mesajdan ${back.size} tanesi hâlâ görünüyor.`,
      back.size ? 'err' : 'ok',
    );
  }

  XT.chat = { run, rehearse, verify, rows, isMine, headers, stamp, BUBBLE };
})();
