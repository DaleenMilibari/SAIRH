using System;
using System.Collections.Generic;
using System.Web;
using System.Web.Routing;
using Microsoft.AspNet.FriendlyUrls;

namespace AIE
{
    public static class RouteConfig
    {
        public static void RegisterRoutes(RouteCollection routes)
        {
            var settings = new FriendlyUrlSettings();
            settings.AutoRedirectMode = RedirectMode.Permanent;
            routes.EnableFriendlyUrls(settings);

            // Legacy backward-compatibility routes
            routes.MapPageRoute("LegacyJudgesRoute", "Judges", "~/Speakers.aspx");
            routes.MapPageRoute("LegacyJudgesArRoute", "Ar_Sa/Judges", "~/Ar_Sa/Speakers.aspx");

            // the retired phone-only pages go to the responsive pages (301)
            routes.Add("LegacyJudgesMRoute", new Route("Judges_m", new LegacyPageRedirect("~/Speakers")));
            routes.Add("LegacyPublicationMRoute", new Route("Publication_m", new LegacyPageRedirect("~/Publication")));
            routes.Add("LegacySchedulesMRoute", new Route("Schedules_m", new LegacyPageRedirect("~/Schedules")));

            // pages that moved into the app (registration, sign-in, profile, survey, booth visit, QR pass, dashboard)
            LegacyAppRedirect.RegisterRoutes(routes);
        }
    }
}
