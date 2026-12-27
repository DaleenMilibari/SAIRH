/**
 * SAIRH – where the Node tools get the database connection (server.js, tools/sync_speakers.js).
 *
 * The password is NOT in the code or in Web.config any more. It is read, in this order, from:
 *   1. Environment variables:  SAIRH_DB_CONNECTION  (a full connection string)
 *                          or  DB_SERVER, DB_PORT, DB_DATABASE, DB_USER, DB_PASSWORD  (SA_PASSWORD also works)
 *   2. The ASP.NET User Secrets file – the SAME file Visual Studio uses for the website (see SECRETS.md):
 *        Windows:     %APPDATA%\Microsoft\UserSecrets\<userSecretsId>\secrets.xml
 *        macOS/Linux: ~/.microsoft/usersecrets/<userSecretsId>/secrets.xml
 * If neither is set, it returns null and the dev server runs without a database (local mock storage).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const BASE_DIR = __dirname;
const PLACEHOLDER = /set in user secrets/i;

/** The userSecretsId written in Web.config (configBuilders → Secrets). */
function userSecretsId() {
  try {
    const xml = fs.readFileSync(path.join(BASE_DIR, 'Web.config'), 'utf8');
    const m = xml.match(/userSecretsId=["']([^"']+)["']/i);
    return m ? m[1] : null;
  } catch (e) {
    return null;
  }
}

function secretsFilePath() {
  const id = userSecretsId();
  if (!id) return null;
  return process.platform === 'win32'
    ? path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Microsoft', 'UserSecrets', id, 'secrets.xml')
    : path.join(os.homedir(), '.microsoft', 'usersecrets', id, 'secrets.xml');
}

const unescapeXml = (s) =>
  s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** AIEConnectionString from the User Secrets file, or null. */
function connectionStringFromSecrets() {
  const file = secretsFilePath();
  if (!file || !fs.existsSync(file)) return null;
  try {
    const xml = fs.readFileSync(file, 'utf8');
    const m = xml.match(/<secret\s+name=["']AIEConnectionString["']\s+value=["']([^"']*)["']/i);
    return m && !PLACEHOLDER.test(m[1]) ? unescapeXml(m[1]) : null;
  } catch (e) {
    return null;
  }
}

/** "Server=host,port;Database=…;User Id=…;Password=…" → mssql config */
function parseConnectionString(cs) {
  const parts = {};
  cs.split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > -1) parts[p.slice(0, i).trim().toLowerCase()] = p.slice(i + 1).trim();
  });
  let server = parts['server'] || parts['data source'] || 'localhost';
  let port = 1433;
  const sep = server.includes(',') ? ',' : server.includes(':') ? ':' : null;
  if (sep) {
    const [h, p] = server.split(sep);
    server = h.trim();
    port = parseInt(p, 10) || port;
  }
  const user = parts['user id'] || parts['uid'];
  const password = parts['password'] || parts['pwd'];
  if (!user || !password) return null; // Windows / integrated logins are not supported by the Node tools
  return { user, password, server, port, database: parts['database'] || parts['initial catalog'] || 'SAIRH' };
}

/**
 * The database connection for the Node tools, or null when none is configured.
 * @param {number} [timeout] connect timeout in ms
 */
function getDbConfig(timeout = 4000) {
  const options = { trustServerCertificate: true, encrypt: false, connectTimeout: timeout };

  const fromEnvString = process.env.SAIRH_DB_CONNECTION && parseConnectionString(process.env.SAIRH_DB_CONNECTION);
  if (fromEnvString) return { ...fromEnvString, options, source: 'SAIRH_DB_CONNECTION' };

  const password = process.env.DB_PASSWORD || process.env.SA_PASSWORD;
  if (password) {
    return {
      user: process.env.DB_USER || 'sa',
      password,
      server: process.env.DB_SERVER || 'localhost',
      port: parseInt(process.env.DB_PORT || '14333', 10),
      database: process.env.DB_DATABASE || 'SAIRH',
      options,
      source: 'environment variables',
    };
  }

  const cs = connectionStringFromSecrets();
  const fromSecrets = cs && parseConnectionString(cs);
  if (fromSecrets) return { ...fromSecrets, options, source: 'User Secrets' };

  return null;
}

module.exports = { getDbConfig, secretsFilePath };
