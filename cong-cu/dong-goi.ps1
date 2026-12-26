# Gom các tệp của web vào một thư mục riêng, rồi kiểm tra trước khi đưa lên fptservice.vn.
# GitHub tự chạy tệp này. Muốn thử trên máy: powershell -ExecutionPolicy Bypass -File cong-cu\dong-goi.ps1 -Ra <thư mục mới>
param([Parameter(Mandatory)][string]$Ra)
$ErrorActionPreference = 'Stop'
$Goc = Split-Path -Parent $PSScriptRoot
if (Test-Path -LiteralPath $Ra) { throw "Thư mục $Ra đã có sẵn, hãy chọn tên khác." }
$Ra = (New-Item -ItemType Directory -Path $Ra).FullName

# Chỉ những thứ ghi ở đây mới lên web. Thêm thư mục mới cho web thì thêm tên vào ThuMuc.
$ThuMuc = 'assets', 'bai-viet', 'css', 'data', 'js'
$TepGoc = '\.html$|^\.htaccess$|^robots\.txt$|^sitemap\.xml$|^google[0-9a-f]+\.html$'
$BoQua = '^(xem-thu-.*\.html|noi-dung\.txt|HUONG-DAN\.txt|desktop\.ini|Thumbs\.db|\.DS_Store)$'

