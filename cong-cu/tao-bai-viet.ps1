# Dựng trang tin từ các thư mục trong bai-viet/. Cách dùng: bai-viet/HUONG-DAN.txt
#
#   tao-bai-viet.cmd                     hỏi tiêu đề bài mới, để trống thì cập nhật toàn bộ bài
#   tao-bai-viet.cmd -TieuDe "Tên bài"   tạo thư mục cho bài mới
#   tao-bai-viet.cmd -CapNhat            cập nhật toàn bộ bài, không hỏi
param(
  [string]$TieuDe,
  [switch]$CapNhat
)
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}

$Goc = Split-Path $PSScriptRoot
$ThuMucBai = Join-Path $Goc 'bai-viet'
$AnhCho = 'assets/images/anh-dang-cap-nhat.jpg'
$NhanDien = 'Tạo tự động từ'
$Utf8 = New-Object Text.UTF8Encoding($false)
$script:SoCanhBao = 0

# Chữ không nên có trong bài, kèm lý do. Công cụ chỉ nhắc, không chặn. Dòng "Nguồn" ở cuối bài được bỏ qua.
# Cách chọn bài và viết lại: bai-viet/HUONG-DAN.txt, mục "CHỌN BÀI TỪ FPT.VN".
$KhongNen = [ordered]@{
  '(?<!\d)1[89]00[ .]?\d{3,4}(?!\d)' = 'trang không nghe số tổng đài. Khách cần hỗ trợ thì chỉ sang fpt.vn.'
  'tổng đài|hotline|trung tâm bảo hành' = 'dễ bị hiểu là trang hỗ trợ của FPT. Khách cần hỗ trợ thì chỉ sang fpt.vn.'
  'sửa lỗi|báo lỗi|khắc phục|khởi động lại|khôi phục|về mặc định|quên mật khẩu|cấu hình modem|192\.168\.|mở port|firmware|sửa chữa|bảo trì|bảo dưỡng' = 'giống bài hỗ trợ kỹ thuật, trang này không viết loại bài đó.'
  '\b(?:viettel|vnpt|vinaphone|mobifone|sctv|starlink|netflix|chromecast|tp-?link|tenda|momo|zalopay|vnpay|shopeepay)\b' = 'tên hãng hoặc dịch vụ khác. Chỉ viết về dịch vụ FPT.'
  'rẻ nhất|nhanh nhất|tốt nhất|mạnh nhất|số 1 việt nam|mọi vật cản' = 'lời khẳng định khó chứng minh.'
  '(?<=\]\()https?://(?!(?:[\w-]+\.)*fpt\.vn[/)])[^)\s]+' = 'liên kết ra ngoài fpt.vn.'
}

function Canh-Bao([string]$Bai, [string]$Loi) {
  $script:SoCanhBao++
  Write-Host "  ! ${Bai}: $Loi" -ForegroundColor Yellow
}

function Ma-Html([string]$Chu) { $Chu.Replace('&', '&amp;').Replace('<', '&lt;').Replace('>', '&gt;').Replace('"', '&quot;') }

