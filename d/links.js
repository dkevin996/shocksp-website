// 下载页（shocksp.com/d）不看界面的部分：读二维码里的分享参数、认手机和 App 内浏览器、拼商店链接和打开 App 的链接。
// 分享图二维码的格式见 src/data/share.ts 的 shareUrl：/d?r=分享码&c=卡片类型&m=编号。
// 这个文件在网页里直接用（挂在 window.ShockDownload 上），测试在 src/data/__tests__/download-links.test.ts。
(function (root) {
  /** 分享卡类型 → App 里对应的页面（Expo Router 的路径） */
  let PAGES = { result: 'match', preview: 'match', news: 'news', team: 'team', player: 'player', table: 'league' };

  /** 读网址里的 r、c、m；不合格式的一律丢掉（防止拼进链接里乱跳） */
  function parseShare(search) {
    let out = { r: '', c: '', m: '' };
    let q = String(search || '').replace(/^\?/, '');
    q.split('&').forEach(function (pair) {
      let i = pair.indexOf('=');
      if (i < 0) return;
      let k = pair.slice(0, i);
      let v;
      try {
        v = decodeURIComponent(pair.slice(i + 1).replace(/\+/g, ' '));
      } catch {
        return;
      }
      if (k === 'r' && /^[0-9a-z]{1,16}$/.test(v)) out.r = v;
      if (k === 'c' && Object.prototype.hasOwnProperty.call(PAGES, v)) out.c = v;
      if (k === 'm' && /^[A-Za-z0-9_-]{1,64}$/.test(v)) out.m = v;
    });
    return out;
  }

  /** 已经装了 App 的人：直接打开分享的那场比赛、那条资讯、那支球队等；没有编号就打开首页 */
  function appLink(scheme, share) {
    let page = PAGES[share.c];
    return page && share.m ? scheme + '://' + page + '/' + encodeURIComponent(share.m) : scheme + '://';
  }

  /**
   * 两个商店的下载链接，带上分享码，以后能算出哪张图、谁的分享带来了下载：
   * 苹果用 App Store Connect 的推广链接（ct 最多 40 个字符，pt 是开发者账号的编号，上架后才有）；
   * 谷歌用 Google Play 的 referrer（utm 参数）。商店链接还没有时返回空字符串
   */
  function storeLinks(cfg, share) {
    let tag = ['share', share.c || 'card', share.r || 'none'].join('_').slice(0, 40);
    let ios = '';
    if (cfg.ios) {
      ios = cfg.ios + (cfg.ios.indexOf('?') < 0 ? '?' : '&') + 'ct=' + encodeURIComponent(tag) + (cfg.iosPt ? '&pt=' + encodeURIComponent(cfg.iosPt) : '') + '&mt=8';
    }
    let android = '';
    if (cfg.android) {
      let ref = 'utm_source=share&utm_medium=' + (share.c || 'card') + '&utm_campaign=' + (share.r || 'none');
      android = cfg.android + (cfg.android.indexOf('?') < 0 ? '?' : '&') + 'referrer=' + encodeURIComponent(ref);
    }
    return { ios: ios, android: android };
  }

  /** 什么手机、在不在微信或小红书里（这两个 App 里点商店链接常常没反应，要提示用浏览器打开） */
  function detect(ua) {
    let s = String(ua || '');
    let os = /iPhone|iPad|iPod/i.test(s) ? 'ios' : /Android/i.test(s) ? 'android' : 'other';
    let inApp = /MicroMessenger/i.test(s) ? 'wechat' : /xhsdiscover|XiaoHongShu/i.test(s) ? 'xhs' : null;
    return { os: os, inApp: inApp };
  }

  /** 繁体用户：手机语言是 zh-TW、zh-HK、zh-MO 或 zh-Hant */
  function traditional(lang) {
    return /^zh-(TW|HK|MO)|^zh-Hant/i.test(String(lang || ''));
  }

  let api = { PAGES: PAGES, parseShare: parseShare, appLink: appLink, storeLinks: storeLinks, detect: detect, traditional: traditional };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ShockDownload = api;
})(typeof window !== 'undefined' ? window : this);
