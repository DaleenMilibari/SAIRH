<%@ Page Title="" Language="C#" MasterPageFile="~/Ar_Sa/PublicAr.Master" AutoEventWireup="true" CodeBehind="DefaultAr.aspx.cs" Inherits="AIE.Ar_Sa.DefaultAr" %>
<asp:Content ID="Content1" ContentPlaceHolderID="head" runat="server">
    <link href="<%= ResolveUrl("~/Content/css/animate.css?v=20261223") %>" rel="stylesheet" type="text/css" />
</asp:Content>
<asp:Content ID="Content2" ContentPlaceHolderID="ContentPlaceHolder1" runat="server">
    <section aria-label="section" data-bgimage="url(../Content/images/background/1.jpg) top" class="text-light">
        <div class="container">
            <div class="row align-items-center">
                <div class="col-lg-5 wow fadeInRight" data-wow-delay=".5s">
                    <div class="spacer-10"></div>
                    <div class="h2 text-light droidkufiregular">
                        جائزة الابتكار السنوية<br>

                        <div class="typed-strings">
                            <p>في نسختها الأولى</p>
                            <p>والمعرض المصاحب  </p>
                            <p>يناير 2024</p>

                        </div>
                        <div class="typed"></div>
                    </div>
                    <p class="lead droidkufiregular">لدى جامعة الإمام عبد الرحمن بن فيصل منظومة متكاملة للبحث العلمي والابتكار، تحقق التنمية المستدامة للاقتصاد الوطني </p>
                    <div class="spacer-20"></div>
                    <a class="btn-custom " href="#section-banner"><span class="droidkufiregular">معلومات اكثر</span></a>&nbsp;
                                
                                <div class="mb-sm-30"></div>
                </div>

                <div class="col-lg-6 offset-lg-1 text-center wow fadeInLeft" data-wow-delay=".5s">
                    <img src="../Content/images/misc/1.png" class="img-fluid" alt="" />
                </div>
            </div>
        </div>
    </section>

     <section id="section-banner">
        <div class="container">
            <div class="row align-items-center">
                <%--<div class="col-lg-6 d-none d-lg-block d-xl-block text-center wow fadeInRight" data-wow-delay="0s">
                                <img class="relative img-fluid" src="../Content/images/misc/5.png" alt="" />
                            </div>--%>

                <div class="col-lg-11 offset-md-1 wow fadeInLeft" data-wow-delay="0s">
                    <%--<span class="p-title droidkufiregular">الصفحة الرئيسية </span>--%><br>

                  
                    <p class="droidkufiregular">لدى جامعة الإمام عبد الرحمن بن فيصل منظومة متكاملة للبحث العلمي والابتكار، تحقق التنمية المستدامة للاقتصاد الوطني وتعزز تنافسيته عالميا، وتتوافق مع رؤية المملكة العربية السعودية 2030 بالتوجه نحو اقتصاد المعرفة كأولوية إستراتيجية. ولأن الابتكار هو أحد الأدوات المساهمة في تحقيق هذا الهدف؛ فقد جاء دور وحدة الابتكار بمعهد الابتكار وريادة الأعمال بوكالة  الجامعة للبحث العلمي والابتكار للعمل على تنمية واحتضان الفكر الابتكاري لمنسوبي الجامعة على المستويين الفردي والمؤسسي، وتحفيزهم على ممارسة التفكير الابتكاري، والمشاركة في تقديم حلول أصيلة للمشكلات البيئية والمجتمعية، بما يتناسب مع الاستغلال الأمثل للموارد الاقتصادية في ظل المحددات البيئية المحيطة.</p>
                    <h2 class="droidkufiregular">جائزة الابتكار السنوية
                    </h2>
                    <p class="droidkufiregular">
                        تعتبر جائزة الابتكار السنوية أحد المشاريع الابتكارية التي يسعى  معهد الابتكار وريادة الأعمال بوكالة الجامعة للبحث العلمي والابتكار لتنفيذها بالتعاون مع لجنة جائزة الابتكار السنوية، المكونة من مجموعة عالية المستوى من أعضاء هيئة التدريس بجامعة الإمام عبد الرحمن بن فيصل من ذوي الخبرات المتميزة والسمات الابتكارية في التخصصات العلمية المختلفة، وبإشراف ورئاسة سعادة نائب رئيس الجامعة للبحث العلمي والابتكار، لتصبح تلك المسابقة حدثا سنويا مميزا للجامعة. وهي جائزة سنوية  تستهدف جميع منسوبي جامعة الإمام عبد الرحمن بن فيصل  من أعضاء هيئة تعليمية وإدارية وطلبة من كافة التخصصات والمسارات الصحية والهندسية والعلمية والإنسانية.
                    </p>
                    <div class="spacer-half"></div>
                    <%--<a class="btn-custom" href="features.html">Learn More</a>&nbsp;--%>
                               <%-- <a class="btn-border btn-invert" href="download.html">Download</a>--%>
                </div>
            </div>
        </div>
    </section>

    <section data-bgcolor="#f0f4fd">
        <div class="container">
            <div class="row">
               <%-- <div class="col text-center">
                    <h2 class="droidkufiregular">بيانات إرشادية</h2>
                    <div class="small-border"></div>

                </div>--%>
            </div>

            <div class="row sequence">
                <div class="col-lg-4 col-md-6 col-sm-12 sq-item wow">
                    <div class="pricing-s1 mb30">
                        <div class="top">
                            <h2 class="droidkufiregular">الرؤية</h2>
                        </div>
                        <div class="mid text-light bg-color" style="height: 400px">
                            <p class="droidkufiregular">
                                تنمية الفكر الابتكاري المعزز للتوجه نحو الاقتصاد المعرفي.
                            </p>
                        </div>

                        <div class="bottom">
                        </div>

                     
                    </div>
                </div>
                <div class="col-lg-4 col-md-6 col-sm-12 sq-item wow">
                    <div class="pricing-s1 mb30">
                        <div class="top">
                            <h2 class="droidkufiregular">الرسالة</h2>
                         
                        </div>
                        <div class="mid text-light bg-color" style="height: 400px">
                            <p class="droidkufiregular">
                                توفير بيئة داعمة ومحفزة تعمل على تحويل الجامعة إلى جامعة ابتكارية قادرة على دعم سياسة الجامعة نحو الاستثمار في صناعة المعرفة وتوطينها وبما يحقق الاحتياجات المجتمعية. 
                            </p>
                        </div>
                        <div class="bottom">
                           
                        </div>

                     
                    </div>
                </div>
                <div class="col-lg-4 col-md-6 col-sm-12 sq-item wow">
                    <div class="pricing-s1 mb30">
                        <div class="top">
                            <h2 class="droidkufiregular">الأهداف</h2>
                          
                        </div>
                        <div class="mid text-light bg-color" style="height: 400px">
                            <ul class="droidkufiregular">
                                <li>نشر ثقافة الابتكار والإبداع وترسيخها لدى منسوبي الجامعة.</li>
                                <li>دعم وتبني الابتكارات لمنسوبي الجامعة وتشجيعهم على تقديم أفكارهم وتحويلها إلى ابتكارات ذات قيمة اقتصادية.</li>
                                <li>خلق حلول ابتكارية مستدامة للمشاكل المجتمعية مما يساهم في تعزيز البنية التحتية بالجامعة.</li>

                            </ul>

                        </div>
                        <div class="bottom">
                        </div>

                     
                    </div>
                </div>



            </div>

            <div class="spacer-double"></div>
            <section>
                <div class="container">
                    <div class="row align-items-center">

                        <div class="col-lg-12 offset-md-0 wow fadeInLeft" data-wow-delay="0s">

                            <p class="droidkufiregular">
                           <%--     تقدم للجائزة 93 مشروع ابتكاري من 209 عضو هيئة تدريس وهيئة إدارية وطلبة، تم تحكيم المشاريع من قبل لجنة تحكيم مكونة من نخبة مميزة من المحكمين الأكاديميين والمهنيين ذوي الخبرة والكفاءة المشهود لها، ممن بذلوا كافة الجهود لتكون عملية التقييم عملية لائقة تقوم على مبادئ السرية والشفافية.--%>
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    </section>
</asp:Content>
