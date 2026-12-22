using System.Data;

namespace DBFunction
{
    public class Ado
    {
        private static string _connString = System.Configuration.ConfigurationManager.ConnectionStrings["AIEConnectionString"].ConnectionString;
        private static bool _blnError = false;
        private static string _strError = "";

        public static bool BlnError
        {
            get
            {
                if (_blnError == true)
                {
                    _blnError = false;
                    return true;
                }
                else
                {
                    return false;
                }
            }
            set
            {
                //blnError = value;
            }
        }

        public static string StrError
        {
            get
            {
                if (_strError != "")
                {
                    string str = _strError;
                    _strError = "";
                    return str;
                }
                else
                {
                    return "";
                }

            }
            set { }
        }

        public static DataView ContactUsInsert(string FullName, string Email, string Mobile, string Message, bool NewsOptIn)
        {
            DBFun.dbFunctions dbFun = new DBFun.dbFunctions(_connString);
            dbFun.ExecSelectProc("ContactUsInsert", FullName + "#~~#" + Email + "#~~#" + Mobile + "#~~#" + Message + "#~~#" + (NewsOptIn ? "1" : "0"));
            if (dbFun.blnError)
            {
                BlnError = true;
                _blnError = dbFun.blnError;
                _strError = dbFun.strError;
                return null;
            }
            return dbFun.DV;
        }

        public static DataSet LanguagesGet()
        {
            DBFun.dbFunctions dbFun = new DBFun.dbFunctions(_connString);
            dbFun.ExecSelectProc("LanguagesGet", "");
            if (dbFun.blnError)
            {
                BlnError = true;
                _blnError = dbFun.blnError;
                _strError = dbFun.strError;
                return null;
            }
            return dbFun.DSet;
        }
    }
}
