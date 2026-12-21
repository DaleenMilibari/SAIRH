<%@ Page Title="Summit Partners - SAIRH 2027" Language="C#" MasterPageFile="~/Public.Master" AutoEventWireup="true" CodeBehind="Sponsors.aspx.cs" Inherits="AIE.Sponsors" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
</asp:Content>

<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <!-- Header -->
    <section class="py-5 simpler-main-bg pt-top" aria-label="Partners Header">
        <div class="container pt-wrap">
            <div class="pt-text">
                <span class="pt-label"><i class="bi bi-building" aria-hidden="true"></i> National &amp; industry partners</span>
                <h1 class="text-white">Summit Partners</h1>
                <p class="text-secondary">The Summit aims to establish strategic alliances with national authorities, innovation hubs, academic institutions, and leading industry partners to ensure scientific excellence, regulatory alignment, and sustainable impact.</p>
            </div>
            <div class="pt-art pt-orbit" aria-hidden="true"><svg viewBox="0 0 360 210" direction="ltr"><path d="M180 105L62 36M180 105L298 36M180 105H42M180 105H318M180 105L62 174M180 105L298 174"/></svg><span class="pt-hub" style="--i:0"><img src="<%= ResolveUrl("~/Content/images/brand/sairh-mark.svg") %>" alt="" width="56" height="56" /></span><span class="pt-logo p0" style="--i:1"><img src="<%= ResolveUrl("~/Content/images/partners/ruaa.webp") %>" alt="" width="84" height="42" /></span><span class="pt-logo p1" style="--i:2"><img src="<%= ResolveUrl("~/Content/images/partners/sdaia.webp") %>" alt="" width="84" height="42" /></span><span class="pt-logo p2" style="--i:3"><img src="<%= ResolveUrl("~/Content/images/partners/ge.webp") %>" alt="" width="84" height="42" /></span><span class="pt-logo p3" style="--i:4"><img src="<%= ResolveUrl("~/Content/images/partners/aramco-digital.webp") %>" alt="" width="84" height="42" /></span><span class="pt-logo p4" style="--i:5"><img src="<%= ResolveUrl("~/Content/images/partners/philips.webp") %>" alt="" width="84" height="42" /></span><span class="pt-logo p5" style="--i:6"><img src="<%= ResolveUrl("~/Content/images/brand/iau-logo.svg") %>" alt="" width="84" height="42" /></span></div>
        </div>
    </section>

    <!-- Partners Blocks -->
    <section class="py-5" aria-label="Partner Ecosystem">
        <div class="container">
            <div class="pw">
                <div class="pw-row">
                    <div class="pw-head"><h2>National Authorities &amp; Government Partners</h2><p>9 partners</p></div>
                    <div class="pw-body">
                        <ul class="pw-logos" style="--n: 3">
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/ruaa.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>RUAA</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/rdia.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>Research, Development and Innovation Authority (RDIA)</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/dga.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>Digital Government Authority (DGA)</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/aramco-digital.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>Aramco Digital</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/moh-seha.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>Virtual Health Hospital, Ministry of Health</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/nca.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>Saudi National Cybersecurity Authority</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/saso.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>Saudi Standards, Metrology and Quality Organization (SASO)</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/sfda.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>Saudi Food and Drug Authority (SFDA)</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/nrrc.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>Nuclear and Radiological Regulatory Commission (NRRC)</span></li>
                        </ul>
                    </div>
                </div>
                <div class="pw-row">
                    <div class="pw-head"><h2>National Innovation &amp; Technology Ecosystem</h2><p>3 partners</p></div>
                    <div class="pw-body">
                        <ul class="pw-logos" style="--n: 3">
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/dtv.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>Dhahran Techno Valley</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/kacst.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>King Abdulaziz City for Science and Technology (KACST)</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/alsharqi.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>AlSharqi Chamber</span></li>
                        </ul>
                    </div>
                </div>
                <div class="pw-row">
                    <div class="pw-head"><h2>Academic &amp; Research Institutions</h2><p>4 partners</p></div>
                    <div class="pw-body">
                        <ul class="pw-logos" style="--n: 4">
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/kfupm.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>King Fahd University of Petroleum and Minerals (KFUPM)</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/sdaia.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>Saudi Data and AI Authority (SDAIA)</span></li>
                            <li><img class="wide" src="<%= ResolveUrl("~/Content/images/brand/iau-logo.svg") %>" alt="" width="400" height="200" loading="lazy" /><span>Imam Abdulrahman Bin Faisal University</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/quality-of-life.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>Quality of Life Program</span></li>
                        </ul>
                        <ul class="pw-also"><li>University Research Centers &amp; Colleges</li><li>Colleges of Computer Science</li><li>Colleges of Engineering</li><li>Colleges of Medical Sciences</li><li>Colleges of Medicine</li></ul>
                    </div>
                </div>
                <div class="pw-row">
                    <div class="pw-head"><h2>Industry &amp; Medical Technology Partners</h2><p>3 partners</p></div>
                    <div class="pw-body">
                        <ul class="pw-logos" style="--n: 3">
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/ge.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>GE HealthCare</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/philips.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>Philips Healthcare</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/siemens.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>Siemens Healthineers</span></li>
                        </ul>
                        <ul class="pw-also"><li>Medical Device &amp; Imaging Technology Companies</li><li>AI &amp; Digital Health Solution Providers</li></ul>
                    </div>
                </div>
            </div>

            <div class="pw-role">
                <h3>Role of Strategic Alliances</h3>
                <p>These alliances will support the Summit through:</p>
                <ul>
                    <li><i class="bi bi-radioactive" aria-hidden="true"></i><span>Scientific collaboration and content contribution.</span></li>
                    <li><i class="bi bi-shield-check" aria-hidden="true"></i><span>Policy and regulatory alignment.</span></li>
                    <li><i class="bi bi-display" aria-hidden="true"></i><span>Technology showcases and live demonstrations.</span></li>
                    <li><i class="bi bi-rocket-takeoff" aria-hidden="true"></i><span>Innovation and startup engagement.</span></li>
                    <li><i class="bi bi-award" aria-hidden="true"></i><span>Research partnerships and future initiatives.</span></li>
                </ul>
                <a class="pw-cta" href="ContactUs">Become a partner <i class="bi bi-arrow-right" aria-hidden="true"></i></a>
            </div>
        </div>
    </section>
    <script src="<%= ResolveUrl("~/Content/js/page-tops.js?v=20270207") %>" defer></script>
    <script src="<%= ResolveUrl("~/Content/js/ribbon.js?v=20270210") %>" defer></script>
</asp:Content>
