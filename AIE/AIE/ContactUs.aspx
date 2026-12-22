<%@ Page Title="Contact Us - SAIRH 2027" Language="C#" MasterPageFile="~/Public.Master" AutoEventWireup="true" CodeBehind="ContactUs.aspx.cs" Inherits="AIE.ContactUs" %>

<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
</asp:Content>

<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <!-- Header -->
    <section class="py-5 simpler-main-bg pt-top" aria-label="Contact Header">
        <div class="container pt-wrap">
            <div class="pt-text">
                <span class="pt-label"><i class="bi bi-envelope" aria-hidden="true"></i> We are happy to help</span>
                <h1 class="text-white">Get in touch</h1>
                <p class="text-secondary">Ask us about the Saudi AI Summit in Radiology and Health Innovation: taking part, partnership, the exhibition or anything else.</p>
            </div>
            <div class="pt-art pt-venue" aria-hidden="true"><div class="pt-card" style="--i:0"><svg viewBox="0 0 320 112" preserveAspectRatio="xMidYMid slice" direction="ltr"><path class="sea" d="M236 0C222 34 262 58 244 112H320V0Z"/><path class="road" d="M-10 78C70 70 120 96 236 62M84 -8L120 120M-10 26H232M180 -8L164 120"/><g class="pin"><path d="M150 26c-12 0-21 9-21 20 0 15 21 34 21 34s21-19 21-34c0-11-9-20-21-20z"/><circle cx="150" cy="46" r="7"/></g></svg><span><b>Grand Hyatt Alkhobar</b><small>28–29 March 2027</small></span></div></div>
        </div>
    </section>

    <!-- 2-Column Contact Section -->
    <section class="py-5" aria-label="Contact Information and Form">
        <div class="container">
            <div class="row g-4 justify-content-center">
                <!-- Left Column: Contact Channels -->
                <div class="col-lg-6 mb-4 mb-lg-0">
                    <div class="contact-info-card">
                        <h3 class="text-white font-weight-bold mb-4" style="font-size: 1.35rem;">
                            Summit Coordination Office
                        </h3>

                        <div class="contact-channel-item">
                            <div class="contact-channel-icon"><i class="bi bi-envelope"></i></div>
                            <div>
                                <div class="contact-channel-label">Official Inquiries Email</div>
                                <div class="contact-channel-val"><a href="mailto:Rad-AI@iau.edu.sa">Rad-AI@iau.edu.sa</a></div>
                            </div>
                        </div>

                        <div class="contact-channel-item">
                            <div class="contact-channel-icon"><i class="bi bi-telephone"></i></div>
                            <div>
                                <div class="contact-channel-label">Phone</div>
                                <div class="contact-channel-val"><a href="tel:0569791093">0569791093</a></div>
                            </div>
                        </div>

                        <div class="contact-channel-item">
                            <div class="contact-channel-icon"><i class="bi bi-twitter-x"></i></div>
                            <div>
                                <div class="contact-channel-label">X (Twitter) Official Handle</div>
                                <div class="contact-channel-val"><a href="https://twitter.com/IAU_VPSRI" target="_blank">@IAU_VPSRI</a></div>
                            </div>
                        </div>

                        <div class="contact-channel-item">
                            <div class="contact-channel-icon"><i class="bi bi-geo-alt"></i></div>
                            <div>
                                <div class="contact-channel-label">Summit Location</div>
                                <div class="contact-channel-val">Grand Hyatt Alkhobar Hotel and Residences</div>
                            </div>
                        </div>

                        <div class="contact-channel-item">
                            <div class="contact-channel-icon"><i class="bi bi-phone"></i></div>
                            <div>
                                <div class="contact-channel-label">The SAIRH app</div>
                                <div class="contact-channel-val">Coming soon to the App Store and Google Play</div>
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
                                        <label for="<%= TxtName.ClientID %>">Your Full Name</label>
                                        <asp:TextBox ID="TxtName" runat="server" ValidateRequestMode="Disabled" CssClass="form-control" placeholder="e.g. Dr. Abdullah Al-Ghamdi" MaxLength="100" autocomplete="name" required="required"></asp:TextBox>
                                    </div>

                                    <div class="form-group">
                                        <label for="<%= TxtEmail.ClientID %>">Your Email Address</label>
                                        <asp:TextBox ID="TxtEmail" runat="server" TextMode="Email" CssClass="form-control" placeholder="name@institution.edu.sa" MaxLength="100" autocomplete="email" required="required"></asp:TextBox>
                                    </div>

                                    <div class="form-group">
                                        <div class="auth-row-between">
                                            <label for="<%= TxtMobile.ClientID %>">Your Mobile Number</label>
                                            <span class="auth-optional">Optional</span>
                                        </div>
                                        <div class="phone-input-group">
                                            <div class="phone-country-dropdown-wrap">
                                                <select id="DdlContactCountryCode" name="DdlContactCountryCode" class="phone-country-select" aria-label="Country calling code" autocomplete="tel-country-code">
                                                    <option value="+966" selected="selected">🇸🇦 +966 (KSA)</option>
                                                    <option value="+971">🇦🇪 +971 (UAE)</option>
                                                    <option value="+965">🇰🇼 +965 (Kuwait)</option>
                                                    <option value="+973">🇧🇭 +973 (Bahrain)</option>
                                                    <option value="+974">🇶🇦 +974 (Qatar)</option>
                                                    <option value="+968">🇴🇲 +968 (Oman)</option>
                                                    <option value="+20">🇪🇬 +20 (Egypt)</option>
                                                    <option value="+962">🇯🇴 +962 (Jordan)</option>
                                                    <option value="+961">🇱🇧 +961 (Lebanon)</option>
                                                    <option value="+964">🇮🇶 +964 (Iraq)</option>
                                                    <option value="+967">🇾🇪 +967 (Yemen)</option>
                                                    <option value="+44">🇬🇧 +44 (UK)</option>
                                                    <option value="+1">🇺🇸 +1 (US/CA)</option>
                                                    <option value="+49">🇩🇪 +49 (Germany)</option>
                                                    <option value="+33">🇫🇷 +33 (France)</option>
                                                    <option value="+90">🇹🇷 +90 (Turkey)</option>
                                                    <option value="+91">🇮🇳 +91 (India)</option>
                                                    <option value="+92">🇵🇰 +92 (Pakistan)</option>
                                                    <option value="+60">🇲🇾 +60 (Malaysia)</option>
                                                    <option value="+65">🇸🇬 +65 (Singapore)</option>
                                                    <option value="+61">🇦🇺 +61 (Australia)</option>
                                                    <option value="">🌐 Other / Custom</option>
                                                </select>
                                                <i class="bi bi-chevron-down phone-dropdown-arrow" aria-hidden="true"></i>
                                            </div>
                                            <div class="phone-number-wrap">
                                                <asp:TextBox ID="TxtMobile" runat="server" TextMode="Phone" CssClass="form-control phone-number-input" placeholder="50 123 4567" autocomplete="tel-national" MaxLength="15"></asp:TextBox>
                                            </div>
                                        </div>
                                        <small class="auth-hint phone-hint" id="phoneHintContact">Saudi mobile format: 50 123 4567 (9 digits)</small>
                                        <div class="phone-validation-feedback" id="phoneFeedbackContact" style="display: none;"></div>
                                    </div>

                                    <div class="form-group">
                                        <label for="<%= TxtMessage.ClientID %>">Your Message</label>
                                        <asp:TextBox ID="TxtMessage" runat="server" ValidateRequestMode="Disabled" CssClass="form-control" placeholder="How can we assist you regarding the summit?" TextMode="MultiLine" Rows="4" MaxLength="2000" required="required"></asp:TextBox>
                                        <div class="char-counter" id="messageCharCounter"><span id="charCount">0</span> / 2000 characters</div>
                                    </div>

                                    <div class="cf-consent">
                                        <asp:CheckBox ID="ChkNews" runat="server" CssClass="cf-news" Text="Send me SAIRH news and offers" />
                                        <p class="cf-privacy">We use these details to answer you. <a href="<%= ResolveUrl("~/Privacy") %>">Privacy notice</a></p>
                                    </div>

                                    <div id="submit" class="mt-4">
                                        <asp:Button ID="BtnSubmit" runat="server" CssClass="cyan-glow-btn w-100 py-3 text-white font-weight-bold" Text="Submit Message" OnClick="BtnSubmit_Click" data-loading-text="Sending Message..." />
                                    </div>

                                    <div id="divError" class="alert alert-danger text-danger mt-3" runat="server" visible="false">Test Messages</div>
                                </div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Concluding Note -->
    <section class="py-5" aria-label="Closing Statement">
        <div class="container text-center">
            <div class="row justify-content-center">
                <div class="col-12">
                    <div class="glass-card p-4" style="border-radius: 20px;">
                        <p class="text-light mb-0" style="font-size: 1.15rem; line-height: 1.8;">
                            We welcome your questions and look forward to working with you.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    </section>
    <script src="<%= ResolveUrl("~/Content/js/page-tops.js?v=20261225") %>" defer></script>
</asp:Content>
