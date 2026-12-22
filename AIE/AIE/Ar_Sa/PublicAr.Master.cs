using DBFunction;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;
using System.Web.Security;
using System.Web.UI;
using System.Web.UI.WebControls;

namespace AIE
{
    public partial class PublicAr : System.Web.UI.MasterPage
    {
        protected void Page_Load(object sender, EventArgs e)
        {
            BtnToEn.NavigateUrl = OtherLanguagePage();
            if (!IsPostBack)
            {
                linkHomeAr.HRef = ResolveUrl("~/Ar_Sa/Default.aspx");

                string currentPage = Request.Url.AbsolutePath.ToLower();

                if (currentPage.Contains("publication") || currentPage.Contains("ceremony"))
                    linkCeremonyAr.Attributes["class"] += " active";
                else if (currentPage.Contains("schedules"))
                    linkSchedulesAr.Attributes["class"] += " active";
                else if (currentPage.Contains("speakers") || currentPage.Contains("judges"))
                    linkSpeakersAr.Attributes["class"] += " active";
                else if (currentPage.Contains("sponsors"))
                    linkSponsorsAr.Attributes["class"] += " active";
                else if (currentPage.Contains("contactus"))
                    linkContactUsAr.Attributes["class"] += " active";
                else if (currentPage.EndsWith("/default.aspx") || currentPage.EndsWith("/default") || currentPage == "/ar_sa" || currentPage == "/ar_sa/" || currentPage.EndsWith("/ar_sa/default.aspx"))
                    linkHomeAr.Attributes["class"] += " active"; 
            }
        }

        /// <summary>The same page in English. A plain link: one request instead of a form post and a redirect.</summary>
        private string OtherLanguagePage()
        {
            string path = Request.Url.AbsolutePath;
            foreach (string page in new[] { "Sponsors", "Speakers", "Schedules", "ContactUs", "Ceremony", "Publication" })
            {
                if (path.IndexOf(page, StringComparison.OrdinalIgnoreCase) >= 0) return "~/" + page;
            }
            return "~/";
        }
    }
}