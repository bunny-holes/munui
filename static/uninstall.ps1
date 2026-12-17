# 무늬의 등록(공유 폴더 카탈로그, 개발자 등록)과 내려받은 manifest를 지운다.
& {
  $wef = 'HKCU:\Software\Microsoft\Office\16.0\WEF'
  Remove-Item -Path (Join-Path $wef 'TrustedCatalogs\{31379173-8f5d-467d-b3c2-9246404996da}') -Recurse -Force -ErrorAction SilentlyContinue
  Remove-ItemProperty -Path (Join-Path $wef 'Developer') -Name '4de1bc15-43ea-482c-9565-ed15a8c4cd37' -ErrorAction SilentlyContinue
  Remove-Item (Join-Path $env:LOCALAPPDATA 'Munui') -Recurse -Force -ErrorAction SilentlyContinue
  Write-Host '무늬를 지웠습니다. PowerPoint를 껐다가 다시 여세요.'
}
