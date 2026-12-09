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

        private void GetAbsolutePath()
        {
            string absolutepath = HttpContext.Current.Request.Url.AbsolutePath;
            Page.Header.Title = "";

            if (absolutepath.Contains("default"))
            {

                Response.Redirect("~/Ar_Sa/");
            }
            else if (absolutepath.Contains("Sponsors"))
            {
                Response.Redirect("~/Ar_Sa/Sponsors");
            }

            else if (absolutepath.Contains("Speakers") || absolutepath.Contains("Judges"))
            {
                Response.Redirect("~/Ar_Sa/Speakers");
            }

            else if (absolutepath.Contains("Winners"))
            {
                Response.Redirect("~/Ar_Sa/Winners");
            }
            else if (absolutepath.Contains("Schedules"))
            {
                Response.Redirect("~/Ar_Sa/Schedules");
            }
            else if (absolutepath.Contains("ContactUs"))
            {
                Response.Redirect("~/Ar_Sa/ContactUs");
            }
            else if (absolutepath.Contains("Ceremony"))
            {
                Response.Redirect("~/Ar_Sa/Ceremony");
            }
            else if (absolutepath.Contains("Publication"))
            {
                Response.Redirect("~/Ar_Sa/Publication");
            }
            else if (absolutepath.Contains("Dashboard"))
            {
                Response.Redirect("~/Ar_Sa/Dashboard");
            }
        }

        protected void BtnToAr_Click(object sender, EventArgs e)
        {
            GetAbsolutePath();
        }
    }
}