<%@ Page Title="Program & Tracks - SAIRH 2027" Language="C#" MasterPageFile="~/Public.Master" AutoEventWireup="true" CodeBehind="Ceremony.aspx.cs" Inherits="AIE.Ceremony" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
</asp:Content>

<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <!-- Header -->
    <section class="py-5 simpler-main-bg pt-top" aria-label="Program &amp; Tracks Header">
        <div class="container pt-wrap">
            <div class="pt-text">
                <span class="pt-label"><i class="bi bi-calendar3" aria-hidden="true"></i> 28–29 March 2027</span>
                <h1 class="text-white">Program &amp; Tracks</h1>
                <p class="text-secondary">Explore the three summit tracks and the two-day agenda, bringing together AI researchers, imaging specialists and healthcare educators. <span data-preliminary>The program is preliminary and subject to change.</span></p>
            </div>
            <div class="pt-art pt-leaves" aria-hidden="true"><div class="pt-leaf" style="--i:0"><span class="pt-month">March</span><b>28</b><span class="pt-shape"><i class="tracks" style="--h:27px"><u></u><u></u><u></u></i><i class="break" style="--h:9px"></i><i class="tracks" style="--h:18px"><u></u><u></u><u></u></i><i class="break" style="--h:18px"></i><i class="show" style="--h:36px"></i><i class="break" style="--h:18px"></i></span></div><div class="pt-leaf" style="--i:1"><span class="pt-month">March</span><b>29</b><span class="pt-shape"><i class="all" style="--h:8px"></i><i class="all" style="--h:22px"></i><i class="break" style="--h:9px"></i><i class="tracks" style="--h:27px"><u></u><u></u><u></u></i><i class="break" style="--h:18px"></i><i class="show" style="--h:22px"></i><i class="all" style="--h:18px"></i></span></div></div>
        </div>
    </section>

    <!-- 3 Specialized Summit Tracks (Consolidated Overview) -->
    <section class="py-5" id="tracks-overview" aria-label="Summit tracks">
        <div class="container">
            <div class="text-center mb-4">
                <h2 class="text-white font-weight-bold display-5 mb-2">Specialized Summit Tracks</h2>
                <div style="width: 60px; height: 3px; background: linear-gradient(90deg, #38bdf8, #2563eb); margin: 0 auto 16px; border-radius: 2px;"></div>
                <p class="text-muted mx-auto" style="max-width: 680px; font-size: 1rem;">
                    Choose a track to see its sessions below.
                </p>
            </div>

            <div class="tk-grid">
                <article class="tk" data-t="A">
                    <div class="tk-head"><span class="tk-letter" aria-hidden="true">A</span><span class="tk-id"><b>Track A</b><small>Hall 1A</small></span></div>
                    <h3 class="tk-title">Digital Track</h3>
                    <p class="tk-line">Artificial intelligence, digital transformation and RadBix in everyday radiology.</p>
                    <ul class="tk-topics"><li>AI and digital transformation</li><li>AI in medical imaging</li><li>AI in healthcare</li><li>Health data and advanced analytics</li><li>Cybersecurity and data governance</li><li>Generative AI applications</li></ul>
                    <div class="tk-foot">
                        <p class="tk-count" data-count="A">&nbsp;</p>
                        <button type="button" class="tk-go" data-act="filterTrackAndScroll" data-arg="track-a">View Track A sessions <i class="bi bi-arrow-down" aria-hidden="true"></i></button>
                    </div>
                </article>
                <article class="tk" data-t="B">
                    <div class="tk-head"><span class="tk-letter" aria-hidden="true">B</span><span class="tk-id"><b>Track B</b><small>Hall 2B</small></span></div>
                    <h3 class="tk-title">Advanced Clinical Radiology</h3>
                    <p class="tk-line">Advances in clinical imaging across every modality.</p>
                    <ul class="tk-topics"><li>Advanced MRI</li><li>CT</li><li>AI in clinical radiology</li><li>Interventional radiology</li><li>Neuroimaging</li><li>Nuclear medicine</li></ul>
                    <div class="tk-foot">
                        <p class="tk-count" data-count="B">&nbsp;</p>
                        <button type="button" class="tk-go" data-act="filterTrackAndScroll" data-arg="track-b">View Track B sessions <i class="bi bi-arrow-down" aria-hidden="true"></i></button>
                    </div>
                </article>
                <article class="tk" data-t="C">
                    <div class="tk-head"><span class="tk-letter" aria-hidden="true">C</span><span class="tk-id"><b>Track C</b><small>Hall 3C</small></span></div>
                    <h3 class="tk-title">Health Innovation Track</h3>
                    <p class="tk-line">Education, quality, research and innovation that move the profession forward.</p>
                    <ul class="tk-topics"><li>Health innovation</li><li>Health entrepreneurship</li><li>Startups</li><li>AI-supported medical education</li><li>Research and scientific publishing</li><li>Emerging health innovations and technologies</li></ul>
                    <div class="tk-foot">
                        <p class="tk-count" data-count="C">&nbsp;</p>
                        <button type="button" class="tk-go" data-act="filterTrackAndScroll" data-arg="track-c">View Track C sessions <i class="bi bi-arrow-down" aria-hidden="true"></i></button>
                    </div>
                </article>
            </div>
        </div>
    </section>

    <!-- Interactive Schedule Section -->
    <section class="py-5" id="program-schedule" data-src="<%= ResolveUrl("~/api/content/agenda") %>" data-photos="<%= ResolveUrl("~/Content/images/speakers/") %>" aria-label="Interactive Scientific Agenda">
        <div class="container">
            <h2 class="ag-heading">2-Day Scientific Agenda</h2>
            <div id="agenda" class="ag"><p class="ag-failed">…</p></div>
        </div>
    </section>

    <script src="<%= ResolveUrl("~/Content/js/program-agenda.js?v=20261226") %>" defer></script>
    <script src="<%= ResolveUrl("~/Content/js/track-cards.js?v=20261226") %>" defer data-src="<%= ResolveUrl("~/api/content/agenda") %>"></script>
    <script src="<%= ResolveUrl("~/Content/js/page-tops.js?v=20261225") %>" defer></script>
</asp:Content>
