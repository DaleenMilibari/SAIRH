<%@ Page Title="المعرض المصاحب - SAIRH 2027" Language="C#" MasterPageFile="~/Ar_Sa/PublicAr.Master" AutoEventWireup="true" CodeBehind="Schedules.aspx.cs" Inherits="AIE.Ar_Sa.Schedules" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
</asp:Content>

<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <!-- Header -->
    <section class="py-5 simpler-main-bg pt-top" aria-label="المعرض المصاحب">
        <div class="container pt-wrap">
            <div class="pt-text">
                <span class="pt-label"><i class="bi bi-map" aria-hidden="true"></i> المعرض</span>
                <h1 class="text-white">المعرض المصاحب</h1>
                <p class="text-secondary">يقام معرض مصاحب للقمة يجمع مزوّدي التقنيات الطبية والشركات الناشئة والمؤسسات البحثية والجهات الصحية.</p>
            </div>
            <div class="pt-art pt-floor" aria-hidden="true"><svg viewBox="0 0 360 200" direction="ltr"><rect class="hall" x="2" y="2" width="356" height="196" rx="16"/><path class="walk" d="M14 75H346M14 137H346M180 75V198"/><rect class="booth g" style="--i:0" x="14" y="14" width="96" height="52" rx="8"/><rect class="booth b" style="--i:1" x="122" y="14" width="62" height="52" rx="8"/><rect class="booth b" style="--i:2" x="196" y="14" width="62" height="52" rx="8"/><rect class="booth g" style="--i:3" x="270" y="14" width="76" height="52" rx="8"/><rect class="booth c" style="--i:4" x="14" y="84" width="62" height="44" rx="8"/><rect class="booth c" style="--i:5" x="88" y="84" width="62" height="44" rx="8"/><rect class="booth p" style="--i:6" x="210" y="84" width="62" height="44" rx="8"/><rect class="booth p" style="--i:7" x="284" y="84" width="62" height="44" rx="8"/><rect class="booth s" style="--i:8" x="14" y="146" width="130" height="40" rx="8"/><rect class="booth b" style="--i:9" x="216" y="146" width="62" height="40" rx="8"/><rect class="booth g" style="--i:10" x="290" y="146" width="56" height="40" rx="8"/><circle class="here" cx="180" cy="107" r="9"/></svg></div>
        </div>
    </section>

    <!-- Exhibition: what is settled, and who can take part -->
    <section class="py-5" aria-label="المعرض المصاحب">
        <div class="container">
            <div class="expo-meta-banner mb-4">
                <div class="expo-meta-item">
                    <div class="expo-meta-icon"><i class="bi bi-geo-alt" aria-hidden="true"></i></div>
                    <div>
                        <div class="text-white font-weight-bold">المقر</div>
                        <div class="text-secondary small">جراند حياة الخبر</div>
                    </div>
                </div>
                <div class="expo-meta-item">
                    <div class="expo-meta-icon"><i class="bi bi-calendar3" aria-hidden="true"></i></div>
                    <div>
                        <div class="text-white font-weight-bold">التاريخ</div>
                        <div class="text-secondary small">28–29 مارس 2027</div>
                    </div>
                </div>
                <div class="expo-meta-item">
                    <div class="expo-meta-icon"><i class="bi bi-journal-text" aria-hidden="true"></i></div>
                    <div>
                        <div class="text-white font-weight-bold">ضمن البرنامج</div>
                        <div class="text-secondary small">المعرض والملصقات البحثية وعرض الابتكارات</div>
                    </div>
                </div>
            </div>

            <div class="pw-lead expo-lead">
                <h2>ستُعلن تفاصيل العارضين والبوثات</h2>
                <p>تُنشر قائمة العارضين وخريطة المعرض هنا بعد اعتمادها.</p>
            </div>

            <div class="pw-lead expo-who" id="who">
                <h2>من يمكنه المشاركة في المعرض</h2>
            </div>
            <div class="pavilion-grid">
                <div class="pavilion-card">
                    <div class="pavilion-icon-box"><i class="bi bi-globe" aria-hidden="true"></i></div>
                    <div>
                        <h3 class="pavilion-title">شركات الذكاء الاصطناعي والأشعة</h3>
                        <p class="pavilion-desc">برمجيات التشخيص وأجهزة التصوير وأدوات سير العمل.</p>
                    </div>
                </div>
                <div class="pavilion-card">
                    <div class="pavilion-icon-box"><i class="bi bi-rocket-takeoff" aria-hidden="true"></i></div>
                    <div>
                        <h3 class="pavilion-title">الشركات الناشئة في الصحة الرقمية</h3>
                        <p class="pavilion-desc">منتجات جديدة للتصوير الطبي ورعاية المرضى.</p>
                    </div>
                </div>
                <div class="pavilion-card">
                    <div class="pavilion-icon-box"><i class="bi bi-mortarboard" aria-hidden="true"></i></div>
                    <div>
                        <h3 class="pavilion-title">الجامعات ومراكز الأبحاث</h3>
                        <p class="pavilion-desc">المشاريع البحثية والبيانات السريرية والدراسات التجريبية.</p>
                    </div>
                </div>
                <div class="pavilion-card">
                    <div class="pavilion-icon-box"><i class="bi bi-bank" aria-hidden="true"></i></div>
                    <div>
                        <h3 class="pavilion-title">الجهات الوطنية</h3>
                        <p class="pavilion-desc">الجهات الحكومية والتنظيمية العاملة في الصحة والبيانات والذكاء الاصطناعي.</p>
                    </div>
                </div>
                <div class="pavilion-card">
                    <div class="pavilion-icon-box"><i class="bi bi-lightbulb" aria-hidden="true"></i></div>
                    <div>
                        <h3 class="pavilion-title">المبتكرون في الرعاية الصحية</h3>
                        <p class="pavilion-desc">الأطباء ومهندسو الطب الحيوي وعلماء البيانات أصحاب الأفكار في مجال الأشعة.</p>
                    </div>
                </div>
                <div class="pavilion-card">
                    <div class="pavilion-icon-box"><i class="bi bi-heart-pulse" aria-hidden="true"></i></div>
                    <div>
                        <h3 class="pavilion-title">المنظمات غير الربحية</h3>
                        <p class="pavilion-desc">الجمعيات العلمية والمؤسسات المعنية بسلامة المرضى وجودة الرعاية.</p>
                    </div>
                </div>
            </div>

            <div class="pw-role">
                <h3>شارك في المعرض</h3>
                <p>عرّفنا بجهتك وبما تود عرضه.</p>
                <a class="pw-cta" href="ContactUs">استفسر عن المشاركة <i class="bi bi-arrow-left" aria-hidden="true"></i></a>
            </div>
        </div>
    </section>

    <script src="<%= ResolveUrl("~/Content/js/page-tops.js?v=20261225") %>" defer></script>
</asp:Content>