#!/usr/bin/env bash
# Publica o release no GitHub para atualização automática.
# Requer: gh (GitHub CLI) instalado e autenticado (gh auth login).
# Uso: ./scripts/publish-release.sh

set -e
cd "$(dirname "$0")/.."
VERSION=$(node -p "require('./package.json').version")
EXE="Despacho Alarm Setup ${VERSION}.exe"
EXE_SANITIZED="Despacho-Alarm-Setup-${VERSION}.exe"

if [ ! -f "release/$EXE" ]; then
  echo "Erro: release/$EXE não encontrado. Rode npm run dist antes."
  exit 1
fi

if ! command -v gh &>/dev/null; then
  echo "Erro: GitHub CLI (gh) não instalado. Instale: https://cli.github.com/"
  exit 1
fi

# electron-updater espera o nome do arquivo como em latest.yml (sem espaços)
cp "release/$EXE" "release/$EXE_SANITIZED"

BLOCKMAP="release/Despacho Alarm Setup ${VERSION}.exe.blockmap"
ARGS=("release/$EXE_SANITIZED" "release/latest.yml")
[ -f "$BLOCKMAP" ] && ARGS+=("$BLOCKMAP")

echo "Criando release v$VERSION no GitHub..."
gh release create "v$VERSION" "${ARGS[@]}" \
  --title "Despacho Alarm $VERSION" \
  --notes "Instalador Windows. Os usuários com o app instalado receberão notificação de atualização." \
  --repo VtCasagrande/despacho-alarm-app

rm -f "release/$EXE_SANITIZED"
echo "Release v$VERSION publicado. O app verificará atualizações a partir desse release."
