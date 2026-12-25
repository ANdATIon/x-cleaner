// Kendi gönderilerini siler, repostlarını geri alır. Profil ve arama sayfalarında çalışır.
// X'in yeni web yapısı (Aralık 2026): her gönderi [role="article"][data-href="/<ad>/status/<kimlik>"].
(() => {
  'use strict';
  const XT = window.XT;
  const { sleep, $, $$, shown, hasLabel, waitFor, menuItems, openMenu, dismiss, remember } = XT.u;
  const T = XT.t;
  const POST = '[role="article"][data-href*="/status/"]';
  const DELETE = [...XT.L.del, 'Gönderiyi sil', 'Delete post'];

  // "@ad", "ad" ya da profil bağlantısı yazılabilir.
  const clean = (s) =>
    (s || '').trim().replace(/^.*x\.com\//i, '').replace(/^[@/]/, '').split(/[/?]/)[0].toLowerCase();

  function detectHandle() {
    // "Profili düzenle" düğmesi yalnız kendi profilinde bulunur.
    if ($('[data-testid="editProfileButton"]')) return clean(location.pathname);
    const reserved = /^\/(home|explore|notifications|messages|search|compose|settings|tos|privacy|jobs|premium|i)$/i;
    const links = new Set(
      $$('nav a[href]')
        .map((a) => a.getAttribute('href'))
        .filter((h) => /^\/\w{1,15}$/.test(h) && !reserved.test(h))
        .map(clean),
    );
    return links.size === 1 ? [...links][0] : '';
  }

  // Panele elle yazılan ad, otomatik bulunandan önceliklidir.
  const myHandle = () => clean(sessionStorage.getItem('xt-handle')) || detectHandle();
  const setHandle = (value) => sessionStorage.setItem('xt-handle', clean(value));

  // Alıntılanan (iç içe) gönderiler sayılmaz.
  const posts = () => $$(POST).filter((p) => !p.parentElement.closest(POST));
  const inside = (post, selector) => [...post.querySelectorAll(selector)].filter((e) => e.closest(POST) === post);
  const moreButton = (post) =>
    inside(post, 'button[aria-haspopup="menu"]').find((b) => !b.closest('[data-engagement-action]'));
  const repostButton = (post) => inside(post, '[data-engagement-action="retweet"] button')[0];

  // Gönderi kimliği zamanı içinde taşır. Kasım 2010 öncesinin kimlikleri küçüktür, günü bilinmez.
  function dateOf(id) {
    if (BigInt(id) < 30000000000n) return '2010-11-03';
    return new Date(Number(BigInt(id) >> 22n) + 1288834974657).toISOString().slice(0, 10);
  }

  function info(post, me) {
    const match = (post.getAttribute('data-href') || '').match(/^\/(\w+)\/status\/(\d+)/);
    const author = match ? match[1].toLowerCase() : '';
    const id = match ? match[2] : '';
    return {
      id,
      author,
      date: id ? dateOf(id) : '',
      mine: !!me && author === me,
      social: inside(post, '[id$="-social"]').length > 0, // ör. "yeniden gönderdin"
      text: (inside(post, '[id$="-text"]')[0]?.textContent || '').slice(0, 40),
    };
  }

  function removed(id, me) {
    const post = posts().find((p) => info(p, me).id === id);
    return !post || (!!post.querySelector('[id$="-tombstone"]') && !moreButton(post));
  }

  const buttons = () => $$('button, [role="button"]').filter((b) => shown(b) && !b.closest('[role="menu"]'));

  async function deletePost(post, id, me) {
    const more = moreButton(post);
    if (!more) return T`menü düğmesi yok`;
    const menu = await openMenu(more);
    if (!menu) return T`menü açılmadı`;
    const items = menuItems(menu);
    remember('menus', items);
    const del = items.find((i) => hasLabel(i, DELETE));
    if (!del) {
      await dismiss();
      return T`"Sil" seçeneği bulunamadı`;
    }
    // Onay düğmesi: "Sil"e bastıktan sonra YENİ beliren "Sil"/"Onayla" düğmesi.
    const before = new Set(buttons());
    del.click();
    const confirm = await waitFor(
      () => buttons().find((b) => !before.has(b) && hasLabel(b, [...DELETE, ...XT.L.confirm])),
      3000,
    );
    if (!confirm) {
      remember('dialogs', buttons().filter((b) => !before.has(b)));
      await dismiss();
      return removed(id, me) ? '' : T`onay düğmesi çıkmadı`;
    }
    confirm.click();
    return (await waitFor(() => removed(id, me), 7000)) ? '' : T`gönderi ekranda kaldı`;
  }

  // Yalnızca menüde "geri al" seçeneği varsa (yani repost gerçekten seninse) basar.
  async function unrepost(post, id, me) {
    const find = async () => {
      const current = posts().find((p) => info(p, me).id === id);
      const button = current && repostButton(current);
      const menu = button && (await openMenu(button));
      if (!menu) return { opened: false };
      const items = menuItems(menu);
      remember('menus', items);
      return { opened: true, undo: items.find((i) => /geri al|undo/i.test(i.textContent)) };
    };
    const first = await find();
    if (!first.opened) return T`repost menüsü açılmadı`;
    if (!first.undo) {
      await dismiss();
      return { skip: true, reason: T`bu gönderide senin repostun yok` };
    }
    first.undo.click();
    await sleep(1500);
    if (removed(id, me)) return '';
    const second = await find();
    await dismiss();
    return second.opened && !second.undo ? '' : T`repost geri alınamadı`;
  }

  async function run(options) {
    const { limit, before, reposts, dryRun } = options;
    const me = myHandle();
    if (!me) {
      XT.log(T`Kullanıcı adın otomatik bulunamadı. "Kullanıcı adın" kutusuna yaz.`, 'err');
      return;
    }
    const done = new Set();
    let seenAny = false;
    let count = 0;
    let failed = 0;
    let streak = 0;
    let idle = 0;
    const retry = []; // art arda başarısız olanlar: moladan sonra yeniden denenir
    const pace = dryRun ? null : XT.pace.create(options);

    while (!XT.job.stop && count < limit) {
      const all = posts();
      seenAny = seenAny || all.length > 0;
      let target = null;
      for (const post of all) {
        const t = info(post, me);
        if (!t.id || done.has(t.id)) continue;
        if (!(t.mine || (reposts && t.social))) continue;
        if (before && !(t.date && t.date < before)) continue;
        target = { post, t };
        break;
      }

      if (!target) {
        const ids = new Set(all.map((p) => info(p, me).id));
        const y = window.scrollY;
        window.scrollBy(0, window.innerHeight * 0.8);
        await sleep(900);
        const fresh = posts().some((p) => !ids.has(info(p, me).id));
        idle = fresh || window.scrollY > y + 5 ? 0 : idle + 1;
        if (idle >= 6) break;
        continue;
      }

      const { post, t } = target;
      done.add(t.id);
      const link = `https://x.com/${t.author}/status/${t.id}`;
      const what = `${t.mine ? '' : 'repost '}${t.date} ${t.text}`;

      if (dryRun) {
        count++;
        XT.log(T`Bulundu: ${what}`, 'info', link);
        continue;
      }

      post.scrollIntoView({ block: 'center' });
      await sleep(250);
      const error = t.mine ? await deletePost(post, t.id, me) : await unrepost(post, t.id, me);
      const { warning, refused, exhausted, until } = await pace.wait();
      // X isteği reddettiyse (429), ekrandan kaybolmuş olsa bile silinmemiştir.
      if (refused && !error?.skip) {
        done.delete(t.id);
        XT.log(T`Silinmedi (X'in sınırı): ${what}`, 'err', link);
        if (await pace.untilReset(until, true)) continue;
        XT.log(T`X yenilendikten sonra da reddediyor. Duruldu; daha sonra yeniden dene.`, 'err');
        break;
      }
      if (warning && error && !error.skip) {
        done.delete(t.id);
        if (await pace.blocked(T`X uyardı: “${warning}”.`)) continue;
        XT.log(T`X üç moladan sonra da izin vermiyor. Duruldu; daha sonra yeniden dene.`, 'err');
        break;
      }
      if (error && error.skip) {
        XT.log(T`Atlandı (${error.reason}): ${what}`, 'info', link);
      } else if (error) {
        failed++;
        streak++;
        retry.push(t.id);
        XT.log(T`Silinemedi (${error}): ${what}`, 'err', link);
        if (streak >= 3) {
          if (options.every && (await pace.blocked(T`Art arda 3 hata.`))) {
            retry.forEach((x) => done.delete(x));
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
        if (t.mine) {
          const data = XT.store.read();
          data.tweets.push({ id: t.id, link, what });
          XT.store.write(data);
        }
        XT.log(T`Silindi: ${what}`, 'ok', link);
        if (exhausted) {
          if (count < limit) await pace.untilReset(until);
        } else if (!warning) await pace.success(count < limit);
        else if (!(await pace.blocked(T`X uyardı: “${warning}”. Sonra sayfayı yenileyip son silineni kontrol et.`))) break;
      }
    }
    pace?.off();

    if (!seenAny) XT.log(T`Bu sayfada gönderi bulunamadı. Profilini ya da arama sonucunu aç.`, 'err');
    else if (dryRun) XT.log(T`Sayım bitti: ${count} gönderi.`, 'ok');
    else XT.log(T`Bitti: ${count} silindi, ${failed} silinemedi.`, failed ? 'err' : 'ok');
  }

  // Profil akışı yaklaşık son 3200 gönderiyi gösterir; daha eskisine arama ile ulaşılır.
  function openSearch(until) {
    const me = myHandle();
    if (!me || !until) {
      XT.log(T`Önce tarih seç ve "Kullanıcı adın" kutusunu doldur.`, 'err');
      return;
    }
    const q = encodeURIComponent(`from:${me} until:${until}`);
    location.assign(`/search?q=${q}&src=typed_query&f=live`);
  }

  function verify() {
    const list = XT.store.read().tweets;
    if (!list.length) {
      XT.log(T`Bu sekmede silinen gönderi kaydı yok.`, 'info');
      return;
    }
    XT.log(T`${list.length} silinen gönderi. Bağlantıları aç: gönderinin olmadığını görmelisin.`, 'info');
    list.slice(-20).forEach((t) => XT.log(t.what, 'info', t.link));
  }

  XT.tweets = { run, verify, openSearch, myHandle, setHandle, info, posts, moreButton, repostButton };
})();
