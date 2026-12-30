param([string]$Cmd = 'notify', [string]$Arg = '', [string]$My = '', [string]$Base = 'https://utobit.net')
# 입찰알림시스템 PC 알림. install / url / notify / tray(작업표시줄 상주) / uninstall. 새 판이 있으면 서명을 확인하고 스스로 바꾼다.
$V = 3
$ErrorActionPreference = 'Stop'; [Net.ServicePointManager]::SecurityProtocol = 'Tls12'
$Dir = Join-Path $env:LOCALAPPDATA 'ipchal'; $Me = Join-Path $Dir 'bid.ps1'; $Task = '입찰알림'; $Url = "$Base/bid/"
$Pub = '<RSAKeyValue><Modulus>w8xm5W4PkPM8SrsiIO5pOg0GuHIUh7+CdUmZuPCl6zBCjb5WkmK5MITwCdo47Iew80qaPJolph/9mJ2UMvwe/Reu1FC5J8fyeqUHvnjqgCYmK6tCErrTlgeRvdK4WzNFeDMRTafhgwdu1fdAg0hlYgoe0Y16SMSKCGEZFxIf0i6rrVAyxqCEqhbJbTBl++S9CNCXzUNTwB0Z0rj/XWGaoSwUFV0m3Bv1iIx8JksNhgdKkOMt/p8ht+Ow/nfcjHKk9D8aSmUR8jB+gc2PC6fICheMY5D88RdnW8RHAg2C8i4MHuQDVZmUbGeuNmz7MiSuJVHTw2R+GZU24Zm9+K5LoQ==</Modulus><Exponent>AQAB</Exponent></RSAKeyValue>'
$Lnk = Join-Path ([Environment]::GetFolderPath('Desktop')) '입찰알림시스템.lnk'
$Edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
function Write-Log($m) { try { Add-Content -LiteralPath (Join-Path $Dir 'log.txt') -Value ((Get-Date -Format 's') + ' ' + $m) -Encoding UTF8 } catch {} }
function Get-Bytes($u) { $w = New-Object Net.WebClient; $w.Headers.Add('Cache-Control', 'no-cache'); $w.DownloadData($u) }
function Show-Toast($t, $b) {
    $k = 'HKCU:\Software\Classes\AppUserModelId\Utobit.Ipchal'
    if (-not (Test-Path $k)) { New-Item $k -Force | Out-Null }; Set-ItemProperty $k DisplayName '입찰알림시스템'; Set-ItemProperty $k IconUri (Join-Path $Dir 'icon.png')
    [void][Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]; [void][Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime]
    $e = { param($x) [Security.SecurityElement]::Escape($x) }
    $x = New-Object Windows.Data.Xml.Dom.XmlDocument
    $x.LoadXml("<toast activationType=`"protocol`" launch=`"$Url`" duration=`"long`"><visual><binding template=`"ToastGeneric`"><text>$(& $e $t)</text><text>$(& $e $b)</text></binding></visual><actions><action content=`"목록 열기`" activationType=`"protocol`" arguments=`"$Url`"/><action content=`"닫기`" activationType=`"system`" arguments=`"dismiss`"/></actions></toast>")
    [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('Utobit.Ipchal').Show((New-Object Windows.UI.Notifications.ToastNotification $x)); Write-Log "알림: $t"
}
function Set-Times($times) {
    if (-not $times.Count) { Unregister-ScheduledTask -TaskName $Task -Confirm:$false -ErrorAction SilentlyContinue; return }
    $tr = foreach ($t in $times) { $d = (Get-Date).Date.Add([TimeSpan]::Parse($t)); if ($d -le (Get-Date)) { $d = $d.AddDays(1) }; New-ScheduledTaskTrigger -Daily -At $d }
    $ac = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Me`" notify"
    $st = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 5)
    Register-ScheduledTask -TaskName $Task -Trigger $tr -Action $ac -Settings $st -Force | Out-Null
}
function Update-Self {
    $b = Get-Bytes "$Base/bid/agent/bid.ps1"; $t = [Text.Encoding]::UTF8.GetString($b)
    if ($t -notmatch '(?m)^\$V = (\d+)' -or [int]$Matches[1] -le $V) { return }
    $n = $Matches[1]; $sig = [Convert]::FromBase64String([Text.Encoding]::ASCII.GetString((Get-Bytes "$Base/bid/agent/bid.sig")).Trim())
    $rsa = New-Object Security.Cryptography.RSACryptoServiceProvider; $rsa.PersistKeyInCsp = $false; $rsa.FromXmlString($Pub)
    if (-not $rsa.VerifyData($b, 'SHA256', $sig)) { Write-Log "새 판 $n 서명이 맞지 않아 받지 않음"; return }
    [IO.File]::WriteAllBytes("$Me.new", $b); Move-Item -LiteralPath "$Me.new" $Me -Force; Write-Log "새 판 $n 로 바꿈"; $true
}
function Get-Live { $f = Join-Path $Dir 'live.txt'; if (Test-Path $f) { [IO.File]::ReadAllText($f).Trim() } else { '0900-1800' } }
function Get-Mine {
    # 우리 회사가 참가한 최근 14일 개찰만. 회사 이름이 없으면 개찰은 알리지 않는다. 못 읽으면 $null
    $mf = Join-Path $Dir 'my.txt'; $co = if (Test-Path $mf) { [IO.File]::ReadAllText($mf).Trim() } else { '' }; if (-not $co) { return , @() }
    try { , @(([Text.Encoding]::UTF8.GetString((Get-Bytes "$Base/.netlify/functions/bid?r=mine&co=$([Uri]::EscapeDataString($co))")) | ConvertFrom-Json).R | Where-Object { $_ }) } catch { Write-Log "참가 개찰 확인 실패: $_"; $null }
}
function Send-New {
    # 근무시간(평일, 고른 시간대)에 새로 올라온 공고와 우리 회사가 참가한 개찰을 바로 알린다
    $n = Get-Date; if ((Get-Live) -notmatch '^(\d{4})-(\d{4})$') { return }; $h = $n.ToString('HHmm')
    if ($n.DayOfWeek -in 'Saturday', 'Sunday' -or $h -lt $Matches[1] -or $h -gt $Matches[2]) { return }
    $o = Get-Brief; $my = Get-Mine; $f = Join-Path $Dir 'seen.txt'; $all = @($o.N | ForEach-Object { $_.no }) + $(if ($null -ne $my) { @('M') + @($my | ForEach-Object { 'M' + $_.no }) })
    if (-not (Test-Path $f)) { [IO.File]::WriteAllLines($f, [string[]]$all); return }
    $seen = [IO.File]::ReadAllLines($f); $new = @($o.N | Where-Object { $seen -notcontains $_.no }); $r = @(if ($seen -contains 'M') { $my | Where-Object { $_ -and $seen -notcontains ('M' + $_.no) } })
    if (-not ($new.Count + $r.Count) -and ($null -eq $my -or $seen -contains 'M')) { return }
    if ($new.Count -eq 1) { Show-Toast '새 공고가 올라왔습니다' ($new[0].nm + "`n" + $new[0].org + $(if ($new[0].end.Length -gt 5) { ', 마감 ' + $new[0].end.Substring(5) })) }
    elseif ($new.Count) { Show-Toast "새 공고 $($new.Count)건이 올라왔습니다" (@($new | Select-Object -First 3 | ForEach-Object { $_.nm }) -join ' / ') }
    foreach ($x in @($r | Select-Object -First 5)) { Show-Toast "우리 개찰결과: $($x.res)" ($x.nm + $(if ($x.top) { "`n1순위 " + $x.top })) }
    [IO.File]::WriteAllLines($f, [string[]](@($seen) + $all | Select-Object -Unique))
}
function Send-Notice([switch]$Test) {
    $o = Get-Brief; $my = Get-Mine
    $f = Join-Path $Dir 'seen.txt'; $all = @($o.N | ForEach-Object { $_.no }) + $(if ($null -ne $my) { @('M') + @($my | ForEach-Object { 'M' + $_.no }) })
    $seen = if (Test-Path $f) { [IO.File]::ReadAllLines($f) } else { $all }
    $n = @($o.N | Where-Object { $seen -notcontains $_.no }); $r = @(if ($seen -contains 'M') { $my | Where-Object { $_ -and $seen -notcontains ('M' + $_.no) } })
    $today = (Get-Date).ToString('yyyy/MM/dd'); $due = @($o.N | Where-Object { $_.end -like "$today*" -and $_.end -ge (Get-Date).ToString('yyyy/MM/dd HH:mm') }).Count
    $body = if ($r.Count) { '개찰 ' + (@($r | Select-Object -First 2 | ForEach-Object { $_.res + ' ' + $_.nm }) -join ' / ') } elseif ($n.Count) { (@($n | Select-Object -First 3 | ForEach-Object { $_.nm }) -join ' / ') } else { '직전 알림 이후 새로 올라온 것이 없습니다.' }
    if (((Get-Date) - [datetime]$o.at).TotalHours -gt 26) { $body = "나라장터 조회가 $($o.at) 이후 멈춰 있습니다." }
    Show-Toast ("새 공고 $($n.Count)건, 우리 개찰 $($r.Count)건" + $(if ($due) { ", 오늘 마감 ${due}건" })) $body
    if (-not $Test) { [IO.File]::WriteAllLines($f, [string[]]$(if ($null -eq $my) { @($seen | Where-Object { $_ -like 'M*' }) + $all } else { $all })) }
}
function Get-Brief { [Text.Encoding]::UTF8.GetString((Get-Bytes "$Base/.netlify/functions/bid?r=brief")) | ConvertFrom-Json }
function Start-Tray { Start-Process powershell.exe -ArgumentList "-NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Me`" tray" -WindowStyle Hidden }
function Open-App([switch]$Small) {
    $to = $Url; $mf = Join-Path $Dir 'my.txt'; if (Test-Path $mf) { $to += '#my=' + [Uri]::EscapeDataString([IO.File]::ReadAllText($mf).Trim()) }
    if (-not $Edge) { Start-Process $to; return }
    $a = "--app=$to --user-data-dir=`"$Dir\web`" --no-first-run"
    if ($Small) { $w = [Windows.Forms.Screen]::PrimaryScreen.WorkingArea; $h = [Math]::Min(780, $w.Height - 24); $a += " --window-size=460,$h --window-position=$($w.Right - 472),$($w.Bottom - $h - 12)" }
    Start-Process $Edge -ArgumentList $a
}
function Get-AppWindow { Get-Process msedge -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 -and $_.MainWindowTitle -like '*입찰알림시스템*' } }
function Start-TrayLoop {
    $mx = New-Object Threading.Mutex $false, 'Local\ipchal_tray'; if (-not $mx.WaitOne(3000)) { return }
    Add-Type -AssemblyName System.Windows.Forms, System.Drawing
    $script:ni = New-Object Windows.Forms.NotifyIcon; $ni.Icon = New-Object Drawing.Icon (Join-Path $Dir 'icon.ico'), 32, 32; $ni.Text = '입찰알림시스템'
    $m = New-Object Windows.Forms.ContextMenuStrip
    [void]$m.Items.Add('열기', $null, { Open-App }); [void]$m.Items.Add('지금 알림 보기', $null, { try { Send-Notice -Test } catch { Write-Log "$_" } })
    [void]$m.Items.Add('아이콘 끄기', $null, { $ni.Visible = $false; [Windows.Forms.Application]::ExitThread() }); $ni.ContextMenuStrip = $m
    $ni.add_MouseClick({ if ($_.Button -eq 'Left') { $w = @(Get-AppWindow); if ($w.Count) { $w | ForEach-Object { [void]$_.CloseMainWindow() } } else { Open-App -Small } } })
    $script:tick = {
        try { $o = Get-Brief; $d = (Get-Date).ToString('yyyy/MM/dd'); $ni.Text = "입찰알림시스템`n접수 중 $(@($o.N).Count)건, 오늘 마감 $(@($o.N | Where-Object { $_.end -like "$d*" }).Count)건" } catch { Write-Log "트레이 갱신 실패: $_" }
        try { Send-New } catch { Write-Log "새 공고 확인 실패: $_" }
        $script:cnt++; if ($script:cnt % 12 -ne 1) { return }
        try { if (Update-Self) { $ni.Visible = $false; $script:again = $true; [Windows.Forms.Application]::ExitThread() } } catch { Write-Log "새 판 확인 실패: $_" }
    }
    $tm = New-Object Windows.Forms.Timer; $tm.Interval = 300000; $script:cnt = 0; $tm.add_Tick({ & $script:tick }); $script:again = $false
    $ni.Visible = $true; & $script:tick; if (-not $script:again) { $tm.Start(); [Windows.Forms.Application]::Run() }
    $ni.Dispose(); $mx.ReleaseMutex(); if ($script:again) { Start-Tray }
}
function Get-Times($s) { @([regex]::Matches($s, '(?<!\d)([01]\d|2[0-3]):?([0-5]\d)(?!\d)') | ForEach-Object { $_.Groups[1].Value + ':' + $_.Groups[2].Value } | Sort-Object -Unique | Select-Object -First 12) }
try {
    if ($Cmd -eq 'install') {
        New-Item -ItemType Directory -Force $Dir | Out-Null; if ($PSCommandPath -ne $Me) { Copy-Item -LiteralPath $PSCommandPath $Me -Force }
        foreach ($i in 'icon.png', 'icon.ico') { [IO.File]::WriteAllBytes((Join-Path $Dir $i), (Get-Bytes "$Base/bid/$i")) }
        $k = 'HKCU:\Software\Classes\ipchal'; New-Item "$k\shell\open\command" -Force | Out-Null; Set-ItemProperty $k '(default)' 'URL:입찰알림시스템'; Set-ItemProperty $k 'URL Protocol' ''
        Set-ItemProperty "$k\shell\open\command" '(default)' "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Me`" url `"%1`""
        if ($My) { [IO.File]::WriteAllText((Join-Path $Dir 'my.txt'), $My) }; $to = $Url + $(if ($My) { '#my=' + [Uri]::EscapeDataString($My) }); $c = (New-Object -ComObject WScript.Shell).CreateShortcut($Lnk)
        if ($Edge) { $c.TargetPath = $Edge; $c.Arguments = "--app=$to --user-data-dir=`"$Dir\web`" --no-first-run" } else { $c.TargetPath = "$env:WINDIR\explorer.exe"; $c.Arguments = "`"$to`"" }
        $c.IconLocation = (Join-Path $Dir 'icon.ico'); $c.Save()
        $t = Get-Times $Arg; if (-not $t.Count) { $t = @('08:30') }; Set-Times $t
        Set-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' 'ipchal' "powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Me`" tray"; Start-Tray
        Show-Toast '설치했습니다' "평일 근무시간에 새 공고가 올라오면 알립니다. 시간은 '알림' 화면에서 바꿉니다."
    }
    elseif ($Cmd -eq 'url') {
        if ($Arg -match '^ipchal:/*test/?$') { Send-Notice -Test }
        elseif ($Arg -match '^ipchal:/*my=([^/]*)/?$') { $c = ([Uri]::UnescapeDataString($Matches[1]) -replace '[\x00-\x1f<>"]', '').Trim(); if ($c.Length -le 40) { [IO.File]::WriteAllText((Join-Path $Dir 'my.txt'), $c); $f = Join-Path $Dir 'seen.txt'; if (Test-Path $f) { [IO.File]::WriteAllLines($f, [string[]]@([IO.File]::ReadAllLines($f) | Where-Object { $_ -notlike 'M*' })) }; Show-Toast '우리 회사를 바꿨습니다' $(if ($c) { "$c 이(가) 참가한 개찰결과만 알립니다." } else { '개찰결과는 알리지 않습니다.' }) } }
        elseif ($Arg -match '^ipchal:/*set=([0-9,]*)_(off|\d{4}-\d{4})/?$') {
            $live = $Matches[2]; $t = Get-Times ($Matches[1] -replace ',', ' '); Set-Times $t; [IO.File]::WriteAllText((Join-Path $Dir 'live.txt'), $live)
            $a = if ($live -eq 'off') { '새 공고 바로 알림은 껐습니다.' } else { "평일 $($live.Substring(0,2)):$($live.Substring(2,2))~$($live.Substring(5,2)):$($live.Substring(7,2))에 새 공고를 바로 알립니다." }
            Show-Toast '알림시간을 바꿨습니다' ($a + $(if ($t.Count) { " 정리 알림은 매일 $($t -join ', ')." } else { ' 정리 알림은 없습니다.' }))
        }
    }
    elseif ($Cmd -eq 'notify') { try { [void](Update-Self) } catch { Write-Log "새 판 확인 실패: $_" }; Send-Notice }
    elseif ($Cmd -eq 'tray') { Start-TrayLoop }
    elseif ($Cmd -eq 'uninstall') { Set-Times @(); Remove-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' 'ipchal' -ErrorAction SilentlyContinue; Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -like "*$Me*tray*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }; Remove-Item 'HKCU:\Software\Classes\ipchal', 'HKCU:\Software\Classes\AppUserModelId\Utobit.Ipchal' -Recurse -Force -ErrorAction SilentlyContinue; Remove-Item -LiteralPath $Lnk, $Dir -Recurse -Force -ErrorAction SilentlyContinue }
} catch { Write-Log "$Cmd 실패: $_"; if ($Cmd -eq 'install') { Add-Type -AssemblyName System.Windows.Forms; [void][Windows.Forms.MessageBox]::Show("설치하지 못했습니다: $_", '입찰알림시스템') }; exit 1 }