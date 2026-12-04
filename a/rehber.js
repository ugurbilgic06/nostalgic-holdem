/* Nostalgic Texas Hold'em — ilk masa rehberi (adım adım ipucu balonları).
 * Oyunu durdurmaz: karartma yalnızca görseldir, oyuncu her an hamle yapabilir.
 * Sıra oyuncuya gelirse rehber kendiliğinden hamle düğmelerine atlar. */
(function () {
  'use strict';
  const MASA = [
    {s: '.koltuk.ben', b: 'Senin koltuğun', m: 'İki kapalı kartın ve masaya getirdiğin fasulye burada. Kartlarını yalnızca sen görürsün.'},
    {s: '.orta', b: 'Ortadaki kartlar ve pot', m: 'Ortaya sırayla 3, 1 ve 1 kart açılır (flop, turn, river). Kendi 2 kartınla bu kartlardan en iyi 5\'li eli kurarsın. Bahisler ortadaki potta toplanır, eli kazanan potu alır.'},
    {s: '#hamleler', h: 1, b: 'Hamle düğmeleri', m: 'Sıra sana gelince burada <b>Çekil</b>, <b>Pas</b> ya da <b>Gör</b> ve <b>Artır</b> çıkar. Kaydırıcıyla ne kadar artıracağını seçersin; en sağ <b>Hepsi!</b> demek. Karar süren 15 saniye; süre iki kez dolarsa "uzakta" sayılırsın.'},
    {s: '.koltuk:not(.ben)', b: 'Diğer oyuncular', m: 'Bir oyuncuya dokunarak profilini görebilir, ona hediye ısmarlayabilirsin. El sonunda açılan kartların altında kimin hangi eli yaptığı yazar.'},
    {s: '#sohbetKutu', b: 'Sohbet', m: 'Masadakilere buradan yazabilirsin.'},
    {s: '#kalkBtn', b: 'Masadan kalk', m: 'Kalkınca masadaki fasulyen cüzdanına döner.'},
    {s: null, b: 'Hazırsın!', m: 'El sıralaması, Blackjack kuralları, günlük görevler ve haftalık lig lobideki <b>Kurallar</b> düğmesinde. Bu rehberi de oradan yeniden açabilirsin. İyi oyunlar!'}];
  const BJR = [
    {s: '#bjAlt', b: 'Bahsini koy', m: 'Bahis süresinde fişlere dokunarak bahsini koy, sonra <b>DAĞIT</b>\'a bas. <b>Oto bahis</b> açıksa son bahsin her elde kendiliğinden konur.'},
    {s: '.bjKrupiye', b: 'Krupiye', m: 'Krupiyenin bir kartı kapalıdır. Krupiye 16 ve altında kart çeker, 17 ve üstünde durur.'},
    {s: '#bjEller', b: 'Senin elin', m: 'Amaç 21\'i geçmeden krupiyeden yükseğe çıkmak. Sıra sende iken <b>Kart çek</b>, <b>Dur</b>, <b>İkiye katla</b> ya da <b>Böl</b> seçersin. Karar süren 15 saniye; dolarsa <b>Dur</b> sayılır.'},
    {s: null, b: 'Ödemeler', m: 'Kazanırsan bahsinin 1 katı, ilk iki kartta 21 (Blackjack) yaparsan 1,5 katı kazanırsın. Berabere biterse bahsin geri döner. Ayrıntılar lobideki <b>Kurallar</b>\'da.'}];
  const OZEL = {
    slot: [
      {s: '#slotIzgara', b: 'Makaralar', m: 'Her makinenin kuralı farklı: çizgiler, yollar, kümeler ya da her yerde ödeme. Kuralları ve ödemeleri <b>Bilgi</b> düğmesinde bulursun.'},
      {s: '.slotBahis', b: 'Bahsin', m: '− ve + ile toplam bahsini seç. Daha yüksek bahisler seviye atladıkça açılır.'},
      {s: '#slotCevir', b: 'Çevir', m: '<b>ÇEVİR</b> bir kez çevirir, <b>Oto ×10</b> art arda 10 kez. Bedava çevirme ve bonuslar kendiliğinden oynanır.'}],
    rulet: [
      {s: '#rlCipler', b: 'Fişini seç', m: 'Önce koymak istediğin fişe dokun.'},
      {s: '#rlKece', b: 'Bahsini koy', m: 'Bir sayıya (35\'e 1) ya da iki sayının arasındaki çizgiye, dört sayının köşesine, sıranın dış kenarına dokunarak iç bahis koyabilirsin. Düzine, sütun, kırmızı/siyah, tek/çift ve 1–18/19–36 dış bahislerdir. Aynı yere tekrar dokunursan fiş eklenir.'},
      {s: '#rlPistBtn', b: 'Yarış pisti', m: '<b>Pist</b> sayıları çarktaki sırasıyla açar: bir sayıya dokunursan o sayı ve komşularına, Voisins, Tiers, Orphelins ya da Zéro bölgesine dokunursan o bölgeye bahis konur.'},
      {s: '#rlOyuncular', b: 'Masadakiler', m: 'Masada bilgisayar oyuncuları da oynar; renkli küçük fişler onlarındır. Bahisleri seninkini etkilemez.'},
      {s: '#rlCevir', b: 'Bahis süresi', m: 'Her turda 20 saniye bahis süresi var. Süre dolunca bahisler kapanır, çark kendiliğinden döner ve top bir cebe düşer. <b>Geri al</b> son fişi kaldırır, <b>Tekrarla</b> son bahislerini yeniden koyar. Kurallar ve ödemeler <b>?</b> düğmesinde.'}]};
  let adimlar = null, i = 0, anahtar = '', kok = null, zaman = 0, siraGosterildi = false;
  function kur() {
    if (kok) return;
    kok = document.createElement('div');
    kok.id = 'rehber';
    kok.innerHTML = '<div class="rDelik"></div><div class="rBalon" role="dialog" aria-live="polite"><small class="rSay"></small><b class="rBas"></b><p class="rMet"></p>' +
      '<div class="rDug"><button class="b gri rAtla">Rehberi geç</button><button class="b yesil rIleri">İleri</button></div></div>';
    document.body.appendChild(kok);
    kok.querySelector('.rAtla').onclick = () => bitir(true);
    kok.querySelector('.rIleri').onclick = () => { i++; if (i >= adimlar.length) bitir(false); else ciz(); };
    addEventListener('resize', konumla);
  }
  function hedef(a) {
    if (!a.s) return null;
    const e = document.querySelector(a.s);
    if (!e || e.offsetParent === null) return null;
    const r = e.getBoundingClientRect();
    return r.width > 6 && r.height > 6 ? r : null;
  }
  function konumla() {
    if (!adimlar || !kok) return;
    const a = adimlar[i], r = hedef(a), D = kok.querySelector('.rDelik'), B = kok.querySelector('.rBalon');
    const W = innerWidth, H = innerHeight, p = 6;
    kok.classList.toggle('bos', !r);
    if (r) {
      const x = Math.max(2, r.left - p), y = Math.max(2, r.top - p), w = Math.min(W - 4, r.width + 2 * p), h = Math.min(H - 4, r.height + 2 * p);
      Object.assign(D.style, {left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px'});
      const bw = B.offsetWidth, bh = B.offsetHeight;
      let by = y + h + 10 + bh <= H - 6 ? y + h + 10 : y - bh - 10 >= 6 ? y - bh - 10 : Math.max(6, (H - bh) / 2);
      let bx = Math.min(W - bw - 8, Math.max(8, x + w / 2 - bw / 2));
      if (by < y + h && by + bh > y) { // dikeyde sığmıyorsa yana koy
        bx = x + w + 10 + bw <= W - 6 ? x + w + 10 : x - bw - 10 >= 6 ? x - bw - 10 : bx;
      }
      Object.assign(B.style, {left: bx + 'px', top: by + 'px'});
    } else {
      Object.assign(B.style, {left: Math.max(8, (W - B.offsetWidth) / 2) + 'px', top: Math.max(8, (H - B.offsetHeight) / 2) + 'px'});
    }
  }
  function ciz() {
    const a = adimlar[i];
    kok.querySelector('.rSay').textContent = (i + 1) + ' / ' + adimlar.length;
    kok.querySelector('.rBas').textContent = a.sira ? 'Sıra sende!' : a.b;
    kok.querySelector('.rMet').innerHTML = a.m;
    kok.querySelector('.rIleri').textContent = i === adimlar.length - 1 ? 'Bitti' : 'İleri';
    kok.querySelector('.rAtla').hidden = i === adimlar.length - 1;
    kok.hidden = false;
    requestAnimationFrame(konumla);
  }
  function baslat(liste, k) {
    kur();
    adimlar = liste.map(x => Object.assign({}, x)); i = 0; anahtar = k; siraGosterildi = false;
    ciz();
    clearInterval(zaman);
    zaman = setInterval(() => { if (!adimlar) return clearInterval(zaman); const a = adimlar[i]; if (a.s && !hedef(a) && a.s !== '#hamleler') { i++; if (i >= adimlar.length) return bitir(false); ciz(); } else konumla(); }, 400);
  }
  function bitir(atlandi) {
    if (!adimlar) return;
    v.rehber = Object.assign({}, v.rehber, {[anahtar]: atlandi ? 2 : 1});
    kaydet();
    adimlar = null; clearInterval(zaman);
    if (kok) kok.hidden = true;
  }
  function acik() { return !!adimlar; }
  // masa ekranı her yenilendiğinde çağrılır
  function masa(d, me) {
    if (!me || !d || document.body.classList.contains('masada') === false) { if (anahtar === 'masa' && adimlar) bitir(true); return; }
    if (!adimlar && !(v.rehber && v.rehber.masa)) { baslat(MASA, 'masa'); return; }
    if (adimlar && anahtar === 'masa' && !siraGosterildi && d.sira === d.ben && document.querySelector('#hamleler .sira3')) {
      const j = adimlar.findIndex(x => x.h);
      if (j >= 0 && j !== i) { adimlar[j].sira = true; i = j; siraGosterildi = true; ciz(); }
      else if (j === i) { adimlar[j].sira = true; siraGosterildi = true; ciz(); }
    }
  }
  function bj() { if (!adimlar && !(v.rehber && v.rehber.bj)) setTimeout(() => baslat(BJR, 'bj'), 500); }
  function cik() { if (adimlar) bitir(true); }
  function ozel(k) { if (!adimlar && OZEL[k] && !(v.rehber && v.rehber[k])) setTimeout(() => baslat(OZEL[k], k), 400); }
  function sifirla() { v.rehber = {}; kaydet(); }
  window.Rehber = {masa, bj, ozel, cik, acik, sifirla};
})();
