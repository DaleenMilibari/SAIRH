using DBFunction;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Web;
using System.Web.UI;
using System.Web.UI.WebControls;

namespace AIE
{
    public partial class ContactUs : System.Web.UI.Page
    {
        protected void Page_Load(object sender, EventArgs e)
        {
            divError.Visible = false;
            divError.Attributes["class"] = "error_input";
        }

        protected void BtnSubmit_Click(object sender, EventArgs e)
        {
            // A robot filled the hidden box, or one address is sending message after message.
            if (!string.IsNullOrEmpty(Request.Form["website"]) || RateLimit.Over("contact", Request.UserHostAddress, 5, TimeSpan.FromMinutes(10)))
            {
                divError.Visible = true;
                divError.Attributes["class"] = "alert alert-danger";
                divError.InnerHtml = "Too many messages were sent. Please try again in a few minutes.";
                return;
            }
            string name = (TxtName.Text ?? string.Empty).Replace("#~~#", " ").Trim();
            string email = (TxtEmail.Text ?? string.Empty).Replace("#~~#", "").Trim();
            string message = (TxtMessage.Text ?? string.Empty).Replace("#~~#", " ").Trim();
            string countryCode = Request.Form["DdlContactCountryCode"] ?? "+966";
            string mobile = MobileNumber.Normalize(countryCode, TxtMobile.Text);

            if (string.IsNullOrWhiteSpace(name) || name.Length < 3)
            {
                divError.Visible = true;
                divError.Attributes["class"] = "alert alert-danger";
                divError.InnerHtml = "Please enter your full name (at least 3 characters).";
                return;
            }
            if (!IsValidEmailAddress(email))
            {
                divError.Visible = true;
                divError.Attributes["class"] = "alert alert-danger";
                divError.InnerHtml = "Please enter a valid email address.";
                return;
            }
            if (!string.IsNullOrEmpty(mobile))
            {
                string mobErr = MobileNumber.Validate(mobile);
                if (mobErr != null)
                {
                    divError.Visible = true;
                    divError.Attributes["class"] = "alert alert-danger";
                    divError.InnerHtml = "Please enter a valid mobile number.";
                    return;
                }
            }
            if (string.IsNullOrWhiteSpace(message) || message.Length < 10)
            {
                divError.Visible = true;
                divError.Attributes["class"] = "alert alert-danger";
                divError.InnerHtml = "Please enter a message (at least 10 characters).";
                return;
            }

            bool saved = Ado.ContactUsInsert(HttpUtility.HtmlEncode(name), HttpUtility.HtmlEncode(email), mobile, HttpUtility.HtmlEncode(message), ChkNews.Checked);
            if (!saved)
            {
                // keep what was typed, and say so, instead of thanking them for a message that was lost
                divError.Visible = true;
                divError.Attributes["class"] = "alert alert-danger";
                divError.InnerHtml = "Your message could not be sent. Please email Rad-AI@iau.edu.sa.";
                return;
            }
            OrganiserMail.Copy(name, email, mobile, message);
            divError.Visible = true;
            divError.Attributes["class"] = "alert alert-success";
            divError.InnerHtml = "Your message has been submitted successfully! Thank you for contacting SAIRH 2027.";

            TxtName.Text = "";
            TxtMobile.Text = "";
            TxtEmail.Text = "";
            TxtMessage.Text = "";
            ChkNews.Checked = false;
        }

        public bool IsValidEmailAddress(string email)
        {
            if (!string.IsNullOrEmpty(email) && new EmailAddressAttribute().IsValid(email))
                return true;
            else
                return false;
        }

    }
}