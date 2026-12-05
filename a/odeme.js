/* Nostalgic Texas Hold'em — 1.40: Google Play ödemeleri (fasulye paketleri, VIP abonelik).
 * SATIŞ KAPALI: SATIS_ACIK=true yapılana kadar yalnız kurucu görür ve dener (Play'de test kullanıcısı olarak).
 * Kurallar (YASAL.md "Fasulye satışı eklenirken"): sabit miktarlı paketler, loot box yok, kayıp/fasulye bitince açılan teklif yok,
 * fiyat + satıcı + iade yolu görünür, harcama geçmişi ve oyuncunun koyduğu aylık sınır, Türkiye'de mağaza kapalı.
 * Fasulye önce oyuna yazılır, sonra Google'a "tamamlandı" denir; aynı satın alma (token) iki kez sayılmaz. */
(function () {
  'use strict';
  const SATIS_ACIK = false;
  const KAPALI_ULKE = ['TR'];
  const SATICI = 'Pixelsius Studios';
  // WSOP fiyat basamakları, her pakette biraz daha fazla fasulye (Play Console'daki ürün kimlikleriyle aynı)
  const PAKET = [
    {id: 'fasulye_01', n: 2e6, usd: 1.99, eur: 1.99}, {id: 'fasulye_02', n: 3.5e6, usd: 2.99, eur: 2.99}, {id: 'fasulye_03', n: 6.5e6, usd: 4.99, eur: 4.99},
    {id: 'fasulye_04', n: 11e6, usd: 5.99, eur: 5.99}, {id: 'fasulye_05', n: 30e6, usd: 9.99, eur: 9.99}, {id: 'fasulye_06', n: 150e6, usd: 19.99, eur: 19.99},
    {id: 'fasulye_07', n: 500e6, usd: 39.99, eur: 39.99}, {id: 'fasulye_08', n: 1.1e9, usd: 69.99, eur: 69.99}, {id: 'fasulye_09', n: 2.4e9, usd: 119.99, eur: 119.99}];
  // Fiyatlar yalnız dolar ve euro: euro bölgesinde €, diğer ülkelerde $ (Play Console'da ülke fiyatları buna göre girilir).
  const EURO = ['AT', 'BE', 'CY', 'DE', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PT', 'SI', 'SK'];
  const paraBirimi = () => EURO.includes((ulke || '').toUpperCase()) ? 'EUR' : 'USD';
  const tabanFiyat = p => paraBirimi() === 'EUR' ? '€' + p.eur.toFixed(2).replace('.', ',') : '$' + p.usd.toFixed(2);
  const SINIRLAR = [0, 10, 25, 50, 100, 250];
  let urun = {}, ulke = '';
  const KK = () => window.__odemeTest || K; // test: tarayıcıda Google Play taklidi
  const var_ = () => { const k = KK(); return !!(k && typeof k.odemeVar === 'function' && k.odemeVar() === '1'); };
  const kurucu = () => !!(window.Uyelik && Uyelik.kurucu());
  const ulkeKapali = () => KAPALI_ULKE.includes((ulke || '').toUpperCase());
  // satış görünür mü: Play bağlı + (satış açık ya da kurucu) + ülke kapalı değil (ülke bilinmiyorsa yalnız kurucu)
  const acik = () => var_() && (SATIS_ACIK || kurucu()) && !ulkeKapali() && (!!ulke || kurucu());
  const usd = id => { const p = PAKET.find(x => x.id === id); if (p) return p.usd; const P = window.Uyelik && Object.values(Uyelik.PLAN).find(x => x.urun === id); return P ? P.usd : 0; };
  const fiyat = id => urun[id] && urun[id].fiyat; // Play'in gösterdiği (tahsil edilecek) fiyat
  const kayitlar = () => v.odemeler || (v.odemeler = []);
  function buAy() { const d = new Date(), b = new Date(d.getFullYear(), d.getMonth(), 1).getTime(); return kayitlar().filter(x => x.z >= b).reduce((a, x) => a + (x.usd || 0), 0); }

  function urunOku() { try { JSON.parse(KK().odemeUrunler() || '[]').forEach(u => { urun[u.id] = u; }); } catch (e) {} try { ulke = KK().odemeUlke() || ulke; } catch (e) {} }

  function al(id) {
    if (!acik()) { tost(T('Satış şu an kapalı.')); return; }
    const s = v.harcamaSinir || 0;
    if (s && buAy() + usd(id) > s) { tost(T('Bu ay için koyduğun {0} harcama sınırına ulaştın.', '$' + s)); return; }
    if (!fiyat(id)) { tost(T('Ürün mağazadan alınamadı, biraz sonra yeniden dene.')); try { KK().odemeYenile(); } catch (e) {} return; }
    const devam = () => { try { KK().odemeAl(id); } catch (e) { tost(T('Ödeme tamamlanamadı.')); } };
    if (!v.odemeUyari) { onay('<div style="font-size:48px">📱</div>', T('Satın almadan önce'), T('Satın aldığın fasulye bu telefonda saklanır. Telefonu değiştirir ya da oyunu silersen fasulye yeni cihaza taşınmaz.') + ' ' + T('Ödeme ve iade Google Play üzerinden yapılır.'), T('Anladım, devam et'), () => { v.odemeUyari = 1; kaydet(); devam(); }); return; }
    devam();
  }

  // ---- Google Play'den gelen olaylar ----
  window.__odeme = e => {
    if (!e || !e.olay) return;
    if (e.olay === 'urunler') { (e.liste || []).forEach(u => { urun[u.id] = u; }); yenidenCiz(); return; }
    if (e.olay === 'ulke') { ulke = e.ulke || ''; yenidenCiz(); return; }
    if (e.olay === 'bekliyor') { tost(T('Ödemen onay bekliyor; onaylanınca fasulye gelir.')); return; }
    if (e.olay === 'iptal') return;
    if (e.olay === 'hata') { tost(T('Ödeme tamamlanamadı.')); return; }
    if (e.olay === 'satin') { satinIsle(e); return; }
    if (e.olay === 'aboneler') { aboneEsle(e.liste || []); return; }
  };

  function satinIsle(e) {
    const tuket = e.tip === 'paket' ? '1' : '0';
    if (kayitlar().some(x => x.t === e.token)) { try { KK().odemeTamamla(e.token, tuket); } catch (x) {} return; } // zaten işlendi
    if (e.tip === 'paket') {
      const p = PAKET.find(x => x.id === e.id); if (!p) return;
      const n = p.n * Math.max(1, e.adet || 1);
      v.cuzdan += n;
      kayitlar().push({t: e.token, id: e.id, n, usd: p.usd * Math.max(1, e.adet || 1), f: fiyat(e.id) || '', s: e.siparis || '', z: Date.now()});
      kaydet(); ustGuncelle();
      try { KK().odemeTamamla(e.token, '1'); } catch (x) {}
      try { SES.kazan(); parti('+' + kisa(n) + ' ' + T('fasulye!')); } catch (x) {}
      yenidenCiz();
    } else {
      const plan = Object.keys(Uyelik.PLAN).find(k => Uyelik.PLAN[k].urun === e.id); if (!plan) return;
      Uyelik.aboneBaslat(plan, false, e.zaman, e.token);
      kayitlar().push({t: e.token, id: e.id, n: 0, usd: Uyelik.PLAN[plan].usd, f: fiyat(e.id) || '', s: e.siparis || '', z: Date.now(), abone: 1});
      kaydet();
      try { KK().odemeTamamla(e.token, '0'); } catch (x) {}
      tost(T('VIP aboneliğin başladı.'));
      try { Uyelik.vipCiz(); } catch (x) {}
    }
  }
  // etkin abonelikler: yenilenen dönemi uzat; yeni cihazda aboneliği geri getir (geçmiş ayların fasulyesi tekrar verilmez)
  function aboneEsle(liste) {
    const A = v.abone;
    for (const s of liste) {
      const plan = Object.keys(Uyelik.PLAN).find(k => Uyelik.PLAN[k].urun === s.id); if (!plan) continue;
      if (A && A.token === s.token && Date.now() < A.bit) continue;
      if (A && A.token === s.token && s.otomatik) { Uyelik.aboneBaslat(plan, false, A.bit, s.token); continue; }
      if (!Uyelik.aboneAktif()) Uyelik.aboneBaslat(plan, false, s.zaman, s.token, true);
    }
  }

  // ---- mağaza bölümü ----
  function yenidenCiz() { if ($('magazaModal') && !$('magazaModal').hidden) ciz(); }
  function ciz() {
    const M = $('magazaModal'); if (!M) return;
    let S = $('odemeBolum');
    if (!acik()) { if (S) S.remove(); return; }
    if (!S) { S = document.createElement('div'); S.id = 'odemeBolum'; S.className = 'odemeBolum'; const L = $('mgListe'); L.parentNode.insertBefore(S, L); }
    const enIyi = PAKET.reduce((a, p) => p.n / p.usd > a.n / a.usd ? p : a, PAKET[0]);
    S.innerHTML = '<div class="kozBaslik">' + T('Fasulye paketleri') + (SATIS_ACIK ? '' : ' <small>· ' + T('test') + '</small>') + '</div><div class="odPaketler">' +
      PAKET.map(p => '<button class="odPaket' + (p === enIyi ? ' iyi' : '') + '" data-id="' + p.id + '"><b>' + kisa(p.n) + '</b><small>' + T('fasulye') + '</small><em>' + esc(fiyat(p.id) || tabanFiyat(p)) + '</em>' + (p === enIyi ? '<i>' + T('En avantajlı') + '</i>' : '') + '</button>').join('') +
      '</div><p class="ipucu odUyari">⚠️ ' + T('Satın aldığın fasulye bu telefonda saklanır. Telefonu değiştirir ya da oyunu silersen fasulye yeni cihaza taşınmaz.') + '</p><p class="ipucu odBilgi">' + T('Satıcı: {0}. Ödeme ve iade Google Play üzerinden yapılır. Fasulye yalnız oyunda kullanılır; paraya ya da ödüle çevrilmez.', SATICI) + '</p>' +
      '<div class="odDug"><button class="b gri" id="odGecmis">' + T('Harcama geçmişi') + '</button><button class="b gri" id="odSinir">' + T('Aylık sınır') + ': ' + (v.harcamaSinir ? '$' + v.harcamaSinir : T('yok')) + '</button></div>';
    S.querySelectorAll('.odPaket').forEach(b => { b.onclick = () => al(b.dataset.id); });
    $('odGecmis').onclick = gecmis; $('odSinir').onclick = sinir;
  }
  function gecmis() {
    const L = kayitlar().slice().reverse(), yer = window.DIL ? DIL.yerel : 'tr-TR';
    khModalAc(T('Harcama geçmişi'), (L.length ? L.map(x => '<div class="odSatir"><span>' + new Date(x.z).toLocaleDateString(yer) + '</span><b>' + (x.abone ? esc(x.id === 'vip_12ay' ? T('12 aylık VIP') : T('6 aylık VIP')) : '+' + kisa(x.n)) + '</b><em>' + esc(x.f || ('$' + (x.usd || 0).toFixed(2))) + '</em></div>').join('') : '<p class="ipucu">' + T('Henüz satın alma yok.') + '</p>') +
      '<p class="ipucu">' + T('Bu ay: {0}', '$' + buAy().toFixed(2)) + '</p>');
  }
  function sinir() {
    khModalAc(T('Aylık harcama sınırı'), '<p class="ipucu">' + T('Bir ayda en fazla ne kadar harcayabileceğini kendin belirle. Sınıra ulaşınca ay sonuna kadar satın alma yapılamaz.') + '</p><div class="odDug">' +
      SINIRLAR.map(s => '<button class="b ' + ((v.harcamaSinir || 0) === s ? 'sari' : 'gri') + '" data-s="' + s + '">' + (s ? '$' + s : T('Sınır yok')) + '</button>').join('') + '</div>');
    document.querySelectorAll('#odGenel [data-s]').forEach(b => { b.onclick = () => {
      const s = +b.dataset.s, o = v.harcamaSinir || 0;
      // sınırı yükseltmek ya da kaldırmak hemen değil, 24 saat sonra geçerli olur (anlık kararla artırmayı önler)
      if (o && (!s || s > o)) { v.sinirBekleyen = {s, z: Date.now() + 864e5}; tost(T('Yeni sınır 24 saat sonra geçerli olacak.')); }
      else { v.harcamaSinir = s; v.sinirBekleyen = null; tost(T('Sınır kaydedildi.')); }
      kaydet(); $('odGenel').hidden = true; ciz();
    }; });
  }
  function khModalAc(baslik, ic) {
    let m = $('odGenel'); if (!m) { m = document.createElement('div'); m.className = 'modal'; m.id = 'odGenel'; document.body.appendChild(m); m.addEventListener('click', e => { if (e.target === m || e.target.hasAttribute('data-kapat')) m.hidden = true; }); }
    m.innerHTML = '<div class="kutu"><h2 style="text-align:center">' + baslik + '</h2>' + ic + '<button class="b gri tam" data-kapat>' + T('Kapat') + '</button></div>';
    m.hidden = false;
  }
  function sinirGuncelle() { const b = v.sinirBekleyen; if (b && Date.now() >= b.z) { v.harcamaSinir = b.s; v.sinirBekleyen = null; kaydet(); } }

  // satış açıldığında "satın alınmaz" yazan yerler değişir
  function metinler() {
    if (!acik() || !SATIS_ACIK) return;
    const p = document.querySelector('#magazaModal > .kutu > p.ipucu'); if (p) p.textContent = T('Fasulye bedava kazanılır; istersen Google Play üzerinden paket de alabilirsin.');
  }

  function kur() {
    sinirGuncelle();
    if (!var_()) return;
    urunOku();
    const eski = window.magazaAc;
    if (typeof eski === 'function') window.magazaAc = function () { eski.apply(this, arguments); ciz(); metinler(); };
    try { KK().odemeYenile(); } catch (e) {}
  }
  window.Odeme = {PAKET, paraYaz: x => paraBirimi() === 'EUR' ? '€' + x.toFixed(2).replace('.', ',') : '$' + x.toFixed(2), acik, al, fiyat, ciz, gecmis, sinir, var: var_, _olay: e => window.__odeme(e)};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
