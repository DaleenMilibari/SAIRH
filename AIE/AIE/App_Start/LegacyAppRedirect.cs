using System;
using System.Web;
using System.Web.Routing;

namespace AIE
{
    /// <summary>
    /// Registration, sign-in, the profile, the survey, booth visits, the QR pass and the account dashboard now live only in the
    /// SAIRH app. Old links, bookmarks and printed NFC tags that still point at those website pages land here and are sent to the
    /// Home page's "download the app" section. The redirect is temporary (302) because that target will be replaced by the final
    /// store buttons (board task WEB-9).
    /// </summary>
    public class LegacyAppRedirect : IRouteHandler, IHttpHandler
    {
        private readonly string _home;

        public LegacyAppRedirect(string home)
        {
            _home = home;
        }

        public IHttpHandler GetHttpHandler(RequestContext requestContext)
        {
            return this;
        }

        public bool IsReusable
        {
            get { return true; }
        }

        public void ProcessRequest(HttpContext context)
        {
            context.Response.Redirect(VirtualPathUtility.ToAbsolute(_home) + "#qr-section", false);
            context.ApplicationInstance.CompleteRequest();
        }

        /// <summary>The website pages that moved into the app (the same names exist under Ar_Sa/ for Arabic).</summary>
        private static readonly string[] Pages =
        {
            "Login", "Register", "Profile", "ForgotPassword", "ResetPassword",
            "Survey", "BoothVisit", "QrCode", "Dashboard"
        };

        public static void RegisterRoutes(RouteCollection routes)
        {
            foreach (string page in Pages)
            {
                AddRoute(routes, page, "~/");
                AddRoute(routes, "Ar_Sa/" + page, "~/Ar_Sa/");
            }
        }

        private static void AddRoute(RouteCollection routes, string url, string home)
        {
            // with and without the .aspx ending, so old bookmarks of either kind work
            routes.Add("LegacyApp_" + url.Replace('/', '_'), new Route(url, new LegacyAppRedirect(home)));
            routes.Add("LegacyApp_" + url.Replace('/', '_') + "_aspx", new Route(url + ".aspx", new LegacyAppRedirect(home)));
        }
    }

    /// <summary>
    /// The old phone-only pages (Judges_m, Publication_m, Schedules_m) were retired: the normal pages are responsive. Old links and
    /// bookmarks are sent to the page that replaced them with a permanent (301) redirect.
    /// </summary>
    public class LegacyPageRedirect : IRouteHandler, IHttpHandler
    {
        private readonly string _target;

        public LegacyPageRedirect(string target)
        {
            _target = target;
        }

        public IHttpHandler GetHttpHandler(RequestContext requestContext)
        {
            return this;
        }

        public bool IsReusable
        {
            get { return true; }
        }

        public void ProcessRequest(HttpContext context)
        {
            context.Response.RedirectPermanent(VirtualPathUtility.ToAbsolute(_target), false);
            context.ApplicationInstance.CompleteRequest();
        }
    }
}
