using System;
using System.Collections.Generic;
using System.Linq;
using System.Web;
using System.Web.Http;

namespace AIE.App_Start
{
    public class WebApiConfig
    {
        public static void Register(HttpConfiguration config)
        {
            config.MapHttpAttributeRoutes();

            // A request body nested thousands of levels deep must not take the server down.
            config.Formatters.JsonFormatter.SerializerSettings.MaxDepth = 32;

            // The old "api/{controller}" route is off: it opened api/Login (every login with its password), api/Countdown, api/ContactUs
            // and api/ContactUsWithAuth, which the website does not use. Only the routes written on the controllers are served
            // (api/auth, api/chat). If another system still needs one of the old addresses, give that one action its own [Route].
           
        }
    }
}