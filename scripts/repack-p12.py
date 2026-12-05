#!/usr/bin/env python3
"""Repackage the distribution .p12 so macOS `security import` can read it.

macOS refuses a .p12 exported with modern encryption (OpenSSL 3: PBES2/AES), and some with an empty
password, with "The user name or passphrase you entered is not correct". This opens the .p12 with any
password form (the given one, empty, or none), then writes it again with the classic algorithms macOS
reads (PBE-SHA1-3DES, SHA-1 MAC) under a throwaway password.

  repack-p12.py <in.p12> <out.p12>
Environment: IOS_P12_PASSWORD (optional, the original password), P12_TMP_PASSWORD (the new one, required).
Prints only the certificate's subject, team, serial and expiry: never a key or a password.
"""
import os, sys
from cryptography import x509
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.serialization import BestAvailableEncryption, PrivateFormat, pkcs12


def load(data: bytes, password: str):
    tried = []
    for pw in ([password.encode()] if password else []) + [b"", None]:
        if pw in tried:
            continue
        tried.append(pw)
        try:
            return pkcs12.load_key_and_certificates(data, pw)
        except (ValueError, TypeError):
            continue
    return None


def main() -> None:
    src, dst = sys.argv[1], sys.argv[2]
    new_pw = os.environ.get("P12_TMP_PASSWORD", "")
    if not new_pw:
        sys.exit("P12_TMP_PASSWORD is not set")
    data = open(src, "rb").read()
    if len(data) < 100 or data[0] != 0x30:
        sys.exit(f"IOS_P12_B64 does not decode to a .p12 ({len(data)} bytes, first byte {data[:1].hex() or 'none'}): "
                 "it must be the .p12 file's bytes as one line of base64 (base64 -i file.p12 | tr -d '\\n')")
    loaded = load(data, os.environ.get("IOS_P12_PASSWORD", ""))
    if loaded is None:
        sys.exit("The .p12 in IOS_P12_B64 could not be opened with IOS_P12_PASSWORD, an empty password or none: "
                 "the password secret does not match this file, or the file is damaged")
    key, cert, extra = loaded
    if key is None or cert is None:
        sys.exit("The .p12 has no private key or no certificate: export the certificate together with its key")
    subject = cert.subject.rfc4514_string()
    team = next((a.value for a in cert.subject.get_attributes_for_oid(x509.NameOID.ORGANIZATIONAL_UNIT_NAME)), "?")
    print(f"Certificate: {subject}")
    print(f"Team {team}, serial {cert.serial_number:X}, valid until {cert.not_valid_after_utc:%Y-%m-%d}")
    enc = (PrivateFormat.PKCS12.encryption_builder()
           .kdf_rounds(50000)
           .key_cert_algorithm(pkcs12.PBES.PBESv1SHA1And3KeyTripleDESCBC)
           .hmac_hash(hashes.SHA1())
           .build(new_pw.encode()))
    out = pkcs12.serialize_key_and_certificates(b"distribution", key, cert, extra, enc)
    with open(dst, "wb") as f:
        f.write(out)
    print(f"Repackaged for the macOS keychain ({len(out)} bytes)")


if __name__ == "__main__":
    main()
