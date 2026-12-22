/**
 * ONBOARDS — Trilingual AI Discovery Assistant Chatbot (js/chatbot.js)
 * Features:
 * - Works in 3 languages: English (en), Hindi (hi), Gujarati (gu)
 * - 32 curated default prompts across Tuition, Course, Event, Institution, Other, Management & Areas
 * - Pre-populated default input value + instant local search across ONBORD_DATA (66 areas, 5 streams, 30 listings)
 * - Responsive across mobile, tablet, and desktop
 */
(function (global) {
  'use strict';

  const doc = global.document;

  const UI = {
    en: {
      fab: 'Ask ONBOARDS',
      title: 'ONBOARDS AI Assistant',
      subtitle: 'EN • हिं • ગુજ | 66 Areas • 5 Streams',
      placeholder: 'Ask about Tuition, Course, Management...',
      send: 'Send',
      defaultQuery: 'Best Tuition in Navrangpura',
      welcome: 'ONBOARDS Assistant',
      promptsToggle: '32 Default Prompts',
      viewDetails: 'View Details',
      applyFilter: 'Apply Filter in Directory',
      exploreAll: 'Explore Full Directory',
      regInstitute: 'Institute Registration',
      comparePortals: 'Compare Portals',
      foundPrefix: 'Found',
      foundSuffix: 'Sample Demo Listing(s) for',
      partnerReply: 'Institutes and coaching managements can register batches, streams, and Ahmedabad localities in the Institute Partner Portal.',
      areaReply: 'ONBOARDS covers 66 Ahmedabad localities (Navrangpura, Satellite, Vastrapur, Bopal, Maninagar & more) across Tuition, Course, Event, Institution, and Other.',
      fallbackReply: 'Try asking about an Ahmedabad locality (Navrangpura, Satellite, Bopal, Vastrapur, Maninagar) or any stream (Tuition, Course, Event, Institution, Other).'
    },
    hi: {
      fab: 'ONBOARDS AI पूछें',
      title: 'ONBOARDS AI सहायक',
      subtitle: 'EN • हिं • ગુજ | 66 क्षेत्र • 5 श्रेणियां',
      placeholder: 'ट्यूशन, कोर्स, संस्थान या क्षेत्र पूछें...',
      send: 'भेजें',
      defaultQuery: 'नवरंगपुरा में बेस्ट ट्यूशन',
      welcome: 'ONBOARDS सहायक',
      promptsToggle: '32 डिफ़ॉल्ट प्रश्न',
      viewDetails: 'विवरण देखें',
      applyFilter: 'डायरेक्टरी फ़िल्टर करें',
      exploreAll: 'पूरी डायरेक्टरी देखें',
      regInstitute: 'संस्थान पंजीकरण',
      comparePortals: 'पोर्टल तुलना करें',
      foundPrefix: 'मिले',
      foundSuffix: 'सैंपल डेमो लिस्टिंग:',
      partnerReply: 'संस्थान और कोचिंग मैनेजमेंट हमारे पार्टनर पोर्टल के माध्यम से अहमदाबाद के 66 क्षेत्रों में अपनी प्रोफ़ाइल और बैच जोड़ सकते हैं।',
      areaReply: 'ONBOARDS अहमदाबाद के 66 क्षेत्रों में ट्यूशन, कोर्स, इवेंट, संस्थान और अन्य (लाइब्रेरी/काउंसलिंग) की खोज प्रदान करता है।',
      fallbackReply: 'अहमदाबाद के किसी क्षेत्र (नवरंगपुरा, सैटेलाइट, बोपल, वस्त्रापुर, मणिनगर) या श्रेणी (Tuition, Course, Event, Institution, Other) के बारे में पूछें।'
    },
    gu: {
      gu: true,
      fab: 'ONBOARDS AI પૂછો',
      title: 'ONBOARDS AI સહાયક',
      subtitle: 'EN • हिं • ગુજ | 66 વિસ્તાર • 5 પ્રવાહ',
      placeholder: 'ટ્યુશન, કોર્સ, સંસ્થા કે વિસ્તાર પૂછો...',
      send: 'મોકલો',
      defaultQuery: 'નવરંગપુરામાં શ્રેષ્ઠ ટ્યુશન',
      welcome: 'ONBOARDS સહાયક',
      promptsToggle: '32 ડિફોલ્ટ પ્રશ્નો',
      viewDetails: 'વિગતો જુઓ',
      applyFilter: 'ડિરેક્ટરી ફિલ્ટર કરો',
      exploreAll: 'સંપૂર્ણ ડિરેક્ટરી જુઓ',
      regInstitute: 'સંસ્થા નોંધણી',
      comparePortals: 'પોર્ટલ સરખાવો',
      foundPrefix: 'મળ્યા',
      foundSuffix: 'સેમ્પલ ડેમો લિસ્ટિંગ:',
      partnerReply: 'સંસ્થાઓ અને કોચિંગ મેનેજમેન્ટ અમારા પાર્ટનર પોર્ટલ દ્વારા અમદાવાદના 66 વિસ્તારોમાં બેચ અને પ્રોફાઇલ ઉમેરી શકે છે.',
      areaReply: 'ONBOARDS અમદાવાદના 66 વિસ્તારોમાં ટ્યુશન, કોર્સ, ઇવેન્ટ, સંસ્થા અને અન્ય (લાઇબ્રેરી/કાઉન્સેલિંગ) ની શોધ આપે છે.',
      fallbackReply: 'અમદાવાદના કોઈપણ વિસ્તાર (નવરંગપુરા, સેટેલાઇટ, બોપલ, વસ્ત્રાપુર, મણિનગર) અથવા પ્રવાહ (Tuition, Course, Event, Institution, Other) વિશે પૂછો.'
    }
  };

  // 32 Curated Default Prompts (Tuition, Course, Event, Institution, Other, Management & Areas)
  const DEFAULT_PROMPTS = [
    { en: 'Best Tuition in Navrangpura', hi: 'नवरंगपुरा में बेस्ट ट्यूशन', gu: 'નવરંગપુરામાં શ્રેષ્ઠ ટ્યુશન' },
    { en: 'Class 9–12 Maths & Science Tuition', hi: 'कक्षा 9–12 गणित और विज्ञान ट्यूशन', gu: 'ધોરણ 9–12 ગણિત અને વિજ્ઞાન ટ્યુશન' },
    { en: 'Board Exam Coaching in Satellite', hi: 'सैटेलाइट में बोर्ड परीक्षा कोचिंग', gu: 'સેટેલાઇટમાં બોર્ડ પરીક્ષા કોચિંગ' },
    { en: 'Tuition classes in Bopal', hi: 'बोपल में ट्यूशन क्लासेस', gu: 'બોપલમાં ટ્યુશન ક્લાસીસ' },
    { en: 'Foundation Tuition in Maninagar', hi: 'मणिनगर में फाउंडेशन ट्यूशन', gu: 'મણિનગરમાં ફાઉન્ડેશન ટ્યુશન' },
    { en: 'Skill Courses in Satellite', hi: 'सैटेलाइट में स्किल कोर्स', gu: 'સેટેલાઇટમાં સ્કિલ કોર્સ' },
    { en: 'Coding & Python Course in Ahmedabad', hi: 'अहमदाबाद में कोडिंग और पायथन कोर्स', gu: 'અમદાવાદમાં કોડિંગ અને પાયથોન કોર્સ' },
    { en: 'Design & Creative Courses in Vastrapur', hi: 'वस्त्रापुर में डिज़ाइन और क्रिएटिव कोर्स', gu: 'વસ્ત્રાપુરમાં ડિઝાઇન અને ક્રિએટિવ કોર્સ' },
    { en: 'Spoken English & Communication Course', hi: 'स्पोकन इंग्लिश और कम्युनिकेशन कोर्स', gu: 'સ્પોકન ઇંગ્લિશ અને કોમ્યુનિકેશન કોર્સ' },
    { en: 'Weekend Skill Bootcamp in Prahlad Nagar', hi: 'प्रहलाद नगर में वीकेंड स्किल बूटकैंप', gu: 'પ્રહલાદ નગરમાં વીકએન્ડ સ્કિલ બૂટકેમ્પ' },
    { en: 'Colleges & Institutions in Vastrapur', hi: 'वस्त्रापुर में कॉलेज और संस्थान', gu: 'વસ્ત્રાપુરમાં કોલેજ અને સંસ્થાઓ' },
    { en: 'Higher Education Campuses on SG Highway', hi: 'एसजी हाईवे पर उच्च शिक्षा कैंपस', gu: 'એસજી હાઇવે પર ઉચ્ચ શિક્ષણ કેમ્પસ' },
    { en: 'Management & Commerce Institutes', hi: 'मैनेजमेंट और कॉमर्स संस्थान', gu: 'મેનેજમેન્ટ અને કોમર્સ સંસ્થાઓ' },
    { en: 'Schools & Junior Colleges in Thaltej', hi: 'थलतेज में स्कूल और जूनियर कॉलेज', gu: 'થલતેજમાં શાળા અને જુનિયર કોલેજ' },
    { en: 'Engineering & Tech Institutions', hi: 'इंजीनियरिंग और टेक संस्थान', gu: 'એન્જિનિયરિંગ અને ટેક સંસ્થાઓ' },
    { en: 'Upcoming Education Events & Workshops', hi: 'आगामी शिक्षा इवेंट और वर्कशॉप', gu: 'આગામી શિક્ષણ ઇવેન્ટ અને વર્કશોપ' },
    { en: 'Student Career Seminar in CG Road', hi: 'सीजी रोड पर छात्र करियर सेमिनार', gu: 'સીજી રોડ પર વિદ્યાર્થી કારકિર્દી સેમિનાર' },
    { en: 'Science & Robotics Workshop for School', hi: 'स्कूल के लिए साइंस और रोबोटिक्स वर्कशॉप', gu: 'શાળા માટે સાયન્સ અને રોબોટિક્સ વર્કશોપ' },
    { en: 'Parent Orientation & Admission Fair', hi: 'अभिभावक ओरिएंटेशन और एडमिशन मेला', gu: 'વાલી ઓરિએન્ટેશન અને એડમિશન મેળો' },
    { en: 'Libraries & Quiet Study Halls (Other)', hi: 'लाइब्रेरी और स्टडी हॉल (Other)', gu: 'લાઇબ્રેરી અને સ્ટડી હોલ (Other)' },
    { en: 'Academic Counselling Centres in Ahmedabad', hi: 'अहमदाबाद में शैक्षणिक काउंसलिंग केंद्र', gu: 'અમદાવાદમાં શૈક્ષણિક કાઉન્સેલિંગ કેન્દ્રો' },
    { en: 'Reading Rooms near Navrangpura', hi: 'नवरंगपुरा के पास रीडिंग रूम', gu: 'નવરંગપુરા પાસે રીડિંગ રૂમ' },
    { en: 'How to list my institute or tuition?', hi: 'मैं अपना संस्थान या ट्यूशन कैसे जोड़ूं?', gu: 'હું મારી સંસ્થા કે ટ્યુશન કેવી રીતે ઉમેરું?' },
    { en: 'Institute Management & Batch Portal', hi: 'संस्थान प्रबंधन और बैच पोर्टल', gu: 'સંસ્થા મેનેજમેન્ટ અને બેચ પોર્ટલ' },
    { en: 'Partner Logo & Campus Network Info', hi: 'पार्टनर नेटवर्क और कैंपस जानकारी', gu: 'પાર્ટનર નેટવર્ક અને કેમ્પસ માહિતી' },
    { en: 'Student & Parent Portal Login Demo', hi: 'छात्र और अभिभावक पोर्टल लॉगिन डेमो', gu: 'વિદ્યાર્થી અને વાલી પોર્ટલ લોગિન ડેમો' },
    { en: 'Explore all 66 Ahmedabad localities', hi: 'अहमदाबाद के सभी 66 क्षेत्र देखें', gu: 'અમદાવાદના તમામ 66 વિસ્તારો જુઓ' },
    { en: 'Search by PIN Code (e.g. 380009)', hi: 'पिन कोड से खोजें (जैसे 380009)', gu: 'પિન કોડ દ્વારા શોધો (દા.ત. 380009)' },
    { en: 'What are the 5 ONBOARDS Streams?', hi: 'ONBOARDS की 5 प्रमुख श्रेणियां क्या हैं?', gu: 'ONBOARDS ના 5 મુખ્ય પ્રવાહો કયા છે?' },
    { en: 'Are Sample Demo Listings verified?', hi: 'क्या सैंपल डेमो लिस्टिंग सत्यापित हैं?', gu: 'શું સેમ્પલ ડેમો લિસ્ટિંગ ચકાસાયેલ છે?' },
    { en: 'Tuition options in Ghatlodia', hi: 'घाटलोडिया में ट्यूशन विकल्प', gu: 'ઘાટલોડિયામાં ટ્યુશન વિકલ્પો' },
    { en: 'Courses near Paldi & Ashram Road', hi: 'पालडी और आश्रम रोड के पास कोर्स', gu: 'પાલડી અને આશ્રમ રોડ પાસે કોર્સ' }
  ];

  const LOCALITY_ALIASES = {
    'नवरंगपुरा': 'Navrangpura',
    'નવરંગપુરા': 'Navrangpura',
    'सैटेलाइट': 'Satellite',
    'સેટેલાઇટ': 'Satellite',
    'बोपल': 'Bopal',
    'બોપલ': 'Bopal',
    'वस्त्रापुर': 'Vastrapur',
    'વસ્ત્રાપુર': 'Vastrapur',
    'मणिनगर': 'Maninagar',
    'મણિનગર': 'Maninagar',
    'प्रहलाद नगर': 'Prahlad Nagar',
    'પ્રહલાદ નગર': 'Prahlad Nagar',
    'थलतेज': 'Thaltej',
    'થલતેજ': 'Thaltej',
    'सीजी रोड': 'CG Road',
    'સીજી રોડ': 'CG Road',
    'पालडी': 'Paldi',
    'પાલડી': 'Paldi',
    'घाटलोडिया': 'Ghatlodia',
    'ઘાટલોડિયા': 'Ghatlodia'
  };

  let chatLang = 'en';
  try {
    const saved = localStorage.getItem('onbord-chat-lang');
    if (saved === 'en' || saved === 'hi' || saved === 'gu') chatLang = saved;
  } catch (_e) {}

  function getLang() {
    return chatLang;
  }

  function setChatLang(next) {
    if (next !== 'en' && next !== 'hi' && next !== 'gu') return;
    chatLang = next;
    try { localStorage.setItem('onbord-chat-lang', next); } catch (_e) {}
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function findMatchingArea(qLower, rawQuery, areas) {
    for (const k in LOCALITY_ALIASES) {
      if (rawQuery.includes(k)) {
        const target = LOCALITY_ALIASES[k].toLowerCase();
        const found = areas.find(function (a) { return a.name.toLowerCase() === target; });
        if (found) return found;
      }
    }
    for (let i = 0; i < areas.length; i++) {
      const a = areas[i];
      if (qLower.includes(a.name.toLowerCase()) || (a.pin && qLower.includes(a.pin))) {
        return a;
      }
    }
    return null;
  }

  function findMatchingStream(qLower, rawQuery, streams) {
    const aliases = {
      Tuition: ['tuition', 'coaching', 'board', 'jee', 'neet', 'maths', 'science', 'ट्यूशन', 'कोचिंग', 'ટ્યુશન', 'કોચિંગ'],
      Course: ['course', 'skill', 'coding', 'python', 'design', 'bootcamp', 'english', 'कोर्स', 'स्किल', 'કોર્સ', 'સ્કિલ'],
      Event: ['event', 'workshop', 'seminar', 'fair', 'olympiad', 'इवेंट', 'वर्कशॉप', 'सेमिनार', 'ઇવેન્ટ', 'વર્કશોપ'],
      Institution: ['institution', 'college', 'university', 'school', 'campus', 'management', 'संस्थान', 'कॉलेज', 'સંસ્થા', 'કોલેજ', 'મેનેજમેન્ટ'],
      Other: ['other', 'library', 'study hall', 'reading room', 'counselling', 'लाइब्रेरी', 'काउंसलिंग', 'લાઇબ્રેરી', 'કાઉન્સેલિંગ']
    };
    for (let i = 0; i < streams.length; i++) {
      const id = streams[i].id;
      const words = aliases[id] || [id.toLowerCase()];
      for (let j = 0; j < words.length; j++) {
        if (qLower.includes(words[j]) || rawQuery.includes(words[j])) return id;
      }
    }
    return '';
  }

  function buildReply(rawQuery, lang) {
    const u = UI[lang] || UI.en;
    const query = (rawQuery || '').trim() || u.defaultQuery;
    const qLower = query.toLowerCase();
    const data = global.ONBORD_DATA || { AREAS: [], STREAMS: [], LISTINGS: [] };
    const areas = data.AREAS || [];
    const streams = data.STREAMS || [];
    const listings = data.LISTINGS || [];

    if (
      qLower.includes('list my institute') || qLower.includes('register') ||
      qLower.includes('batch') || qLower.includes('partner') ||
      query.includes('संस्थान') && (query.includes('जोड़') || query.includes('प्रबंधन')) ||
      query.includes('સંસ્થા') && (query.includes('ઉમેર') || query.includes('મેનેજમેન્ટ'))
    ) {
      return {
        text: u.partnerReply,
        actions: [
          { label: u.regInstitute, href: 'institute-register.html' },
          { label: u.comparePortals, href: 'account-type.html' }
        ],
        items: []
      };
    }

    if (qLower.includes('66') || qLower.includes('pin') || qLower.includes('5 onbord') || qLower.includes('verified')) {
      return {
        text: u.areaReply,
        actions: [{ label: u.exploreAll, area: '', stream: '' }],
        items: []
      };
    }

    const matchedArea = findMatchingArea(qLower, query, areas);
    const matchedStream = findMatchingStream(qLower, query, streams);

    let matches = listings.filter(function (item) {
      const areaOk = !matchedArea || item.area.toLowerCase() === matchedArea.name.toLowerCase();
      const streamOk = !matchedStream || item.stream === matchedStream;
      return areaOk && streamOk;
    });

    if (!matches.length && (matchedArea || matchedStream)) {
      matches = listings.filter(function (item) {
        return (matchedStream && item.stream === matchedStream) || (matchedArea && item.area === matchedArea.name);
      });
    }

    const top = matches.slice(0, 3);
    if (top.length) {
      const scopeParts = [];
      if (matchedStream) scopeParts.push(matchedStream);
      if (matchedArea) scopeParts.push(matchedArea.name);
      const scopeLabel = scopeParts.length ? scopeParts.join(' • ') : 'Ahmedabad';
      return {
        text: u.foundPrefix + ' ' + matches.length + ' ' + u.foundSuffix + ' ' + scopeLabel,
        items: top,
        actions: [{
          label: u.applyFilter,
          area: matchedArea ? matchedArea.name : '',
          stream: matchedStream || ''
        }]
      };
    }

    return {
      text: u.fallbackReply,
      items: listings.slice(0, 2),
      actions: [{ label: u.exploreAll, area: '', stream: '' }]
    };
  }

  function applyDirectoryFilter(area, stream) {
    const isHome = Boolean(doc.getElementById('discovery-section')) && global.ONBORD_FILTERS;
    if (isHome) {
      global.ONBORD_FILTERS.applyFilterSelection({ area: area || '', stream: stream || '' });
      if (global.ONBORD_3D && typeof global.ONBORD_3D.setStreamMode === 'function') {
        global.ONBORD_3D.setStreamMode(stream || 'All');
      }
      const target = doc.getElementById('discovery-section');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      const params = new URLSearchParams();
      if (area) params.set('area', area);
      if (stream) params.set('stream', stream);
      const qs = params.toString();
      global.location.href = 'index.html' + (qs ? '?' + qs : '') + '#discovery-section';
    }
  }

  function initChatbot() {
    if (doc.getElementById('onbord-chatbot-root')) return;

    const root = doc.createElement('div');
    root.id = 'onbord-chatbot-root';
    root.className = 'onbord-chat';

    root.innerHTML =
      '<button type="button" class="onbord-chat__fab" id="onbord-chat-toggle" aria-expanded="false" aria-controls="onbord-chat-panel" aria-label="Open ONBOARDS AI Assistant">' +
        '<span class="onbord-chat__fab-dot" aria-hidden="true">AI</span>' +
        '<span class="onbord-chat__fab-text" id="onbord-chat-fab-text"></span>' +
      '</button>' +
      '<section class="onbord-chat__panel" id="onbord-chat-panel" role="dialog" aria-label="ONBOARDS AI Discovery Assistant" hidden>' +
        '<header class="onbord-chat__head">' +
          '<div>' +
            '<strong id="onbord-chat-title"></strong>' +
            '<span id="onbord-chat-subtitle"></span>' +
          '</div>' +
          '<div class="onbord-chat__head-actions">' +
            '<div class="onbord-chat__langs" role="group" aria-label="Chatbot language">' +
              '<button type="button" data-chat-lang="en">EN</button>' +
              '<button type="button" data-chat-lang="hi">हिं</button>' +
              '<button type="button" data-chat-lang="gu">ગુજ</button>' +
            '</div>' +
            '<button type="button" class="onbord-chat__close" id="onbord-chat-close" aria-label="Close AI Assistant"><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>' +
          '</div>' +
        '</header>' +
        '<div class="onbord-chat__messages" id="onbord-chat-messages" aria-live="polite"></div>' +
        '<div class="onbord-chat__prompts-bar">' +
          '<button type="button" class="onbord-chat__prompts-btn" id="onbord-chat-prompts-toggle" aria-expanded="false"></button>' +
        '</div>' +
        '<div class="onbord-chat__chips" id="onbord-chat-chips" aria-label="32 Default Prompts"></div>' +
        '<form class="onbord-chat__form" id="onbord-chat-form">' +
          '<input type="text" class="onbord-chat__input" id="onbord-chat-input" aria-label="Ask ONBOARDS AI">' +
          '<button type="submit" class="btn btn-sm onbord-chat__send" id="onbord-chat-send"></button>' +
        '</form>' +
      '</section>';

    doc.body.appendChild(root);

    const toggleBtn = doc.getElementById('onbord-chat-toggle');
    const closeBtn = doc.getElementById('onbord-chat-close');
    const panel = doc.getElementById('onbord-chat-panel');
    const messagesEl = doc.getElementById('onbord-chat-messages');
    const form = doc.getElementById('onbord-chat-form');
    const input = doc.getElementById('onbord-chat-input');
    const chipsWrap = doc.getElementById('onbord-chat-chips');
    const promptsToggle = doc.getElementById('onbord-chat-prompts-toggle');

    function syncLanguageUI(resetInputToDefault) {
      const lang = getLang();
      const u = UI[lang] || UI.en;
      doc.getElementById('onbord-chat-fab-text').textContent = u.fab;
      doc.getElementById('onbord-chat-title').textContent = u.title;
      doc.getElementById('onbord-chat-subtitle').textContent = u.subtitle;
      doc.getElementById('onbord-chat-send').textContent = u.send;
      promptsToggle.textContent = u.promptsToggle + ' (32)';
      input.placeholder = u.placeholder;
      if (resetInputToDefault || !input.value.trim()) {
        input.value = u.defaultQuery;
      }

      root.querySelectorAll('[data-chat-lang]').forEach(function (btn) {
        const active = btn.getAttribute('data-chat-lang') === lang;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      chipsWrap.innerHTML = DEFAULT_PROMPTS.map(function (p) {
        const label = p[lang] || p.en;
        return '<button type="button" class="onbord-chat__chip" data-chat-chip="' + escapeHtml(label) + '">' + escapeHtml(label) + '</button>';
      }).join('');
    }

    function appendBotMessage(reply) {
      const lang = getLang();
      const u = UI[lang] || UI.en;
      const msg = doc.createElement('div');
      msg.className = 'onbord-chat__msg onbord-chat__msg--bot';

      let html = '<p>' + escapeHtml(reply.text) + '</p>';
      if (reply.items && reply.items.length) {
        html += '<div class="onbord-chat__results">' + reply.items.map(function (item) {
          return (
            '<div class="onbord-chat__card">' +
              '<strong>' + escapeHtml(item.name) + '</strong>' +
              '<span>' + escapeHtml(item.stream) + ' • ' + escapeHtml(item.area) + ' (Sample Demo)</span>' +
              '<a class="onbord-chat__card-btn" href="listing-details.html?id=' + encodeURIComponent(item.id) + '" target="_blank" rel="noopener">' + escapeHtml(u.viewDetails) + ' ↗</a>' +
            '</div>'
          );
        }).join('') + '</div>';
      }

      if (reply.actions && reply.actions.length) {
        html += '<div class="onbord-chat__actions">' + reply.actions.map(function (act) {
          if (act.href) {
            return '<a class="onbord-chat__action-link" href="' + escapeHtml(act.href) + '">' + escapeHtml(act.label) + ' &rarr;</a>';
          }
          return '<button type="button" class="onbord-chat__action-link" data-chat-filter-area="' + escapeHtml(act.area || '') + '" data-chat-filter-stream="' + escapeHtml(act.stream || '') + '">' + escapeHtml(act.label) + ' &rarr;</button>';
        }).join('') + '</div>';
      }

      msg.innerHTML = html;
      messagesEl.appendChild(msg);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function appendUserMessage(text) {
      const msg = doc.createElement('div');
      msg.className = 'onbord-chat__msg onbord-chat__msg--user';
      msg.textContent = text;
      messagesEl.appendChild(msg);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    syncLanguageUI(true);
    appendBotMessage({
      text: (UI[getLang()] || UI.en).welcome,
      items: [],
      actions: []
    });

    root.addEventListener('click', function (e) {
      const langBtn = e.target.closest('[data-chat-lang]');
      if (!langBtn) return;
      const nextLang = langBtn.getAttribute('data-chat-lang');
      setChatLang(nextLang);
      syncLanguageUI(true);
      appendBotMessage({
        text: (UI[nextLang] || UI.en).welcome,
        items: [],
        actions: []
      });
    });

    promptsToggle.addEventListener('click', function () {
      const expanded = chipsWrap.classList.toggle('is-expanded');
      promptsToggle.setAttribute('aria-expanded', String(expanded));
    });

    function setOpen(open) {
      panel.hidden = !open;
      panel.classList.toggle('is-open', open);
      toggleBtn.setAttribute('aria-expanded', String(open));
      if (open && input) input.focus();
      else if (!open) toggleBtn.focus();
    }

    toggleBtn.addEventListener('click', function () { setOpen(panel.hidden); });
    closeBtn.addEventListener('click', function () { setOpen(false); });

    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) setOpen(false);
    });

    function handleQuery(raw) {
      const lang = getLang();
      const q = (raw || '').trim() || (UI[lang] || UI.en).defaultQuery;
      appendUserMessage(q);
      appendBotMessage(buildReply(q, lang));
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      handleQuery(input.value);
      input.value = '';
    });

    chipsWrap.addEventListener('click', function (e) {
      const chip = e.target.closest('[data-chat-chip]');
      if (!chip) return;
      const val = chip.getAttribute('data-chat-chip');
      handleQuery(val);
    });

    messagesEl.addEventListener('click', function (e) {
      const openBtn = e.target.closest('[data-chat-open-id]');
      if (openBtn) {
        const id = openBtn.getAttribute('data-chat-open-id');
        if (global.ONBORD_FILTERS && typeof global.ONBORD_FILTERS.openListing === 'function') {
          global.ONBORD_FILTERS.openListing(id);
          setOpen(false);
        } else {
          applyDirectoryFilter(
            openBtn.getAttribute('data-chat-area') || '',
            openBtn.getAttribute('data-chat-stream') || ''
          );
        }
        return;
      }

      const filterBtn = e.target.closest('[data-chat-filter-area]');
      if (filterBtn) {
        applyDirectoryFilter(
          filterBtn.getAttribute('data-chat-filter-area') || '',
          filterBtn.getAttribute('data-chat-filter-stream') || ''
        );
        setOpen(false);
      }
    });
  }

  doc.addEventListener('DOMContentLoaded', initChatbot);
})(window);
