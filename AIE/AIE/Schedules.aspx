<%@ Page Title="Exhibition - SAIRH 2027" Language="C#" MasterPageFile="~/Public.Master" AutoEventWireup="true" CodeBehind="Schedules.aspx.cs" Inherits="AIE.Schedules" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
</asp:Content>

<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <!-- Header -->
    <section class="py-5 simpler-main-bg pt-top" aria-label="Exhibition">
        <div class="container pt-wrap">
            <div class="pt-text">
                <span class="pt-label"><i class="bi bi-map" aria-hidden="true"></i> Exhibition</span>
                <h1 class="text-white">Exhibition</h1>
                <p class="text-secondary">An exhibition runs alongside the summit, bringing together medical technology providers, startups, research institutions and healthcare organizations.</p>
            </div>
            <div class="pt-art pt-floor" aria-hidden="true"><svg viewBox="0 0 360 200" direction="ltr"><rect class="hall" x="2" y="2" width="356" height="196" rx="16"/><path class="walk" d="M14 75H346M14 137H346M180 75V198"/><rect class="booth g" style="--i:0" x="14" y="14" width="96" height="52" rx="8"/><rect class="booth b" style="--i:1" x="122" y="14" width="62" height="52" rx="8"/><rect class="booth b" style="--i:2" x="196" y="14" width="62" height="52" rx="8"/><rect class="booth g" style="--i:3" x="270" y="14" width="76" height="52" rx="8"/><rect class="booth c" style="--i:4" x="14" y="84" width="62" height="44" rx="8"/><rect class="booth c" style="--i:5" x="88" y="84" width="62" height="44" rx="8"/><rect class="booth p" style="--i:6" x="210" y="84" width="62" height="44" rx="8"/><rect class="booth p" style="--i:7" x="284" y="84" width="62" height="44" rx="8"/><rect class="booth s" style="--i:8" x="14" y="146" width="130" height="40" rx="8"/><rect class="booth b" style="--i:9" x="216" y="146" width="62" height="40" rx="8"/><rect class="booth g" style="--i:10" x="290" y="146" width="56" height="40" rx="8"/><circle class="here" cx="180" cy="107" r="9"/></svg></div>
        </div>
    </section>

    <!-- Exhibition: what is settled, and who can take part -->
    <section class="py-5" aria-label="Exhibition">
        <div class="container">
            <div class="expo-meta-banner mb-4">
                <div class="expo-meta-item">
                    <div class="expo-meta-icon"><i class="bi bi-geo-alt" aria-hidden="true"></i></div>
                    <div>
                        <div class="text-white font-weight-bold">Venue</div>
                        <div class="text-secondary small">Grand Hyatt Alkhobar</div>
                    </div>
                </div>
                <div class="expo-meta-item">
                    <div class="expo-meta-icon"><i class="bi bi-calendar3" aria-hidden="true"></i></div>
                    <div>
                        <div class="text-white font-weight-bold">Dates</div>
                        <div class="text-secondary small">28–29 March 2027</div>
                    </div>
                </div>
                <div class="expo-meta-item">
                    <div class="expo-meta-icon"><i class="bi bi-journal-text" aria-hidden="true"></i></div>
                    <div>
                        <div class="text-white font-weight-bold">In the program</div>
                        <div class="text-secondary small">Exhibition, research posters and innovation showcase</div>
                    </div>
                </div>
            </div>

            <div class="pw-lead expo-lead">
                <h2>Exhibitor and booth details will be announced</h2>
                <p>The list of exhibitors and the floor plan will appear here once they are confirmed.</p>
            </div>

            <div class="pw-lead expo-who" id="who">
                <h2>Who can exhibit</h2>
            </div>
            <div class="pavilion-grid">
                <div class="pavilion-card">
                    <div class="pavilion-icon-box"><i class="bi bi-globe" aria-hidden="true"></i></div>
                    <div>
                        <h3 class="pavilion-title">AI &amp; Radiology Companies</h3>
                        <p class="pavilion-desc">Diagnostic software, imaging equipment and workflow tools.</p>
                    </div>
                </div>
                <div class="pavilion-card">
                    <div class="pavilion-icon-box"><i class="bi bi-rocket-takeoff" aria-hidden="true"></i></div>
                    <div>
                        <h3 class="pavilion-title">Digital Health Startups</h3>
                        <p class="pavilion-desc">New products for medical imaging and patient care.</p>
                    </div>
                </div>
                <div class="pavilion-card">
                    <div class="pavilion-icon-box"><i class="bi bi-mortarboard" aria-hidden="true"></i></div>
                    <div>
                        <h3 class="pavilion-title">Universities &amp; Research Centers</h3>
                        <p class="pavilion-desc">Research projects, clinical data and pilot studies.</p>
                    </div>
                </div>
                <div class="pavilion-card">
                    <div class="pavilion-icon-box"><i class="bi bi-bank" aria-hidden="true"></i></div>
                    <div>
                        <h3 class="pavilion-title">National Organizations</h3>
                        <p class="pavilion-desc">Government and regulatory bodies working in health, data and artificial intelligence.</p>
                    </div>
                </div>
                <div class="pavilion-card">
                    <div class="pavilion-icon-box"><i class="bi bi-lightbulb" aria-hidden="true"></i></div>
                    <div>
                        <h3 class="pavilion-title">Healthcare Innovators</h3>
                        <p class="pavilion-desc">Clinicians, biomedical engineers and data scientists with ideas for radiology.</p>
                    </div>
                </div>
                <div class="pavilion-card">
                    <div class="pavilion-icon-box"><i class="bi bi-heart-pulse" aria-hidden="true"></i></div>
                    <div>
                        <h3 class="pavilion-title">Non-Profit Organizations</h3>
                        <p class="pavilion-desc">Scientific societies and foundations focused on patient safety and quality of care.</p>
                    </div>
                </div>
            </div>

            <div class="pw-role">
                <h3>Exhibit at the summit</h3>
                <p>Tell us about your organization and what you would like to show.</p>
                <a class="pw-cta" href="ContactUs">Ask about exhibiting <i class="bi bi-arrow-right" aria-hidden="true"></i></a>
            </div>
        </div>
    </section>

    <script src="<%= ResolveUrl("~/Content/js/page-tops.js?v=20261225") %>" defer></script>
</asp:Content>
