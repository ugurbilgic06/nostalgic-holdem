/* Nostalgic Texas Hold'em · dil katmanı (1.24)
 * Kaynak dil Türkçe. Her dil dosyası (a/dil/xx.js) Türkçe metni anahtar alan bir sözlük yükler.
 * {0} {1}… içeren anahtarlar kalıptır: sayılı/isimli metinler de çevrilir ("{0} fasulye eklendi").
 * Ekrana gelen her yazı (sayfa, sonradan eklenen öğeler, uyarı pencereleri) otomatik çevrilir;
 * oyun kodunda Türkçe metinler olduğu gibi kalır. Çevrilmemesi gereken alanlara data-cevirme koyulur. */
(function () {
  'use strict';
  const DILLER = {
    tr: 'Türkçe', en: 'English', de: 'Deutsch', es: 'Español', fr: 'Français',
    pt: 'Português', it: 'Italiano', ru: 'Русский', ar: 'العربية'
  };
  const YEREL = { tr: 'tr-TR', en: 'en-US', de: 'de-DE', es: 'es-ES', fr: 'fr-FR', pt: 'pt-BR', it: 'it-IT', ru: 'ru-RU', ar: 'ar-AE' };
  const ANAHTAR = 'vardan.dil';

  function secilen() {
    try {
      const u = new URLSearchParams(location.search).get('dil');
      if (u && DILLER[u]) { try { localStorage.setItem(ANAHTAR, u); } catch (e) {} return u; }
    } catch (e) {}
    if (window.__DIL_ZORLA && DILLER[window.__DIL_ZORLA]) return window.__DIL_ZORLA;
    try { const k = localStorage.getItem(ANAHTAR); if (k && DILLER[k]) return k; } catch (e) {}
    return otomatik();
  }
  function otomatik() {
    const ls = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']);
    for (const l of ls) { const k = String(l).slice(0, 2).toLowerCase(); if (DILLER[k]) return k; }
    return 'en';
  }

  const kod = secilen();
  const sozluk = new Map();      // tam eşleşme
  let kaliplar = [];             // [{re, hedef, n}]
  const onbellek = new Map();
  const HARF = /[A-Za-zÇĞİÖŞÜçğıöşüâ]/;
  const eksik = window.__DIL_TOPLA ? new Set() : null;

  function kacir(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function yukle(obj) {
    for (const k in obj) {
      const h = obj[k];
      if (h == null || h === '') continue;
      if (/\{\d\}/.test(k)) {
        const sira = [];
        const re = new RegExp('^' + kacir(k).replace(/\\\{(\d)\\\}/g, (m, d) => { sira.push(+d); return '(.+?)'; }) + '$');
        kaliplar.push({ re, hedef: h, sira, uzun: k.replace(/\{\d\}/g, '').length });
      } else sozluk.set(k, h);
    }
    kaliplar.sort((a, b) => b.uzun - a.uzun);
    onbellek.clear();
  }

  function parca(s) { // kalıp içindeki değerler (ad, lig, makine…) de çevrilir
    const t = s.trim();
    if (!t || !HARF.test(t)) return s;
    const r = cevirCekirdek(t);
    return r != null ? s.replace(t, () => r) : s;
  }
  const AYRAC = /(\s+♦\s+|\s·\s)/;

  function kalipDene(t, en, ust) {
    for (const k of kaliplar) {
      if (k.uzun < en || k.uzun >= ust) continue;
      const m = k.re.exec(t);
      if (m) {
        const deg = {};
        k.sira.forEach((no, i) => { deg[no] = parca(m[i + 1]); });
        return k.hedef.replace(/\{(\d)\}/g, (x, d) => (deg[d] != null ? deg[d] : x));
      }
    }
    return null;
  }

  function cevirCekirdek(t) {
    if (sozluk.has(t)) return sozluk.get(t);
    if (onbellek.has(t)) return onbellek.get(t);
    // önce uzun kalıplar, sonra "Salon · Klasik 9'lu · 100/200" gibi bileşik yazılar parça parça, en son kısa kalıplar
    let r = kalipDene(t, 6, Infinity);
    if (r == null && AYRAC.test(t)) {
      let degisti = false;
      const p = t.split(AYRAC).map((x, i) => { if (i % 2) return x; const c = parca(x); if (c !== x) degisti = true; return c; });
      if (degisti) r = p.join('');
    }
    if (r == null) r = kalipDene(t, 0, 6);
    if (onbellek.size > 4000) onbellek.clear();
    onbellek.set(t, r);
    return r;
  }

  /** Bir metni çevirir; bulamazsa olduğu gibi döner. Baştaki/sondaki boşluk korunur. */
  function cevir(s) {
    if (s == null) return s;
    s = String(s);
    if (kod === 'tr' && !eksik) return s;
    const t = s.trim();
    if (!t || !HARF.test(t)) return s;
    const r = kod === 'tr' ? null : cevirCekirdek(t);
    if (r == null) { if (eksik) eksik.add(t); return s; }
    return s.replace(t, () => r);
  }

  /** Kodda kullanmak için: T('{0} fasulye', 500) */
  function T(s, ...a) {
    let r = cevir(s);
    if (a.length) r = r.replace(/\{(\d)\}/g, (x, d) => (a[d] != null ? a[d] : x));
    return r;
  }

  const ATTR = ['placeholder', 'title', 'aria-label'];
  const yazilan = new WeakMap();
  function atla(el) {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const n = e.nodeName;
      if (n === 'SCRIPT' || n === 'STYLE' || n === 'TEXTAREA' || e.hasAttribute('data-cevirme')) return true;
    }
    return false;
  }
  function metinDugum(n) {
    const v = n.nodeValue;
    if (!v || yazilan.get(n) === v) return;
    if (atla(n.parentElement)) return;
    const c = cevir(v);
    if (c !== v) { yazilan.set(n, c); n.nodeValue = c; }
  }
  function ogeAttr(el) {
    for (const a of ATTR) {
      if (!el.hasAttribute(a)) continue;
      const v = el.getAttribute(a), c = cevir(v);
      if (c !== v) el.setAttribute(a, c);
    }
    if (el.nodeName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value) {
      const c = cevir(el.value); if (c !== el.value) el.value = c;
    }
  }
  function agac(kok) {
    if (!kok) return;
    if (kok.nodeType === 3) { metinDugum(kok); return; }
    if (kok.nodeType !== 1 && kok.nodeType !== 11) return;
    if (kok.nodeType === 1) { if (atla(kok)) return; ogeAttr(kok); }
    const w = document.createTreeWalker(kok, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (n.nodeType === 1) {
          const nn = n.nodeName;
          return (nn === 'SCRIPT' || nn === 'STYLE' || nn === 'TEXTAREA' || n.hasAttribute('data-cevirme')) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) metinDugum(n); else ogeAttr(n); }
  }

  function gozlemci() {
    const mo = new MutationObserver(kayitlar => {
      for (const k of kayitlar) {
        if (k.type === 'characterData') metinDugum(k.target);
        else if (k.type === 'attributes') { if (k.target.nodeType === 1 && !atla(k.target)) ogeAttr(k.target); }
        else for (const n of k.addedNodes) agac(n);
      }
    });
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }

  const D = {
    kod, DILLER, yerel: YEREL[kod], yukle, cevir, T, agac, otomatik,
    rtl: kod === 'ar',
    ondalik: (kod === 'en' || kod === 'ar') ? '.' : ',',
    sec(k) { if (!DILLER[k]) return; try { localStorage.setItem(ANAHTAR, k); } catch (e) {} location.reload(); },
    eksik: () => (eksik ? [...eksik] : []),
    adlar: null      // dil dosyası ülkeye uygun bot adları verebilir
  };
  window.DIL = D;
  window.T = T;

  document.documentElement.lang = kod;
  if (D.rtl) document.documentElement.classList.add('rtl');

  // Yerel uyarı pencereleri de çevrilsin
  try {
    const al = window.alert.bind(window), on = window.confirm.bind(window), so = window.prompt.bind(window);
    window.alert = m => al(cevir(m));
    window.confirm = m => on(cevir(m));
    window.prompt = (m, d) => so(cevir(m), d);
  } catch (e) {}

  if (kod !== 'tr' || eksik) {
    if (kod !== 'tr') document.write('<script src="a/dil/' + kod + '.js"><\/script>');
    gozlemci();
    document.addEventListener('DOMContentLoaded', () => { agac(document.body); document.title = cevir(document.title); });
  }
})();
