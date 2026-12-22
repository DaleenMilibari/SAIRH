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
    public partial class Public : System.Web.UI.MasterPage
    {
        protected void Page_Load(object sender, EventArgs e)
        {
            BtnToAr.NavigateUrl = OtherLanguagePage();
            if (!IsPostBack)
            {
                linkHome.HRef = ResolveUrl("~/Default.aspx");

                // New logic for setting the active class
                string currentPage = Request.Url.AbsolutePath.ToLower();

                if (currentPage.Contains("publication") || currentPage.Contains("ceremony"))
                    linkCeremony.Attributes["class"] += " active";
                else if (currentPage.Contains("schedules"))
                    linkSchedules.Attributes["class"] += " active";
                else if (currentPage.Contains("speakers") || currentPage.Contains("judges"))
                    linkSpeakers.Attributes["class"] += " active";
                else if (currentPage.Contains("sponsors"))
                    linkSponsors.Attributes["class"] += " active";
                else if (currentPage.Contains("contactus"))
                    linkContactUs.Attributes["class"] += " active";
                else if (currentPage.EndsWith("/default.aspx") || currentPage.EndsWith("/default") || currentPage == "/" || currentPage.EndsWith("/"))
                    linkHome.Attributes["class"] += " active";
            }
        }

        /// <summary>The same page in Arabic. A plain link: one request instead of a form post and a redirect.</summary>
        private string OtherLanguagePage()
        {
            string path = Request.Url.AbsolutePath;
            foreach (string page in new[] { "Sponsors", "Speakers", "Schedules", "ContactUs", "Ceremony", "Publication" })
            {
                if (path.IndexOf(page, StringComparison.OrdinalIgnoreCase) >= 0) return "~/Ar_Sa/" + page;
            }
            return "~/Ar_Sa/";
        }
    }
}