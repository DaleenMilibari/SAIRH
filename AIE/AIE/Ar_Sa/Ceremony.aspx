<%@ Page Title="البرنامج والمسارات - القمة السعودية للذكاء الاصطناعي في الأشعة" Language="C#" MasterPageFile="~/Ar_Sa/PublicAr.Master" AutoEventWireup="true" CodeBehind="Ceremony.aspx.cs" Inherits="AIE.Ar_Sa.Ceremony" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
</asp:Content>

<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <!-- Header -->
    <section class="py-5 simpler-main-bg pt-top" aria-label="ترويسة البرنامج والمسارات">
        <div class="container pt-wrap">
            <div class="pt-text">
                <span class="pt-label"><i class="bi bi-calendar3" aria-hidden="true"></i> 28–29 مارس 2027</span>
                <h1 class="text-white">البرنامج والمسارات العلمية</h1>
                <p class="text-secondary">استكشف المسارات العلمية التخصصية الثلاثة وجدول أعمال القمة على مدار يومين، والذي يجمع رواد الذكاء الاصطناعي، وأطباء الأشعة، وقادة التعليم والابتكار الصحي. <span data-preliminary>البرنامج مبدئي وقابل للتعديل.</span></p>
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
                    اختر مسارًا لعرض جلساته أدناه.
                </p>
            </div>

            <div class="tk-grid">
                <article class="tk" data-t="A">
                    <div class="tk-head"><span class="tk-letter" aria-hidden="true">A</span><span class="tk-id"><b>المسار أ</b><small>القاعة 1A</small></span></div>
                    <h3 class="tk-title">المسار الرقمي</h3>
                    <p class="tk-line">الذكاء الاصطناعي والتحول الرقمي وRadBix في العمل اليومي بأقسام الأشعة.</p>
                    <ul class="tk-topics"><li>الذكاء الاصطناعي والتحول الرقمي</li><li>الذكاء الاصطناعي في التصوير الطبي</li><li>الذكاء الاصطناعي في الرعاية الصحية</li><li>البيانات الصحية والتحليلات المتقدمة</li><li>الأمن السيبراني وحوكمة البيانات</li><li>تطبيقات الذكاء الاصطناعي التوليدي</li></ul>
                    <div class="tk-foot">
                        <p class="tk-count" data-count="A">&nbsp;</p>
                        <button type="button" class="tk-go" data-act="filterTrackAndScroll" data-arg="track-a">عرض جلسات المسار أ <i class="bi bi-arrow-down" aria-hidden="true"></i></button>
                    </div>
                </article>
                <article class="tk" data-t="B">
                    <div class="tk-head"><span class="tk-letter" aria-hidden="true">B</span><span class="tk-id"><b>المسار ب</b><small>القاعة 2B</small></span></div>
                    <h3 class="tk-title">الأشعة السريرية المتقدمة</h3>
                    <p class="tk-line">مستجدات التصوير السريري بمختلف تقنياته.</p>
                    <ul class="tk-topics"><li>الرنين المغناطيسي المتقدم</li><li>التصوير المقطعي</li><li>الذكاء الاصطناعي في الأشعة السريرية</li><li>الأشعة التداخلية</li><li>التصوير العصبي</li><li>الطب النووي</li></ul>
                    <div class="tk-foot">
                        <p class="tk-count" data-count="B">&nbsp;</p>
                        <button type="button" class="tk-go" data-act="filterTrackAndScroll" data-arg="track-b">عرض جلسات المسار ب <i class="bi bi-arrow-down" aria-hidden="true"></i></button>
                    </div>
                </article>
                <article class="tk" data-t="C">
                    <div class="tk-head"><span class="tk-letter" aria-hidden="true">C</span><span class="tk-id"><b>المسار ج</b><small>القاعة 3C</small></span></div>
                    <h3 class="tk-title">مسار الابتكار الصحي</h3>
                    <p class="tk-line">التعليم والجودة والبحث والابتكار، للارتقاء بالمهنة.</p>
                    <ul class="tk-topics"><li>الابتكار الصحي</li><li>ريادة الأعمال الصحية</li><li>الشركات الناشئة</li><li>التعليم الطبي المدعوم بالذكاء الاصطناعي</li><li>الأبحاث والنشر العلمي</li><li>الابتكارات والتقنيات الصحية الناشئة</li></ul>
                    <div class="tk-foot">
                        <p class="tk-count" data-count="C">&nbsp;</p>
                        <button type="button" class="tk-go" data-act="filterTrackAndScroll" data-arg="track-c">عرض جلسات المسار ج <i class="bi bi-arrow-down" aria-hidden="true"></i></button>
                    </div>
                </article>
            </div>
        </div>
    </section>

    <!-- Interactive Schedule Section -->
    <section class="py-5" id="program-schedule" data-src="<%= ResolveUrl("~/api/content/agenda") %>" data-photos="<%= ResolveUrl("~/Content/images/speakers/") %>" aria-label="الأجندة التفاعلية">
        <div class="container">
            <h2 class="ag-heading">الجدول العلمي على مدار يومين</h2>
            <div id="agenda" class="ag"><p class="ag-failed">…</p></div>
        </div>
    </section>

    <script src="<%= ResolveUrl("~/Content/js/program-agenda.js?v=20261226") %>" defer></script>
    <script src="<%= ResolveUrl("~/Content/js/track-cards.js?v=20261226") %>" defer data-src="<%= ResolveUrl("~/api/content/agenda") %>"></script>
    <script src="<%= ResolveUrl("~/Content/js/page-tops.js?v=20261225") %>" defer></script>
</asp:Content>
