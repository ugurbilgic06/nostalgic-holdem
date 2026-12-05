/* Nostalgic Texas Hold'em — profil ve kayıt kodu (1.28; 1.30: fasulye taşınmaz).
 * İlerleme cihazda tutulur (localStorage + uygulama içi kopya). Kayıt kodu seviye, başarım, eşya ve profili başka telefona
 * ya da web sürümüne taşır: sıkıştırılmış JSON + basit sağlama (yanlış/eksik kopyalamayı ve elle oynamayı yakalar).
 * 1.30: fasulye (cüzdan ve masadaki fasulye) kodla TAŞINMAZ. Yüklenen cihazdaki fasulye aynen kalır. Böylece bakiyeyi
 * kodla başkasına vermek mümkün olmaz (hesap/bakiye devri yasağı, bkz. YASAL.md). */
(function () {
  'use strict';
  // oturum bilgisi (açık masa) ve çevrim içi hesap anahtarları taşınmaz
  const HARIC = {hesap: 1, oturum: 1};
  // fasulye taşımayan alanlar: cüzdan, blackjack masasındaki ve shootout'taki fasulye. Yüklenen cihazdakiler kalır.
  const FASULYE = {cuzdan: 1, bjMasa: 1, sut: 1, eko: 1, kurucu: 1, abone: 1, refKod: 1, refIlk: 1, davet: 1, davetliler: 1}; // 1.34: üyelik alanları da kodla taşınmaz
  const TUZ = 'vardan·nth·kayit·1';
  const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); };
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const b64c = t => { t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  async function akis(u8, tur, sik) {
    const s = new Blob([u8]).stream().pipeThrough(sik ? new CompressionStream(tur) : new DecompressionStream(tur));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  function paket() {
    const o = {};
    for (const k in v) if (!HARIC[k] && !FASULYE[k] && v[k] !== undefined) o[k] = v[k];
    if (o.foto && o.foto.length > 60000) { delete o.foto; if (o.av === 'foto') o.av = 'p01'; }
    return o;
  }
  async function kodUret() {
    const j = JSON.stringify(paket());
    let u = new TextEncoder().encode(j), z = '';
    if (window.CompressionStream) { try { u = await akis(u, 'deflate-raw', true); z = 'z'; } catch (e) { u = new TextEncoder().encode(j); } }
    const g = b64(u);
    return 'NTH1' + z + '.' + g + '.' + fnv(TUZ + g);
  }
  async function kodCoz(kod) {
    const m = String(kod || '').replace(/\s+/g, '').match(/^NTH1(z?)\.([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/);
    if (!m || fnv(TUZ + m[2]) !== m[3]) throw new Error('gecersiz');
    let u = b64c(m[2]);
    if (m[1]) u = await akis(u, 'deflate-raw', false);
    const o = JSON.parse(new TextDecoder().decode(u));
    if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('gecersiz');
    // eski (1.28–1.29) kodlarda cüzdan vardı; artık okunmaz
    const t = {};
    for (const k in o) if (!HARIC[k] && !FASULYE[k] && /^[a-zA-Z][a-zA-Z0-9]{0,24}$/.test(k)) t[k] = o[k];
    return t;
  }
  const svBul = xp => { try { return typeof sv === 'function' ? sv(xp || 0) : 1; } catch (e) { return 1; } };
  const ozet = o => T('Seviye {0}', svBul(o.xp));

  let mod = '';
  function goster(m) {
    mod = m;
    const K_ = $('kodKutu'), I = $('kodIslem');
    K_.hidden = I.hidden = !m;
    $('kodKopya').hidden = $('kodPaylas').hidden = m !== 'al';
    $('kodPaylas').hidden = m !== 'al' || !(window.Kopru && typeof Kopru.paylas === 'function') && !navigator.share;
    $('kodUygula').hidden = m !== 'yukle';
    K_.readOnly = m === 'al';
    K_.placeholder = m === 'yukle' ? 'Kodu buraya yapıştır' : '';
  }
  async function kopyala(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
    try { const K_ = $('kodKutu'); K_.focus(); K_.select(); K_.setSelectionRange(0, t.length); return document.execCommand('copy'); } catch (e) { return false; }
  }
  function kur() {
    if (!$('kodAl')) return;
    $('kodAl').onclick = async () => {
      if (mod === 'al') { goster(''); return; }
      goster('al'); $('kodKutu').value = '…';
      try { $('kodKutu').value = await kodUret(); } catch (e) { $('kodKutu').value = ''; tost('Kod oluşturulamadı.'); }
    };
    $('kodYukle').onclick = () => { if (mod === 'yukle') { goster(''); return; } goster('yukle'); $('kodKutu').value = ''; $('kodKutu').focus(); };
    $('kodKopya').onclick = async () => tost(await kopyala($('kodKutu').value) ? 'Kod kopyalandı. Güvenli bir yere yapıştırıp sakla.' : 'Kopyalanamadı; kutudaki yazıyı basılı tutup kopyala.');
    $('kodPaylas').onclick = () => {
      const t = 'Nostalgic Texas Hold\'em kayıt kodum:\n' + $('kodKutu').value;
      if (window.Kopru && typeof Kopru.paylas === 'function') Kopru.paylas(t);
      else if (navigator.share) navigator.share({text: t}).catch(() => {});
    };
    $('kodUygula').onclick = async () => {
      let o;
      try { o = await kodCoz($('kodKutu').value); } catch (e) { tost('Kod geçersiz ya da eksik kopyalanmış.'); return; }
      onay('<img src="a/ik3/ayarlar.webp" alt="" style="width:64px">', 'Kayıt yüklensin mi?',
        T('Koddaki: {0}. Bu cihazda: {1}.', ozet(o), ozet(v)) + '\n' + T('Yüklersen seviye, başarım ve eşyalar bu cihazdakinin yerine geçer. Fasulye kodla taşınmaz; bu cihazdaki {0} fasulye aynen kalır.', tamSayi(v.cuzdan || 0)), T('Yükle'), () => {
          for (const k in v) if (!HARIC[k] && !FASULYE[k]) delete v[k];
          Object.assign(v, o); v.oturum = null; kaydet();
          try { if (window.Kopru && typeof Kopru.kayitYaz === 'function') Kopru.kayitYaz(JSON.stringify(v)); } catch (e) {}
          tost('Kayıt yüklendi. Kaldığın yerden devam!');
          setTimeout(() => location.reload(), 900);
        });
    };
  }
  kur();
  window.Profil = {kodUret, kodCoz};
})();
