using AIE.App_Start;
using System;
using System.Configuration;
using System.Web;
using System.Web.Http;
using System.Web.Routing;

namespace AIE
{
    public class Global : HttpApplication
    {
        void Application_Start(object sender, EventArgs e)
        {
            GlobalConfiguration.Configure(WebApiConfig.Register);
            // Code that runs on application startup
            RouteConfig.RegisterRoutes(RouteTable.Routes);
            //BundleConfig.RegisterBundles(BundleTable.Bundles);
        }

        /// <summary>Plain http is sent to https (appSettings "Security:RequireHttps"; this computer is left alone).</summary>
        void Application_BeginRequest(object sender, EventArgs e)
        {
            // one address for the site: the bare domain goes to www
            if (string.Equals(Request.Url.Host, "sairh.ruaahealth.sa", StringComparison.OrdinalIgnoreCase))
            {
                Response.RedirectPermanent("https://www.sairh.ruaahealth.sa" + Request.RawUrl, false);
                CompleteRequest();
                return;
            }
            if (!string.Equals(ConfigurationManager.AppSettings["Security:RequireHttps"], "true", StringComparison.OrdinalIgnoreCase)) return;
            if (Request.IsSecureConnection || Request.IsLocal) return;
            if (string.Equals(Request.Headers["X-Forwarded-Proto"], "https", StringComparison.OrdinalIgnoreCase)) return; // TLS ends at a proxy
            var target = new UriBuilder(Request.Url) { Scheme = Uri.UriSchemeHttps, Port = -1 };
            Response.RedirectPermanent(target.Uri.AbsoluteUri, false);
            CompleteRequest();
        }
    }
}