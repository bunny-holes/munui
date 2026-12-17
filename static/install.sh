#!/bin/sh
# 무늬를 Mac의 PowerPoint에 등록한다. 지우기: curl -fsSL https://munui.xiyo.dev/install.sh | sh -s -- remove
set -eu
documents="$HOME/Library/Containers/com.microsoft.Powerpoint/Data/Documents"
target="$documents/wef/munui.xml"

if [ "${1:-}" = "remove" ]; then
  rm -f "$target"
  echo "무늬를 지웠습니다. PowerPoint를 완전히 끄고 다시 여세요."
  exit 0
fi

if [ ! -d "$documents" ]; then
  echo "PowerPoint를 한 번 연 뒤 다시 실행하세요." >&2
  exit 1
fi
mkdir -p "$documents/wef"
temporary=$(mktemp)
trap 'rm -f "$temporary"' EXIT
curl -fsSL https://munui.xiyo.dev/manifest.xml -o "$temporary"
cp "$temporary" "$target"
echo "무늬를 설치했습니다. PowerPoint를 완전히 끄고 다시 연 뒤 홈 > 추가 기능에서 무늬를 누르세요."
