<%@ Page Title="تواصل معنا - القمة السعودية للذكاء الاصطناعي في الأشعة" Language="C#" MasterPageFile="~/Ar_Sa/PublicAr.Master" AutoEventWireup="true" CodeBehind="ContactUs.aspx.cs" Inherits="AIE.Ar_Sa.ContactUs" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
</asp:Content>

<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <!-- Header -->
    <section class="py-5 simpler-main-bg pt-top" aria-label="Header">
        <div class="container pt-wrap">
            <div class="pt-text">
                <span class="pt-label"><i class="bi bi-envelope" aria-hidden="true"></i> يسعدنا تواصلكم</span>
                <h1 class="text-white">تواصل معنا</h1>
                <p class="text-secondary">راسلنا للاستفسار عن القمة السعودية للذكاء الاصطناعي في الأشعة والابتكار الصحي: المشاركة أو الشراكة أو المعرض أو غير ذلك.</p>
            </div>
            <div class="pt-art pt-venue" aria-hidden="true"><div class="pt-card" style="--i:0"><svg viewBox="0 0 320 112" preserveAspectRatio="xMidYMid slice" direction="ltr"><path class="sea" d="M236 0C222 34 262 58 244 112H320V0Z"/><path class="road" d="M-10 78C70 70 120 96 236 62M84 -8L120 120M-10 26H232M180 -8L164 120"/><g class="pin"><path d="M150 26c-12 0-21 9-21 20 0 15 21 34 21 34s21-19 21-34c0-11-9-20-21-20z"/><circle cx="150" cy="46" r="7"/></g></svg><span><b>فندق ومساكن جراند حياة الخبر</b><small>28–29 مارس 2027</small></span></div></div>
        </div>
    </section>

    <!-- 2-Column Contact Section -->
    <section class="py-5" aria-label="قنوات التواصل ونموذج المراسلة">
        <div class="container">
            <div class="row g-4 justify-content-center">
                <!-- Left Column: Contact Channels -->
                <div class="col-lg-6 mb-4 mb-lg-0">
                    <div class="contact-info-card">
                        <h3 class="text-white font-weight-bold mb-4" style="font-size: 1.35rem;">
                            مكتب أمانة القمة
                        </h3>

                        <div class="contact-channel-item">
                            <div class="contact-channel-icon"><i class="bi bi-envelope"></i></div>
                            <div>
                                <div class="contact-channel-label">البريد الإلكتروني الرسمي</div>
                                <div class="contact-channel-val"><a href="mailto:Rad-AI@iau.edu.sa">Rad-AI@iau.edu.sa</a></div>
                            </div>
                        </div>
                        <div class="contact-channel-item">
                            <div class="contact-channel-icon"><i class="bi bi-telephone"></i></div>
                            <div>
                                <div class="contact-channel-label">الهاتف</div>
                                <div class="contact-channel-val"><a href="tel:0569791093" dir="ltr">0569791093</a></div>
                            </div>
                        </div>

                        <div class="contact-channel-item">
                            <div class="contact-channel-icon"><i class="bi bi-twitter-x"></i></div>
                            <div>
                                <div class="contact-channel-label">الحساب الرسمي على منصة X</div>
                                <div class="contact-channel-val"><a href="https://twitter.com/IAU_VPSRI" target="_blank">@IAU_VPSRI</a></div>
                            </div>
                        </div>

                        <div class="contact-channel-item">
                            <div class="contact-channel-icon"><i class="bi bi-geo-alt"></i></div>
                            <div>
                                <div class="contact-channel-label">مقر الفعالية</div>
                                <div class="contact-channel-val">فندق ومساكن جراند حياة الخبر</div>
                            </div>
                        </div>

                        <div class="contact-channel-item">
                            <div class="contact-channel-icon"><i class="bi bi-phone"></i></div>
                            <div>
                                <div class="contact-channel-label">تطبيق SAIRH</div>
                                <div class="contact-channel-val">قريبًا في متاجر التطبيقات</div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Right Column: Form -->
                <div class="col-lg-6">
                    <div class="contact-form-glass">
                                <div id="contact_form">
                                    <!-- left empty by people; robots fill every box -->
                                    <div class="sx-trap" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off" /></label></div>
                                    <div class="form-group">
                                        <label for="<%= TxtName.ClientID %>">الاسم الكامل</label>
                                        <asp:TextBox ID="TxtName" runat="server" ValidateRequestMode="Disabled" CssClass="form-control" placeholder="مثال: د. عبدالله الغامدي" MaxLength="100" autocomplete="name" required="required"></asp:TextBox>
                                    </div>

                                    <div class="form-group">
                                        <label for="<%= TxtEmail.ClientID %>">عنوان البريد الإلكتروني</label>
                                        <asp:TextBox ID="TxtEmail" runat="server" TextMode="Email" CssClass="form-control" placeholder="name@institution.edu.sa" MaxLength="100" autocomplete="email" required="required"></asp:TextBox>
                                    </div>

                                    <div class="form-group">
                                        <div class="auth-row-between">
                                            <label for="<%= TxtMobile.ClientID %>">رقم الجوال</label>
                                            <span class="auth-optional">اختياري</span>
                                        </div>
                                        <div class="phone-input-group">
                                            <div class="phone-country-dropdown-wrap">
                                                <select id="DdlContactCountryCode" name="DdlContactCountryCode" class="phone-country-select" aria-label="رمز الدولة" autocomplete="tel-country-code">
                                                    <option value="+966" selected="selected">🇸🇦 +966 (السعودية)</option>
                                                    <option value="+971">🇦🇪 +971 (الإمارات)</option>
                                                    <option value="+965">🇰🇼 +965 (الكويت)</option>
                                                    <option value="+973">🇧🇭 +973 (البحرين)</option>
                                                    <option value="+974">🇶🇦 +974 (قطر)</option>
                                                    <option value="+968">🇴🇲 +968 (عُمان)</option>
                                                    <option value="+20">🇪🇬 +20 (مصر)</option>
                                                    <option value="+962">🇯🇴 +962 (الأردن)</option>
                                                    <option value="+961">🇱🇧 +961 (لبنان)</option>
                                                    <option value="+964">🇮🇶 +964 (العراق)</option>
                                                    <option value="+967">🇾🇪 +967 (اليمن)</option>
                                                    <option value="+44">🇬🇧 +44 (المملكة المتحدة)</option>
                                                    <option value="+1">🇺🇸 +1 (أمريكا / كندا)</option>
                                                    <option value="+49">🇩🇪 +49 (ألمانيا)</option>
                                                    <option value="+33">🇫🇷 +33 (فرنسا)</option>
                                                    <option value="+90">🇹🇷 +90 (تركيا)</option>
                                                    <option value="+91">🇮🇳 +91 (الهند)</option>
                                                    <option value="+92">🇵🇰 +92 (باكستان)</option>
                                                    <option value="+60">🇲🇾 +60 (ماليزيا)</option>
                                                    <option value="+65">🇸🇬 +65 (سنغافورة)</option>
                                                    <option value="+61">🇦🇺 +61 (أستراليا)</option>
                                                    <option value="">🌐 أخرى / دولي مخصص</option>
                                                </select>
                                                <i class="bi bi-chevron-down phone-dropdown-arrow" aria-hidden="true"></i>
                                            </div>
                                            <div class="phone-number-wrap">
                                                <asp:TextBox ID="TxtMobile" runat="server" TextMode="Phone" CssClass="form-control phone-number-input" placeholder="50 123 4567" autocomplete="tel-national" MaxLength="15"></asp:TextBox>
                                            </div>
                                        </div>
                                        <small class="auth-hint phone-hint" id="phoneHintContact">صيغة الجوال السعودي: 50 123 4567 (9 أرقام)</small>
                                        <div class="phone-validation-feedback" id="phoneFeedbackContact" style="display: none;"></div>
                                    </div>

                                    <div class="form-group">
                                        <label for="<%= TxtMessage.ClientID %>">نص الرسالة والاستفسار</label>
                                        <asp:TextBox ID="TxtMessage" runat="server" ValidateRequestMode="Disabled" CssClass="form-control" placeholder="كيف يمكننا مساعدتك بخصوص القمة والمشاركة؟" TextMode="MultiLine" Rows="4" MaxLength="2000" required="required"></asp:TextBox>
                                        <div class="char-counter" id="messageCharCounter"><span id="charCount">0</span> / 2000 حرف</div>
                                    </div>

                                    <div class="cf-consent">
                                        <asp:CheckBox ID="ChkNews" runat="server" CssClass="cf-news" Text="أرسلوا إليّ أخبار SAIRH وعروضها" />
                                        <p class="cf-privacy">نستخدم هذه البيانات للرد عليك. <a href="<%= ResolveUrl("~/Ar_Sa/Privacy") %>">إشعار الخصوصية</a></p>
                                    </div>

                                    <div id="submit" class="mt-4">
                                        <asp:Button ID="BtnSubmit" runat="server" CssClass="cyan-glow-btn w-100 py-3 text-white font-weight-bold" Text="إرسال الرسالة" OnClick="BtnSubmit_Click" data-loading-text="جارٍ إرسال الرسالة..." />
                                    </div>

                                    <div id="divError" class="alert alert-danger text-danger mt-3" runat="server" visible="false">Test Messages</div>
                                </div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Concluding Note -->
    <section class="py-5" aria-label="خاتمة">
        <div class="container text-center">
            <div class="row justify-content-center">
                <div class="col-12">
                    <div class="glass-card p-4" style="border-radius: 20px;">
                        <p class="text-light mb-0" style="font-size: 1.15rem; line-height: 1.8;">
                            نرحب بأسئلتكم، ونتطلع إلى التعاون معكم.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    </section>
    <script src="<%= ResolveUrl("~/Content/js/page-tops.js?v=20261225") %>" defer></script>
</asp:Content>
