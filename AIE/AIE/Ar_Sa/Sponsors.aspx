<%@ Page Title="الشركاء - القمة السعودية للذكاء الاصطناعي في الأشعة" Language="C#" MasterPageFile="~/Ar_Sa/PublicAr.Master" AutoEventWireup="true" CodeBehind="Sponsors.aspx.cs" Inherits="AIE.Ar_Sa.Sponsors" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
</asp:Content>

<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <!-- Header -->
    <section class="py-5 simpler-main-bg pt-top" aria-label="الرعاة">
        <div class="container pt-wrap">
            <div class="pt-text">
                <span class="pt-label"><i class="bi bi-building" aria-hidden="true"></i> فرص الشراكة</span>
                <h1 class="text-white">شركاء القمة</h1>
                <p class="text-secondary">تسعى القمة إلى بناء تحالفات استراتيجية مع الجهات الوطنية ومراكز الابتكار والمؤسسات الأكاديمية ورواد الصناعة، بما يعزز التميز العلمي والمواءمة التنظيمية والأثر المستدام.</p>
            </div>
            <div class="pt-art pt-orbit" aria-hidden="true"><svg viewBox="0 0 360 210" direction="ltr"><path d="M180 105L62 36M180 105L298 36M180 105L62 174M180 105L298 174"/></svg><span class="pt-hub" style="--i:0"><img src="<%= ResolveUrl("~/Content/images/brand/sairh-mark.svg") %>" alt="" width="56" height="56" /></span><span class="pt-logo p0" style="--i:1" data-name="الجهات الحكومية" data-to="pw-gov"><i class="bi bi-bank"></i></span><span class="pt-logo p1" style="--i:2" data-name="الابتكار" data-to="pw-eco"><i class="bi bi-lightbulb"></i></span><span class="pt-logo p4" style="--i:3" data-name="الجهات الأكاديمية" data-to="pw-aca"><i class="bi bi-mortarboard"></i></span><span class="pt-logo p5" style="--i:4" data-name="الصناعة" data-to="pw-ind"><i class="bi bi-cpu"></i></span></div>
        </div>
    </section>

    <!-- Partners Blocks -->
    <section class="py-5" aria-label="منظومة الشركاء">
        <div class="container">
            <div class="pw-lead">
                <h2>سيُعلن عن الشركاء</h2>
                <p>تبني القمة شراكاتها في أربعة مجالات، وتُنشر الأسماء هنا بعد اعتمادها.</p>
            </div>
            <ul class="pw-grid">
                <li class="pw-cat" id="pw-gov"><i class="bi bi-bank" aria-hidden="true"></i><h3>الجهات الوطنية والشركاء الحكوميون</h3><p>الجهات الحكومية والتنظيمية المعنية بالصحة والبيانات والذكاء الاصطناعي.</p></li>
                <li class="pw-cat" id="pw-eco"><i class="bi bi-lightbulb" aria-hidden="true"></i><h3>المنظومة الوطنية للابتكار والتقنية</h3><p>مراكز الابتكار وشركات التقنية والبرامج الداعمة للأفكار الجديدة.</p></li>
                <li class="pw-cat" id="pw-aca"><i class="bi bi-mortarboard" aria-hidden="true"></i><h3>المؤسسات الأكاديمية والبحثية</h3><p>الجامعات والمراكز البحثية وكليات الطب والعلوم الطبية والهندسة وعلوم الحاسب.</p></li>
                <li class="pw-cat" id="pw-ind"><i class="bi bi-cpu" aria-hidden="true"></i><h3>الشركاء من قطاعي الصناعة والتقنية الطبية</h3><p>شركات الأجهزة الطبية وتقنيات التصوير، ومزوّدو حلول الذكاء الاصطناعي والصحة الرقمية.</p></li>
            </ul>

            <div class="pw-role">
                <h3>دور التحالفات الاستراتيجية</h3>
                <p>ستدعم هذه التحالفات القمة من خلال:</p>
                <ul>
                    <li><i class="bi bi-radioactive" aria-hidden="true"></i><span>التعاون العلمي والمساهمة في المحتوى.</span></li>
                    <li><i class="bi bi-shield-check" aria-hidden="true"></i><span>مواءمة السياسات والأطر التنظيمية.</span></li>
                    <li><i class="bi bi-display" aria-hidden="true"></i><span>عروض تقنية وتوضيحات عملية مباشرة.</span></li>
                    <li><i class="bi bi-rocket-takeoff" aria-hidden="true"></i><span>الابتكار وإشراك الشركات الناشئة.</span></li>
                    <li><i class="bi bi-award" aria-hidden="true"></i><span>الشراكات البحثية والمبادرات المستقبلية.</span></li>
                </ul>
                <a class="pw-cta" href="ContactUs">كن شريكًا للقمة <i class="bi bi-arrow-left" aria-hidden="true"></i></a>
            </div>
        </div>
    </section>
    <script src="<%= ResolveUrl("~/Content/js/page-tops.js?v=20261225") %>" defer></script>
</asp:Content>
