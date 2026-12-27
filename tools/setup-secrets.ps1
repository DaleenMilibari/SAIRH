# Saves the database connection (and, optionally, API keys) in your User Secrets (outside the project, never in git). See SECRETS.md.
# Run from the repo folder:   powershell -ExecutionPolicy Bypass -File tools\setup-secrets.ps1
$id = "57d8b821-85f4-447a-9131-e99e6ba4ce15"   # userSecretsId in AIE/AIE/Web.config
$dir = Join-Path $env:APPDATA "Microsoft\UserSecrets\$id"
$file = Join-Path $dir "secrets.xml"

$server = Read-Host "Database server (Enter = localhost,14333)"; if (-not $server) { $server = "localhost,14333" }
$db     = Read-Host "Database name (Enter = SAIRH)";            if (-not $db)     { $db = "SAIRH" }
$user   = Read-Host "Database user"
$secure = Read-Host "Database password" -AsSecureString
$pass   = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))

# Optional secret settings (press Enter to skip): the chatbot's Gemini API key and the encryption key used by DBFunction
function Ask-Secret([string]$label) {
  $s = Read-Host "$label (Enter = skip)" -AsSecureString
  [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s))
}
$gemini = Ask-Secret "Gemini API key"
$encKey = Ask-Secret "EncryptionKey (ask the team lead; must be the same on every server)"

function Esc([string]$s) { [Security.SecurityElement]::Escape($s) }
$main = "Server=$server;Database=$db;User Id=$user;Password=$pass;TrustServerCertificate=True;"
$ef   = "metadata=res://*/Content.Models.ModelApi.csdl|res://*/Content.Models.ModelApi.ssdl|res://*/Content.Models.ModelApi.msl;provider=System.Data.SqlClient;provider connection string=`"data source=$server;initial catalog=AIE;user id=$user;password=$pass;MultipleActiveResultSets=True;App=EntityFramework`""

New-Item -ItemType Directory -Force -Path $dir | Out-Null
@"
<?xml version="1.0" encoding="utf-8"?>
<root>
  <secrets ver="1.0">
    <secret name="AIEConnectionString" value="$(Esc $main)" />
    <secret name="EntitiesAPI" value="$(Esc $ef)" />
$(if ($gemini) { "    <secret name=`"Gemini:ApiKey`" value=`"$(Esc $gemini)`" />`n" })$(if ($encKey) { "    <secret name=`"EncryptionKey`" value=`"$(Esc $encKey)`" />`n" })  </secrets>
</root>
"@ | Set-Content -Path $file -Encoding UTF8
Write-Host "Saved to $file (only on this computer)."
