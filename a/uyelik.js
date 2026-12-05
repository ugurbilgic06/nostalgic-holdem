/* Nostalgic Texas Hold'em — 1.34: kurucu modu, arkadaşını getir, VIP abonelik.
 * Kurucu modu: uygulamada yalnızca kodun SHA-256 özeti durur; kod kurucuya ayrıca verilir.
 * Arkadaşını getir: yeni oyuncu davet kodunu girince 250.000; davet eden, arkadaşıyla aynı arkadaş masasına
 *   oturduğunda 500.000 fasulye alır (en çok 10 arkadaş). Fasulye paraya çevrilmez.
 * VIP abonelik: 6 ya da 12 aylık; her ay fasulye ve reklamsız oyun. Ödeme Play Store yayınında açılır. */
(function () {
  'use strict';
  const KURUCU_OZET = 'ef6b6d3b825e0cbd82fde7fe802a4ceb786d367d18ce1a6e28b06f4e1107fc77';
  const DAVET_YENI = 250000, DAVET_ODUL = 500000, DAVET_EN = 10, DAVET_GUN = 14;
  const AY = 30 * 864e5;
  const PLAN = {
    // 1.40: Pokerist 6 aylık VIP 19,99$ → biz 18,99$; ayda 40M (aynı fiyatlı 19,99$ paketin 150M'sine karşı 6 ayda 240M).
    // 12 aylık daha avantajlı: 32,99$, ayda 45M (toplam 540M; 39,99$ paket 500M). İkisinde de reklamsız ve günlük hediye ×2.
    p6: {ay: 6, aylik: 40000000, ad: '6 aylık VIP', urun: 'vip_6ay', usd: 18.99},
    p12: {ay: 12, aylik: 45000000, ad: '12 aylık VIP', urun: 'vip_12ay', usd: 32.99}
  };
  const HARF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  // 1.40: fasulye satış paketleri — en çok kazanan sosyal pokerin (WSOP) fiyat basamakları, her pakette biraz daha fazla fasulye.
  // SATIŞ KAPALI: Play Billing ve yasal kontrol bitmeden yalnızca kurucu önizler.
  const PAKET = [
    {f: 1.99, n: 2e6}, {f: 2.99, n: 3.5e6, ref: 'WSOP 3,15M'}, {f: 4.99, n: 6.5e6}, {f: 5.99, n: 11e6, ref: 'WSOP 10,08M'},
    {f: 9.99, n: 30e6}, {f: 19.99, n: 150e6}, {f: 39.99, n: 500e6, ref: 'WSOP 462M'}, {f: 69.99, n: 1.1e9, ref: 'WSOP 1,02B'}, {f: 119.99, n: 2.4e9, ref: 'WSOP 2,25B'}];
  function paketOnizle() {
    modal('paketModal', '<h2 style="text-align:center">🫘 ' + T('Fasulye paketleri') + '</h2><p class="ipucu" style="text-align:center">' + T('Önizleme · satış kapalı') + '</p>' +
      PAKET.map(p => '<div class="pkSatir"><b>' + kisa(p.n) + '</b><span>' + (p.ref ? '<small>' + p.ref + '</small>' : '') + '</span><em>$' + p.f.toFixed(2) + '</em></div>').join('') +
      '<button class="b gri tam" data-kapat>' + T('Kapat') + '</button>');
    $('paketModal').hidden = false;
  }

  // ---------- ortak ----------
  function modal(id, ic) {
    let m = document.getElementById(id);
    if (!m) { m = document.createElement('div'); m.className = 'modal'; m.id = id; m.hidden = true; document.body.appendChild(m);
      m.addEventListener('click', e => { if (e.target === m || e.target.hasAttribute('data-kapat')) m.hidden = true; }); }
    m.innerHTML = '<div class="kutu uyKutu">' + ic + '</div>';
    m.hidden = false;
    return m;
  }
  const ver = (m, neden) => { v.cuzdan += m; kaydet(); try { ustGuncelle(); } catch (e) {} try { SES.kazan(); } catch (e) {} try { parti('+' + tamSayi(m) + ' ' + T('fasulye!')); } catch (e) {} };

  // ---------- kurucu ----------
  async function ozet(s) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('nth-kurucu|' + s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  const kurucu = () => !!v.kurucu;
  function kurucuUygula() {
    v.kurucu = 1;
    v.xp = Math.max(v.xp || 0, svXp(60));
    try { const k = kozHazirla(); KOZ_MASA.forEach(x => { k.sahip['masa_' + x[0]] = 1; }); KOZ_ARKA.forEach(x => { k.sahip['arka_' + x[0]] = 1; }); } catch (e) {}
    if (v.cuzdan < 500e6) v.cuzdan = 500e6;
    kaydet(); try { ustGuncelle(); } catch (e) {}
  }
  function kurucuSor() {
    modal('kurucuModal', '<h2 style="text-align:center">👑 Kurucu girişi</h2><p class="ipucu" style="text-align:center">Kurucu kodunu yaz.</p>' +
      '<input type="text" id="kurucuKod" autocomplete="off" autocapitalize="characters" spellcheck="false" data-cevirme placeholder="VRD-…" style="text-align:center;letter-spacing:2px">' +
      '<p class="ipucu" id="kurucuHata" style="text-align:center;color:#ff8a7a"></p><button class="b sari tam" id="kurucuOnay">Aç</button><button class="b gri tam" data-kapat>Vazgeç</button>');
    $('kurucuOnay').onclick = async () => {
      const k = $('kurucuKod').value.trim().toUpperCase().replace(/\s+/g, '');
      let o = ''; try { o = await ozet(k); } catch (e) {}
      if (o !== KURUCU_OZET) { $('kurucuHata').textContent = T('Kod yanlış.'); return; }
      kurucuUygula(); $('kurucuModal').hidden = true; tost(T('Kurucu modu açık: her şey açıldı.'));
      try { ayarAc(); } catch (e) {}
    };
  }
  // Ayarlar başlığına 7 kez dokununca kurucu girişi
  function kurucuTetik() {
    const h = document.querySelector('#ayarModal h2'); if (!h) return;
    let n = 0, t = 0;
    h.addEventListener('click', () => { const s = Date.now(); n = s - t < 800 ? n + 1 : 1; t = s; if (n >= 7) { n = 0; kurucu() ? tost(T('Kurucu modu zaten açık')) : kurucuSor(); } });
  }
  // Ayarlar'a kurucu bölümü
  function ayarEkle(E, satir) {
    if (!kurucu()) return;
    const h = document.createElement('div'); h.className = 'testBaslik'; h.innerHTML = '👑 Kurucu <small>yalnızca senin cihazında</small>'; E.appendChild(h);
    satir(T('Fasulyeyi 500 milyona tamamla'), T('Test için'), '<i class="ayarOk">›</i>', () => { v.cuzdan = Math.max(v.cuzdan, 500e6); kaydet(); ustGuncelle(); tost(T('Cüzdan 500 milyon')); });
    satir(T('Fasulye paketleri'), T('Önizleme · satış kapalı'), '<i class="ayarOk">›</i>', paketOnizle);
    satir(T('Günlük ödülleri sıfırla'), T('Hediye, bonus ve çark yeniden alınabilir'), '<i class="ayarOk">›</i>', () => { v.hediye = 0; v.bonus = 0; v.cark = ''; kaydet(); ustGuncelle(); tost(T('Sıfırlandı')); });
    satir(T('VIP aboneliği dene'), aboneAktif() ? T('Açık') : T('12 aylık planı test olarak başlatır'), '<i class="ayarOk">›</i>', () => { aboneBaslat('p12', true); ayarAc(); });
    satir(T('Kurucu modunu kapat'), T('Seviye ve eşyalar kalır'), '<i class="ayarOk">›</i>', () => { v.kurucu = 0; kaydet(); ayarAc(); });
  }

  // ---------- arkadaşını getir ----------
  function kodum() {
    if (!v.refKod) { const a = new Uint32Array(6); try { crypto.getRandomValues(a); } catch (e) { a.forEach((_, i) => { a[i] = Math.random() * 4e9; }); } v.refKod = [...a].map(x => HARF[x % HARF.length]).join(''); v.refIlk = v.refIlk || Date.now(); kaydet(); }
    return v.refKod;
  }
  const davetGirilebilir = () => !v.davet && Date.now() - (v.refIlk || Date.now()) < DAVET_GUN * 864e5;
  const refAlan = () => kodum() + (v.davet ? '>' + v.davet : '');
  function davetCiz() {
    const k = kodum(), n = (v.davetliler || []).length;
    const link = 'https://ugurbilgic06.github.io/nostalgic-holdem/';
    modal('davetModal', '<h2 style="text-align:center">🤝 Arkadaşını getir</h2>' +
      '<p class="ipucu" style="text-align:center">Arkadaşın oyunu kurup davet kodunu girince <b>250.000</b> fasulye alır. Onunla aynı arkadaş masasına oturduğunuzda sen de <b>500.000</b> fasulye alırsın (en çok 10 arkadaş).</p>' +
      '<div class="dvKod"><small>DAVET KODUN</small><b data-cevirme>' + k + '</b></div>' +
      '<div class="kayitDug"><button class="b sari" id="dvPaylas">Paylaş</button><button class="b gri" id="dvKopya">Kopyala</button></div>' +
      '<p class="ipucu" style="text-align:center">' + T('Getirdiğin arkadaş: {0}/{1}', n, DAVET_EN) + '</p>' +
      (davetGirilebilir() ? '<div class="dvGir"><input type="text" id="dvKodGir" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" data-cevirme placeholder="Arkadaşının kodu"><button class="b yesil" id="dvGirBtn">Gir</button></div><p class="ipucu" id="dvHata" style="text-align:center"></p>'
        : v.davet ? '<p class="ipucu" style="text-align:center">' + T('Seni davet eden: {0}', v.davet) + '</p>' : '') +
      '<button class="b gri tam" data-kapat>Kapat</button>');
    const metin = T('Nostalgic Hold\'em\'de masada buluşalım! Davet kodum: {0}', k);
    $('dvPaylas').onclick = () => { if (navigator.share) navigator.share({title: 'Nostalgic Hold\'em', text: metin, url: link}).catch(() => {}); else { try { navigator.clipboard.writeText(metin + ' ' + link); tost(T('Kopyalandı')); } catch (e) {} } };
    $('dvKopya').onclick = () => { try { navigator.clipboard.writeText(k); tost(T('Kopyalandı')); } catch (e) {} };
    const g = $('dvGirBtn');
    if (g) g.onclick = () => {
      const x = $('dvKodGir').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (x.length !== 6) { $('dvHata').textContent = T('Kod 6 karakter olmalı.'); return; }
      if (x === k) { $('dvHata').textContent = T('Kendi kodunu giremezsin.'); return; }
      if (!davetGirilebilir()) return;
      v.davet = x; ver(DAVET_YENI); davetCiz();
    };
  }
  // arkadaş masasındaki oyuncular: beni davet edenle değil, benim davet ettiğimle oturunca ödül
  function masaKontrol(koltuklar) {
    if (!Array.isArray(koltuklar) || !v.refKod) return;
    v.davetliler = v.davetliler || [];
    for (const p of koltuklar) {
      if (!p || typeof p.rf !== 'string') continue;
      const [onun, davetci] = p.rf.split('>');
      if (davetci !== v.refKod || !onun || onun === v.refKod || v.davetliler.includes(onun) || v.davetliler.length >= DAVET_EN) continue;
      v.davetliler.push(onun); ver(DAVET_ODUL);
      tost(T('{0} senin davetinle geldi: +{1} fasulye', p.ad || '', tamSayi(DAVET_ODUL)));
    }
  }

  // ---------- VIP abonelik ----------
  const aboneAktif = () => !!(v.abone && v.abone.bit > Date.now());
  // bas: dönemin başı (Play satın alma zamanı ya da yenilenen dönem); geri: yeni cihazda geri yükleme (geçmiş aylar tekrar verilmez)
  function aboneBaslat(plan, test, bas, token, geri) {
    const P = PLAN[plan]; if (!P) return;
    const t = bas && bas <= Date.now() ? bas : Date.now();
    v.abone = {plan, bas: t, bit: t + P.ay * AY, alinan: 0, test: !!test, token: token || ''};
    if (geri) v.abone.alinan = Math.min(P.ay, Math.floor((Date.now() - t) / AY));
    kaydet(); aboneTopla(true);
  }
  // her 30 günde bir aylık fasulye; açılışta ve VIP ekranında toplanır
  function aboneTopla(sessiz) {
    const A = v.abone; if (!A) return 0;
    const P = PLAN[A.plan]; if (!P) return 0;
    const simdi = Math.min(Date.now(), A.bit - 1), hak = Math.min(P.ay, Math.floor((simdi - A.bas) / AY) + 1), bekleyen = Math.max(0, hak - (A.alinan || 0));
    if (!bekleyen) return 0;
    A.alinan = hak; const m = bekleyen * P.aylik; ver(m);
    if (!sessiz) tost(T('VIP aylık fasulye: +{0}', tamSayi(m)));
    return m;
  }
  function vipCiz() {
    aboneTopla();
    const A = v.abone, ak = aboneAktif();
    const satir = (id, P) => '<div class="vipPlan' + (id === 'p12' ? ' oneri' : '') + '"><b>' + P.ad + '</b><span>' + T('Her ay {0} fasulye', tamSayi(P.aylik)) + '</span><span>' + T('Toplam {0} fasulye', tamSayi(P.aylik * P.ay)) + '</span><span>' + T('Reklamsız oyun · günlük hediye ×2 · VIP rozeti') + '</span><span class="vipFiyat">' + ((window.Odeme && (Odeme.fiyat(P.urun) || Odeme.paraYaz(P.usd))) || ('$' + P.usd.toFixed(2))) + ' / ' + T('{0} ay', P.ay) + '</span>' +
      '<button class="b ' + (id === 'p12' ? 'sari' : 'gri') + ' tam" data-plan="' + id + '">' + (ak && A.plan === id ? T('Aktif') : T('Abone ol')) + '</button></div>';
    modal('vipModal', '<h2 style="text-align:center">👑 VIP abonelik</h2>' +
      (ak ? '<p class="ipucu vipDurum" style="text-align:center">' + T('{0} aktif · bitiş {1}', PLAN[A.plan].ad, new Date(A.bit).toLocaleDateString(window.DIL ? DIL.yerel : 'tr-TR')) + (A.test ? ' · test' : '') + '</p>' : '') +
      '<div class="vipPlanlar">' + satir('p6', PLAN.p6) + satir('p12', PLAN.p12) + '</div>' +
      '<p class="ipucu odUyari">⚠️ ' + T('Aboneliğin Google Play hesabına bağlıdır; yeni telefonda geri gelir. Önceden aldığın fasulye ise bu telefonda kalır, taşınmaz.') + '</p>' +
      '<p class="ipucu" style="text-align:center">Fasulye oyun içi eğlence parasıdır; paraya, ödüle ya da başka bir şeye çevrilmez. Abonelik Google Play üzerinden yönetilir ve iptal edilebilir.</p>' +
      '<button class="b gri tam" data-kapat>Kapat</button>');
    document.querySelectorAll('#vipModal [data-plan]').forEach(b => {
      b.disabled = ak && A.plan === b.dataset.plan;
      b.onclick = () => {
        const P = PLAN[b.dataset.plan];
        if (window.Odeme && Odeme.acik()) { Odeme.al(P.urun); return; }
        if (kurucu()) { aboneBaslat(b.dataset.plan, true); vipCiz(); return; }
        tost(T('Abonelik, uygulama Play Store\'da yayınlanınca açılacak.'));
      };
    });
  }

  // ---------- lobi ----------
  function lobiKur() {
    const L = document.querySelector('.lOduller'); if (!L || $('davetKutu')) return;
    const d = document.createElement('div'); d.className = 'lUyeSatir';
    d.innerHTML = '<button class="lUye" id="davetKutu"><span>🤝</span><b>Arkadaşını getir</b><small>' + T('+{0} fasulye', tamSayi(DAVET_ODUL)) + '</small></button>' +
      '<button class="lUye vip" id="vipKutu"><span>👑</span><b>VIP abonelik</b><small>Her ay fasulye</small></button>';
    L.appendChild(d);
    $('davetKutu').onclick = davetCiz; $('vipKutu').onclick = vipCiz;
  }
  function kur() {
    kodum(); lobiKur(); kurucuTetik();
    setTimeout(() => aboneTopla(), 2500);
  }
  window.Uyelik = {PLAN, kur, kurucu, ayarEkle, masaKontrol, refAlan, aboneAktif, aboneTopla, aboneBaslat, davetCiz, vipCiz, _ozet: ozet};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
