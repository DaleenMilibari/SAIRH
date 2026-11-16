# Database password – where it lives now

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

## Servers / CI (no User Secrets file)

The Node tools also accept environment variables:
`SAIRH_DB_CONNECTION` (a full connection string), or `DB_SERVER`, `DB_PORT`, `DB_DATABASE`, `DB_USER`, `DB_PASSWORD`.
For IIS / Azure, set the connection strings in the host's configuration instead of in `Web.config`.

## Still to do (needs whoever manages the database)

1. **Change the database password.** The old one is still in the git history, so anyone with the repo can read it.
   Moving it out of the files stops new leaks; only a new password makes the old one useless.
2. **Stop using `sa`.** `sa` is the full administrator of SQL Server. The website should use its own login that can only
   read/write the SAIRH tables.
3. Never commit `secrets.xml`, real connection strings or `.env` files.
