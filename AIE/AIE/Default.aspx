<%@ Page Title="Saudi AI Summit in Radiology and Health Innovation" Language="C#" MasterPageFile="~/Public.Master" AutoEventWireup="true" CodeBehind="Default.aspx.cs" Inherits="AIE.Default" %>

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
    <div class="gl-hero" id="glHero" role="region" aria-label="SAIRH 2027 introduction">
        <canvas class="gl-canvas" aria-hidden="true"></canvas>
        <div class="container gl-grid">
            <div class="gl-copy">
                <h1 class="gl-title">Saudi AI Summit <small>in Radiology and Health Innovation</small></h1>
                <ul class="gl-meta">
                    <li><i class="bi bi-calendar3" aria-hidden="true"></i><span>28 – 29 March 2027</span></li>
                    <li><i class="bi bi-geo-alt" aria-hidden="true"></i><span>Grand Hyatt Alkhobar</span></li>
                </ul>
                <div class="gl-cta">
                    <a href="#qr-section" class="gl-app"><i class="bi bi-phone" aria-hidden="true"></i><span><b>The SAIRH app</b><small>Your pass, program and Research Passport</small></span></a>
                    <a href="Ceremony" class="gl-link">Program &amp; Tracks</a>
                </div>
                <div class="gl-clock" role="timer" aria-label="Countdown to Summit Opening">
                    <p class="gl-clockCap">Countdown to the summit</p>
                    <div class="gl-tiles">
                        <div class="gl-t gl-days"><b class="gl-n hero-countdown-num hero-countdown-days">--</b><small>Days</small></div>
                        <div class="gl-t"><b class="gl-n hero-countdown-num hero-countdown-hours">--</b><small>Hours</small></div>
                        <div class="gl-t"><b class="gl-n hero-countdown-num hero-countdown-minutes">--</b><small>Minutes</small></div>
                        <div class="gl-t"><b class="gl-n hero-countdown-num hero-countdown-seconds">--</b><small>Seconds</small></div>
                    </div>
                    <p class="gl-liveNote" hidden>The summit is live now</p>
                </div>
            </div>
            <div class="gl-phone pd" id="pd" data-lang="en" data-base="<%= ResolveUrl("~/Content/images/phone/") %>" role="group" aria-label="Try the SAIRH app: tap the bottom bar">
                <div class="pd-stage">
                    <div class="pd-ground" aria-hidden="true"></div>
                    <div class="pd-float">
                        <div class="pd-body">
                            <div class="pd-front">
                                <div class="pd-screen">
                                    <img class="pd-img on" src="<%= ResolveUrl("~/Content/images/phone/en-home.webp") %>" alt="SAIRH app, Home screen" width="585" height="1266" decoding="async" draggable="false" />
                                    <div class="pd-count" aria-hidden="true"><b></b><b></b><b></b></div>
                                    <div class="pd-hits"></div>
                                    <div class="pd-ring" aria-hidden="true"></div>
                                    <div class="pd-note" role="status" aria-live="polite"><img src="<%= ResolveUrl("~/Content/images/phone/app-icon.svg") %>" alt="" /><div><p class="pd-nh"><b>SAIRH</b><span>now</span></p><p class="pd-nt"></p></div></div>
                                </div>
                                <span class="pd-glare" aria-hidden="true"></span>
                            </div>
                        </div>
                    </div>
                </div>
                <p class="pd-cap">A preview of the app. Tap to look around.</p>
                <p class="pd-sr" role="status" aria-live="polite"></p>
            </div>
        </div>
        <div class="gl-bar">
            <div class="container gl-strip">
                <ul class="gl-tracks">
                    <li><a href="Ceremony#tracks-overview" data-light="a"><small>Track A</small><b>Digital Track</b></a></li>
                    <li><a href="Ceremony#tracks-overview" data-light="b"><small>Track B</small><b>Advanced Clinical Radiology</b></a></li>
                    <li><a href="Ceremony#tracks-overview" data-light="c"><small>Track C</small><b>Health Innovation Track</b></a></li>
                </ul>
            </div>
        </div>
    </div>
    <div class="gl-sticky"><a href="#qr-section"><i class="bi bi-phone" aria-hidden="true"></i><b>The SAIRH app</b></a></div>

    <!-- Royal vision (was slide 3 of the old hero slider) -->
    <section class="py-5" id="royal-vision" aria-label="Royal vision">
        <div class="container">
            <div class="royal-quote-wrapper">
                                        <div class="royal-portrait-frame">
                                            <img loading="lazy" decoding="async" src="<%= ResolveUrl("~/Content/images/mbs-portrait.jpg") %>" alt="HRH Crown Prince Mohammed bin Salman" class="royal-portrait-img" />
                                        </div>
                                        <div class="royal-content-col">
                                            <div class="royal-quote-box">
                                                <i class="bi bi-quote royal-quote-icon"></i>
                                                <blockquote class="royal-quote-text">
                                                    “I invite you all to work in a spirit of cooperation to shape the future of artificial intelligence in a way that serves all societies, prioritizes collaboration over competition, and focuses on reliable and responsible ways of AI’s uses and applications to serve humanity.”
                                                </blockquote>
                                            </div>
                                            <div class="royal-attribution">
                                                <h3 class="royal-author-name">
                                                    HRH Crown Prince Mohammed bin Salman bin Abdulaziz Al Saud
                                                </h3>
                                                <div class="royal-author-title">
                                                    <span><span class="d-block">Crown Prince and Prime Minister</span><span class="d-block">Chairman of the Board of Directors of the Saudi Data and AI Authority</span></span>
                                                </div>
                                                <p class="royal-source">From His Royal Highness’s address to the Global AI Summit, Riyadh, October 2020</p>
                                            </div>
                                        </div>
                                    </div>
        </div>
    </section>

    <!-- Live Summit Session Hub: Content/js/hub.js reads Content/data/agenda.json (built by tools/sync-agenda.mjs) -->
    <section id="dashboard-section" class="hub" aria-labelledby="hubTitle" data-lang="en"
             data-src="<%= ResolveUrl("~/api/content/agenda") %>"
             data-photos="<%= ResolveUrl("~/Content/images/speakers/") %>" data-program="Ceremony">
        <div class="container">
            <div class="hub-head">
                <h2 class="hub-h" id="hubTitle">Live Summit Session Hub</h2>
                <p class="hub-lead">What is on now in each hall, what comes next, and the whole day at a glance. All times are Riyadh time. <span data-preliminary>The program is preliminary and subject to change.</span></p>
            </div>
            <div class="hub-body"></div>
            <p class="hub-fallback" hidden>The live schedule could not load. <a href="Ceremony">Open the full program</a>.</p>
            <noscript><p class="hub-fallback">The live schedule needs JavaScript. <a href="Ceremony">Open the full program</a>.</p><style>.hub .hub-body{min-height:0 !important}</style></noscript>
        </div>
    </section>

    <!-- Aims and alignment with Vision 2030: a rail that fills as you read (Content/css/home-sections.css, home-sections.js) -->
    <section class="hx vx" aria-labelledby="aimsTitle">
        <div class="container">
            <div class="vx-grid">
                <div class="vx-intro">
                    <div class="hx-head">
                        <h2 class="hx-h" id="aimsTitle">Aims &amp; Alignment with Saudi Vision 2030</h2>
                        <p class="hx-lead">Five aims guide the summit, from AI-driven diagnostic imaging to a workforce ready for what comes next.</p>
                    </div>
                </div>
                <ol class="vx-rail">
                    <li class="vx-item">
                        <span class="vx-node" aria-hidden="true"><i class="bi bi-heart-pulse"></i></span>
                        <div class="vx-body"><div class="vx-t" role="heading" aria-level="3">AI-Driven Diagnostic Imaging</div><p class="vx-p">Enhance healthcare innovation through AI-driven diagnostic imaging.</p></div>
                    </li>
                    <li class="vx-item">
                        <span class="vx-node" aria-hidden="true"><i class="bi bi-gear"></i></span>
                        <div class="vx-body"><div class="vx-t" role="heading" aria-level="3">Workflow Transformation</div><p class="vx-p">Support national digital transformation in radiology workflows.</p></div>
                    </li>
                    <li class="vx-item">
                        <span class="vx-node" aria-hidden="true"><i class="bi bi-globe"></i></span>
                        <div class="vx-body"><div class="vx-t" role="heading" aria-level="3">Global Collaborations</div><p class="vx-p">Strengthen global collaborations with leading radiology &amp; AI institutions.</p></div>
                    </li>
                    <li class="vx-item">
                        <span class="vx-node" aria-hidden="true"><i class="bi bi-radioactive"></i></span>
                        <div class="vx-body"><div class="vx-t" role="heading" aria-level="3">Research &amp; AI Development</div><p class="vx-p">Advance research, innovation, and AI development across healthcare.</p></div>
                    </li>
                    <li class="vx-item">
                        <span class="vx-node" aria-hidden="true"><i class="bi bi-people"></i></span>
                        <div class="vx-body"><div class="vx-t" role="heading" aria-level="3">Future-Ready Workforce</div><p class="vx-p">Build a future-ready workforce of radiologists, technologists, and data scientists.</p></div>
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
                        <h2 class="hx-h" id="getAppTitle">The SAIRH app</h2>
                        <p class="hx-lead">Your pass, the program and the Research Passport, in one app.</p>
                    </div>
                    <p class="dx-soon" data-app><i class="bi bi-phone" aria-hidden="true"></i> Coming soon to the App Store and Google Play</p>
                </div>
                <div class="dx-phones">
                    <div class="dx-ph one"><img src="<%= ResolveUrl("~/Content/images/phone/en-pass.webp") %>" alt="The Pass screen of the SAIRH app" width="585" height="1266" loading="lazy" decoding="async" /></div>
                    <div class="dx-ph two"><img src="<%= ResolveUrl("~/Content/images/phone/en-program.webp") %>" alt="The Program screen of the SAIRH app" width="585" height="1266" loading="lazy" decoding="async" /></div>
                </div>
            </div>
        </div>
    </section>

    <!-- Venue -->
    <section class="hx vn" aria-labelledby="venueTitle">
        <div class="container">
            <div class="vn-panel">
                <div class="vn-text">
                    <div class="hx-head"><h2 class="hx-h" id="venueTitle">Venue</h2></div>
                    <p class="vn-when"><i class="bi bi-calendar3" aria-hidden="true"></i><span>28–29 March 2027</span></p>
                    <div class="vn-name">Grand Hyatt Alkhobar Hotel and Residences</div>
                    <p class="vn-addr"><i class="bi bi-geo-alt" aria-hidden="true"></i><span>Al Olaya, Alkhobar, Eastern Province, Kingdom of Saudi Arabia</span></p>
                    <div class="vn-actions">
                        <a class="vn-btn main" href="https://www.google.com/maps/search/?api=1&amp;query=Grand%20Hyatt%20Al%20Khobar%20Hotel%20and%20Residences&amp;query_place_id=ChIJKS1tEufnST4Reeh6nV9_cOo" target="_blank" rel="noopener noreferrer"><i class="bi bi-map" aria-hidden="true"></i><span>Open in Google Maps</span></a>
                        <a class="vn-btn" href="https://maps.apple.com/?q=Grand+Hyatt+Al+Khobar+Hotel+and+Residences" target="_blank" rel="noopener noreferrer"><i class="bi bi-compass" aria-hidden="true"></i><span>Open in Apple Maps</span></a>
                        <a class="vn-btn" href="https://www.hyatt.com/en-US/hotel/saudi-arabia/grand-hyatt-al-khobar/dmmgh" target="_blank" rel="noopener noreferrer"><i class="bi bi-box-arrow-up-right" aria-hidden="true"></i><span>Hotel website</span></a>
                    </div>
                </div>
                <div class="vn-stage">
                    <span class="vn-ring" aria-hidden="true"></span><span class="vn-ring" aria-hidden="true"></span><span class="vn-ring" aria-hidden="true"></span>
                    <div class="vn-plate"><img src="<%= ResolveUrl("~/Content/images/Home-Image/Grand Hyatt Alkhobar logo.svg") %>" alt="Grand Hyatt Alkhobar" width="1000" height="563" loading="lazy" decoding="async" /></div>
                </div>
            </div>
        </div>
    </section>
</asp:Content>
