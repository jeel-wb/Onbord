/**
 * ONBOARDS — Trilingual i18n Engine (English / Hindi / Gujarati) (js/i18n.js)
 * Persists selected language in localStorage ('onbord-lang') and updates
 * [data-i18n] elements + dispatches language change listeners (used by js/chatbot.js).
 */
(function (global) {
  'use strict';

  const doc = global.document;
  const STORAGE_KEY = 'onbord-lang';
  const SUPPORTED = ['en', 'hi', 'gu'];
  const listeners = [];

  const DICT = {
    en: {
      nav_find: 'Find Listings',
      nav_explore: 'Explore',
      nav_menu: 'Menu',
      hero_label: 'Hyper-Local Education Discovery • Ahmedabad, Gujarat',
      hero_sub: 'Area-first discovery for Students, Parents, and Colleges & Institutes across 66 Ahmedabad neighbourhoods and 5 curated streams.',
      hero_cta_primary: 'Explore Listings',
      hero_cta_secondary: 'Student / Institute Portal',
      mode_label: '3D Scene Mode:',
      mode_all: 'All Streams',
      curated_kicker: '02B • Curated Discovery',
      curated_title: 'Browse Curated Streams in Ahmedabad',
      curated_all: 'Full 66-Area Directory',
      dir_kicker: '03 • Live Prototype Directory',
      dir_title: 'Explore All Sample Listings in Ahmedabad',
      label_area: 'Locality (66 Areas)',
      label_stream: 'Education Stream',
      label_keyword: 'Keyword Search',
      btn_reset: 'Reset Filters',
      label_buckets: 'Learner Buckets:',
      bucket_all: 'All Learners',
      bucket_school: 'School (Class 5–10)',
      bucket_board: 'Board & Competitive (11–12)',
      bucket_college: 'College & Career',
      bucket_parents: 'Parents & Families',
      partners_kicker: 'Partner Network • Ahmedabad',
      partners_title: 'Sample Partner Institutes & Campus Network',
      partner_cta_kicker: 'Partner With ONBOARDS • Ahmedabad',
      partner_cta_title: 'Ready to List Your Institute, Tuition, or Workshop?',
      partner_cta_sub: 'Manage your institute profile, batches, and locality presence across 66 Ahmedabad neighbourhoods and 5 structured learning streams.',
      partner_cta_btn1: 'Register Institute',
      partner_cta_btn2: 'Compare Portals',
      faq_kicker: '06 • Platform Guide',
      faq_title: 'Frequently Asked Questions'
    },
    hi: {
      nav_find: 'लिस्टिंग खोजें',
      nav_explore: 'खोजें',
      nav_menu: 'मेनू',
      hero_label: 'हाइपर-लोकल शिक्षा खोज • अहमदाबाद, गुजरात',
      hero_sub: 'अहमदाबाद के 66 क्षेत्रों और 5 प्रमुख श्रेणियों में छात्रों, अभिभावकों और संस्थानों के लिए क्षेत्र-आधारित खोज।',
      hero_cta_primary: 'लिस्टिंग देखें',
      hero_cta_secondary: 'छात्र / संस्थान पोर्टल',
      mode_label: '3D दृश्य मोड:',
      mode_all: 'सभी श्रेणियां',
      curated_kicker: '02B • चुनिंदा खोज',
      curated_title: 'अहमदाबाद में प्रमुख शिक्षा श्रेणियां देखें',
      curated_all: 'सभी 66 क्षेत्रों की डायरेक्टरी',
      dir_kicker: '03 • लाइव प्रोटोटाइप डायरेक्टरी',
      dir_title: 'अहमदाबाद की सभी सैंपल लिस्टिंग देखें',
      label_area: 'क्षेत्र (66 इलाके)',
      label_stream: 'शिक्षा श्रेणी',
      label_keyword: 'कीवर्ड खोज',
      btn_reset: 'फ़िल्टर रीसेट करें',
      label_buckets: 'शिक्षार्थी वर्ग:',
      bucket_all: 'सभी शिक्षार्थी',
      bucket_school: 'स्कूल (कक्षा 5–10)',
      bucket_board: 'बोर्ड और प्रतियोगी (11–12)',
      bucket_college: 'कॉलेज और करियर',
      bucket_parents: 'अभिभावक और परिवार',
      partners_kicker: 'पार्टनर नेटवर्क • अहमदाबाद',
      partners_title: 'सैंपल पार्टनर संस्थान और कैंपस नेटवर्क',
      partner_cta_kicker: 'ONBOARDS से जुड़ें • अहमदाबाद',
      partner_cta_title: 'क्या आप अपना संस्थान, ट्यूशन या वर्कशॉप जोड़ना चाहते हैं?',
      partner_cta_sub: '66 अहमदाबाद क्षेत्रों और 5 श्रेणियों में अपने संस्थान प्रबंधन, बैच और प्रोफ़ाइल को छात्रों तक पहुंचाएं।',
      partner_cta_btn1: 'संस्थान पंजीकरण',
      partner_cta_btn2: 'पोर्टल तुलना करें',
      faq_kicker: '06 • प्लेटफ़ॉर्म गाइड',
      faq_title: 'अक्सर पूछे जाने वाले प्रश्न'
    },
    gu: {
      nav_find: 'લિસ્ટિંગ શોધો',
      nav_explore: 'શોધો',
      nav_menu: 'મેનુ',
      hero_label: 'હાઇપર-લોકલ શિક્ષણ શોધ • અમદાવાદ, ગુજરાત',
      hero_sub: 'અમદાવાદના 66 વિસ્તારો અને 5 શૈક્ષણિક પ્રવાહોમાં વિદ્યાર્થીઓ, વાલીઓ અને સંસ્થાઓ માટે વિસ્તાર-આધારિત શોધ.',
      hero_cta_primary: 'લિસ્ટિંગ જુઓ',
      hero_cta_secondary: 'વિદ્યાર્થી / સંસ્થા પોર્ટલ',
      mode_label: '3D દૃશ્ય મોડ:',
      mode_all: 'બધા પ્રવાહો',
      curated_kicker: '02B • પસંદગીની શોધ',
      curated_title: 'અમદાવાદમાં મુખ્ય શૈક્ષણિક પ્રવાહો જુઓ',
      curated_all: 'બધા 66 વિસ્તારોની ડિરેક્ટરી',
      dir_kicker: '03 • લાઇવ પ્રોટોટાઇપ ડિરેક્ટરી',
      dir_title: 'અમદાવાદના તમામ સેમ્પલ લિસ્ટિંગ જુઓ',
      label_area: 'વિસ્તાર (66 વિસ્તારો)',
      label_stream: 'શૈક્ષણિક પ્રવાહ',
      label_keyword: 'કીવર્ડ શોધ',
      btn_reset: 'ફિલ્ટર રીસેટ કરો',
      label_buckets: 'વિદ્યાર્થી વર્ગ:',
      bucket_all: 'બધા વિદ્યાર્થીઓ',
      bucket_school: 'શાળા (ધોરણ 5–10)',
      bucket_board: 'બોર્ડ અને સ્પર્ધાત્મક (11–12)',
      bucket_college: 'કોલેજ અને કારકિર્દી',
      bucket_parents: 'વાલીઓ અને પરિવાર',
      partners_kicker: 'પાર્ટનર નેટવર્ક • અમદાવાદ',
      partners_title: 'સેમ્પલ પાર્ટનર સંસ્થાઓ અને કેમ્પસ નેટવર્ક',
      partner_cta_kicker: 'ONBOARDS સાથે જોડાઓ • અમદાવાદ',
      partner_cta_title: 'શું તમે તમારી સંસ્થા, ટ્યુશન અથવા વર્કશોપ ઉમેરવા માંગો છો?',
      partner_cta_sub: 'અમદાવાદના 66 વિસ્તારો અને 5 પ્રવાહોમાં તમારી સંસ્થા, બેચ મેનેજમેન્ટ અને માહિતી વિદ્યાર્થીઓ સુધી પહોંચાડો.',
      partner_cta_btn1: 'સંસ્થા નોંધણી',
      partner_cta_btn2: 'પોર્ટલ સરખાવો',
      faq_kicker: '06 • પ્લેટફોર્મ માર્ગદર્શિકા',
      faq_title: 'વારંવાર પૂછાતા પ્રશ્નો'
    }
  };

  function getStoredLang() {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      return SUPPORTED.includes(v) ? v : 'en';
    } catch (_e) {
      return 'en';
    }
  }

  let currentLang = getStoredLang();

  function t(key) {
    return (DICT[currentLang] && DICT[currentLang][key]) || DICT.en[key] || '';
  }

  function applyTranslations() {
    doc.documentElement.lang = currentLang;
    const nodes = doc.querySelectorAll('[data-i18n]');
    nodes.forEach(function (el) {
      const key = el.getAttribute('data-i18n');
      const val = t(key);
      if (val) el.textContent = val;
    });
    doc.querySelectorAll('[data-lang-btn]').forEach(function (btn) {
      const active = btn.getAttribute('data-lang-btn') === currentLang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function mountHeaderLangSwitcher() {
    const pill = doc.querySelector('[data-header]');
    if (!pill || doc.getElementById('onbord-lang-switch')) return;
    const wrap = doc.createElement('div');
    wrap.id = 'onbord-lang-switch';
    wrap.className = 'lang-switch';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Language switcher');
    wrap.innerHTML =
      '<button type="button" class="lang-switch__btn" data-lang-btn="en" aria-pressed="true">EN</button>' +
      '<button type="button" class="lang-switch__btn" data-lang-btn="hi" aria-pressed="false">हिं</button>' +
      '<button type="button" class="lang-switch__btn" data-lang-btn="gu" aria-pressed="false">ગુજ</button>';
    const menuBtn = pill.querySelector('.pill-menu');
    if (menuBtn) {
      pill.insertBefore(wrap, menuBtn);
    } else {
      pill.appendChild(wrap);
    }

    wrap.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-lang-btn]');
      if (!btn) return;
      setLang(btn.getAttribute('data-lang-btn'));
    });
  }

  function setLang(lang) {
    if (!SUPPORTED.includes(lang)) return;
    currentLang = lang;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (_e) {}
    applyTranslations();
    listeners.forEach(function (fn) {
      try { fn(currentLang); } catch (_e) {}
    });
  }

  function init() {
    mountHeaderLangSwitcher();
    applyTranslations();
  }

  doc.addEventListener('DOMContentLoaded', init);

  global.ONBORD_I18N = {
    getLang: function () { return currentLang; },
    setLang: setLang,
    t: t,
    onChange: function (fn) {
      if (typeof fn === 'function') listeners.push(fn);
    }
  };
})(window);
