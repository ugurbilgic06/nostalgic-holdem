/* Nostalgic Texas Hold'em — 1.36: değişen krupiyeler ve bahşiş.
 * Masaya her oturuşta sıradaki krupiye gelir; oturmaya devam edersen 15 dakikada bir vardiya değişir.
 * Krupiyeye dokununca bahşiş verilir (pokerde cüzdandan, blackjack'te masadaki fasulyeden); krupiye teşekkür eder. */
(function () {
  'use strict';
  const K = [
    {f: 'a/kr/k0.webp', ad: 'Elif'}, {f: 'a/kr/k1.webp', ad: 'Kerem'}, {f: 'a/kr/k2.webp', ad: 'Ayla'},
    {f: 'a/kr/k3.webp', ad: 'Rıfat'}, {f: 'a/kr/k4.webp', ad: 'Nora'}, {f: 'a/kr/k5.webp', ad: 'Mina'}
  ];
  const VARDIYA = 15 * 60e3, TUTAR = [2500, 12500, 50000, 250000, 1250000];
  const TESEKKUR = ['Çok teşekkür ederim, {0}! Bol şans!', 'Ne naziksin {0}, sağ ol!', 'Teşekkürler {0}! Kartlar seninle olsun.', 'Eksik olma {0}! İyi oyunlar.', 'Çok incesin {0}, teşekkür ederim!'];
  const yer = {}; // anahtar → {i, bas, el}

  const yerler = () => [
    ['poker', document.querySelector('#masa .krupiye')],
    ['bj', document.querySelector('.bjKrupiye')]
  ];
  const gorunur = el => !!(el && el.offsetParent);
  function goster(anahtar, el, i, selam) {
    const k = K[i], img = el.querySelector('img');
    if (img && img.getAttribute('src') !== k.f) { img.classList.add('krDeg'); setTimeout(() => { img.src = k.f; img.classList.remove('krDeg'); }, 250); }
    let ad = el.querySelector('.krAd');
    if (!ad) { ad = document.createElement('small'); ad.className = 'krAd'; img ? img.after(ad) : el.appendChild(ad); }
    ad.textContent = k.ad;
    if (selam) balon(el, T('Merhaba, ben {0}. İyi oyunlar!', k.ad));
  }
  function sonraki() { v.krSira = ((v.krSira || 0) + 1) % K.length; kaydet(); return v.krSira; }
  function denetle() {
    for (const [a, el] of yerler()) {
      if (!el) continue;
      bagla(el, a);
      const Y = yer[a];
      if (!gorunur(el)) { if (Y) Y.gitti = true; continue; }
      if (!Y || Y.gitti) { yer[a] = {i: sonraki(), bas: Date.now()}; goster(a, el, yer[a].i, !!Y); continue; }
      if (Date.now() - Y.bas > VARDIYA) { Y.i = sonraki(); Y.bas = Date.now(); goster(a, el, Y.i, true); }
    }
  }
  function balon(el, metin) {
    const b = document.createElement('div'); b.className = 'krBalon'; b.textContent = metin;
    el.appendChild(b); setTimeout(() => b.classList.add('git'), 2600); setTimeout(() => b.remove(), 3100);
  }
  function bagla(el, a) {
    if (el.dataset.krBag) return; el.dataset.krBag = 1;
    const h = el.querySelector('img') || el;
    h.style.cursor = 'pointer'; h.title = T('Bahşiş ver');
    h.addEventListener('click', e => { e.stopPropagation(); panel(el, a); });
  }
  function kaynak(a) {
    if (a === 'bj' && typeof BJ !== 'undefined' && BJ.yigin != null) return {mik: BJ.yigin, al: m => { BJ.yigin -= m; try { bjCiz(); } catch (e) {} kaydet(); }};
    return {mik: v.cuzdan, al: m => { v.cuzdan -= m; kaydet(); try { ustGuncelle(); } catch (e) {} }};
  }
  function panel(el, a) {
    document.querySelectorAll('.krPanel').forEach(x => x.remove());
    const Y = yer[a]; if (!Y) return;
    const k = K[Y.i], q = kaynak(a);
    const P = document.createElement('div'); P.className = 'krPanel';
    P.innerHTML = '<b>' + T('{0} için bahşiş', k.ad) + '</b><div class="krTut">' +
      TUTAR.map(m => '<button class="b sari" data-m="' + m + '"' + (q.mik < m ? ' disabled' : '') + '>' + kisa(m) + '</button>').join('') + '</div><button class="b gri krKap">' + T('Vazgeç') + '</button>';
    el.appendChild(P);
    P.addEventListener('click', e => e.stopPropagation());
    P.querySelector('.krKap').onclick = () => P.remove();
    P.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
      const m = +b.dataset.m, q2 = kaynak(a); if (q2.mik < m) return;
      q2.al(m); P.remove(); v.bahsis = (v.bahsis || 0) + m; kaydet();
      try { cal('fis', 0, .5); } catch (e) {}
      const t = TESEKKUR[Math.floor(Math.random() * TESEKKUR.length)];
      setTimeout(() => { balon(el, T(t, v.ad || '')); try { cal('alkis', 0, .25); } catch (e) {} }, 300);
      el.classList.add('krSevinc'); setTimeout(() => el.classList.remove('krSevinc'), 900);
    });
    setTimeout(() => document.addEventListener('click', function k() { P.remove(); document.removeEventListener('click', k); }), 0);
  }
  window.Krupiye = {denetle, liste: K, _yer: yer};
  setInterval(denetle, 1500);
  if (document.readyState !== 'loading') denetle(); else document.addEventListener('DOMContentLoaded', denetle);
})();
