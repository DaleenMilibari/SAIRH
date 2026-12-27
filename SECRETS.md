> **27 Dec 2026:** the website reads its database connection from `Web.config` and the Gemini key from `Keys.config`, as delivered to Ruaa.
> The User Secrets setup described below is not connected to the website or to the stand-in server in this branch.

# Passwords, keys and certificates – where they live now

The database password is **not** in `Web.config`, `server.js` or any other file in git any more.
Each computer keeps it in its own **User Secrets** file, outside the project:

`%APPDATA%\Microsoft\UserSecrets\57d8b821-85f4-447a-9131-e99e6ba4ce15\secrets.xml`

`Web.config` only has placeholders. `<connectionStrings configBuilders="Secrets">` makes ASP.NET replace them with the
values from that file when the site starts. The Node dev server (`server.js`) and `tools/sync_speakers.js` read the same file
(through `AIE/AIE/dbSecrets.js`), so one setup works for everything.

## Set it up on your computer (once)

From the repo folder in PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File tools\setup-secrets.ps1
```

It asks for the server, database, user and password (the password is not shown on screen) and writes `secrets.xml`.
Or copy `AIE/AIE/secrets.example.xml` to the path above and fill it in by hand.
In Visual Studio: right-click the AIE project → **Manage User Secrets** opens the same file.

## API keys and other secret settings

`Web.config`'s `<appSettings configBuilders="SecretSettings">` reads the same `secrets.xml`, so these never go in git either:

| Secret name | Used for | Needed? |
|---|---|---|
| `Gemini:ApiKey` | the website chatbot (`ChatController`) | only if you test the chatbot |
| `EncryptionKey` | `DBFunction` encrypt/decrypt | only where encrypted data is used. It must be **the same on every computer and server**, or old data can't be read. Get it from the team lead, never from git or chat |

`setup-secrets.ps1` asks for both (press Enter to skip). `SecretSettings` is *Greedy*: a key in `secrets.xml` is added
even if `Web.config` doesn't list it, so `EncryptionKey` needs no placeholder.

Note: `DBFunction.cs` on `main` still has an old encryption key written in the code (nothing on `main` calls those functions
today). When the code is updated to read `EncryptionKey` from the settings, that old key should be removed from the code and
**replaced with a new one**, because it is in the git history.

## The local test servers (server.js and dev_server.py)

- **Sign-in cookie key:** `dev_server.py` no longer has a key written in the code. Set `SESSION_SECRET` (any long random text) to
  stay signed in across restarts; without it a random key is made each time the server starts.
- **Database:** `dev_server.py` reads the connection from the same places as the Node tools: `SAIRH_DB_CONNECTION`, then this PC's
  User Secrets file, then Web.config.
- **HTTPS:** the certificate and private key are no longer in git (`.certs/` is ignored). Without them both servers run on HTTP only
  (http://localhost:52541). To have HTTPS on your own PC, make your own development certificate, for example:

  ```powershell
  dotnet dev-certs https --export-path AIE\AIE\.certs\cert.pem --format PEM --no-password
  ```

  This writes `cert.pem` and `key.pem` into `AIE\AIE\.certs` (only on your PC; never commit them).
- **Test accounts:** `mock_users.json` is no longer in git. The local servers make it again when they need it.

## Servers / CI (no User Secrets file)

The Node tools also accept environment variables:
`SAIRH_DB_CONNECTION` (a full connection string), or `DB_SERVER`, `DB_PORT`, `DB_DATABASE`, `DB_USER`, `DB_PASSWORD`.
For IIS / Azure, set the connection strings in the host's configuration instead of in `Web.config`.

## Still to do (needs the people who own the database and the Google account)

1. **Change the database password.** The old one is still in the git history, so anyone with the repo can read it.
   Moving it out of the files stops new leaks; only a new password makes the old one useless.
2. **Stop using `sa`.** `sa` is the full administrator of SQL Server. The website should use its own login that can only
   read/write the SAIRH tables.
3. **Cancel the old Google Maps key.** It was in `Content/js/maps.api.js` (an unused 2014 copy of Google's script, now deleted).
   Whoever owns the Google Cloud project should delete that key there; deleting the file does not make the old key stop working.
4. **Throw away the old HTTPS key.** `.certs/key.pem` was in git, so it must never be used for a real server. Each PC makes its own.
5. Never commit `secrets.xml`, real connection strings, API keys, private keys, certificates or `.env` files.
