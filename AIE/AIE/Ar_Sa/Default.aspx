<%@ Page Title="القمة السعودية للذكاء الاصطناعي في الأشعة والابتكار الصحي" Language="C#" MasterPageFile="~/Ar_Sa/PublicAr.Master" AutoEventWireup="true" CodeBehind="Default.aspx.cs" Inherits="AIE.Ar_Sa.Default" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
    <link href="<%= ResolveUrl("~/Content/css/hero-glass.css?v=20261225") %>" rel="stylesheet" type="text/css" />
    <link href="<%= ResolveUrl("~/Content/css/phone-demo.css?v=20261225") %>" rel="stylesheet" type="text/css" />
    <script src="<%= ResolveUrl("~/Content/js/hero-glass.js?v=20261225") %>" defer></script>
    <script src="<%= ResolveUrl("~/Content/js/phone-demo.js?v=20261225") %>" defer></script>
    <link href="<%= ResolveUrl("~/Content/css/hub.css?v=20261225") %>" rel="stylesheet" type="text/css" />
    <script src="<%= ResolveUrl("~/Content/js/hub.js?v=20261226") %>" defer></script>
    <link href="<%= ResolveUrl("~/Content/css/home-sections.css?v=20261225") %>" rel="stylesheet" type="text/css" />
    <script src="<%= ResolveUrl("~/Content/js/home-sections.js?v=20261225") %>" defer></script>
</asp:Content>

