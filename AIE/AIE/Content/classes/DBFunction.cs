using System;
using System.Data;
using System.Data.SqlClient;
using System.Diagnostics;

namespace DBFunction
{
    public static class Ado
    {
        /// <summary>Saves one Contact page message (dbo.ContactUsInsert). False when it could not be saved.</summary>
        public static bool ContactUsInsert(string fullName, string email, string mobile, string message, bool newsOptIn)
        {
            try
            {
                var connString = System.Configuration.ConfigurationManager.ConnectionStrings["AIEConnectionString"].ConnectionString;
                using (var conn = new SqlConnection(connString))
                using (var cmd = new SqlCommand("dbo.ContactUsInsert", conn) { CommandType = CommandType.StoredProcedure })
                {
                    cmd.Parameters.Add("@FullName", SqlDbType.NVarChar, 150).Value = fullName;
                    cmd.Parameters.Add("@Email", SqlDbType.VarChar, 100).Value = email;
                    cmd.Parameters.Add("@Mobile", SqlDbType.VarChar, 25).Value = (object)mobile ?? DBNull.Value;
                    cmd.Parameters.Add("@Message", SqlDbType.NVarChar, -1).Value = message;
                    cmd.Parameters.Add("@NewsOptIn", SqlDbType.Bit).Value = newsOptIn;
                    conn.Open();
                    cmd.ExecuteNonQuery();
                    return true;
                }
            }
            catch (Exception ex) when (ex is SqlException || ex is InvalidOperationException || ex is ArgumentException)
            {
                // the visitor is told the message was not sent; the reason stays on the server
                Trace.TraceError("Contact message not saved: " + ex.Message);
                return false;
            }
        }
    }
}
