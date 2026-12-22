using System.Text;
using System.Text.RegularExpressions;

namespace AIE
{
    /// <summary>Cleans and checks the phone number typed on the contact form.</summary>
    public static class MobileNumber
    {
        public static string Normalize(string mobile)
        {
            var sb = new StringBuilder();
            foreach (char c in (mobile ?? string.Empty).Trim())
            {
                if (c >= '\u0660' && c <= '\u0669') sb.Append((char)('0' + (c - '\u0660')));
                else if (c >= '\u06F0' && c <= '\u06F9') sb.Append((char)('0' + (c - '\u06F0')));
                else if (c == ' ' || c == '-' || c == '.' || c == '(' || c == ')') continue;
                else sb.Append(c);
            }
            return sb.ToString();
        }

        public static string Normalize(string countryCode, string nationalNumber)
        {
            countryCode = (countryCode ?? string.Empty).Trim();
            string cleanNational = Normalize(nationalNumber);

            // Strip leading zero if country code selected
            if (!string.IsNullOrEmpty(countryCode) && cleanNational.StartsWith("0"))
            {
                cleanNational = cleanNational.Substring(1);
            }

            // Strip duplicate country code if typed in national input
            if (!string.IsNullOrEmpty(countryCode) && countryCode.StartsWith("+"))
            {
                string numOnly = countryCode.Substring(1);
                if (cleanNational.StartsWith(countryCode))
                {
                    cleanNational = cleanNational.Substring(countryCode.Length);
                }
                else if (cleanNational.StartsWith(numOnly))
                {
                    cleanNational = cleanNational.Substring(numOnly.Length);
                }
            }

            if (string.IsNullOrEmpty(cleanNational)) return string.Empty;

            if (string.IsNullOrEmpty(countryCode))
            {
                return cleanNational.StartsWith("+") ? cleanNational : "+" + cleanNational;
            }

            return countryCode + cleanNational;
        }

        public static string Validate(string mobile)
        {
            if (string.IsNullOrEmpty(mobile)) return null;
            if (mobile.StartsWith("+966"))
            {
                return Regex.IsMatch(mobile, @"^\+9665[0-9]{8}$") ? null : "MobileInvalid";
            }
            return Regex.IsMatch(mobile, @"^\+[1-9][0-9]{6,14}$") ? null : "MobileInvalid";
        }
    }
}
