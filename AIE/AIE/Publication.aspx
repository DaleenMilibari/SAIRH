<%@ Page Title="Conference Track Overview - SAIRH 2027" Language="C#" MasterPageFile="~/Public.Master" AutoEventWireup="true" CodeBehind="Publication.aspx.cs" Inherits="AIE.Publication" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
</asp:Content>

<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <!-- Header -->
    <section class="py-5 simpler-main-bg pt-top" aria-label="Tracks Header">
        <div class="container pt-wrap">
            <div class="pt-text">
                <span class="pt-label"><i class="bi bi-grid-3x3-gap" aria-hidden="true"></i> Three parallel tracks</span>
                <h1 class="text-white">Conference Track Overview</h1>
                <p class="text-secondary">Explore the three specialized summit tracks uniting artificial intelligence pioneers, clinical imaging specialists, and healthcare education leaders.</p>
            </div>
            <div class="pt-art pt-rings" aria-hidden="true"><svg viewBox="0 0 360 210" direction="ltr"><g class="r-a" style="--i:0"><circle cx="122" cy="76" r="66"/><text x="100" y="79">A</text></g><g class="r-b" style="--i:1"><circle cx="238" cy="76" r="66"/><text x="260" y="79">B</text></g><g class="r-c" style="--i:2"><circle cx="180" cy="134" r="66"/><text x="180" y="177">C</text></g></svg></div>
        </div>
    </section>

    <!-- 3 Tracks Interactive Deck -->
    <section class="py-5" aria-label="Track Cards">
        <div class="container">
            <div class="tk-grid">
                <article class="tk" data-t="A">
                    <div class="tk-head"><span class="tk-letter" aria-hidden="true">A</span><span class="tk-id"><b>Track A</b><small>Hall 1A</small></span></div>
                    <h3 class="tk-title">Artificial Intelligence, Digital Technology Transformation &amp; RadBix</h3>
                    <p class="tk-line">How AI and digital transformation reach everyday radiology.</p>
                    <ul class="tk-topics"><li>AI in imaging</li><li>Data ecosystems</li><li>RadBix platform</li><li>Workflow automation</li><li>Cybersecurity</li><li>National AI frameworks</li></ul>
                    <div class="tk-foot">
                        <p class="tk-count" data-count="A">&nbsp;</p>
                        <a class="tk-go" href="Ceremony?track=A">View Track A program <i class="bi bi-arrow-right" aria-hidden="true"></i></a>
                    </div>
                </article>
                <article class="tk" data-t="B">
                    <div class="tk-head"><span class="tk-letter" aria-hidden="true">B</span><span class="tk-id"><b>Track B</b><small>Hall 2B</small></span></div>
                    <h3 class="tk-title">Advanced Clinical Radiology</h3>
                    <p class="tk-line">Clinical imaging in every modality, updated to 2026 standards.</p>
                    <ul class="tk-topics"><li>MRI</li><li>CT</li><li>Ultrasound</li><li>X-ray</li><li>Interventional (IVR)</li><li>Nuclear medicine</li><li>Mammography</li></ul>
                    <div class="tk-foot">
                        <p class="tk-count" data-count="B">&nbsp;</p>
                        <a class="tk-go" href="Ceremony?track=B">View Track B program <i class="bi bi-arrow-right" aria-hidden="true"></i></a>
                    </div>
                </article>
                <article class="tk" data-t="C">
                    <div class="tk-head"><span class="tk-letter" aria-hidden="true">C</span><span class="tk-id"><b>Track C</b><small>Hall 3C</small></span></div>
                    <h3 class="tk-title">Education, Quality, Research &amp; Innovation</h3>
                    <p class="tk-line">Research, quality and training that move the profession forward.</p>
                    <ul class="tk-topics"><li>Research methods</li><li>High-impact publishing</li><li>Quality standards</li><li>Simulation training</li><li>Innovation labs</li></ul>
                    <div class="tk-foot">
                        <p class="tk-count" data-count="C">&nbsp;</p>
                        <a class="tk-go" href="Ceremony?track=C">View Track C program <i class="bi bi-arrow-right" aria-hidden="true"></i></a>
                    </div>
                </article>
            </div>
        </div>
    </section>
    <script src="<%= ResolveUrl("~/Content/js/track-cards.js?v=20270201") %>" defer data-src="<%= ResolveUrl("~/Content/data/agenda.json?v=20261221") %>"></script>
    <script src="<%= ResolveUrl("~/Content/js/page-tops.js?v=20270207") %>" defer></script>
</asp:Content>