<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <!-- Hero: light through fluted glass (Content/css/hero-glass.css, Content/js/hero-glass.js) -->
    <div class="gl-hero" id="glHero" role="region" aria-label="مقدمة SAIRH 2027">
        <canvas class="gl-canvas" aria-hidden="true"></canvas>
        <div class="container gl-grid">
            <div class="gl-copy">
                <h1 class="gl-title">القمة السعودية للذكاء الاصطناعي <small>في الأشعة والابتكار الصحي</small></h1>
                <ul class="gl-meta">
                    <li><i class="bi bi-calendar3" aria-hidden="true"></i><span>28 – 29 مارس 2027</span></li>
                    <li><i class="bi bi-geo-alt" aria-hidden="true"></i><span>جراند حياة الخبر</span></li>
                </ul>
                <div class="gl-cta">
                    <a href="#qr-section" class="gl-app"><i class="bi bi-phone" aria-hidden="true"></i><span><b>تطبيق SAIRH</b><small>بطاقتك وبرنامجك وجواز البحث</small></span></a>
                    <a href="Ceremony" class="gl-link">البرنامج والمسارات</a>
                </div>
                <div class="gl-clock" role="timer" aria-label="العد التنازلي لافتتاح القمة">
                    <p class="gl-clockCap">العدّ التنازلي للقمة</p>
                    <div class="gl-tiles">
                        <div class="gl-t gl-days"><b class="gl-n hero-countdown-num hero-countdown-days">--</b><small>أيام</small></div>
                        <div class="gl-t"><b class="gl-n hero-countdown-num hero-countdown-hours">--</b><small>ساعات</small></div>
                        <div class="gl-t"><b class="gl-n hero-countdown-num hero-countdown-minutes">--</b><small>دقائق</small></div>
                        <div class="gl-t"><b class="gl-n hero-countdown-num hero-countdown-seconds">--</b><small>ثوانٍ</small></div>
                    </div>
                    <p class="gl-liveNote" hidden>القمة جارية الآن</p>
                </div>
            </div>
            <div class="gl-phone pd" id="pd" data-lang="ar" data-base="<%= ResolveUrl("~/Content/images/phone/") %>" role="group" aria-label="جرّب التطبيق: المس الشريط السفلي">
                <div class="pd-stage">
                    <div class="pd-ground" aria-hidden="true"></div>
                    <div class="pd-float">
                        <div class="pd-body">
                            <div class="pd-front">
                                <div class="pd-screen">
                                    <img class="pd-img on" src="<%= ResolveUrl("~/Content/images/phone/ar-home.webp") %>" alt="تطبيق SAIRH، شاشة الرئيسية" width="585" height="1266" decoding="async" draggable="false" />
                                    <div class="pd-count" aria-hidden="true"><b></b><b></b><b></b></div>
                                    <div class="pd-hits"></div>
                                    <div class="pd-ring" aria-hidden="true"></div>
                                    <div class="pd-note" role="status" aria-live="polite"><img src="<%= ResolveUrl("~/Content/images/phone/app-icon.svg") %>" alt="" /><div><p class="pd-nh"><b>SAIRH</b><span>الآن</span></p><p class="pd-nt"></p></div></div>
                                </div>
                                <span class="pd-glare" aria-hidden="true"></span>
                            </div>
                        </div>
                    </div>
                </div>
                <p class="pd-cap">معاينة للتطبيق. المس الشاشة لتتصفحها.</p>
                <p class="pd-sr" role="status" aria-live="polite"></p>
            </div>
        </div>
        <div class="gl-bar">
            <div class="container gl-strip">
                <ul class="gl-tracks">
                    <li><a href="Ceremony#tracks-overview" data-light="a"><small>المسار أ</small><b>المسار الرقمي</b></a></li>
                    <li><a href="Ceremony#tracks-overview" data-light="b"><small>المسار ب</small><b>الأشعة السريرية المتقدمة</b></a></li>
                    <li><a href="Ceremony#tracks-overview" data-light="c"><small>المسار ج</small><b>مسار الابتكار الصحي</b></a></li>
                </ul>
            </div>
        </div>
    </div>
    <div class="gl-sticky"><a href="#qr-section"><i class="bi bi-phone" aria-hidden="true"></i><b>تطبيق SAIRH</b></a></div>

    <!-- Royal vision (was slide 3 of the old hero slider) -->
    <section class="py-5" id="royal-vision" aria-label="الرؤية الملكية">
        <div class="container">
            <div class="royal-quote-wrapper">
                                        <div class="royal-portrait-frame">
                                            <img loading="lazy" decoding="async" src="<%= ResolveUrl("~/Content/images/mbs-portrait.jpg") %>" alt="صاحب السمو الملكي الأمير محمد بن سلمان بن عبدالعزيز آل سعود" class="royal-portrait-img" />
                                        </div>
                                        <div class="royal-content-col">
                                            <div class="royal-quote-box">
                                                <i class="bi bi-quote royal-quote-icon"></i>
                                                <blockquote class="royal-quote-text royal-quote-text-ar">
                                                    «أدعوكم جميعاً للعمل بروح التعاون لنرسم معاً مستقبل الذكاء الاصطناعي بما يخدم المجتمعات كافة، ويقدّم المشاركة على التنافس، ويركّز على سبل الاستخدام الموثوق والمسؤول للذكاء الاصطناعي وتطبيقاته، خدمةً للبشرية.»
                                                </blockquote>
                                            </div>
                                            <div class="royal-attribution">
                                                <h3 class="royal-author-name">
                                                    صاحب السمو الملكي الأمير محمد بن سلمان بن عبدالعزيز آل سعود <span class="royal-blessing">- حفظه الله -</span>
                                                </h3>
                                                <div class="royal-author-title">
                                                    <span><span class="d-block">ولي العهد رئيس مجلس الوزراء</span><span class="d-block">رئيس مجلس إدارة الهيئة السعودية للبيانات والذكاء الاصطناعي</span></span>
                                                </div>
                                                <p class="royal-source">من كلمة سموه إلى القمة العالمية للذكاء الاصطناعي، الرياض، أكتوبر 2020</p>
                                            </div>
                                        </div>
                                    </div>
        </div>
    </section>

    <!-- Live Summit Session Hub: Content/js/hub.js reads Content/data/agenda.json (built by tools/sync-agenda.mjs) -->
    <section id="dashboard-section" class="hub" aria-labelledby="hubTitle" data-lang="ar"
             data-src="<%= ResolveUrl("~/api/content/agenda") %>"
             data-photos="<%= ResolveUrl("~/Content/images/speakers/") %>" data-program="Ceremony">
        <div class="container">
            <div class="hub-head">
                <h2 class="hub-h" id="hubTitle">لوحة المتابعة الحية للقمة</h2>
                <p class="hub-lead">ما يجري الآن في كل قاعة، وما يليه، واليوم كاملًا في نظرة واحدة. جميع الأوقات بتوقيت الرياض. <span data-preliminary>البرنامج مبدئي وقابل للتعديل.</span></p>
            </div>
            <div class="hub-body"></div>
            <p class="hub-fallback" hidden>تعذّر تحميل الجدول المباشر. <a href="Ceremony">افتح البرنامج الكامل</a>.</p>
            <noscript><p class="hub-fallback">الجدول المباشر يحتاج إلى JavaScript. <a href="Ceremony">افتح البرنامج الكامل</a>.</p><style>.hub .hub-body{min-height:0 !important}</style></noscript>
        </div>
    </section>

    <!-- Aims and alignment with Vision 2030: a rail that fills as you read (Content/css/home-sections.css, home-sections.js) -->
    <section class="hx vx" aria-labelledby="aimsTitle">
        <div class="container">
            <div class="vx-grid">
                <div class="vx-intro">
                    <div class="hx-head">
                        <h2 class="hx-h" id="aimsTitle">الأهداف والمواءمة مع رؤية السعودية 2030</h2>
                        <p class="hx-lead">خمسة أهداف توجّه القمة، من التصوير التشخيصي بالذكاء الاصطناعي إلى كوادر وطنية مستعدة للمستقبل.</p>
                    </div>
                </div>
                <ol class="vx-rail">
                    <li class="vx-item">
                        <span class="vx-node" aria-hidden="true"><i class="bi bi-heart-pulse"></i></span>
                        <div class="vx-body"><div class="vx-t" role="heading" aria-level="3">التصوير التشخيصي بالذكاء الاصطناعي</div><p class="vx-p">تعزيز الابتكار في الرعاية الصحية من خلال التصوير التشخيصي المدعوم بالذكاء الاصطناعي.</p></div>
                    </li>
                    <li class="vx-item">
                        <span class="vx-node" aria-hidden="true"><i class="bi bi-gear"></i></span>
                        <div class="vx-body"><div class="vx-t" role="heading" aria-level="3">التحول الرقمي لأقسام الأشعة</div><p class="vx-p">دعم التحول الرقمي الوطني في سير عمل أقسام الأشعة.</p></div>
                    </li>
                    <li class="vx-item">
                        <span class="vx-node" aria-hidden="true"><i class="bi bi-globe"></i></span>
                        <div class="vx-body"><div class="vx-t" role="heading" aria-level="3">التعاون العالمي الرائد</div><p class="vx-p">توطيد التعاون العالمي مع المؤسسات الرائدة في مجالي الأشعة والذكاء الاصطناعي.</p></div>
                    </li>
                    <li class="vx-item">
                        <span class="vx-node" aria-hidden="true"><i class="bi bi-radioactive"></i></span>
                        <div class="vx-body"><div class="vx-t" role="heading" aria-level="3">البحث والابتكار الصحي</div><p class="vx-p">دفع عجلة البحث والابتكار وتطوير الذكاء الاصطناعي في قطاع الرعاية الصحية.</p></div>
                    </li>
                    <li class="vx-item">
                        <span class="vx-node" aria-hidden="true"><i class="bi bi-people"></i></span>
                        <div class="vx-body"><div class="vx-t" role="heading" aria-level="3">بناء الكوادر الوطنية</div><p class="vx-p">بناء كوادر مؤهلة ومستعدة للمستقبل تضم أطباء أشعة، وفنيين، وعلماء بيانات.</p></div>
                    </li>
                </ol>
            </div>
        </div>
    </section>

    <!-- Get the app (the Get the app buttons scroll here) -->
    <section id="qr-section" class="hx dx" aria-labelledby="getAppTitle">
        <div class="container">
            <div class="dx-panel">
                <div class="dx-copy">
                    <div class="hx-head">
                        <h2 class="hx-h" id="getAppTitle">تطبيق SAIRH</h2>
                        <p class="hx-lead">بطاقتك والبرنامج وجواز البحث، في تطبيق واحد.</p>
                    </div>
                    <p class="dx-soon" data-app><i class="bi bi-phone" aria-hidden="true"></i> قريبًا في متاجر التطبيقات</p>
                </div>
                <div class="dx-phones">
                    <div class="dx-ph one"><img src="<%= ResolveUrl("~/Content/images/phone/ar-pass.webp") %>" alt="شاشة البطاقة في تطبيق SAIRH" width="585" height="1266" loading="lazy" decoding="async" /></div>
                    <div class="dx-ph two"><img src="<%= ResolveUrl("~/Content/images/phone/ar-program.webp") %>" alt="شاشة البرنامج في تطبيق SAIRH" width="585" height="1266" loading="lazy" decoding="async" /></div>
                </div>
            </div>
        </div>
    </section>

    <!-- Venue -->
    <section class="hx vn" aria-labelledby="venueTitle">
        <div class="container">
            <div class="vn-panel">
                <div class="vn-text">
                    <div class="hx-head"><h2 class="hx-h" id="venueTitle">موقع الفعالية</h2></div>
                    <p class="vn-when"><i class="bi bi-calendar3" aria-hidden="true"></i><span>28 – 29 مارس 2027</span></p>
                    <div class="vn-name">فندق ومساكن جراند حياة الخبر</div>
                    <p class="vn-addr"><i class="bi bi-geo-alt" aria-hidden="true"></i><span>حي العليا، الخبر، المنطقة الشرقية، المملكة العربية السعودية</span></p>
                    <div class="vn-actions">
                        <a class="vn-btn main" href="https://www.google.com/maps/search/?api=1&amp;query=Grand%20Hyatt%20Al%20Khobar%20Hotel%20and%20Residences&amp;query_place_id=ChIJKS1tEufnST4Reeh6nV9_cOo" target="_blank" rel="noopener noreferrer"><i class="bi bi-map" aria-hidden="true"></i><span>فتح في خرائط جوجل</span></a>
                        <a class="vn-btn" href="https://maps.apple.com/?q=Grand+Hyatt+Al+Khobar+Hotel+and+Residences" target="_blank" rel="noopener noreferrer"><i class="bi bi-compass" aria-hidden="true"></i><span>فتح في خرائط آبل</span></a>
                        <a class="vn-btn" href="https://www.hyatt.com/ar-AE/hotel/saudi-arabia/grand-hyatt-al-khobar/dmmgh" target="_blank" rel="noopener noreferrer"><i class="bi bi-box-arrow-up-right" aria-hidden="true"></i><span>موقع الفندق</span></a>
                    </div>
                </div>
                <div class="vn-stage">
                    <span class="vn-ring" aria-hidden="true"></span><span class="vn-ring" aria-hidden="true"></span><span class="vn-ring" aria-hidden="true"></span>
                    <div class="vn-plate"><img src="<%= ResolveUrl("~/Content/images/Home-Image/Grand Hyatt Alkhobar logo.svg") %>" alt="جراند حياة الخبر" width="1000" height="563" loading="lazy" decoding="async" /></div>
                </div>
            </div>
        </div>
    </section>
</asp:Content>
