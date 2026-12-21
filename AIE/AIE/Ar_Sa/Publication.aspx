<%@ Page Title="المسارات - القمة السعودية للذكاء الاصطناعي في الأشعة" Language="C#" MasterPageFile="~/Ar_Sa/PublicAr.Master" AutoEventWireup="true" CodeBehind="Publication.aspx.cs" Inherits="AIE.Ar_Sa.Publication" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
</asp:Content>

<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <!-- Header -->
    <section class="py-5 simpler-main-bg pt-top" aria-label="Header">
        <div class="container pt-wrap">
            <div class="pt-text">
                <span class="pt-label"><i class="bi bi-grid-3x3-gap" aria-hidden="true"></i> ثلاثة مسارات متوازية</span>
                <h1 class="text-white">المسارات</h1>
                <p class="text-secondary">استكشف المسارات العلمية الثلاثة التي تجمع رواد الذكاء الاصطناعي، وخبراء التصوير الطبي، وقادة التعليم والابتكار الصحي.</p>
            </div>
            <div class="pt-art pt-rings" aria-hidden="true"><svg viewBox="0 0 360 210" direction="ltr"><g class="r-a" style="--i:0"><circle cx="122" cy="76" r="66"/><text x="100" y="79">A</text></g><g class="r-b" style="--i:1"><circle cx="238" cy="76" r="66"/><text x="260" y="79">B</text></g><g class="r-c" style="--i:2"><circle cx="180" cy="134" r="66"/><text x="180" y="177">C</text></g></svg></div>
        </div>
    </section>

    <!-- 3 Tracks Interactive Deck -->
    <section class="py-5" aria-label="المسارات">
        <div class="container">
            <div class="tk-grid">
                <article class="tk" data-t="A">
                    <div class="tk-head"><span class="tk-letter" aria-hidden="true">A</span><span class="tk-id"><b>المسار A</b><small>القاعة 1A</small></span></div>
                    <h3 class="tk-title">الذكاء الاصطناعي، والتحول الرقمي التكنولوجي، وRadBix</h3>
                    <p class="tk-line">كيف يصل الذكاء الاصطناعي والتحول الرقمي إلى العمل اليومي في الأشعة.</p>
                    <ul class="tk-topics"><li>الذكاء الاصطناعي في التصوير</li><li>أنظمة البيانات البيئية</li><li>منظومة RadBix</li><li>أتمتة سير العمل</li><li>الأمن السيبراني</li><li>أطر العمل الوطنية</li></ul>
                    <div class="tk-foot">
                        <p class="tk-count" data-count="A">&nbsp;</p>
                        <a class="tk-go" href="Ceremony?track=A">عرض برنامج المسار A <i class="bi bi-arrow-left" aria-hidden="true"></i></a>
                    </div>
                </article>
                <article class="tk" data-t="B">
                    <div class="tk-head"><span class="tk-letter" aria-hidden="true">B</span><span class="tk-id"><b>المسار B</b><small>القاعة 2B</small></span></div>
                    <h3 class="tk-title">الأشعة السريرية المتقدمة</h3>
                    <p class="tk-line">التصوير السريري بمختلف تقنياته، محدَّثًا وفق معايير 2026.</p>
                    <ul class="tk-topics"><li>الرنين المغناطيسي</li><li>التصوير المقطعي</li><li>الموجات فوق الصوتية</li><li>الأشعة السينية</li><li>الأشعة التداخلية (IVR)</li><li>الطب النووي</li><li>تصوير الثدي</li></ul>
                    <div class="tk-foot">
                        <p class="tk-count" data-count="B">&nbsp;</p>
                        <a class="tk-go" href="Ceremony?track=B">عرض برنامج المسار B <i class="bi bi-arrow-left" aria-hidden="true"></i></a>
                    </div>
                </article>
                <article class="tk" data-t="C">
                    <div class="tk-head"><span class="tk-letter" aria-hidden="true">C</span><span class="tk-id"><b>المسار C</b><small>القاعة 3C</small></span></div>
                    <h3 class="tk-title">التعليم والجودة والبحث والابتكار</h3>
                    <p class="tk-line">البحث والجودة والتدريب، للارتقاء بالمهنة.</p>
                    <ul class="tk-topics"><li>مناهج البحث العلمي</li><li>النشر في المجلات المرموقة</li><li>معايير الجودة</li><li>التدريب بالمحاكاة</li><li>مختبرات الابتكار</li></ul>
                    <div class="tk-foot">
                        <p class="tk-count" data-count="C">&nbsp;</p>
                        <a class="tk-go" href="Ceremony?track=C">عرض برنامج المسار C <i class="bi bi-arrow-left" aria-hidden="true"></i></a>
                    </div>
                </article>
            </div>
        </div>
    </section>
    <script src="<%= ResolveUrl("~/Content/js/track-cards.js?v=20270201") %>" defer data-src="<%= ResolveUrl("~/Content/data/agenda.json?v=20261221") %>"></script>
    <script src="<%= ResolveUrl("~/Content/js/page-tops.js?v=20270207") %>" defer></script>
</asp:Content>
