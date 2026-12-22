using DBFunction;
using System;
using System.Collections.Generic;
using System.Net;
using System.Net.Http;
using System.Web;
using System.Web.Http;

namespace AIE.Controllers
{
    // Sign-in only. Registration, profile and password reset moved into the SAIRH app (board task WEB-3);
    // sign-in stays because the speakers admin page (Admin/ManageSummit) still needs an administrator session.
    [RoutePrefix("api/auth")]
    public class AuthController : ApiController
    {
        // ------------------------------------------------------------------
        // DTOs
        // ------------------------------------------------------------------

        public class LoginRequest
        {
            public string Email { get; set; }
            public string Password { get; set; }
            public bool RememberMe { get; set; }
        }

        // ------------------------------------------------------------------
        // Endpoints
        // ------------------------------------------------------------------

        [HttpPost]
        [Route("login")]
        public HttpResponseMessage Login([FromBody] LoginRequest req)
        {
            if (req == null)
                return Request.CreateResponse(HttpStatusCode.BadRequest, new { error = "Request body is required." });

            string email = AuthService.NormalizeEmail(req.Email);
            string password = req.Password ?? string.Empty;

            if (string.IsNullOrEmpty(email) || string.IsNullOrEmpty(password))
            {
                return Request.CreateResponse(HttpStatusCode.BadRequest, new {
                    success = false,
                    error = AuthMessages.Get("CredentialsRequired", false)
                });
            }

            string emailErr = AuthService.ValidateEmail(email);
            if (emailErr != null)
            {
                return Request.CreateResponse(HttpStatusCode.BadRequest, new {
                    success = false,
                    error = AuthMessages.Get(emailErr, false)
                });
            }

            if (password.Length > AuthService.MaxPasswordLength || password.IndexOf('\0') >= 0)
            {
                return Request.CreateResponse(HttpStatusCode.Unauthorized, new {
                    success = false,
                    error = AuthMessages.Get("InvalidCredentials", false),
                    code = "InvalidCredentials"
                });
            }

            try
            {
                AuthService.Account account;
                var status = AuthService.SignIn(email, password, out account, req.RememberMe);

                switch (status)
                {
                    case AuthService.SignInStatus.Success:
                        AuthService.StartSession(account, req.RememberMe);
                        return Request.CreateResponse(HttpStatusCode.OK, new {
                            success = true,
                            message = "Sign in successful.",
                            user = account
                        });

                    case AuthService.SignInStatus.LockedOut:
                        return Request.CreateResponse(HttpStatusCode.Forbidden, new {
                            success = false,
                            error = AuthMessages.Get("LockedOut", false),
                            code = "LockedOut"
                        });

                    case AuthService.SignInStatus.Blocked:
                        return Request.CreateResponse(HttpStatusCode.Forbidden, new {
                            success = false,
                            error = AuthMessages.Get("Blocked", false),
                            code = "Blocked"
                        });

                    case AuthService.SignInStatus.InvalidCredentials:
                    default:
                        return Request.CreateResponse(HttpStatusCode.Unauthorized, new {
                            success = false,
                            error = AuthMessages.Get("InvalidCredentials", false),
                            code = "InvalidCredentials"
                        });
                }
            }
            catch (Exception ex)
            {
                AuthService.LogError("API Login", ex);
                return Request.CreateResponse(HttpStatusCode.InternalServerError, new {
                    success = false,
                    error = AuthMessages.Get("GenericError", false)
                });
            }
        }

        [HttpPost]
        [Route("logout")]
        public HttpResponseMessage Logout()
        {
            AuthService.EndSession();
            return Request.CreateResponse(HttpStatusCode.OK, new { success = true, message = "Successfully logged out." });
        }

        [HttpGet]
        [Route("status")]
        public HttpResponseMessage GetStatus()
        {
            var user = Ado.UserDetails;
            if (user == null)
            {
                return Request.CreateResponse(HttpStatusCode.OK, new { isAuthenticated = false });
            }

            var account = AuthService.GetById(user.UserID);
            return Request.CreateResponse(HttpStatusCode.OK, new {
                isAuthenticated = true,
                user = account ?? (object)user
            });
        }
    }
}
