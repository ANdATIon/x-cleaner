// "İncele": HİÇBİR ŞEY SİLMEZ. Menüleri açıp adlarını okur, hiçbir seçeneğe basmadan kapatır.
// Rapora mesaj metni, gönderi metni, kullanıcı adı ve kimlik numarası konmaz.
(() => {
  'use strict';
  const XT = window.XT;
  const { $, $$, norm, hover, waitFor, menuItems, openMenu, dismiss } = XT.u;

  const noHandles = (s) => (s || '').replace(/@\w+/g, '@…');
  const redactId = (id) =>
    id
      .replace(/^(UserAvatar-Container-|message-overflow-button-|dm-conversation-item-|dm-message-request-item-).*/, '$1*')
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '*')
      .replace(/\d+/g, 'N');
  function redactPath(path) {
    if (!path) return null;
    if (!path.startsWith('/')) return '<dış>';
    const known = /^\/(home|explore|notifications|messages|search|compose|settings|i)(\/|$|\?)/.test(path);
    return (known ? path.split('?')[0] : path.replace(/^\/[^/?]+/, '/<ad>')).replace(/\d+/g, 'N');
  }

  async function peek(trigger) {
    const menu = await openMenu(trigger);
    const labels = menu ? menuItems(menu).map((i) => noHandles(norm(i.textContent)).slice(0, 40)) : null;
    await dismiss();
    return labels;
  }

  async function tweet() {
    const all = XT.tweets.posts();
    if (!all.length) return { count: 0 };
    const me = XT.tweets.myHandle();
    const post = all.find((p) => XT.tweets.info(p, me).mine) || all[0];
    const t = XT.tweets.info(post, me);
    post.scrollIntoView({ block: 'center' });
    const more = XT.tweets.moreButton(post);
    const repost = XT.tweets.repostButton(post);
    return {
      count: all.length,
      ownFound: t.mine,
      idFound: !!t.id,
      moreFound: !!more,
      menu: more ? await peek(more) : null,
      repostMenu: repost ? await peek(repost) : null,
    };
  }

  async function message(row) {
    if (!row) return null;
    const id = row.getAttribute('data-dm-message-row');
    row.scrollIntoView({ block: 'center' });
    hover(row.querySelector('[data-dm-message-focus-target$=":content"]') || row);
    const button = await waitFor(() => $(`[data-testid="message-overflow-button-${CSS.escape(id)}"]`), 1500);
    return {
      rowClass: row.className,
      justify: getComputedStyle(row).justifyContent,
      buttonFound: !!button,
      menu: button ? await peek(button) : null,
    };
  }

  async function chat() {
    const rows = XT.chat.rows();
    const newest = [...rows].reverse();
    // Tarih sorunlarını ayıklamak için: okunan günler, tarihe benzeyen diğer yazılar, kimlik biçimi.
    const id = rows[0]?.getAttribute('data-dm-message-row') || '';
    const uuid = id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-([0-9a-f])/i);
    const scroller = $('[data-testid="dm-message-scroller"]');
    // Yalnızca TAMAMI tarih/saat sözcüklerinden oluşan yazılar: mesaj metni rapora girmez.
    const word =
      '(ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık|oca|şub|mar|nis|may|haz|tem|ağu|eyl|eki|kas|ara|january|february|march|april|june|july|august|september|october|november|december|jan|feb|apr|jun|jul|aug|sep|oct|nov|dec|pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar|pzt|sal|çar|per|cum|cmt|paz|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|wed|thu|fri|sat|sun|bugün|dün|today|yesterday|saat|at|am|pm)';
    const onlyDate = new RegExp(`^(${word}|[\\d\\s.,:/·•-])+$`);
    const dateLike = scroller
      ? [...scroller.querySelectorAll('div, span, time')]
          .filter((e) => !e.children.length && !e.closest(XT.chat.BUBBLE))
          .map((e) => ({ text: e.textContent.trim(), inRow: !!e.closest('[data-dm-message-row]') }))
          .filter((t) => t.text && t.text.length <= 40 && onlyDate.test(t.text.toLocaleLowerCase('tr')))
          .slice(0, 10)
      : [];
    return {
      rows: rows.length,
      days: XT.chat.headers().map((h) => h.date).slice(0, 8),
      dateLike,
      idShape: uuid ? `uuid v${uuid[1]}` : /^\d+$/.test(id) ? `sayı(${id.length})` : id.replace(/[0-9a-z]/gi, 'x'),
      unknownSide: rows.filter((r) => XT.chat.isMine(r) === null).length,
      mine: await message(newest.find((r) => XT.chat.isMine(r) === true)),
      other: await message(newest.find((r) => XT.chat.isMine(r) === false)),
    };
  }

  async function report() {
    const testids = {};
    $$('[data-testid]').forEach((e) => {
      const id = redactId(e.getAttribute('data-testid'));
      testids[id] = (testids[id] || 0) + 1;
    });
    const nav = $$('[data-testid^="AppTabBar"], [data-testid^="SideNav"], nav a[href]')
      .slice(0, 25)
      .map((e) => {
        const id = e.getAttribute('data-testid') || '';
        return {
          id: redactId(id),
          aria: /^(AppTabBar|SideNav)/.test(id) ? noHandles(e.getAttribute('aria-label')) : undefined,
          href: redactPath(e.getAttribute('href')),
        };
      });
    const dataAttributes = [...new Set($$('*').flatMap((e) => e.getAttributeNames().filter((n) => n.startsWith('data-'))))].sort();
    const base = {
      version: XT.VERSION,
      path: redactPath(location.pathname),
      lang: document.documentElement.lang,
      handleFound: !!XT.tweets.myHandle(),
      nav,
      testids,
      dataAttributes,
    };
    return JSON.stringify({ ...base, tweet: await tweet(), chat: await chat(), seen: XT.seen });
  }

  XT.probe = { report };
})();
