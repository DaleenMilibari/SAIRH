<%@ Page Title="برنامج المؤتمر والمسارات - القمة السعودية للذكاء الاصطناعي في الأشعة" Language="C#" MasterPageFile="~/Ar_Sa/PublicAr.Master" AutoEventWireup="true" CodeBehind="Ceremony.aspx.cs" Inherits="AIE.Ar_Sa.Ceremony" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
</asp:Content>

<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <!-- Header -->
    <section class="py-5 simpler-main-bg" aria-label="ترويسة البرنامج والمسارات">
        <div class="container text-center pt-4 pb-2">
            <h1 class="text-white font-weight-bold display-4 mb-3">
                برنامج المؤتمر والمسارات العلمية
            </h1>
            <div style="width: 80px; height: 3px; background: linear-gradient(90deg, #38bdf8, #2563eb); margin: 0 auto; border-radius: 2px;"></div>
            
            <p class="text-secondary mx-auto mt-4" style="max-width: 780px; font-size: 1.2rem; line-height: 1.8;">
                استكشف المسارات العلمية التخصصية الثلاثة وجدول أعمال المؤتمر الشامل على مدار يومين، والذي يجمع رواد الذكاء الاصطناعي، وأطباء الأشعة، وقادة التعليم والابتكار الصحي.
            </p>
        </div>
    </section>

    <!-- 3 Specialized Summit Tracks (Consolidated Overview) -->
    <section class="py-5" id="tracks-overview" aria-label="المسارات العلمية">
        <div class="container">
            <div class="text-center mb-4">
                <h2 class="text-white font-weight-bold display-5 mb-2">المسارات العلمية التخصصية</h2>
                <div style="width: 60px; height: 3px; background: linear-gradient(90deg, #38bdf8, #2563eb); margin: 0 auto 16px; border-radius: 2px;"></div>
                <p class="text-muted mx-auto" style="max-width: 680px; font-size: 1rem;">
                    اختر أي مسار لتصفية جلسات الأجندة العلمية أدناه مباشرة.
                </p>
            </div>

            <div class="track-deck-grid mb-4" data-agenda="tracks" data-lang="ar"></div>
        </div>
    </section>

    <!-- Interactive Schedule Section -->
    <section class="py-5" id="program-schedule" aria-label="الأجندة التفاعلية">
        <div class="container program-container">
            <div class="text-center mb-4">
                <h2 class="text-white font-weight-bold display-5 mb-2">الجدول العلمي على مدار يومين</h2>
                <div style="width: 60px; height: 3px; background: linear-gradient(90deg, #38bdf8, #2563eb); margin: 0 auto 20px; border-radius: 2px;"></div>
            </div>

            <!-- Filled from Content/data/agenda.json -->
            <div data-agenda="programme" data-lang="ar"></div>
        </div>
    </section>

    <script src="<%= ResolveUrl("~/Content/js/agenda.js?v=20261213") %>"></script>
</asp:Content>