# Chữ đặt trong dữ liệu có cấu trúc (JSON-LD) của trang
function Ma-Json([string]$Chu) { '"' + $Chu.Replace('\', '\\').Replace('"', '\"').Replace('<', '\u003c').Replace("`t", ' ') + '"' }

# "Đăng ký WiFi 7" -> "dang-ky-wifi-7"
function Ten-KhongDau([string]$Chu) {
  $tach = $Chu.ToLowerInvariant().Replace([string][char]0x111, 'd').Normalize([Text.NormalizationForm]::FormD)
  $ten = ((($tach -replace '\p{Mn}', '') -replace '[^a-z0-9]+', '-').Trim('-'))
  if ($ten.Length -gt 60) { $ten = ($ten.Substring(0, 61) -replace '-[^-]*$', '').Trim('-') }
  $ten
}

# Danh sách chuyên mục lấy từ js/config/news.js: tên -> mã
function Doc-ChuyenMuc {
  $js = [IO.File]::ReadAllText((Join-Path $Goc 'js\config\news.js'))
  $khoi = [regex]::Match($js, '(?s)categories:\s*\{(.*?)\}').Groups[1].Value
  $bang = [ordered]@{}
  foreach ($m in [regex]::Matches($khoi, "'([a-z0-9-]+)':\s*'([^']+)'")) { $bang[$m.Groups[2].Value.Normalize()] = $m.Groups[1].Value }
  if (-not $bang.Count) { throw 'Không đọc được danh sách chuyên mục trong js/config/news.js' }
  $bang
}

# Tạo thư mục và file chữ mẫu cho bài mới
function Tao-BaiMoi([string]$Ten, $ChuyenMuc) {
  $ma = Ten-KhongDau $Ten
  if (-not $ma) { throw 'Tiêu đề phải có chữ hoặc số.' }
  $thuMuc = Join-Path $ThuMucBai $ma
  if (Test-Path -LiteralPath $thuMuc) { throw "Đã có bài ở thư mục bai-viet/$ma. Hãy đặt tiêu đề khác." }
  $mau = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'mau-noi-dung.txt'))
  $mau = $mau.Replace('{{TIEU_DE}}', $Ten.Trim()).Replace('{{NGAY}}', (Get-Date).ToString('dd/MM/yyyy', [Globalization.CultureInfo]::InvariantCulture)).Replace('{{CHUYEN_MUC}}', ($ChuyenMuc.Keys -join ', '))
  New-Item -ItemType Directory -Path $thuMuc -Force | Out-Null
  [IO.File]::WriteAllText((Join-Path $thuMuc 'noi-dung.txt'), ($mau -replace "`r?`n", "`r`n"), (New-Object Text.UTF8Encoding($true)))
  $thuMuc
}

function Dinh-Dang([string]$Chu) {
  $h = Ma-Html $Chu
  $h = [regex]::Replace($h, '\*\*(.+?)\*\*', '<strong>$1</strong>')
  [regex]::Replace($h, '\[([^\]]+)\]\(((?:https?://|tel:|mailto:|\./|#|[\w-]+\.html)[^\s)]*)\)', {
    param($m)
    $dich = $m.Groups[2].Value
    $ngoai = if ($dich -match '^https?:') { ' target="_blank" rel="noopener noreferrer"' } else { $dich = $dich -replace '^([\w-]+)\.html', '$1'; '' }
    '<a href="' + $dich + '"' + $ngoai + '>' + $m.Groups[1].Value + '</a>'
  })
}

# Trả về đường dẫn ảnh và kích thước. Thiếu ảnh thì dùng ảnh tạm.
function Lay-Anh([string]$Ma, [string]$File) {
  $kq = @{ src = $AnhCho; w = 1200; h = 720 }
  $duong = Join-Path (Join-Path $ThuMucBai $Ma) $File
  if (-not $File -or -not (Test-Path -LiteralPath $duong -PathType Leaf)) { return $kq }
  $kq.src = "bai-viet/$Ma/" + [Uri]::EscapeDataString((Get-Item -LiteralPath $duong).Name)
  $nang = (Get-Item -LiteralPath $duong).Length
  if ($nang -gt 700KB) { Canh-Bao $Ma ("ảnh $File nặng {0:N1} MB, trang sẽ mở chậm. Nên thu còn rộng khoảng 1200px." -f ($nang / 1MB)) }
  try {
    Add-Type -AssemblyName System.Drawing
    $luong = [IO.File]::OpenRead($duong)
    try {
      $anh = [Drawing.Image]::FromStream($luong, $false, $false)
      $kq.w = $anh.Width; $kq.h = $anh.Height
      $anh.Dispose()
    } finally { $luong.Dispose() }
  } catch {} # webp không đọc được kích thước: trình duyệt tự tính khi tải ảnh
  $kq
}

# Đổi phần chữ sau dấu --- thành HTML
function Doi-NoiDung([string]$Ma, [string[]]$Dong) {
  $ra = New-Object Collections.Generic.List[string]
  $danhSach = ''
  foreach ($d in $Dong) {
    $c = $d.Trim()
    if ($c.StartsWith('//')) { continue }
    $loai = if ($c -match '^[-•]\s+') { 'ul' } elseif ($c -match '^\d+[.)]\s+') { 'ol' } else { '' }
    if ($danhSach -and $loai -ne $danhSach -and $c) { $ra.Add("</$danhSach>"); $danhSach = '' }
    if (-not $c) { continue }
    if ($loai) {
      if (-not $danhSach) { $ra.Add("<$loai>"); $danhSach = $loai }
      $ra.Add('  <li>' + (Dinh-Dang ($c -replace '^([-•]|\d+[.)])\s+', '')) + '</li>')
    } elseif ($c -match '^##\s*(.+)$') {
      $ra.Add('<h2>' + (Dinh-Dang $Matches[1]) + '</h2>')
    } elseif ($c -match '^([^|/\\:*?"<>]+\.(?:jpe?g|png|webp|gif))\s*(?:\|\s*(.*))?$') {
      $file = $Matches[1].Trim(); $chuThich = "$($Matches[2])".Trim()
      if (-not (Test-Path -LiteralPath (Join-Path (Join-Path $ThuMucBai $Ma) $file))) { Canh-Bao $Ma "chưa có ảnh $file, tạm dùng ảnh chờ." }
      $a = Lay-Anh $Ma $file
      $img = '<img loading="lazy" decoding="async" src="{0}" width="{1}" height="{2}" alt="{3}">' -f $a.src, $a.w, $a.h, (Ma-Html ($chuThich -replace '\*\*', ''))
      if ($chuThich) { $ra.Add("<figure>$img<figcaption>" + (Dinh-Dang $chuThich) + '</figcaption></figure>') } else { $ra.Add($img) }
    } else {
      $ra.Add('<p>' + (Dinh-Dang $c) + '</p>')
    }
  }
  if ($danhSach) { $ra.Add("</$danhSach>") }
  , $ra.ToArray()
}

function Soat-Chu([string]$Ma, [string[]]$Dong) {
  $chu = @($Dong | Where-Object { "$_".Trim() -notmatch '^(?://|\*\*Nguồn)' }) -join "`n"
  foreach ($mau in $KhongNen.Keys) {
    $thay = @([regex]::Matches($chu, $mau, 'IgnoreCase') | ForEach-Object { $_.Value } | Select-Object -Unique)
    if ($thay.Count) { Canh-Bao $Ma ('có "' + ($thay -join '", "') + '": ' + $KhongNen[$mau]) }
  }
}

function Doc-Bai($ThuMuc, $ChuyenMuc) {
  $ma = $ThuMuc.Name
  $dong = [IO.File]::ReadAllText((Join-Path $ThuMuc.FullName 'noi-dung.txt')).Normalize() -split "`r?`n"
  $truong = @{}; $than = @(); $biet = 'tiêu đề', 'chuyên mục', 'ngày', 'tác giả', 'mở đầu', 'trạng thái', 'google'
  for ($i = 0; $i -lt $dong.Count; $i++) {
    $c = $dong[$i].Trim()
    if ($c -match '^-{3,}$') { if ($i + 1 -lt $dong.Count) { $than = $dong[($i + 1)..($dong.Count - 1)] }; break }
    if (-not $c -or $c.StartsWith('//')) { continue }
    if ($c -match '^([^:]+):\s*(.*)$' -and $biet -contains $Matches[1].Trim().ToLower()) { $truong[$Matches[1].Trim().ToLower()] = $Matches[2].Trim() }
    else { Canh-Bao $ma "dòng $($i + 1) không hiểu, bỏ qua: $c" }
  }
  if (-not $truong['tiêu đề']) { Canh-Bao $ma 'chưa có "Tiêu đề", bỏ qua bài này.'; return }
  Soat-Chu $ma (@($truong['tiêu đề'], "$($truong['mở đầu'])") + $than)

  $muc = ''
  if ($truong['chuyên mục']) {
    $muc = $ChuyenMuc[$truong['chuyên mục']]
    if (-not $muc) { $muc = ''; Canh-Bao $ma ("không có chuyên mục `"$($truong['chuyên mục'])`". Chọn một trong: " + ($ChuyenMuc.Keys -join ', ')) }
  }

  $ngay = ''
  if ($truong['ngày']) {
    $luc = [datetime]::MinValue
    $dang = [string[]]('d/M/yyyy', 'd/M/yyyy H:mm')
    if ([datetime]::TryParseExact($truong['ngày'], $dang, [Globalization.CultureInfo]::InvariantCulture, 'None', [ref]$luc)) {
      $ngay = $luc.ToString($(if ($truong['ngày'].Contains(':')) { "yyyy-MM-dd'T'HH:mm" } else { 'yyyy-MM-dd' }), [Globalization.CultureInfo]::InvariantCulture)
    } else { Canh-Bao $ma "ngày `"$($truong['ngày'])`" sai dạng. Viết như 21/12/2026 hoặc 21/12/2026 15:00." }
  }

  $anhChinh = Get-ChildItem -LiteralPath $ThuMuc.FullName -File | Where-Object { $_.Name -match '^anh-chinh\.(jpe?g|png|webp|gif)$' } | Select-Object -First 1
  if (-not $anhChinh) { Canh-Bao $ma 'chưa có ảnh anh-chinh.jpg, tạm dùng ảnh chờ.' }

  $html = Doi-NoiDung $ma $than
  $trong = $html.Count -eq 0
  if ($trong) { $html = @('<p>Nội dung bài viết đang được cập nhật.</p>') }
  @{
    ma = $ma; file = "tin-$ma.html"; tieuDe = $truong['tiêu đề']; muc = $muc; ngay = $ngay
    tacGia = "$($truong['tác giả'])"; moDau = "$($truong['mở đầu'])"; anh = (Lay-Anh $ma "$($anhChinh.Name)"); html = $html
    nhap = "$($truong['trạng thái'])".ToLower() -eq 'nháp'; trong = $trong
    anGoogle = "$($truong['google'])".ToLower() -eq 'ẩn'
    anhNho = $(if (Test-Path -LiteralPath (Join-Path $ThuMuc.FullName 'anh-nho.webp')) { "bai-viet/$ma/anh-nho.webp" } else { '' })
  }
}

function Ghi-NeuKhac([string]$File, [string]$Chu) {
  $Chu = $Chu -replace "`r`n", "`n"
  if ((Test-Path -LiteralPath $File) -and [IO.File]::ReadAllText($File) -ceq $Chu) { return $false }
  [IO.File]::WriteAllText($File, $Chu, $Utf8)
  $true
}

function Cap-NhatTrang($ChuyenMuc) {
  $bai = @(Get-ChildItem -LiteralPath $ThuMucBai -Directory | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'noi-dung.txt') } | Sort-Object Name | ForEach-Object {
    if ($_.Name -cnotmatch '^[a-z0-9-]+$') { Canh-Bao $_.Name 'tên thư mục chỉ được có chữ thường không dấu, số và dấu gạch ngang. Bỏ qua bài này.' }
    else { Doc-Bai $_ $ChuyenMuc }
  })
  # Bài mới nhất đứng đầu, bài chưa có ngày đứng cuối.
  $bai = @($bai | Sort-Object @{ e = { $_.ngay }; Descending = $true }, @{ e = { $_.ma } })
  $mau = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'mau-bai-viet.html')) -replace "`r`n", "`n"
  $doi = @()
  # Địa chỉ trang lấy từ thẻ og:url của trang chủ, để ảnh hiện khi chia sẻ link.
  $diaChi = [regex]::Match([IO.File]::ReadAllText((Join-Path $Goc 'index.html')), 'property="og:url" content="([^"]+)"').Groups[1].Value

  foreach ($b in $bai) {
    $theDau = if ($b.moDau) { '  <meta name="description" content="' + (Ma-Html ($b.moDau -replace '\*\*', '')) + "`"/>`n" } else { '' }
    $b.hienGoogle = -not ($b.nhap -or $b.trong -or $b.anGoogle)
    $theDau += '  <meta name="robots" content="' + $(if ($b.hienGoogle) { 'max-image-preview:large' } else { 'noindex' }) + "`"/>`n"
    $b.duong = $b.file -replace '\.html$', ''
    $schema = ''
    if ($diaChi) {
      $theDau += "  <link rel=`"canonical`" href=`"$diaChi$($b.duong)`"/>`n"
      $the = [ordered]@{ 'og:type' = 'article'; 'og:locale' = 'vi_VN'; 'og:site_name' = 'WiFi FPT'; 'og:title' = Ma-Html $b.tieuDe }
      if ($b.moDau) { $the['og:description'] = Ma-Html ($b.moDau -replace '\*\*', '') }
      $the['og:url'] = $diaChi + $b.duong; $the['og:image'] = $diaChi + $b.anh.src; $the['og:image:width'] = $b.anh.w; $the['og:image:height'] = $b.anh.h
      foreach ($k in $the.Keys) { $theDau += "  <meta property=`"$k`" content=`"$($the[$k])`"/>`n" }
      $theDau += "  <meta name=`"twitter:card`" content=`"summary_large_image`"/>`n"

      # Dữ liệu có cấu trúc: bài viết và đường dẫn Trang chủ > Tin tức > bài.
      $tacGia = if ($b.tacGia) { '{"@type":"Person","name":' + (Ma-Json $b.tacGia) + '}' } else { '{"@type":"Organization","name":"WiFi FPT","url":' + (Ma-Json $diaChi) + '}' }
      $phan = @('"@type":"Article"', ('"headline":' + (Ma-Json $b.tieuDe)))
      if ($b.moDau) { $phan += '"description":' + (Ma-Json ($b.moDau -replace '\*\*', '')) }
      $phan += '"image":[' + (Ma-Json ($diaChi + $b.anh.src)) + ']'
      if ($b.ngay) { $phan += '"datePublished":' + (Ma-Json $(if ($b.ngay.Contains('T')) { $b.ngay + ':00+07:00' } else { $b.ngay })) }
      $phan += '"author":' + $tacGia
      $phan += '"publisher":{"@type":"Organization","name":"WiFi FPT","url":' + (Ma-Json $diaChi) + '}'
      $phan += '"mainEntityOfPage":' + (Ma-Json ($diaChi + $b.duong)) + ',"inLanguage":"vi-VN"'
      $buoc = @()
      $viTri = 0
      foreach ($o in @(@('Trang chủ', $diaChi), @('Tin tức', ($diaChi + 'tin-tuc')), @($b.tieuDe, ($diaChi + $b.duong)))) {
        $viTri++
        $buoc += '{"@type":"ListItem","position":' + $viTri + ',"name":' + (Ma-Json $o[0]) + ',"item":' + (Ma-Json $o[1]) + '}'
      }
      $schema = '  <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{' + ($phan -join ',') + '},{"@type":"BreadcrumbList","itemListElement":[' + ($buoc -join ',') + "]}]}</script>`n"
    }
    $thay = @{
      NGUON = "$NhanDien bai-viet/$($b.ma)/noi-dung.txt. Đừng sửa file này: sửa noi-dung.txt rồi chạy tao-bai-viet.cmd."
      TIEU_DE = Ma-Html $b.tieuDe
      # Google cắt tiêu đề dài, nên chỉ thêm tên trang khi còn chỗ.
      TIEU_DE_THE = (Ma-Html $b.tieuDe) + $(if ($b.tieuDe.Length -le 50) { ' | WiFi FPT' } else { '' })
      DAU_TRANG = $theDau
      SCHEMA = $schema
      MO_DAU = $(if ($b.moDau) { '        <p class="bai-viet__sapo">' + (Dinh-Dang $b.moDau) + "</p>`n" } else { '' })
      ANH = $b.anh.src; RONG = "$($b.anh.w)"; CAO = "$($b.anh.h)"
      NOI_DUNG = ($b.html | ForEach-Object { "          $_" }) -join "`n"
    }
    $trang = [regex]::Replace($mau, '\{\{([A-Z_]+)\}\}', { param($m) $thay[$m.Groups[1].Value] })
    if (Ghi-NeuKhac (Join-Path $Goc $b.file) $trang) { $doi += $b.file }
  }

  $muc = foreach ($b in $bai) {
    [ordered]@{ file = $b.file; title = $b.tieuDe; image = $b.anh.src; width = $b.anh.w; thumb = $b.anhNho; category = $b.muc; date = $b.ngay; author = $b.tacGia; draft = $b.nhap } | ConvertTo-Json -Compress
  }
  $js = "// $NhanDien bai-viet/. Đừng sửa file này: sửa noi-dung.txt của từng bài rồi chạy tao-bai-viet.cmd.`nwindow.FTM_ARTICLES = [`n  " + (@($muc) -join ",`n  ") + "`n];`n"
  if (Ghi-NeuKhac (Join-Path $Goc 'js\config\news-articles.js') $js) { $doi += 'js/config/news-articles.js' }

  # Danh sách bài có sẵn trong tin-tuc.html, để máy tìm kiếm thấy đủ liên kết mà không cần chạy script.
  $trangTin = Join-Path $Goc 'tin-tuc.html'
  $chuTin = [IO.File]::ReadAllText($trangTin) -replace "`r`n", "`n"
  $dau = '<!--DANH-SACH-->'; $cuoi = '<!--/DANH-SACH-->'
  $i = $chuTin.IndexOf($dau); $j = $chuTin.IndexOf($cuoi)
  if ($i -ge 0 -and $j -gt $i) {
    $the = foreach ($b in $bai) {
      if ($b.nhap) { continue }
      $anhThe = if ($b.anhNho) { $b.anhNho } else { $b.anh.src }
      '<a class="tin-tuc__the" href="' + $b.duong + '"><img loading="lazy" decoding="async" src="' + $anhThe + '" width="1200" height="720" alt=""><div class="tin-tuc__chu"><h3>' + (Ma-Html $b.tieuDe) + '</h3><span class="tin-tuc__them">Xem thêm</span></div></a>'
    }
    $chuTin = $chuTin.Substring(0, $i + $dau.Length) + "`n        " + (@($the) -join "`n        ") + "`n      " + $chuTin.Substring($j)
    if (Ghi-NeuKhac $trangTin $chuTin) { $doi += 'tin-tuc.html' }
  } else { Canh-Bao 'tin-tuc.html' 'không thấy chỗ đặt danh sách bài (DANH-SACH), bỏ qua bước này.' }

  # Sơ đồ trang cho Google Search Console. Không gồm bài nháp, bài chưa có nội dung và bài ghi "Google: ẩn".
  if ($diaChi) {
    $hien = @($bai | Where-Object { $_.hienGoogle })
    $moiNhat = @($hien | Where-Object { $_.ngay } | ForEach-Object { $_.ngay.Substring(0, 10) })[0]
    $muc = @("  <url><loc>$diaChi</loc></url>")
    $muc += "  <url><loc>${diaChi}tin-tuc</loc>" + $(if ($moiNhat) { "<lastmod>$moiNhat</lastmod>" } else { '' }) + '</url>'
    foreach ($b in $hien) { $muc += "  <url><loc>$diaChi$($b.duong)</loc>" + $(if ($b.ngay) { "<lastmod>$($b.ngay.Substring(0, 10))</lastmod>" } else { '' }) + '</url>' }
    $xml = "<?xml version=`"1.0`" encoding=`"UTF-8`"?>`n<urlset xmlns=`"http://www.sitemaps.org/schemas/sitemap/0.9`">`n" + ($muc -join "`n") + "`n</urlset>`n"
    if (Ghi-NeuKhac (Join-Path $Goc 'sitemap.xml') $xml) { $doi += 'sitemap.xml' }
  }

  Write-Host "`nCó $($bai.Count) bài. Trang chủ hiện 4 bài đầu, không tính bài nháp:"
  foreach ($b in $bai) { Write-Host ("  {0,-10}  {1}{2}" -f $(if ($b.ngay) { $b.ngay.Substring(0, 10) } else { '(chưa có)' }), $b.tieuDe, $(if ($b.trong) { '  [chưa có nội dung]' } elseif ($b.nhap) { '  [nháp, đang ẩn]' } elseif ($b.anGoogle) { '  [không đưa lên Google]' } else { '' })) }

  # Trang chủ là trang đích quảng cáo, không dùng chữ "lắp" (xem README.md, mục "Trang đích quảng cáo").
  foreach ($b in @($bai | Where-Object { -not $_.nhap } | Select-Object -First 4)) {
    if ($b.tieuDe -match 'lắp') { Canh-Bao $b.ma 'tiêu đề có chữ "lắp" mà đang nằm trong 4 bài đầu, sẽ hiện ở trang chủ. Đổi tiêu đề hoặc để ngày cũ hơn.' }
  }

  # Chỉ báo, không tự xóa.
  Get-ChildItem -LiteralPath $Goc -Filter 'tin-*.html' -File | Where-Object { ($bai | ForEach-Object { $_.file }) -notcontains $_.Name -and [IO.File]::ReadAllText($_.FullName).Contains("$NhanDien bai-viet/") } | ForEach-Object {
    Canh-Bao $_.Name 'bài gốc không còn trong bai-viet/. Nếu đã bỏ bài này thì xóa cả file này.'
  }

  if ($doi.Count) {
    Write-Host "`nTải lên GitHub thư mục bai-viet và các file vừa đổi:" -ForegroundColor Green
    $doi | ForEach-Object { Write-Host "  $_" }
  } else { Write-Host "`nKhông có trang nào thay đổi." }
  if ($script:SoCanhBao) { Write-Host "`nCó $($script:SoCanhBao) chỗ cần xem lại (dòng có dấu !)." -ForegroundColor Yellow }
}

