<%@ Page Title="الرعاة - القمة السعودية للذكاء الاصطناعي في الأشعة" Language="C#" MasterPageFile="~/Ar_Sa/PublicAr.Master" AutoEventWireup="true" CodeBehind="Sponsors.aspx.cs" Inherits="AIE.Ar_Sa.Sponsors" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
</asp:Content>

<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <!-- Header -->
    <section class="py-5 simpler-main-bg pt-top" aria-label="الرعاة">
        <div class="container pt-wrap">
            <div class="pt-text">
                <span class="pt-label"><i class="bi bi-building" aria-hidden="true"></i> شركاء وطنيون ومن قطاع الصناعة</span>
                <h1 class="text-white">الرعاة</h1>
                <p class="text-secondary">تقدم رعاية القمة السعودية للذكاء الاصطناعي في الاشعة والابتكار الصحي للمنظمات فرصة فريدة لعرض التزامها بالابتكار والتعليم وتطوير المجتمع. من خلال التوافق مع هذا الحدث، يمكن للرعاة تعزيز رؤيتهم وسمعتهم في المنطقة.</p>
            </div>
            <div class="pt-art pt-orbit" aria-hidden="true"><svg viewBox="0 0 360 210" direction="ltr"><path d="M180 105L62 36M180 105L298 36M180 105H42M180 105H318M180 105L62 174M180 105L298 174"/></svg><span class="pt-hub" style="--i:0"><img src="<%= ResolveUrl("~/Content/images/brand/sairh-mark.svg") %>" alt="" width="56" height="56" /></span><span class="pt-logo p0" style="--i:1"><img src="<%= ResolveUrl("~/Content/images/partners/ruaa.webp") %>" alt="" width="84" height="42" /></span><span class="pt-logo p1" style="--i:2"><img src="<%= ResolveUrl("~/Content/images/partners/sdaia.webp") %>" alt="" width="84" height="42" /></span><span class="pt-logo p2" style="--i:3"><img src="<%= ResolveUrl("~/Content/images/partners/ge.webp") %>" alt="" width="84" height="42" /></span><span class="pt-logo p3" style="--i:4"><img src="<%= ResolveUrl("~/Content/images/partners/aramco-digital.webp") %>" alt="" width="84" height="42" /></span><span class="pt-logo p4" style="--i:5"><img src="<%= ResolveUrl("~/Content/images/partners/philips.webp") %>" alt="" width="84" height="42" /></span><span class="pt-logo p5" style="--i:6"><img src="<%= ResolveUrl("~/Content/images/brand/iau-logo.svg") %>" alt="" width="84" height="42" /></span></div>
        </div>
    </section>

    <!-- Partners Blocks -->
    <section class="py-5" aria-label="منظومة الشركاء">
        <div class="container">
            <div class="pw">
                <div class="pw-row">
                    <div class="pw-head"><h2>السلطات الوطنية والشركاء الحكوميون</h2><p>9 شركاء</p></div>
                    <div class="pw-body">
                        <ul class="pw-logos" style="--n: 3">
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/ruaa.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>رعى الطبية</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/rdia.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>هيئة البحث والتطوير والابتكار (RDIA)</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/dga.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>هيئة الحكومة الرقمية (DGA)</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/aramco-digital.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>أرامكو الرقمية</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/moh-seha.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>مستشفى الصحة الافتراضي، وزارة الصحة</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/nca.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>الهيئة الوطنية للأمن السيبراني</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/saso.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>الهيئة السعودية للمواصفات والمقاييس والجودة (SASO)</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/sfda.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>الهيئة العامة للغذاء والدواء (SFDA)</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/nrrc.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>هيئة الرقابة النووية والإشعاعية (NRRC)</span></li>
                        </ul>
                    </div>
                </div>
                <div class="pw-row">
                    <div class="pw-head"><h2>المنظومة الوطنية للابتكار والتكنولوجيا</h2><p>3 شركاء</p></div>
                    <div class="pw-body">
                        <ul class="pw-logos" style="--n: 3">
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/dtv.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>وادي الظهران للتقنية</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/kacst.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>مدينة الملك عبدالعزيز للعلوم والتقنية (KACST)</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/alsharqi.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>غرفة الشرقية</span></li>
                        </ul>
                    </div>
                </div>
                <div class="pw-row">
                    <div class="pw-head"><h2>المؤسسات الأكاديمية والبحثية</h2><p>4 شركاء</p></div>
                    <div class="pw-body">
                        <ul class="pw-logos" style="--n: 4">
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/kfupm.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>جامعة الملك فهد للبترول والمعادن (KFUPM)</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/sdaia.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>الهيئة السعودية للبيانات والذكاء الاصطناعي (سدايا)</span></li>
                            <li><img class="wide" src="<%= ResolveUrl("~/Content/images/brand/iau-logo.svg") %>" alt="" width="400" height="200" loading="lazy" /><span>جامعة الإمام عبدالرحمن بن فيصل</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/quality-of-life.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>برنامج جودة الحياة</span></li>
                        </ul>
                        <ul class="pw-also"><li>المراكز البحثية والكليات الجامعية</li><li>كليات علوم الحاسب</li><li>كليات الهندسة</li><li>كليات العلوم الطبية</li><li>كليات الطب</li></ul>
                    </div>
                </div>
                <div class="pw-row">
                    <div class="pw-head"><h2>الشركاء في قطاعي الصناعة والتكنولوجيا الطبية</h2><p>3 شركاء</p></div>
                    <div class="pw-body">
                        <ul class="pw-logos" style="--n: 3">
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/ge.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>جي إي للرعاية الصحية (GE HealthCare)</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/philips.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>فيليبس للرعاية الصحية (Philips)</span></li>
                            <li><img src="<%= ResolveUrl("~/Content/images/partners/siemens.webp") %>" alt="" width="400" height="200" loading="lazy" /><span>سيمنز هيلثينيرز (Siemens Healthineers)</span></li>
                        </ul>
                        <ul class="pw-also"><li>شركات الأجهزة الطبية وتقنيات التصوير</li><li>مزودو حلول الذكاء الاصطناعي والصحة الرقمية</li></ul>
                    </div>
                </div>
            </div>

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
    <script src="<%= ResolveUrl("~/Content/js/page-tops.js?v=20270207") %>" defer></script>
    <script src="<%= ResolveUrl("~/Content/js/ribbon.js?v=20270210") %>" defer></script>
</asp:Content>
