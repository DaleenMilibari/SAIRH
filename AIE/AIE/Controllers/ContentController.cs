using Newtonsoft.Json.Linq;
using System;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Web.Hosting;
using System.Web.Http;

namespace AIE.Controllers
{
    /// <summary>What the pages show and organisers edit in the admin panel. Reading only; see SummitContent.</summary>
    public class ContentController : ApiController
    {
        [HttpGet]
        [Route("api/content/agenda")]
        public HttpResponseMessage Agenda()
        {
            return Json(SummitContent.Agenda(), "~/Content/data/agenda.json");
        }

        [HttpGet]
        [Route("api/content/speakers")]
        public HttpResponseMessage Speakers()
        {
            return Json(SummitContent.Speakers(), "~/Content/data/speakers.json");
        }

        /// <summary>Settings, partners and notices. Without the database the pages stay as they are written.</summary>
        [HttpGet]
        [Route("api/content/summit")]
        public HttpResponseMessage Summit()
        {
            return Json(SummitContent.Summit(), null);
        }

        [HttpGet]
        [Route("api/media/{id:int}")]
        public HttpResponseMessage Media(int id)
        {
            SummitContent.Upload file;
            try
            {
                file = SummitContent.Media(id);
            }
            catch (Exception e)
            {
                System.Diagnostics.Trace.TraceError("[Media] " + e);
                return new HttpResponseMessage(HttpStatusCode.ServiceUnavailable);
            }
            if (file == null) return new HttpResponseMessage(HttpStatusCode.NotFound);
            var response = new HttpResponseMessage(HttpStatusCode.OK) { Content = new ByteArrayContent(file.Bytes) };
            response.Content.Headers.ContentType = new MediaTypeHeaderValue(file.ContentType);
            response.Content.Headers.ContentDisposition = new ContentDispositionHeaderValue("inline");
            response.Headers.CacheControl = new CacheControlHeaderValue { Public = true, MaxAge = TimeSpan.FromHours(1) };
            return response;
        }

        private static HttpResponseMessage Json(JToken live, string fallback)
        {
            string body = null;
            if (live != null) body = live.ToString(Newtonsoft.Json.Formatting.None);
            else if (fallback != null)
            {
                var path = HostingEnvironment.MapPath(fallback);
                if (path != null && File.Exists(path)) body = File.ReadAllText(path, Encoding.UTF8);
            }
            if (body == null) return new HttpResponseMessage(HttpStatusCode.ServiceUnavailable);
            var response = new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(body, Encoding.UTF8, "application/json") };
            // an organiser's change should show on the next visit
            response.Headers.CacheControl = new CacheControlHeaderValue { NoCache = true };
            return response;
        }
    }
}
