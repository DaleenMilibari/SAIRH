<%@ Page Title="برنامج المؤتمر والمسارات - القمة السعودية للذكاء الاصطناعي في الأشعة" Language="C#" MasterPageFile="~/Ar_Sa/PublicAr.Master" AutoEventWireup="true" CodeBehind="Ceremony.aspx.cs" Inherits="AIE.Ar_Sa.Ceremony" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
</asp:Content>

<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <!-- Header -->
    <section class="py-5 simpler-main-bg pt-top" aria-label="ترويسة البرنامج والمسارات">
        <div class="container pt-wrap">
            <div class="pt-text">
                <span class="pt-label"><i class="bi bi-calendar3" aria-hidden="true"></i> 28–29 مارس 2027</span>
                <h1 class="text-white">برنامج المؤتمر والمسارات العلمية</h1>
                <p class="text-secondary">استكشف المسارات العلمية التخصصية الثلاثة وجدول أعمال المؤتمر الشامل على مدار يومين، والذي يجمع رواد الذكاء الاصطناعي، وأطباء الأشعة، وقادة التعليم والابتكار الصحي.</p>
            </div>
            <div class="pt-art pt-leaves" aria-hidden="true"><div class="pt-leaf" style="--i:0"><span class="pt-month">مارس</span><b>28</b><span class="pt-shape"><i class="tracks" style="--h:27px"><u></u><u></u><u></u></i><i class="break" style="--h:9px"></i><i class="tracks" style="--h:18px"><u></u><u></u><u></u></i><i class="break" style="--h:18px"></i><i class="show" style="--h:36px"></i><i class="break" style="--h:18px"></i></span></div><div class="pt-leaf" style="--i:1"><span class="pt-month">مارس</span><b>29</b><span class="pt-shape"><i class="all" style="--h:8px"></i><i class="all" style="--h:22px"></i><i class="break" style="--h:9px"></i><i class="tracks" style="--h:27px"><u></u><u></u><u></u></i><i class="break" style="--h:18px"></i><i class="show" style="--h:22px"></i><i class="all" style="--h:18px"></i></span></div></div>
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

            <div class="tk-grid">
                <article class="tk" data-t="A">
                    <div class="tk-head"><span class="tk-letter" aria-hidden="true">A</span><span class="tk-id"><b>المسار A</b><small>القاعة 1A</small></span></div>
                    <h3 class="tk-title">الذكاء الاصطناعي، والتحول الرقمي التكنولوجي، وRadBix</h3>
                    <p class="tk-line">كيف يصل الذكاء الاصطناعي والتحول الرقمي إلى العمل اليومي في الأشعة.</p>
                    <ul class="tk-topics"><li>الذكاء الاصطناعي في التصوير</li><li>أنظمة البيانات البيئية</li><li>منظومة RadBix</li><li>أتمتة سير العمل</li><li>الأمن السيبراني</li><li>أطر العمل الوطنية</li></ul>
                    <div class="tk-foot">
                        <p class="tk-count" data-count="A">&nbsp;</p>
                        <button type="button" class="tk-go" data-act="filterTrackAndScroll" data-arg="track-a">عرض جلسات المسار A <i class="bi bi-arrow-down" aria-hidden="true"></i></button>
                    </div>
                </article>
                <article class="tk" data-t="B">
                    <div class="tk-head"><span class="tk-letter" aria-hidden="true">B</span><span class="tk-id"><b>المسار B</b><small>القاعة 2B</small></span></div>
                    <h3 class="tk-title">الأشعة السريرية المتقدمة</h3>
                    <p class="tk-line">التصوير السريري بمختلف تقنياته، محدَّثًا وفق معايير 2026.</p>
                    <ul class="tk-topics"><li>الرنين المغناطيسي</li><li>التصوير المقطعي</li><li>الموجات فوق الصوتية</li><li>الأشعة السينية</li><li>الأشعة التداخلية (IVR)</li><li>الطب النووي</li><li>تصوير الثدي</li></ul>
                    <div class="tk-foot">
                        <p class="tk-count" data-count="B">&nbsp;</p>
                        <button type="button" class="tk-go" data-act="filterTrackAndScroll" data-arg="track-b">عرض جلسات المسار B <i class="bi bi-arrow-down" aria-hidden="true"></i></button>
                    </div>
                </article>
                <article class="tk" data-t="C">
                    <div class="tk-head"><span class="tk-letter" aria-hidden="true">C</span><span class="tk-id"><b>المسار C</b><small>القاعة 3C</small></span></div>
                    <h3 class="tk-title">التعليم والجودة والبحث والابتكار</h3>
                    <p class="tk-line">البحث والجودة والتدريب، للارتقاء بالمهنة.</p>
                    <ul class="tk-topics"><li>مناهج البحث العلمي</li><li>النشر في المجلات المرموقة</li><li>معايير الجودة</li><li>التدريب بالمحاكاة</li><li>مختبرات الابتكار</li></ul>
                    <div class="tk-foot">
                        <p class="tk-count" data-count="C">&nbsp;</p>
                        <button type="button" class="tk-go" data-act="filterTrackAndScroll" data-arg="track-c">عرض جلسات المسار C <i class="bi bi-arrow-down" aria-hidden="true"></i></button>
                    </div>
                </article>
            </div>
        </div>
    </section>

    <!-- Interactive Schedule Section -->
    <section class="py-5" id="program-schedule" data-src="<%= ResolveUrl("~/Content/data/agenda.json?v=20261221") %>" data-photos="<%= ResolveUrl("~/Content/images/speakers/") %>" aria-label="الأجندة التفاعلية">
        <div class="container">
            <h2 class="ag-heading">الجدول العلمي على مدار يومين</h2>
            <div id="agenda" class="ag"><p class="ag-failed">…</p></div>
        </div>
    </section>

    <script src="<%= ResolveUrl("~/Content/js/program-agenda.js?v=20261223") %>" defer></script>
    <script src="<%= ResolveUrl("~/Content/js/track-cards.js?v=20261223") %>" defer data-src="<%= ResolveUrl("~/Content/data/agenda.json?v=20261221") %>"></script>
    <script src="<%= ResolveUrl("~/Content/js/page-tops.js?v=20261223") %>" defer></script>
</asp:Content>