try {
  New-Item -ItemType Directory -Path $ThuMucBai -Force | Out-Null
  $chuyenMuc = Doc-ChuyenMuc
  $hoi = -not $TieuDe -and -not $CapNhat
  if ($hoi) {
    Write-Host 'VIẾT BÀI MỚI: gõ tiêu đề rồi nhấn Enter.'
    Write-Host 'CẬP NHẬT TRANG sau khi đã thêm ảnh và nội dung: để trống, nhấn Enter.'
    $TieuDe = Read-Host 'Tiêu đề'
  }
  if ("$TieuDe".Trim()) {
    $thuMuc = Tao-BaiMoi $TieuDe $chuyenMuc
    Write-Host "`nĐã tạo: $thuMuc" -ForegroundColor Green
    Write-Host '1. Dán nội dung vào noi-dung.txt.'
    Write-Host '2. Chép ảnh vào cùng thư mục, ảnh chính đặt tên anh-chinh.jpg.'
    Write-Host '3. Chạy lại tao-bai-viet.cmd, để trống tiêu đề.'
    if ($hoi) { Start-Process explorer.exe "`"$thuMuc`""; Start-Process notepad.exe "`"$(Join-Path $thuMuc 'noi-dung.txt')`"" }
  } else { Cap-NhatTrang $chuyenMuc }
} catch {
  Write-Host "`nLỗi: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}