$tep = @(Get-ChildItem -LiteralPath $Goc -File -Force | Where-Object { $_.Name -match $TepGoc })
foreach ($t in $ThuMuc) { $tep += @(Get-ChildItem -LiteralPath (Join-Path $Goc $t) -File -Recurse -Force) }
$co = New-Object 'Collections.Generic.HashSet[string]' ([StringComparer]::Ordinal)
foreach ($f in $tep) {
  if ($f.Name -match $BoQua) { continue }
  $ten = $f.FullName.Substring($Goc.Length + 1).Replace('\', '/')
  $dich = Join-Path $Ra $ten
  $cha = Split-Path -Parent $dich
  if (-not (Test-Path -LiteralPath $cha)) { New-Item -ItemType Directory -Path $cha | Out-Null }
  Copy-Item -LiteralPath $f.FullName -Destination $dich
  [void]$co.Add($ten)
}

$loi = @()
# Phân biệt chữ hoa, chữ thường như máy chủ thật.
function Kiem-DuongDan([string]$Tu, [string]$Duong) {
  if ($Duong -match '^\s*(https?:|//|tel:|mailto:|data:|javascript:|#|\?|$)') { return }
  $p = [Uri]::UnescapeDataString(([Net.WebUtility]::HtmlDecode($Duong.Trim()) -split '[?#]')[0])
  if ($p.StartsWith('/')) { $p = $p.Substring(1) } else {
    $thuMuc = if ($Tu.Contains('/')) { $Tu.Substring(0, $Tu.LastIndexOf('/') + 1) } else { '' }
    $p = $thuMuc + $p
  }
  $phan = New-Object Collections.ArrayList
  foreach ($x in $p.Split('/')) { if ($x -eq '..') { if ($phan.Count) { $phan.RemoveAt($phan.Count - 1) } } elseif ($x -and $x -ne '.') { [void]$phan.Add($x) } }
  $p = $phan -join '/'
  if ($p -and -not $co.Contains($p) -and -not $co.Contains("$p.html")) { "${Tu}: không thấy $Duong" }
}

foreach ($ten in $co) {
  if ($ten -match '\.html$') {
    $chu = [IO.File]::ReadAllText((Join-Path $Ra $ten))
    if ($chu -match '(?m)^(<<<<<<<|>>>>>>>) ') { $loi += "${ten}: còn dấu xung đột khi gộp" }
    foreach ($m in [regex]::Matches($chu, '\s(?:href|src|poster)="([^"]*)"')) { $loi += Kiem-DuongDan $ten $m.Groups[1].Value }
    foreach ($m in [regex]::Matches($chu, '\ssrcset="([^"]*)"')) { foreach ($a in $m.Groups[1].Value -split ',\s') { $loi += Kiem-DuongDan $ten ($a.Trim() -split '\s')[0] } }
    foreach ($m in [regex]::Matches($chu, '(?s)<script type="application/ld\+json">(.*?)</script>')) { try { [void]($m.Groups[1].Value | ConvertFrom-Json) } catch { $loi += "${ten}: dữ liệu cho Google bị sai cú pháp" } }
  } elseif ($ten -match '\.css$') {
    $chu = [IO.File]::ReadAllText((Join-Path $Ra $ten)) -replace '(?s)/\*.*?\*/', ''
    foreach ($m in [regex]::Matches($chu, 'url\(\s*["'']?([^"'')]+)')) { $loi += Kiem-DuongDan $ten $m.Groups[1].Value }
  }
}
foreach ($can in 'index.html', 'tin-tuc.html', '404.html', '.htaccess', 'robots.txt', 'sitemap.xml', 'js/config/forms.js') { if (-not $co.Contains($can)) { $loi += "Thiếu tệp $can" } }
if ([IO.File]::ReadAllText((Join-Path $Ra 'index.html')) -match '<meta name="robots" content="[^"]*noindex') { $loi += 'index.html: đang chặn Google' }
[xml]$soDo = [IO.File]::ReadAllText((Join-Path $Ra 'sitemap.xml'))
foreach ($d in @($soDo.urlset.url)) { $p = $d.loc -replace '^https://fptservice\.vn/', ''; if ($p -and -not $co.Contains("$p.html")) { $loi += "sitemap.xml: không có trang $($d.loc)" } }

$loi = @($loi | Where-Object { $_ } | Select-Object -Unique)
if ($loi.Count) {
  Write-Host "DỪNG: có $($loi.Count) lỗi, chưa đưa gì lên web."
  $loi | Select-Object -First 50 | ForEach-Object { Write-Host "  $_" }
  exit 1
}

# Gắn mã phiên bản theo nội dung (css/forms.css?v=1a2b3c4d). Hosting cho trình duyệt giữ CSS 7 ngày,
# nên thiếu mã này thì khách cũ thấy trang mới với giao diện cũ. Chỉ sửa trong bản đóng gói.
$sha = [Security.Cryptography.SHA256]::Create()
$Latin = [Text.Encoding]::GetEncoding(28591) # đọc, ghi từng byte để giữ nguyên chữ tiếng Việt
$ma = @{}
function Gan-Ma([string]$Ten) {
  if (-not $co.Contains($Ten)) { return $Ten }
  if (-not $ma.ContainsKey($Ten)) {
    $ma[$Ten] = [BitConverter]::ToString($sha.ComputeHash([IO.File]::ReadAllBytes((Join-Path $Ra $Ten)))).Replace('-', '').Substring(0, 8).ToLower()
  }
  "${Ten}?v=$($ma[$Ten])"
}
function Sua-DuongDan([string]$Ten, [string]$Mau) {
  $duong = Join-Path $Ra $Ten
  $chu = $Latin.GetString([IO.File]::ReadAllBytes($duong))
  $moi = [regex]::Replace($chu, $Mau, { param($m) $m.Groups[1].Value + (Gan-Ma $m.Groups[2].Value) + $m.Groups[3].Value })
  if ($moi -cne $chu) { [IO.File]::WriteAllBytes($duong, $Latin.GetBytes($moi)) }
}
# runtime.js chứa địa chỉ các tệp tải sau, nên sửa trước khi tính mã của chính nó.
Sua-DuongDan 'js/config/runtime.js' '(")((?:css|js)/[^"?]+\.(?:css|js))(")'
foreach ($ten in $co) { if ($ten -match '\.html$') { Sua-DuongDan $ten '(\s(?:href|src)="/?)((?:css|js)/[^"?]+\.(?:css|js))(")' } }

# Bỏ khoảng trắng đầu dòng của trang chủ cho nhẹ. Chỉ sửa trong bản đóng gói, vẫn giữ chỗ xuống dòng.
# Ghi chú và nội dung thẻ script, style, pre, textarea được giữ nguyên từng ký tự.
$duong = Join-Path $Ra 'index.html'
$chu = $Latin.GetString([IO.File]::ReadAllBytes($duong))
$moi = [regex]::Replace($chu, '(?ims)<!--.*?-->|<(script|style|pre|textarea)\b.*?</\1\s*>|^[ \t]+', { param($m) if ($m.Value[0] -eq '<') { $m.Value } else { '' } })
if (($moi -replace '[ \t]', '') -cne ($chu -replace '[ \t]', '')) { Write-Host 'DỪNG: bỏ khoảng trắng làm đổi nội dung index.html.'; exit 1 }
[IO.File]::WriteAllBytes($duong, $Latin.GetBytes($moi))

Write-Host "ĐẠT: $($co.Count) tệp sẵn sàng đưa lên web, $($ma.Count) tệp CSS/JS có mã phiên bản."