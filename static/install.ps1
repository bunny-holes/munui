# 무늬를 Windows의 PowerPoint에 등록한다. 관리자 권한은 필요 없다.
# manifest가 든 폴더를 신뢰할 수 있는 추가 기능 카탈로그(공유 폴더)로 등록한다. 거기서 한 번 추가하면 삽입 탭의 무늬 단추가
# PowerPoint를 다시 켜도 남는다. 카탈로그는 네트워크 경로만 받아서 드라이브의 관리 공유(\\localhost\C$\...)로 가리킨다.
# 그 경로를 읽지 못하면(표준 계정 등) 개발자 등록(WEF\Developer)으로 넣는다. 개발자 등록은 리본 명령 설치가 실패해
# (OfficeDev/office-js#6973) 리본 명령이 없는 manifest를 쓰고, 켤 때마다 홈 > 추가 기능 > 무늬로 연다.
& {
  $ErrorActionPreference = 'Stop'
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  $site = 'https://munui.xiyo.dev'
  $id = '4de1bc15-43ea-482c-9565-ed15a8c4cd37'
  $catalog = '{31379173-8f5d-467d-b3c2-9246404996da}'
  $folder = Join-Path $env:LOCALAPPDATA 'Munui'
  $manifest = Join-Path $folder 'manifest.xml'
  $wef = 'HKCU:\Software\Microsoft\Office\16.0\WEF'
  $developer = Join-Path $wef 'Developer'
  $trusted = Join-Path $wef "TrustedCatalogs\$catalog"
  $share = if ($folder -match '^([A-Za-z]):\\(.+)$') { '\\localhost\' + $Matches[1] + '$\' + $Matches[2] }
  New-Item -ItemType Directory -Path $folder -Force | Out-Null
  Invoke-WebRequest "$site/manifest.xml" -OutFile $manifest -UseBasicParsing
  $shared = $false
  if ($share) { try { $shared = Test-Path (Join-Path $share 'manifest.xml') } catch { $shared = $false } }
  if ($shared) {
    New-Item -Path $trusted -Force | Out-Null
    Set-ItemProperty -Path $trusted -Name 'Id' -Value $catalog
    Set-ItemProperty -Path $trusted -Name 'Url' -Value $share
    Set-ItemProperty -Path $trusted -Name 'Flags' -Value 1 -Type DWord
    Remove-ItemProperty -Path $developer -Name $id -ErrorAction SilentlyContinue
    Write-Host '무늬를 설치했습니다. PowerPoint를 껐다가 다시 연 뒤 처음 한 번만 추가하세요.'
    Write-Host '  홈 > 추가 기능 > 더 많은 추가 기능 > 공유 폴더 > 무늬 > 추가'
    Write-Host '그다음부터는 삽입 > 무늬 > 아이콘으로 엽니다.'
  } else {
    Invoke-WebRequest "$site/manifest.windows.xml" -OutFile $manifest -UseBasicParsing
    Remove-Item -Path $trusted -Recurse -Force -ErrorAction SilentlyContinue
    if (-not (Test-Path $developer)) { New-Item -Path $developer -Force | Out-Null }
    Set-ItemProperty -Path $developer -Name $id -Value $manifest
    Write-Host '무늬를 설치했습니다. PowerPoint를 껐다가 다시 연 뒤 홈 > 추가 기능에서 무늬를 누르세요.'
  }
}
