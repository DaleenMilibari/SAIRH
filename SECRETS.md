# Database password and API keys – where they live now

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

## Servers / CI (no User Secrets file)

The Node tools also accept environment variables:
`SAIRH_DB_CONNECTION` (a full connection string), or `DB_SERVER`, `DB_PORT`, `DB_DATABASE`, `DB_USER`, `DB_PASSWORD`.
For IIS / Azure, set the connection strings in the host's configuration instead of in `Web.config`.

## Still to do (needs whoever manages the database)

1. **Change the database password.** The old one is still in the git history, so anyone with the repo can read it.
   Moving it out of the files stops new leaks; only a new password makes the old one useless.
2. **Stop using `sa`.** `sa` is the full administrator of SQL Server. The website should use its own login that can only
   read/write the SAIRH tables.
3. Never commit `secrets.xml`, real connection strings, API keys or `.env` files.
