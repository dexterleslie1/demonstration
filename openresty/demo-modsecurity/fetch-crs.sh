#!/usr/bin/env bash
# 下载并准备 OWASP CRS（默认 v3.3.5，适配 ModSecurity 3.x）
set -euo pipefail

CRS_VERSION="${CRS_VERSION:-3.3.5}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_DIR="${SCRIPT_DIR}/owasp-crs"
TMP_DIR="$(mktemp -d)"

cleanup() {
    rm -rf "${TMP_DIR}"
}
trap cleanup EXIT

echo "下载 OWASP CRS v${CRS_VERSION} ..."
curl -fsSL \
    "https://github.com/coreruleset/coreruleset/archive/refs/tags/v${CRS_VERSION}.tar.gz" \
    -o "${TMP_DIR}/crs.tar.gz"

tar -xzf "${TMP_DIR}/crs.tar.gz" -C "${TMP_DIR}"
rm -rf "${TARGET_DIR}"
mv "${TMP_DIR}/coreruleset-${CRS_VERSION}" "${TARGET_DIR}"
cp "${TARGET_DIR}/crs-setup.conf.example" "${TARGET_DIR}/crs-setup.conf"

echo "已准备: ${TARGET_DIR}"
echo "下一步: docker compose up -d && ./smoke-test.sh"
