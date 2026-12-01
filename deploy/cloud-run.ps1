# 여울세끼 AI 서버를 Google Cloud Run에 배포하고, 그 주소로 .ait를 다시 빌드해요.
#
#   npm run deploy:server
#   npm run deploy:server -- -AllowedOrigins "https://xxx"   (허용 Origin 지정 시)
#
# 하는 일
#   1. gcloud 로그인 / 프로젝트 선택 / 필요한 API 켜기
#   2. .env 의 GEMINI_API_KEY 를 Secret Manager 에 저장 (코드나 이미지에는 안 들어가요)
#   3. server/ 를 Cloud Run 에 배포
#   4. 배포 주소를 .env.production 의 VITE_AI_API_URL 에 기록
#   5. npm run build 로 woolsbappick.ait 다시 생성
param(
  [string]$Project = 'gen-lang-client-0213490774',
  [string]$Region = 'asia-northeast3',   # 서울
  [string]$Service = 'yeoul-ai',
  [string]$Secret = 'gemini-api-key',
  [string]$AllowedOrigins = ''
)

$ErrorActionPreference = 'Continue'
Set-Location (Join-Path $PSScriptRoot '..')

function Write-Step([string]$msg) { Write-Host "`n>> $msg" -ForegroundColor Cyan }
function Stop-Deploy([string]$msg) { Write-Host "`n[실패] $msg" -ForegroundColor Red; exit 1 }
# param 블록 없이 $args 를 그대로 넘겨요 (--region 같은 인자를 PowerShell이 가로채지 않게)
function Invoke-Gcloud {
  $gcloudArgs = @($args | ForEach-Object { $_ })
  & gcloud @gcloudArgs
  if ($LASTEXITCODE -ne 0) { Stop-Deploy "gcloud $($gcloudArgs[0..1] -join ' ') 단계에서 실패했어요. 위 메시지를 확인해주세요." }
}

# ---------- 0. 준비 ----------
if (-not (Get-Command gcloud -ErrorAction SilentlyContinue)) {
  Stop-Deploy "gcloud CLI가 없어요. https://cloud.google.com/sdk/docs/install 에서 설치한 뒤 터미널을 새로 열어주세요."
}
if (-not (Test-Path .env)) { Stop-Deploy ".env 파일이 없어요." }
$keyLine = Get-Content .env | Where-Object { $_ -match '^\s*GEMINI_API_KEY\s*=' } | Select-Object -First 1
$geminiKey = if ($keyLine) { ($keyLine -split '=', 2)[1].Trim().Trim('"').Trim("'") } else { '' }
if (-not $geminiKey) { Stop-Deploy ".env 에 GEMINI_API_KEY 값이 없어요." }

# ---------- 1. 로그인 / 프로젝트 ----------
Write-Step "Google 계정 확인"
$account = & gcloud auth list --filter=status:ACTIVE --format='value(account)' 2>$null
if (-not $account) {
  Invoke-Gcloud auth login
} else {
  Write-Host "로그인됨: $account"
}
Invoke-Gcloud config set project $Project

Write-Step "필요한 Google Cloud 기능 켜기 (처음엔 1~2분 걸려요)"
& gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com
if ($LASTEXITCODE -ne 0) {
  Stop-Deploy "API를 켜지 못했어요. 대부분 결제 계정이 연결되지 않아서예요.`n  https://console.cloud.google.com/billing/linkedaccount?project=$Project 에서 결제 계정을 연결한 뒤 다시 실행해주세요."
}

# ---------- 2. 키를 Secret Manager에 저장 ----------
Write-Step "Gemini 키를 Secret Manager에 저장"
$tmp = [IO.Path]::GetTempFileName()
try {
  [IO.File]::WriteAllText($tmp, $geminiKey)   # 줄바꿈 없이 저장
  & gcloud secrets describe $Secret --format='value(name)' 2>$null | Out-Null
  if ($LASTEXITCODE -eq 0) {
    Invoke-Gcloud secrets versions add $Secret "--data-file=$tmp"
  } else {
    Invoke-Gcloud secrets create $Secret --replication-policy=automatic "--data-file=$tmp"
  }
} finally {
  Remove-Item $tmp -Force -ErrorAction SilentlyContinue
}

$projectNumber = & gcloud projects describe $Project --format='value(projectNumber)'
$runtimeSa = "$projectNumber-compute@developer.gserviceaccount.com"
Invoke-Gcloud secrets add-iam-policy-binding $Secret "--member=serviceAccount:$runtimeSa" --role=roles/secretmanager.secretAccessor --condition=None --quiet | Out-Null

# ---------- 3. Cloud Run 배포 ----------
Write-Step "Cloud Run에 AI 서버 배포 (처음엔 3~5분 걸려요)"
$deployArgs = @(
  'run', 'deploy', $Service,
  '--source', '.',
  '--region', $Region,
  '--allow-unauthenticated',
  "--set-secrets=GEMINI_API_KEY=${Secret}:latest",
  '--max-instances=2',          # 요금 폭주 방지
  '--memory=512Mi',
  '--timeout=60',
  '--quiet'
)
if ($AllowedOrigins) { $deployArgs += "--set-env-vars=^@^ALLOWED_ORIGINS=$AllowedOrigins" }
Invoke-Gcloud @deployArgs

$url = (& gcloud run services describe $Service --region $Region --format='value(status.url)').Trim()
if (-not $url) { Stop-Deploy "배포 주소를 가져오지 못했어요." }

Write-Step "서버 상태 확인: $url/health"
try {
  $health = Invoke-RestMethod "$url/health" -TimeoutSec 30
  if (-not $health.ok) { throw 'not ok' }
  Write-Host "정상 응답"
} catch {
  Stop-Deploy "서버가 응답하지 않아요. Cloud Run 로그를 확인해주세요: gcloud run services logs read $Service --region $Region"
}

# ---------- 4~5. 앱에 주소 연결하고 .ait 다시 빌드 ----------
Write-Step ".env.production 에 AI 서버 주소 기록"
$apiUrl = "$url/api/recommend"
[IO.File]::WriteAllText((Join-Path (Get-Location) '.env.production'), "VITE_AI_API_URL=$apiUrl`n")
Write-Host "VITE_AI_API_URL=$apiUrl"

Write-Step ".ait 다시 빌드"
& npm run build
if ($LASTEXITCODE -ne 0) { Stop-Deploy "npm run build 에 실패했어요." }

Write-Host "`n[완료] 끝났어요" -ForegroundColor Green
Write-Host "  AI 서버: $url"
Write-Host "  업로드할 파일: $(Join-Path (Get-Location) 'woolsbappick.ait')"
Write-Host "  서버 로그 보기: gcloud run services logs read $Service --region $Region"
