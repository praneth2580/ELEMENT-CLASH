# Sets up the voice recorder on a new Windows machine (PowerShell): a Python
# virtual environment with the pinned packages, and the Kokoro model files,
# checked against their SHA-256. Safe to run again: it skips what's already there.
#
#   powershell -ExecutionPolicy Bypass -File tools\voice\setup.ps1
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$Release = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1"
$Files = @(
  @{ Name = "kokoro-v1.0.fp16.onnx"; Sha = "f3a290d384fbb27966d462905c71a46cef9e5fd00516b40df32a0b4afe77ac96" },  # 156 MB
  @{ Name = "voices-v1.0.bin"; Sha = "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d" }         # 27 MB
)

$Python = (Get-Command python -ErrorAction SilentlyContinue).Source
if (-not $Python) { throw "Python 3.10+ is needed (3.12 was used): https://www.python.org/downloads/" }

if (-not (Test-Path .venv)) {
  Write-Host "Creating .venv with $(& $Python --version)..."
  & $Python -m venv .venv
}
$Vpy = Join-Path $PSScriptRoot ".venv\Scripts\python.exe"
& $Vpy -m pip install --quiet --upgrade pip
& $Vpy -m pip install --quiet -r requirements.txt
if ($LASTEXITCODE -ne 0) { throw "pip install failed" }
Write-Host "Packages installed."

New-Item -ItemType Directory -Force models | Out-Null
foreach ($f in $Files) {
  $path = Join-Path "models" $f.Name
  if ((Test-Path $path) -and ((Get-FileHash $path -Algorithm SHA256).Hash.ToLower() -eq $f.Sha)) {
    Write-Host "$($f.Name) already downloaded."
    continue
  }
  Write-Host "Downloading $($f.Name)..."
  $part = "$path.part"
  Invoke-WebRequest -Uri "$Release/$($f.Name)" -OutFile $part -UseBasicParsing
  $got = (Get-FileHash $part -Algorithm SHA256).Hash.ToLower()
  if ($got -ne $f.Sha) { Remove-Item $part; throw "Checksum mismatch for $($f.Name) (got $got)" }
  Move-Item -Force $part $path
  Write-Host "$($f.Name) verified."
}

& $Vpy -I -c "import kokoro_onnx, soundfile; assert 'MP3' in soundfile.available_formats(); print('Voice recorder ready.')"
