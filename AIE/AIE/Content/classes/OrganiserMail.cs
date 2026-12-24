using System;
using System.Configuration;
using System.Net;
using System.Net.Mail;
using System.Text;
using System.Web.Hosting;

namespace AIE
{
    /// <summary>
    /// A copy of each Contact message to the address set in the admin panel (Summit settings). The mail server is in Keys.config:
    /// SMTP_HOST and SMTP_FROM, with SMTP_PORT, SMTP_USER and SMTP_PASSWORD when it asks for them. Empty means no email: the
    /// message is saved either way and shows on the admin panel's Messages page.
    /// </summary>
    public static class OrganiserMail
    {
        public static void Copy(string name, string email, string mobile, string message)
        {
            var host = Read("SMTP_HOST");
            var from = Read("SMTP_FROM");
            string to;
            if (host.Length == 0 || from.Length == 0 || !SummitContent.Settings().TryGetValue("contact_email", out to) || to.Length == 0) return;
            var port = 587;
            int typed;
            if (int.TryParse(Read("SMTP_PORT"), out typed) && typed > 0) port = typed;
            var user = Read("SMTP_USER");
            var password = ConfigurationManager.AppSettings["SMTP_PASSWORD"] ?? "";
            var tls = Read("SMTP_TLS") != "0";
            var text = "Name: " + name + "\nEmail: " + email + "\nMobile: " + (string.IsNullOrEmpty(mobile) ? "-" : mobile) + "\n\n" + message;

            // after the page answers, so a slow mail server never keeps the visitor waiting
            HostingEnvironment.QueueBackgroundWorkItem(token =>
            {
                try
                {
                    using (var mail = new MailMessage { From = new MailAddress(from, "SAIRH 2027", Encoding.UTF8), Subject = "New message from the Contact page · SAIRH 2027", SubjectEncoding = Encoding.UTF8, Body = text, BodyEncoding = Encoding.UTF8 })
                    using (var client = new SmtpClient(host, port) { EnableSsl = tls, Timeout = 20000 })
                    {
                        mail.To.Add(to);
                        mail.ReplyToList.Add(email);
                        if (user.Length > 0) client.Credentials = new NetworkCredential(user, password);
                        client.Send(mail);
                    }
                }
                catch (Exception e)
                {
                    System.Diagnostics.Trace.TraceWarning("A Contact message was saved, but its email copy could not be sent: " + e.Message);
                }
            });
        }

        private static string Read(string key)
        {
            return (ConfigurationManager.AppSettings[key] ?? "").Trim();
        }
    }
}
