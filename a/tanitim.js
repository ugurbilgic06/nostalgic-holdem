/* Nostalgic Texas Hold'em — 1.34: ilk açılış tanıtımı (görsel, kendiliğinden ilerleyen) ve kurallarda "Oyunlar" kılavuzu. */
(function () {
  'use strict';
  const kh = () => !(window.Kumarhane && !Kumarhane.acik);
  // [resim, başlık, metin, kumarhane mi]
  const SLAYT = [
    ['a/logo.webp', 'Hoş geldin!', 'Nostalgic Hold\'em\'de fasulyeyle oynarsın. Fasulye yalnızca oyun içi eğlence parasıdır; paraya çevrilmez. Her gün bedava fasulye kazanırsın.'],
    ['a/mod_texas.webp', 'Texas Hold\'em', 'Lobide bir masaya dokun, götüreceğin fasulyeyi seç ve otur. Sıra sana gelince Pas, Gör, Artır ya da Çekil. En iyi 5\'li eli yapan potu alır.'],
    ['a/mod_omaha.webp', 'Omaha', 'Herkese 4 kart gelir. Elini tam 2 kendi kartınla, tam 3 ortadaki kartla kurarsın.'],
    ['a/mod_sitgo.webp', 'Sit & Go', 'Herkes aynı fişle başlar, masa dolunca turnuva başlar. Son kalan kazanır; ilk üç ödül alır.'],
    ['a/mod_shootout.webp', 'Shootout', 'Üç aşamalı turnuva: her masada son kalan bir üst aşamaya geçer, finalde ilk üç ödül alır.'],
    ['a/mod_arkadas_y.webp', 'Arkadaş masası', 'Arkadaşlarınla aynı masada oyna. Herkes masaya özel fişle başlar; cüzdanın etkilenmez.'],
    ['a/mod_blackjack.webp', 'Blackjack 21', '21\'i geçmeden krupiyeden yükseğe çık. Bahsini kaydırıcıyla istediğin kadar koy; Oto bahis açıksa son bahsin her elde kendiliğinden konur.'],
    ['a/mod_slot_y.webp', 'Slot salonu', 'Bahsini seç, ÇEVİR\'e bas. Oto ×10 art arda çevirir. Her makinenin kuralı Bilgi düğmesinde.', 1],
    ['a/mod_rulet_y.webp', 'Rulet', 'Fişini seç, masaya dokun. Basılı tutup parmağını gezdirirsen geçtiğin her bahse fiş koyar. Her tur 20 saniye; süre dolunca çark kendiliğinden döner.', 1],
    ['a/ik3/hediyelik.webp', 'Ödüller', 'Günlük hediye, 3 saatte bir bonus, günlük çark, görevler ve haftalık lig. Arkadaşını getirirsen ikiniz de fasulye kazanırsınız.']
  ];
  const SURE = 6500;
  let i = 0, z = 0, kok = null;
  function kur() {
    if (kok) return;
    kok = document.createElement('div');
    kok.className = 'modal tnModal'; kok.id = 'tanitim'; kok.hidden = true;
    kok.innerHTML = '<div class="kutu tnKutu"><div class="tnSahne"><img class="tnResim" alt=""><span class="tnParmak">👆</span></div>' +
      '<div class="tnNokta"></div><h2 class="tnBas"></h2><p class="tnMet"></p>' +
      '<div class="tnDug"><button class="b gri" id="tnGec">Geç</button><button class="b gri" id="tnGeri">‹</button><button class="b yesil" id="tnIleri">İleri</button></div></div>';
    document.body.appendChild(kok);
    $('tnGec').onclick = kapat;
    $('tnGeri').onclick = () => git(i - 1);
    $('tnIleri').onclick = () => { if (i >= liste().length - 1) kapat(); else git(i + 1); };
    let x0 = null;
    kok.querySelector('.tnSahne').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, {passive: true});
    kok.querySelector('.tnSahne').addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 40) git(i + (d < 0 ? 1 : -1)); }, {passive: true});
  }
  const liste = () => SLAYT.filter(s => !s[3] || kh());
  function git(n) {
    const L = liste(); i = Math.max(0, Math.min(L.length - 1, n));
    const [r, b, m] = L[i], S = kok.querySelector('.tnSahne');
    S.classList.remove('oynat'); void S.offsetWidth; S.classList.add('oynat');
    kok.querySelector('.tnResim').src = r;
    kok.querySelector('.tnBas').textContent = T(b); kok.querySelector('.tnMet').textContent = T(m);
    kok.querySelector('.tnNokta').innerHTML = L.map((_, j) => '<i class="' + (j < i ? 'bitti' : j === i ? 'simdi' : '') + '"><b style="animation-duration:' + SURE + 'ms"></b></i>').join('');
    $('tnIleri').textContent = i === L.length - 1 ? T('Başla') : T('İleri');
    $('tnGeri').disabled = i === 0;
    clearTimeout(z); z = setTimeout(() => { if (!kok.hidden && i < L.length - 1) git(i + 1); }, SURE);
  }
  function ac() { if (/[?&]tanitim=0/.test(location.search)) return; kur(); kok.hidden = false; git(0); }
  function kapat() { clearTimeout(z); if (kok) kok.hidden = true; if (!v.tanitim) { v.tanitim = 1; kaydet(); } }

  // ---------- kurallarda "Oyunlar" sekmesi ----------
  function oyunlarSekme() {
    const K = $('kuralModal'); if (!K || K.querySelector('[data-kural="4"]')) return;
    const d = document.createElement('div'); d.dataset.kural = '4'; d.hidden = true;
    const kart = (r, b, m, kum) => '<div class="tnRehber"' + (kum ? ' data-kh' : '') + '><img src="' + r + '" alt=""><div><b>' + b + '</b><p>' + m + '</p></div></div>';
    d.innerHTML = '<button class="b sari tam" id="tnIzle">▶ Tanıtımı izle</button>' +
      SLAYT.slice(1).map(s => kart(s[0], s[1], s[2], s[3])).join('') +
      '<div class="tnRehber"><img src="a/ik3/magaza.webp" alt=""><div><b>Otomatik bahis</b><p>Blackjack\'te Oto bahis açıksa son bahsin her elde kendiliğinden konur. Rulette Tekrarla son turun bahislerini, ×2 masadaki bahisleri ikiye katlar.</p></div></div>' +
      '<div class="tnRehber"><img src="a/ik3/basarim.webp" alt=""><div><b>VIP abonelik ve davet</b><p>VIP abonelikte her ay fasulye alır, reklamsız oynarsın. Lobideki Arkadaşını getir kartından davet kodunu paylaş.</p></div></div>';
    const ilk = K.querySelector('[data-kural="0"]'); ilk.parentNode.insertBefore(d, ilk);
    $('tnIzle').onclick = () => { K.hidden = true; ac(); };
  }
  function sekmeYama() {
    if (typeof kuralSekmeCiz !== 'function') return;
    const eski = kuralSekmeCiz;
    window.kuralSekmeCiz = function (k) {
      oyunlarSekme();
      eski(k === 4 ? 0 : k);
      const ad = ['Oyunlar', 'Poker', 'Blackjack', 'Slot · Rulet', 'Görev · Lig'], no = [4, 0, 1, 2, 3].filter(x => kh() || x !== 2);
      const goster = j => document.querySelectorAll('[data-kural]').forEach(x => { x.hidden = +x.dataset.kural !== j; });
      if (!no.includes(k)) k = 4;
      secimCiz($('kuralSekme'), no.map(x => ad[x === 4 ? 0 : x + 1]), no.indexOf(k), j => { goster(no[j]); $('kuralModal').querySelector('.kutu').scrollTop = 0; });
      goster(k);
      document.querySelectorAll('#kuralModal [data-kh]').forEach(x => { x.hidden = !kh(); });
    };
    const b = $('kuralBtn');
    if (b) { const ef = b.onclick; b.onclick = e => { ef && ef.call(b, e); window.kuralSekmeCiz(4); }; }
  }
  function basla() {
    sekmeYama();
    const P = $('profilTamam'); if (P) P.addEventListener('click', () => setTimeout(() => { if (!v.tanitim && v.ad) ac(); }, 400));
    setTimeout(() => { if (!v.tanitim && v.ad && v.yasal && v.yasal.s === 2 && $('profilModal').hidden && $('yasalModal').hidden) ac(); }, 1800);
  }
  window.Tanitim = {ac, kapat};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla); else basla();
})();
