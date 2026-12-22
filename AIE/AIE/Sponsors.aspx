<%@ Page Title="Partners - SAIRH 2027" Language="C#" MasterPageFile="~/Public.Master" AutoEventWireup="true" CodeBehind="Sponsors.aspx.cs" Inherits="AIE.Sponsors" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
</asp:Content>

<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <!-- Header -->
    <section class="py-5 simpler-main-bg pt-top" aria-label="Partners Header">
        <div class="container pt-wrap">
            <div class="pt-text">
                <span class="pt-label"><i class="bi bi-building" aria-hidden="true"></i> Partnership opportunities</span>
                <h1 class="text-white">Summit Partners</h1>
                <p class="text-secondary">The Summit aims to establish strategic alliances with national authorities, innovation hubs, academic institutions, and leading industry partners to ensure scientific excellence, regulatory alignment, and sustainable impact.</p>
            </div>
            <div class="pt-art pt-orbit" aria-hidden="true"><svg viewBox="0 0 360 210" direction="ltr"><path d="M180 105L62 36M180 105L298 36M180 105L62 174M180 105L298 174"/></svg><span class="pt-hub" style="--i:0"><img src="<%= ResolveUrl("~/Content/images/brand/sairh-mark.svg") %>" alt="" width="56" height="56" /></span><span class="pt-logo p0" style="--i:1" data-name="Government" data-to="pw-gov"><i class="bi bi-bank"></i></span><span class="pt-logo p1" style="--i:2" data-name="Innovation" data-to="pw-eco"><i class="bi bi-lightbulb"></i></span><span class="pt-logo p4" style="--i:3" data-name="Academia" data-to="pw-aca"><i class="bi bi-mortarboard"></i></span><span class="pt-logo p5" style="--i:4" data-name="Industry" data-to="pw-ind"><i class="bi bi-cpu"></i></span></div>
        </div>
    </section>

    <!-- Partners Blocks -->
    <section class="py-5" aria-label="Partner Ecosystem">
        <div class="container">
            <div class="pw-lead">
                <h2>Partners will be announced</h2>
                <p>The summit is building partnerships in four areas. Names appear here once agreements are confirmed.</p>
            </div>
            <ul class="pw-grid">
                <li class="pw-cat" id="pw-gov"><i class="bi bi-bank" aria-hidden="true"></i><h3>National Authorities &amp; Government Partners</h3><p>Government bodies and regulators working on health, data and artificial intelligence.</p></li>
                <li class="pw-cat" id="pw-eco"><i class="bi bi-lightbulb" aria-hidden="true"></i><h3>National Innovation &amp; Technology Ecosystem</h3><p>Innovation hubs, technology companies and programs that support new ideas.</p></li>
                <li class="pw-cat" id="pw-aca"><i class="bi bi-mortarboard" aria-hidden="true"></i><h3>Academic &amp; Research Institutions</h3><p>Universities, research centers and colleges of medicine, medical sciences, engineering and computer science.</p></li>
                <li class="pw-cat" id="pw-ind"><i class="bi bi-cpu" aria-hidden="true"></i><h3>Industry &amp; Medical Technology Partners</h3><p>Medical device and imaging companies, and providers of AI and digital health solutions.</p></li>
            </ul>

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
    <script src="<%= ResolveUrl("~/Content/js/page-tops.js?v=20261225") %>" defer></script>
</asp:Content>
