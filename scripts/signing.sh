#!/usr/bin/env bash
# Prints the id of the fixed signing certificate, creating it if missing.
# The signature stays the same across builds so macOS keeps the microphone and system audio permissions.
set -euo pipefail
CERT="My Tools Local Signing"
find_identity() { security find-identity -p codesigning | awk -v name="\"$CERT\"" 'index($0, name) { print $2; exit }'; }

if [ -z "$(find_identity)" ]; then
  echo "Creating signing certificate \"$CERT\" in the login Keychain…" >&2
  umask 077
  TMP="$(mktemp -d)"
  trap 'rm -rf "$TMP"' EXIT
  cat > "$TMP/cert.cnf" <<CNF
[req]
distinguished_name = dn
x509_extensions = ext
prompt = no
[dn]
CN = $CERT
[ext]
basicConstraints = critical,CA:false
keyUsage = critical,digitalSignature
extendedKeyUsage = critical,codeSigning
CNF
  /usr/bin/openssl req -x509 -newkey rsa:2048 -nodes -days 3650 -config "$TMP/cert.cnf" \
    -keyout "$TMP/key.pem" -out "$TMP/cert.pem" 2>/dev/null
  PW="$(/usr/bin/openssl rand -hex 16)"
  /usr/bin/openssl pkcs12 -export -name "$CERT" -inkey "$TMP/key.pem" -in "$TMP/cert.pem" \
    -out "$TMP/identity.p12" -passout "pass:$PW"
  KEYCHAIN="$(security default-keychain -d user | sed 's/^ *"//; s/"$//')"
  security import "$TMP/identity.p12" -k "$KEYCHAIN" -P "$PW" -T /usr/bin/codesign >&2
fi

IDENTITY="$(find_identity)"
[ -n "$IDENTITY" ] || { echo "Could not create the signing certificate." >&2; exit 1; }
echo "$IDENTITY"
