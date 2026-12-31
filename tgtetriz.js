// Telegram ichida ochilganda: to'liq ekran, surilib ketmaslik, titrash, "orqaga" tugmasi, ekranga ikonka.
(function () {
  if (!/tgWebApp/.test(location.hash) && !window.TelegramWebviewProxy) return;
  var s = document.createElement('script');
  s.src = 'https://telegram.org/js/telegram-web-app.js';
  s.onload = function () { var t = window.Telegram && Telegram.WebApp; if (t && t.initData !== undefined) begin(t); };
  document.head.appendChild(s);

  function begin(t) {
    var can = function (v) { return t.isVersionAtLeast(v); }, $ = function (i) { return document.getElementById(i); }, phone = /^(ios|android)/.test(t.platform);
    var quiet = function (f) { try { f(); } catch (e) {} }, open = function (i) { return $(i) && !$(i).hidden; };
    quiet(function () { t.ready(); t.expand(); });
    if (can('6.1')) quiet(function () { t.setHeaderColor('#1787ee'); t.setBackgroundColor('#b5e3ff'); });
    if (can('7.7')) quiet(function () { t.disableVerticalSwipes(); });
    if (can('8.0') && phone) { quiet(function () { t.requestFullscreen(); }); quiet(function () { t.lockOrientation(); }); }
    if (can('6.1')) quiet(function () { Object.defineProperty(navigator, 'vibrate', { configurable: true, value: function () { t.HapticFeedback.impactOccurred('medium'); return true; } }); });

    function edges() { // Telegram tugmalari o'yin tugmalarini to'smasin
      var a = t.safeAreaInset || {}, b = t.contentSafeAreaInset || {}, r = document.documentElement.style;
      r.setProperty('--t', (a.top || 0) + (b.top || 0) + 'px'); r.setProperty('--b', (a.bottom || 0) + (b.bottom || 0) + 'px');
      dispatchEvent(new Event('resize')); // o'yin maydoni qayta o'lchansin
    }
    ['safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged', 'viewportChanged'].forEach(function (e) { t.onEvent(e, edges); });

    var wait = setInterval(function () {
      if (!window.tetrizBack) return;
      clearInterval(wait); edges();
      if (can('6.1')) {
        t.BackButton.onClick(function () { window.tetrizBack(); });
        setInterval(function () { var home = open('home') && !open('ask') && !open('how') && !open('edit'); if (home === t.BackButton.isVisible) home ? t.BackButton.hide() : t.BackButton.show(); }, 400);
      }
      if (can('8.0') && phone) {
        var b = document.createElement('button'); b.className = 'w'; b.id = 'bIcon'; b.textContent = 'Ekranga ikonka qo‘shish'; b.style.cssText = 'font-size:22px;max-width:460px';
        b.onclick = function () { t.addToHomeScreen(); };
        t.onEvent('homeScreenAdded', function () { b.hidden = true; });
        t.checkHomeScreenStatus(function (st) { if (st !== 'unsupported' && st !== 'added') $('players').appendChild(b); });
      }
    }, 100);
  }
})();
