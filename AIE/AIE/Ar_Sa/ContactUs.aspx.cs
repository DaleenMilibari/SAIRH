using DBFunction;
using System;
using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Web;

namespace AIE.Ar_Sa
{
    public partial class ContactUs : System.Web.UI.Page
    {
        DataSet ds = new DataSet();
        protected void Page_Load(object sender, EventArgs e)
        {
            divError.Visible = false;
            divError.Attributes["class"] = "error_input droidkufiregular";
        }

        protected void BtnSubmit_Click(object sender, EventArgs e)
        {
            // A robot filled the hidden box, or one address is sending message after message.
            if (!string.IsNullOrEmpty(Request.Form["website"]) || RateLimit.Over("contact", Request.UserHostAddress, 5, TimeSpan.FromMinutes(10)))
            {
                divError.Visible = true;
                divError.Attributes["class"] = "alert alert-danger";
                divError.InnerHtml = "أُرسلت رسائل كثيرة. حاولوا مرة أخرى بعد دقائق.";
                return;
            }
            ds = Ado.LanguagesGet();
            if (Ado.BlnError)
            {
                string sError = Ado.StrError;
                return;
            }
            if (ds.Tables[0].Rows.Count > 0)
            {
                string name = (TxtName.Text ?? string.Empty).Replace("#~~#", " ").Trim();
                string email = (TxtEmail.Text ?? string.Empty).Replace("#~~#", "").Trim();
                string message = (TxtMessage.Text ?? string.Empty).Replace("#~~#", " ").Trim();
                string countryCode = Request.Form["DdlContactCountryCode"] ?? "+966";
                string mobile = MobileNumber.Normalize(countryCode, TxtMobile.Text);

                if (string.IsNullOrWhiteSpace(name) || name.Length < 3)
                {
                    divError.Visible = true;
                    divError.Attributes["class"] = "alert alert-danger";
                    divError.InnerHtml = "يرجى إدخال الاسم الكامل (3 أحرف على الأقل).";
                    return;
                }
                if (!IsValidEmailAddress(email))
                {
                    divError.Visible = true;
                    divError.Attributes["class"] = "alert alert-danger";
                    divError.InnerHtml = ds.Tables[0].Select("Title='Email'")[0].ItemArray[3].ToString(); // "Email format not valid";
                    return;
                }
                if (!string.IsNullOrEmpty(mobile))
                {
                    string mobErr = MobileNumber.Validate(mobile);
                    if (mobErr != null)
                    {
                        divError.Visible = true;
                        divError.Attributes["class"] = "alert alert-danger";
                        divError.InnerHtml = "يرجى إدخال رقم جوال صحيح.";
                        return;
                    }
                }
                if (string.IsNullOrWhiteSpace(message) || message.Length < 10)
                {
                    divError.Visible = true;
                    divError.Attributes["class"] = "alert alert-danger";
                    divError.InnerHtml = "يرجى إدخال نص الرسالة (10 أحرف على الأقل).";
                    return;
                }

                var saved = Ado.ContactUsInsert(HttpUtility.HtmlEncode(name), HttpUtility.HtmlEncode(email), mobile, HttpUtility.HtmlEncode(message), ChkNews.Checked);
                if (saved == null)
                {
                    // keep what was typed, and say so, instead of thanking them for a message that was lost
                    divError.Visible = true;
                    divError.Attributes["class"] = "alert alert-danger";
                    divError.InnerHtml = "تعذّر إرسال رسالتك. يُرجى مراسلتنا على Rad-AI@iau.edu.sa.";
                    return;
                }
                divError.Visible = true;
                divError.Attributes["class"] = "alert alert-success";
                divError.InnerHtml = ds.Tables[0].Select("Title='Submitsuccess'")[0].ItemArray[3].ToString(); // "Successfully Submitted";

                TxtName.Text = "";
                TxtMobile.Text = "";
                TxtEmail.Text = "";
                TxtMessage.Text = "";
                ChkNews.Checked = false;
            }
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