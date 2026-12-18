/* BriefReady engine: rule-based, deterministic, runs fully in the browser.
   Every Confirmed item is built from an exact slice of the pasted text,
   then re-verified, so a Confirmed item can never lack a real quote. */
var BriefEngine = (function () {
  'use strict';

  var MONTHS = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
  var NUMW = 'a|an|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fourteen|\\d+';
  var DAYS = 'monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|tonight';

  // ---- Deliverables (what is to be built or delivered) ----
  var DELIV = [
    { id: 'ecommerce', re: /\be-?commerce\b(?:\s+(?:web ?site|store|platform|shop))?|\bonline\s+(?:shop|store)\b|\bweb ?shop\b|\bwebstore\b/i, text: 'An online store (e-commerce) is requested', row: 'Online store (e-commerce)' },
    { id: 'landing', re: /\blanding pages?\b/i, text: 'A landing page is requested', row: 'Landing page' },
    { id: 'portfolio', re: /\bportfolio(?:\s+(?:web ?site|site))?\b/i, text: 'A portfolio is requested', row: 'Portfolio' },
    { id: 'webapp', re: /\bweb ?apps?\b|\bweb application\b|\bsaas\b/i, text: 'A web application is requested', row: 'Web application' },
    { id: 'website', skipBefore: /\b(?:for|on|to|in)\s+(?:our|your|the|my|their)\s+(?:(?:existing|current)\s+)?$/i, re: /\bweb ?sites?\b|\bwebpage\b/i, text: 'A website is requested', row: 'Website' },
    { id: 'mobileapp', re: /\b(?:mobile|android|ios|iphone|native)\s+apps?\b|(?<!web )\bapps?\b(?!\s*store)/i, text: 'A mobile app is requested', row: 'Mobile app' },
    { id: 'dashboard', re: /\bdashboards?\b/i, text: 'A dashboard is requested', row: 'Dashboard' },
    { id: 'logo', skipBefore: /\b(?:have|has|got|with|use|using|provide|providing|supply|send|attach(?:ed)?)\s+(?:our|my|the|a|an)?\s*(?:(?:existing|current|own)\s+)?$/i, re: /\blogos?\b/i, text: 'A logo is requested', row: 'Logo' },
    { id: 'brand', re: /\bbrand(?:ing)?\s+(?:identity|guidelines?|kit|design)\b|\bbranding\b/i, text: 'Branding / brand identity is requested', row: 'Brand identity' },
    { id: 'print', re: /\b(?:poster|flyer|brochure|banner|business card|leaflet)s?\b/i, text: 'A printed or graphic piece is requested', row: 'Poster / flyer / print piece' },
    { id: 'video', re: /\b(?:(?:promo|explainer|intro) )?videos?\b|\banimations?\b|\breels?\b/i, text: 'A video or animation is requested', row: 'Video / animation' },
    { id: 'social', re: /\bsocial media\b|\binstagram\b|\bfacebook\b|\blinkedin\b|\btiktok\b|\byoutube\b/i, text: 'Social media work is requested', row: 'Social media work' },
    { id: 'chatbot', re: /\bchat ?bots?\b|\bai (?:assistant|agent|tool|bot)\b/i, text: 'A chatbot / AI assistant is requested', row: 'Chatbot / AI assistant' }
  ];

  // ---- Features (things it must do) ----
  var FEAT = [
    { id: 'payment', re: /\bpayments?(?:\s+(?:options?|methods?|gateway|system|integration))?\b|\bcheckout\b|\bpay(?:ing)? online\b/i, text: 'Online payment is required', row: 'Payment options' },
    { id: 'onlineorder', re: /\b(?:order|ordering|buy|purchase)\b[^.!?\n]{0,30}\bonline\b|\bonline\s+(?:order(?:s|ing)?|booking)\b/i, text: 'Customers must be able to order online', row: 'Online ordering' },
    { id: 'login', re: /\b(?:log ?in|sign ?up|sign ?in|user accounts?|registration|authentication|member area)\b/i, text: 'User sign-in / accounts are required', row: 'User accounts and sign-in' },
    { id: 'booking', re: /\b(?:bookings?|appointments?|reservations?|scheduling)\b/i, text: 'Booking / appointments are required', row: 'Booking feature' },
    { id: 'contact', re: /\bcontact (?:form|us)\b/i, text: 'A contact form is required', row: 'Contact form' },
    { id: 'search', re: /\bsearch (?:bar|function(?:ality)?|feature|filters?)\b/i, text: 'Search is required', row: 'Search' },
    { id: 'cart', re: /\b(?:shopping )?cart\b/i, text: 'A shopping cart is required', row: 'Shopping cart' },
    { id: 'admin', re: /\badmin(?:istrator)?\s+(?:panel|dashboard|area|login|access)\b/i, text: 'An admin area is required', row: 'Admin area' },
    { id: 'cms', re: /\bcms\b|\bcontent management\b/i, text: 'Content management (CMS) is required', row: 'Content management (CMS)' },
    { id: 'newsletter', re: /\bnewsletter\b|\bemail (?:sign-?up|subscription)s?\b/i, text: 'A newsletter / email sign-up is required', row: 'Newsletter sign-up' },
    { id: 'gallery', re: /\b(?:photo |image )?gallery\b/i, text: 'A gallery is required', row: 'Gallery' },
    { id: 'blog', re: /\bblog\b/i, text: 'A blog is required', row: 'Blog' },
    { id: 'multilingual', re: /\bmulti-?lingual\b|\bmultiple languages\b|\bbilingual\b|\btranslations?\b/i, text: 'More than one language is required', row: 'Multiple languages' },
    { id: 'seo', re: /\bseo\b/i, text: 'SEO is required', row: 'SEO' },
    { id: 'analytics', re: /\banalytics\b/i, text: 'Analytics is required', row: 'Analytics' },
    { id: 'livechat', re: /\blive chat\b/i, text: 'Live chat is required', row: 'Live chat' },
    { id: 'notifications', re: /\b(?:push )?notifications?\b/i, text: 'Notifications are required', row: 'Notifications' },
    { id: 'tracking', re: /\b(?:delivery|order|shipment)\s+tracking\b/i, text: 'Order / delivery tracking is required', row: 'Order tracking' },
    { id: 'responsive', re: /\bmobile[- ]friendly\b|\bresponsive\b/i, text: 'It must work on mobile screens', row: 'Mobile-friendly layout' }
  ];

  // ---- Vague wording (flagged by a curated list, independent of any AI) ----
  var VAGUE = [
    { key: 'usability', cat: 'usability', p: 2, re: /\b(?:easy to use|simple to use|user[- ]friendly|intuitive|seamless|smooth|convenient|easy)\b/i,
      why: 'Ease of use cannot be tested as worded.', q: function (w) { return 'How would you tell that it is “' + w + '”? Which tasks should a first-time user be able to do without help?'; } },
    { key: 'design-modern', cat: 'design', p: 2, re: /\b(?:modern|latest|trendy|up[- ]to[- ]date|contemporary)\b/i,
      why: 'A style word, but no style is given. People picture different things.', q: function (w) { return 'What does “' + w + '” mean to you? Can you share two or three examples you like?'; } },
    { key: 'design-simple', cat: 'design', p: 2, re: /\b(?:simple|clean|minimal(?:ist)?|plain)\b/i,
      why: 'Open to interpretation; it does not say what to include or leave out.', q: function (w) { return 'What does “' + w + '” mean here, for example what should be left out?'; } },
    { key: 'design-subjective', cat: 'design', p: 2, re: /\b(?:nice|beautiful|attractive|pretty|cool|stylish|sleek|premium|elegant|catchy|professional|polished|awesome|amazing|stunning|eye-catching|creative|unique|fresh)\b/i,
      why: 'Subjective; there is nothing concrete to design or test against.', q: function (w) { return 'What would make it “' + w + '” for you? Any examples or brand colours to follow?'; } },
    { key: 'timeline', cat: 'timeline', p: 1, re: /\b(?:as soon as possible|a\.s\.a\.p\.?|asap|quickly|quick turnaround|quick|soon|urgent(?:ly)?|shortly|right away|immediately|fast|rush(?:ed)?|in no time|short notice|at the earliest|tight deadline)\b/i,
      why: 'No date or milestone is given, so effort cannot be planned.', q: function (w) { return 'By what date do you need it? You wrote “' + w + '”. Is any part needed earlier?'; } },
    { key: 'timeline-event', cat: 'timeline', p: 1, re: /\b(?:before|by|around|until|for)\s+(?:diwali|christmas|new year|eid|holi|ramadan|easter|thanksgiving|the launch|launch|summer|winter|the (?:holidays|festival|season|event|wedding|exam|conference))\b/i,
      why: 'An event, not a calendar date.', q: function (w) { return 'What is the exact date behind “' + w + '”? Is there a fixed event or can it flex?'; } },
    { key: 'budget', cat: 'budget', p: 1, re: /\b(?:cheap|affordable|low[- ]cost|inexpensive|(?:low|tight|limited|small|modest|flexible|reasonable)\s+budget|budget\s+(?:is|are|will be)\s+(?:low|tight|limited|small|modest|flexible|reasonable))\b/i,
      why: 'Budget is described, not stated.', q: function (w) { return 'What budget range do you have in mind? “' + w + '” means different things to different people.'; } },
    { key: 'hedge', cat: 'priority', p: 2, re: /\b(?:if possible|ideally|hopefully|maybe|perhaps|probably|would be nice|nice to have|optionally|if you can|might)\b/i,
      why: 'Unclear whether this is required or optional.', q: function (w) { return 'You wrote “' + w + '”. Is this a must-have, a nice-to-have, or optional?'; } },
    { key: 'quantity', cat: 'quantity', p: 2, re: /\b(?:a few|several|many|lots of|a bunch of|a couple of|numerous|some)\b/i,
      why: 'No exact number, so the amount of work is unknown.', q: function (w) { return 'How many exactly? You wrote “' + w + '”.'; } },
    { key: 'incomplete', cat: 'scope', p: 2, re: /\b(?:etc\.?|and so on|and more|stuff|things|something|whatever|anything|and similar)\b/i,
      why: 'Leaves the scope open-ended.', q: function (w) { return 'What exactly is included in “' + w + '”? Please list everything that should be covered.'; } },
    { key: 'quality', cat: 'quality', p: 2, re: /\b(?:robust|scalable|secure|reliable|high[- ]quality|best|optimi[sz]ed|powerful|flexible|state[- ]of[- ]the[- ]art|top[- ]notch|world[- ]class|high[- ]performance|engaging|interactive|dynamic|innovative|advanced)\b/i,
      why: 'A quality claim with no way to measure it.', q: function (w) { return 'How would we measure “' + w + '”? What would be good enough for you?'; } },
    { key: 'reference', cat: 'reference', p: 1, cs: true, re: /\b(?:like|similar to|as good as|inspired by|same as)\s+(?:the\s+)?[A-Z][\w&-]+(?:[ \t]+[A-Z][\w&-]+)?/,
      why: 'A reference to another product; which parts to copy is not stated.',
      q: function (w) { var n = w.replace(/^(?:like|similar to|as good as|inspired by|same as)\s+(?:the\s+)?/, ''); return 'Which parts of ' + n + ' do you want (features, look, flow)? Anything you do not want copied?'; } }
  ];

  var NEG = /\b(?:no|not|without|don'?t|do not|doesn'?t|does not|never|exclude|excluding|except|skip|nothing about)\b/gi;
  var MODAL = /\b(?:must|should|need(?:s|ed)?|has to|have to|want(?:s|ed)?|would like|require[sd]?|looking for|please\s+(?:build|create|make|design|develop|add|include))\b/i;

  var PAYMETHOD = /\b(?:stripe|paypal|razorpay|upi|paytm|credit|debit|cards?|cash on delivery|cod|apple pay|google pay|net ?banking|bank transfer|wallets?)\b/i;
  var PLATFORMS = /\b(?:ios|android|iphone|cross[- ]platform|both platforms)\b/i;
  var PRODUCTS = /\bproducts?\b|\bcatalog(?:ue)?\b|\binventory\b|\bitems\b/i;
  var LANGS = /\b(?:english|hindi|telugu|tamil|kannada|malayalam|spanish|french|german|arabic|urdu|bengali|marathi)\b/i;

  var DEADLINE_SPECIFIC = new RegExp(String.raw`\b(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:${MONTHS})\b(?:\s+\d{4})?|(?:${MONTHS})\.?\s+\d{1,2}(?:st|nd|rd|th)?\b|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|(?:by|before|on|until|due)\s+(?:next\s+|this\s+)?(?:${DAYS}|end of (?:the )?(?:day|week|month|year))|(?:within|in|after)\s+(?:${NUMW})\s*(?:-\s*)?(?:business\s+)?(?:hours?|days?|weeks?|months?)|(?:${NUMW})\s*(?:-\s*)?(?:business\s+)?(?:days?|weeks?|months?)\s+(?:deadline|turnaround|timeline))\b`, 'i');

  // ---- Topics every brief needs; checked against a fixed list every time ----
  var TOPICS = [
    { id: 'deliverable', order: 1, p: 1, row: 'Deliverables list', rowDetail: 'What will be handed over',
      applies: function (c) { return !c.hasAny; }, spec: null, mention: null,
      missing: 'What exactly should be delivered', q: 'What exactly do you want delivered (for example a website, an app, design files or a document)?' },
    { id: 'pages', order: 2, p: 1, row: 'Page list', rowDetail: 'Number and purpose of pages',
      applies: function (c) { return c.hasWeb; },
      spec: /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|single|multi)[- ]?(?:pages?|screens?)\b|\b(?:home|about|contact|services?|pricing|faq|gallery|team|testimonials?|products?|shop|blog)\s+pages?\b|\bone[- ]page\b|\bsingle[- ]page\b/i,
      label: function (m) { return 'Page structure is stated'; },
      mention: /\bpages\b/i, mentionText: 'Pages are mentioned but not listed',
      missing: 'Number of pages and what each page is for',
      q: 'How many pages do you need, and what should visitors be able to do on the site?' },
    { id: 'features', order: 3, p: 1, row: 'Feature list', rowDetail: 'Must-have features',
      applies: function (c) { return !c.hasWeb && (c.hasApp || c.ids.dashboard || c.ids.chatbot) && c.featureCount < 3; },
      spec: null, mention: null,
      missing: 'Full list of features (what users must be able to do)',
      q: 'What must users be able to do? Please list the must-have features.' },
    { id: 'design', order: 4, p: 2, row: 'Visual design direction', rowDetail: 'Style, colours, references', vagueCat: 'design',
      applies: function (c) { return true; },
      spec: /\b(?:colou?rs?|palette|brand colou?rs?|fonts?|style guide|figma|mock-?ups?|wireframes?|reference sites?|inspiration)\b/i,
      label: function (m) { return 'Design direction is mentioned'; },
      missing: 'Visual design direction (style, colours, references)',
      q: 'Can you share examples of designs whose style you like, plus any brand colours or a logo?' },
    { id: 'content', order: 5, p: 2, row: 'Text and images', rowDetail: 'Who supplies them',
      applies: function (c) { return true; },
      spec: /\b(?:content|copywriting|copy)\b|\b(?:provide|supply|send|write|give)\b[^.!?\n]{0,40}\b(?:text|images?|photos?|content|copy|logo|assets)\b|\b(?:text|images?|photos?|content)\b[^.!?\n]{0,30}\b(?:provided|supplied|ready|from me|from us)\b/i,
      label: function (m) { return 'Content / assets are mentioned'; },
      missing: 'Who provides the text, images and other content, and by when',
      q: 'Who will provide the text and images, and by when?' },
    { id: 'deadline', order: 7, p: 1, row: 'Delivery date', rowDetail: 'Exact date or milestones', vagueCat: 'timeline',
      applies: function (c) { return true; },
      spec: DEADLINE_SPECIFIC, label: function (m) { return 'A deadline is stated'; },
      mention: /\b(?:deadline|due date|launch date|go[- ]live date|delivery date)\b/i, mentionText: 'A deadline is mentioned but no date is given',
      missing: 'Delivery deadline or milestones', q: 'By what date do you need it? Is any part needed earlier?' },
    { id: 'budget', order: 8, p: 1, row: 'Budget', rowDetail: 'Amount or range', vagueCat: 'budget',
      applies: function (c) { return true; },
      spec: /[$₹€£]\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:k|m|lakhs?|lacs?)\b)?|\b\d[\d,]*(?:\.\d+)?\s?(?:k|usd|inr|eur|gbp|rs|rupees|dollars|euros|lakhs?|lacs?)\b/i,
      label: function (m) { return 'A budget amount is stated'; },
      mention: /\bbudget\b/i, mentionText: 'A budget is mentioned but no amount is given',
      missing: 'Budget or price range', q: 'What budget range do you have in mind?' },
    { id: 'done', order: 9, p: 1, row: 'Acceptance criteria', rowDetail: 'What counts as done, and who approves',
      applies: function (c) { return true; },
      spec: /\b(?:acceptance criteria|definition of done|done when|complete when|considered (?:done|complete)|success (?:criteria|means)|sign[- ]?off|approve[sd]?|approval|final say|decision[- ]?maker|point of contact|reviewed? by)\b/i,
      label: function (m) { return 'Acceptance or approval is mentioned'; },
      missing: 'Definition of done, and who approves the work',
      q: 'What must be true for you to consider the project complete, and who will approve it?' },
    { id: 'audience', order: 10, p: 3, row: 'Target audience', rowDetail: 'Who it is for',
      applies: function (c) { return true; },
      spec: /\btarget (?:audience|users?|market|customers?)\b|\baudience\b|\baimed at\b|\bfor (?:our |my |the )?(?:customers|clients|students|members|patients|visitors|users|kids|children|teachers|parents|businesses)\b|\bso (?:that )?(?:customers|clients|users|people|visitors|students)\b/i,
      label: function (m) { return 'Audience is mentioned'; },
      missing: 'Main audience, and what they should achieve',
      q: 'Who is the main audience, and what should they be able to achieve?' },
    { id: 'tech', order: 11, p: 3, row: 'Platform, hosting and maintenance', rowDetail: 'Who handles it after launch',
      applies: function (c) { return c.hasWeb || c.hasApp || c.ids.dashboard; },
      spec: /\b(?:wordpress|shopify|wix|squarespace|webflow|react|angular|vue|next\.?js|django|laravel|php|node|python|flutter|react native|swift|kotlin|html|framer|woocommerce|magento|hosting|hosted|domain|ssl|maintenance|support (?:after|plan)|deploy(?:ment)?)\b/i,
      label: function (m) { return 'Platform / hosting detail is mentioned'; },
      missing: 'Platform, hosting, domain and maintenance',
      q: 'Do you have a preferred platform or existing accounts, and who handles hosting, domain and maintenance after launch?' }
  ];

  // Extra questions that depend on what was requested (only ever asked, never assumed)
  var CTX = [
    { id: 'products', order: 6, p: 2, when: function (c, t) { return c.ids.ecommerce && !PRODUCTS.test(t); },
      text: 'Product information: what is sold, how many, and who supplies the details', q: 'What products will be sold, and what information do you have for each?', row: 'Product information', rowDetail: 'Catalogue details and source' },
    { id: 'paymethods', order: 6, p: 1, attach: function (c) { return c.ids.payment ? 'payment' : 'ecommerce'; }, when: function (c, t) { return (c.ids.ecommerce || c.ids.payment) && !PAYMETHOD.test(t); },
      text: 'Specific payment methods', q: 'Which payment methods must be supported?', row: 'Payment methods', rowDetail: 'Which methods: To be confirmed', attachDetail: 'Which methods: To be confirmed' },
    { id: 'orderflow', order: 6, p: 1, when: function (c, t) { return c.ids.onlineorder && !c.ids.payment && !PAYMETHOD.test(t); },
      text: 'How orders are paid for and handled', q: 'After an order is placed, how should payment, confirmation and fulfilment work?', row: 'Order handling', rowDetail: 'Payment, confirmation and fulfilment' },
    { id: 'platforms', order: 6, p: 1, attach: function () { return 'mobileapp'; }, when: function (c, t) { return c.ids.mobileapp && !PLATFORMS.test(t); },
      text: 'Which platforms: iOS, Android or both', q: 'Which platforms must it run on (iOS, Android or both)?', row: 'Platforms', rowDetail: 'iOS / Android', attachDetail: 'Platforms: To be confirmed' },
    { id: 'booking', order: 6, p: 2, when: function (c) { return c.ids.booking; },
      text: 'What is booked, and who manages availability', q: 'What exactly can be booked, and who manages availability and cancellations?', row: 'Booking rules', rowDetail: 'What is booked and by whom' },
    { id: 'login', order: 6, p: 2, when: function (c) { return c.ids.login; },
      text: 'User roles and how people sign in', q: 'Which kinds of users exist, and how should they sign in?', row: 'User roles and sign-in', rowDetail: 'Roles and sign-in method' },
    { id: 'logo', order: 6, p: 2, when: function (c) { return c.ids.logo || c.ids.brand; },
      text: 'Number of concepts, revisions and file formats', q: 'How many logo concepts and revisions are included, and which file formats do you need?', row: 'Concepts, revisions, formats', rowDetail: 'Scope of the design work' },
    { id: 'chatbot', order: 6, p: 1, when: function (c) { return c.ids.chatbot; },
      text: 'What it should answer, and from which sources', q: 'What should the assistant answer, from which sources, and what should it refuse?', row: 'Assistant scope and sources', rowDetail: 'Questions, sources, limits' },
    { id: 'dashboard', order: 6, p: 1, when: function (c) { return c.ids.dashboard; },
      text: 'Data sources and the metrics to show', q: 'Which data sources and which metrics should the dashboard show?', row: 'Data sources and metrics', rowDetail: 'Sources and metrics' },
    { id: 'video', order: 6, p: 2, when: function (c) { return c.ids.video; },
      text: 'Length, format, and who supplies script and footage', q: 'How long should it be, in what format, and who provides the script and footage?', row: 'Video length, format, assets', rowDetail: 'Length, format, supplier' },
    { id: 'social', order: 6, p: 1, when: function (c) { return c.ids.social; },
      text: 'Which platforms, how many posts, how often', q: 'Which platforms, how many posts, and how often?', row: 'Platforms and posting plan', rowDetail: 'Platforms, volume, cadence' },
    { id: 'print', order: 6, p: 2, when: function (c) { return c.ids.print; },
      text: 'Size, print or digital use, and who supplies text and images', q: 'What size is it, will it be printed or used digitally, and who supplies the text and images?', row: 'Size and use', rowDetail: 'Size, print or digital' },
    { id: 'blog', order: 6, p: 3, when: function (c) { return c.ids.blog; },
      text: 'Who writes and publishes posts, and how often', q: 'Who will write and publish blog posts, and how often?', row: 'Blog content plan', rowDetail: 'Authors and frequency' },
    { id: 'langs', order: 6, p: 2, when: function (c, t) { return c.ids.multilingual && !LANGS.test(t); },
      text: 'Which languages are needed', q: 'Which languages are needed, and who provides the translations?', row: 'Languages', rowDetail: 'Which languages' }
  ];

  function normalize(s) {
    return String(s).toLowerCase().replace(/[“”„‟]/g, '"').replace(/[‘’‚‛]/g, "'").replace(/\s+/g, ' ').trim();
  }
  function verifyQuote(text, quote) {
    return !!quote && normalize(text).indexOf(normalize(quote)) !== -1;
  }
  function sentences(t) {
    var out = [], re = /[^.!?\n]+[.!?]*/g, m;
    while ((m = re.exec(t))) {
      var lead = m[0].length - m[0].replace(/^\s+/, '').length;
      var body = m[0].trim();
      if (body) out.push({ s: m.index + lead, e: m.index + lead + body.length, t: body });
    }
    return out;
  }
  function overlaps(s, e, arr) {
    for (var i = 0; i < arr.length; i++) if (s < arr[i][1] && e > arr[i][0]) return true;
    return false;
  }
  function execOnce(re, text) {
    var m = re.exec(text);
    return m ? { s: m.index, e: m.index + m[0].length, q: m[0] } : null;
  }


  // ---- AI output handling: nothing from the AI is trusted until its quote is found in the text ----
  function locate(text, q) {
    if (!q) return null;
    q = String(q).trim();
    if (q.length < 2 || q.length > 400) return null;
    var i = text.indexOf(q);
    if (i >= 0) return [i, i + q.length];
    i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i >= 0) return [i, i + q.length];
    var esc = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+').replace(/["“”„]/g, '["“”„]').replace(/['‘’]/g, "['‘’]");
    try { var m = new RegExp(esc, 'i').exec(text); if (m) return [m.index, m.index + m[0].length]; } catch (e) { }
    return null;
  }
  function clean(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
  function pr(p) { p = parseInt(p, 10); return p >= 1 && p <= 3 ? p : 2; }
  var TOPIC_IDS = {};
  TOPICS.forEach(function (t) { TOPIC_IDS[t.id] = true; });
  function sanitizeAI(ai) {
    if (!ai || typeof ai !== 'object') return null;
    var out = { confirmed: [], unclear: [], missing: [], topics: {} };
    (Array.isArray(ai.confirmed) ? ai.confirmed : []).slice(0, 12).forEach(function (c) {
      if (c && clean(c.text, 160) && clean(c.quote, 300)) out.confirmed.push({ text: clean(c.text, 160), quote: clean(c.quote, 300) });
    });
    (Array.isArray(ai.unclear) ? ai.unclear : []).slice(0, 8).forEach(function (u) {
      if (u && clean(u.quote, 120) && clean(u.question, 240)) out.unclear.push({ quote: clean(u.quote, 120), why: clean(u.why, 200) || 'Open to interpretation.', question: clean(u.question, 240), p: pr(u.priority) });
    });
    (Array.isArray(ai.missing) ? ai.missing : []).slice(0, 6).forEach(function (m) {
      if (m && clean(m.text, 160) && clean(m.question, 240)) out.missing.push({ text: clean(m.text, 160), question: clean(m.question, 240), p: pr(m.priority) });
    });
    (Array.isArray(ai.topics) ? ai.topics : []).forEach(function (t) {
      if (t && TOPIC_IDS[t.id] && (t.status === 'stated' || t.status === 'vague' || t.status === 'missing')) out.topics[t.id] = { status: t.status, quote: clean(t.quote, 300) };
    });
    return out;
  }

  var seq = 0;
  function analyze(text, aiRaw) {
    TOPICS.forEach(function (t) { TOPIC_IDS[t.id] = true; });
    var ai = sanitizeAI(aiRaw);
    var items = [];
    var sents = sentences(text);
    var taken = [];
    var ctx = { ids: {}, hasWeb: false, hasApp: false, hasAny: false, featureCount: 0 };

    function add(o) {
      var it = { id: 'i' + (++seq), kind: 'confirmed', text: '', quote: '', ranges: [], why: '', question: '', p: 0, cat: '', group: '', attach: null, row: '', src: '', edited: false, unverified: false };
      for (var k in o) it[k] = o[k];
      items.push(it);
      return it;
    }
    function negStart(s) {
      var sent = null, i;
      for (i = 0; i < sents.length; i++) if (s >= sents[i].s && s < sents[i].e) { sent = sents[i]; break; }
      var from = Math.max(sent ? sent.s : 0, s - 30);
      var seg = text.slice(from, s), last = null, m, re = new RegExp(NEG.source, 'gi');
      while ((m = re.exec(seg))) last = m;
      return last ? from + last.index : -1;
    }

    // 1. Deliverables and features
    DELIV.concat(FEAT).forEach(function (d) {
      var isDel = DELIV.indexOf(d) !== -1;
      var m = execOnce(d.re, text);
      if (!m) return;
      if (isDel && overlaps(m.s, m.e, taken)) return;
      if (d.skipBefore && d.skipBefore.test(text.slice(Math.max(0, m.s - 30), m.s))) return;
      var ns = negStart(m.s), ne = m.e;
      if (ns === -1) { // a later "no <same thing>" in the same sentence, for example "Payments are handled separately, so no payment features are needed"
        var sn = null, k;
        for (k = 0; k < sents.length; k++) if (m.s >= sents[k].s && m.s < sents[k].e) { sn = sents[k]; break; }
        if (sn) {
          var rest = text.slice(m.e, sn.e), nm = new RegExp(NEG.source, 'i').exec(rest);
          if (nm) {
            var after = rest.slice(nm.index), m2 = d.re.exec(after.slice(0, 40));
            d.re.lastIndex = 0;
            if (m2) { ns = m.e + nm.index; ne = ns + m2.index + m2[0].length; }
          }
        }
      }
      if (ns !== -1) {
        var q = text.slice(ns, ne);
        add({ kind: 'unclear', group: 'negation', cat: 'negation', p: 2, text: 'Possible exclusion: “' + q + '”', quote: q, ranges: [[ns, ne]],
          why: 'A negative statement can be misread, so it is not treated as confirmed.',
          question: 'You wrote “' + q + '”. Should this be left out completely, or only for now?' });
        return;
      }
      if (isDel) taken.push([m.s, m.e]);
      ctx.ids[d.id] = true;
      if (!isDel) ctx.featureCount++;
      add({ kind: 'confirmed', group: isDel ? 'deliverable' : 'feature', rowKey: d.id, row: d.row, text: d.text, quote: m.q, ranges: [[m.s, m.e]] });
    });
    ctx.hasWeb = !!(ctx.ids.website || ctx.ids.ecommerce || ctx.ids.portfolio || ctx.ids.webapp);
    ctx.hasApp = !!ctx.ids.mobileapp;
    ctx.hasAny = DELIV.some(function (d) { return ctx.ids[d.id]; });

    // 2. Vague wording
    var vagueTaken = [];
    var vagueByCat = {};
    VAGUE.forEach(function (v) {
      var m = execOnce(v.re, text);
      if (!m || overlaps(m.s, m.e, vagueTaken)) return;
      vagueTaken.push([m.s, m.e]);
      var it = add({ kind: 'unclear', group: 'vague', cat: v.cat, p: v.p, text: '“' + m.q + '” — ' + v.why, quote: m.q, ranges: [[m.s, m.e]], why: v.why, question: v.q(m.q) });
      (vagueByCat[v.cat] = vagueByCat[v.cat] || []).push(it);
    });

    // 3. Topic checklist: stated, vague, or missing
    var topicStatus = {};
    TOPICS.forEach(function (t) {
      if (!t.applies(ctx)) { topicStatus[t.id] = { s: 'n/a' }; return; }
      var m = t.spec ? execOnce(t.spec, text) : null;
      if (m) {
        topicStatus[t.id] = { s: 'confirmed' };
        add({ kind: 'confirmed', group: 'topic', text: t.label(m.q), quote: m.q, ranges: [[m.s, m.e]] });
        return;
      }
      var at = ai && ai.topics[t.id];
      if (at && at.status === 'stated') {
        var sl = locate(text, at.quote);
        if (sl) {
          topicStatus[t.id] = { s: 'confirmed' };
          add({ kind: 'confirmed', group: 'topic', src: 'ai', text: t.label ? t.label('') : t.row + ' is stated', quote: text.slice(sl[0], sl[1]), ranges: [sl] });
          return;
        }
      }
      if (t.vagueCat && vagueByCat[t.vagueCat]) { topicStatus[t.id] = { s: 'unclear', word: vagueByCat[t.vagueCat][0].quote }; return; }
      if (at && at.status === 'vague') {
        var vl = locate(text, at.quote);
        if (vl) {
          var vq = text.slice(vl[0], vl[1]);
          topicStatus[t.id] = { s: 'unclear', word: vq };
          add({ kind: 'unclear', group: 'mention', src: 'ai', cat: t.id, p: t.p, text: t.row + ': “' + vq + '” is not specific enough', quote: vq, ranges: [vl], why: 'Mentioned, but not specific enough to act on.', question: t.q });
          return;
        }
      }
      var mm = t.mention ? execOnce(t.mention, text) : null;
      if (mm) {
        topicStatus[t.id] = { s: 'unclear', word: mm.q };
        add({ kind: 'unclear', group: 'mention', cat: t.id, p: t.p, text: t.mentionText + ': “' + mm.q + '”', quote: mm.q, ranges: [[mm.s, mm.e]], why: t.mentionText + '.', question: t.q });
        return;
      }
      topicStatus[t.id] = { s: 'missing' };
      add({ kind: 'missing', group: 'topic', cat: t.id, p: t.p, text: t.missing, question: t.q, row: t.row, rowDetail: t.rowDetail, order: t.order });
    });

    // 4. Context-specific questions (asked, never assumed)
    CTX.forEach(function (c) {
      if (!c.when(ctx, text)) return;
      add({ kind: 'missing', group: 'ctx', cat: c.id, p: c.p, text: c.text, question: c.q, row: c.row, rowDetail: c.rowDetail, order: c.order, attach: c.attach ? c.attach(ctx) : null, attachDetail: c.attachDetail || '' });
    });

    // 5. Other stated requirements (sentences with "must / need / want ..." and no known item)
    var extra = 0;
    sents.forEach(function (s) {
      if (extra >= 6 || !MODAL.test(s.t)) return;
      var hasItem = items.some(function (it) { return it.kind === 'confirmed' && it.ranges.length && overlaps(it.ranges[0][0], it.ranges[0][1], [[s.s, s.e]]); });
      var negated = items.some(function (it) { return it.group === 'negation' && overlaps(it.ranges[0][0], it.ranges[0][1], [[s.s, s.e]]); });
      if (hasItem || negated || s.t.length < 12) return;
      extra++;
      add({ kind: 'confirmed', group: 'stated', text: 'Stated by client: ' + s.t, quote: s.t, ranges: [[s.s, s.e]] });
    });

    // 5b. Extra items from the AI. Confirmed needs a located quote; otherwise it is only a question for the user
    if (ai) {
      ai.confirmed.forEach(function (c) {
        var loc = locate(text, c.quote);
        if (!loc) {
          add({ kind: 'unclear', group: 'ai-unverified', src: 'ai', unverified: true, cat: 'aiunv' + (++seq), p: 2, text: c.text, why: 'The AI suggested this, but its quote was not found in your request.', question: 'Please confirm: “' + c.text + '”.' });
          return;
        }
        var dupC = items.some(function (it) { return it.kind === 'confirmed' && it.ranges.length && overlaps(loc[0], loc[1], [it.ranges[0]]); });
        if (dupC) return;
        add({ kind: 'confirmed', group: 'ai', src: 'ai', text: c.text, quote: text.slice(loc[0], loc[1]), ranges: [loc] });
      });
      ai.unclear.forEach(function (u) {
        var loc = locate(text, u.quote);
        if (!loc) return;
        var dupU = items.some(function (it) { return it.kind !== 'missing' && it.ranges.length && overlaps(loc[0], loc[1], [it.ranges[0]]) && it.kind === 'unclear'; });
        if (dupU) return;
        var q = text.slice(loc[0], loc[1]);
        add({ kind: 'unclear', group: 'ai-unclear', src: 'ai', cat: 'aiu' + (++seq), p: u.p, text: '“' + q + '” — ' + u.why, quote: q, ranges: [loc], why: u.why, question: u.question });
      });
      ai.missing.forEach(function (m) {
        add({ kind: 'missing', group: 'aimissing', src: 'ai', cat: 'aim' + (++seq), p: m.p, text: m.text, question: m.question, row: m.text.slice(0, 70), rowDetail: '', order: 6.5 });
      });
    }

    // 6. Evidence check: Confirmed needs a quote that really is in the text
    items.forEach(function (it) {
      if (it.kind === 'confirmed' && !verifyQuote(text, it.quote)) {
        it.kind = 'unclear'; it.unverified = true; it.p = it.p || 2;
        it.question = it.question || 'Please confirm: “' + it.text + '”.';
      }
    });

    // 7. Checklist rows
    var rows = [];
    var scopeOpen = (topicStatus.pages && topicStatus.pages.s === 'missing') || (topicStatus.features && topicStatus.features.s === 'missing');
    var rowByKey = {};
    items.filter(function (i) { return i.kind === 'confirmed' && (i.group === 'deliverable' || i.group === 'feature'); }).forEach(function (i) {
      var detail = '';
      var r = { id: 'r' + (++seq), label: i.row, status: 'Confirmed', detail: detail, done: false, order: i.group === 'deliverable' ? 0 : 0.5 };
      if (i.group === 'deliverable' && i.rowKey !== 'logo' && i.rowKey !== 'brand' && i.rowKey !== 'print' && i.rowKey !== 'video' && i.rowKey !== 'social' && scopeOpen) {
        r.detail = (ctx.hasWeb ? 'Pages and features' : 'Features') + ': To be confirmed';
      }
      rowByKey[i.rowKey] = r;
      rows.push(r);
    });
    TOPICS.forEach(function (t) {
      var st = topicStatus[t.id];
      if (!st || st.s === 'n/a' || st.s === 'confirmed') return;
      rows.push({ id: 'r' + (++seq), label: t.row, status: 'To be confirmed', detail: st.s === 'unclear' ? 'Meaning of “' + st.word + '”' : t.rowDetail, done: false, order: t.order });
    });
    items.filter(function (i) { return i.group === 'ctx' || i.group === 'aimissing'; }).forEach(function (i) {
      var target = i.attach && rowByKey[i.attach];
      if (target && i.attachDetail) { target.detail = target.detail ? target.detail + '; ' + i.attachDetail : i.attachDetail; return; }
      rows.push({ id: 'r' + (++seq), label: i.row, status: 'To be confirmed', detail: i.rowDetail, done: false, order: i.order });
    });
    rows.sort(function (a, b) { return a.order - b.order; });

    // 8. Questions: P1 first; one timeline and one budget question only
    var qs = [], seen = {};
    items.filter(function (i) { return i.kind !== 'confirmed' && i.question; }).forEach(function (i) {
      var key = (i.cat === 'timeline' || i.cat === 'budget') ? i.cat : i.id;
      if (seen[key]) return;
      seen[key] = 1;
      qs.push({ id: 'q' + (++seq), p: i.p || 2, text: i.question, itemId: i.id, edited: false });
    });
    qs.sort(function (a, b) { return a.p - b.p; });

    return { items: items, checklist: rows, questions: qs, usedAI: !!ai };
  }

  return { analyze: analyze, verifyQuote: verifyQuote, normalize: normalize, locate: locate, sanitizeAI: sanitizeAI, MIN: 20, MAX: 5000 };
})();
if (typeof module !== 'undefined') module.exports = BriefEngine;
