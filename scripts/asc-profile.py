#!/usr/bin/env python3
"""Create or fetch HivesDaily's App Store provisioning profile in CI, through the App Store Connect API.

No Mac and no portal clicks: the profile "HivesDaily App Store" (type IOS_APP_STORE) is made for bundle id
com.hivesdaily.app on the fleet distribution certificate, the one whose serial matches the .p12 the build signs with
(IOS_P12_B64, team JB29F6U3F3). An existing active profile of that name on that certificate is reused.

Environment:
  ASC_KEY_ID      App Store Connect API key id (Users and Access > Integrations > App Store Connect API)
  ASC_ISSUER_ID   the issuer id shown on that page
  ASC_KEY_P8      the .p8 key file's full text (-----BEGIN PRIVATE KEY----- ...)
  P12_PATH        the distribution .p12 (empty password unless IOS_P12_PASSWORD is set)
  IOS_P12_PASSWORD optional
Writes the profile to the path given as the first argument. Never prints a key, a password or the profile itself.
"""
import base64, json, os, subprocess, sys, time, urllib.error, urllib.request

BUNDLE_ID = "com.hivesdaily.app"
PROFILE_NAME = "HivesDaily App Store"
API = "https://api.appstoreconnect.apple.com/v1"


def b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def make_token(key_id: str, issuer: str, p8: str, now: int | None = None) -> str:
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import ec
    from cryptography.hazmat.primitives.asymmetric.utils import decode_dss_signature
    now = int(time.time()) if now is None else now
    head = b64url(json.dumps({"alg": "ES256", "kid": key_id, "typ": "JWT"}, separators=(",", ":")).encode())
    body = b64url(json.dumps({"iss": issuer, "iat": now, "exp": now + 1080, "aud": "appstoreconnect-v1"}, separators=(",", ":")).encode())
    key = serialization.load_pem_private_key(p8.encode(), password=None)
    der = key.sign(f"{head}.{body}".encode(), ec.ECDSA(hashes.SHA256()))
    r, s = decode_dss_signature(der)
    return f"{head}.{body}.{b64url(r.to_bytes(32, 'big') + s.to_bytes(32, 'big'))}"


def norm_serial(s: str) -> str:
    return s.strip().upper().replace(":", "").lstrip("0")


def p12_serial(path: str, password: str) -> str:
    out = None
    for legacy in (["-legacy"], []):
        try:
            pem = subprocess.run(["openssl", "pkcs12", "-in", path, "-nokeys", "-clcerts", "-passin", f"pass:{password}", *legacy],
                                 check=True, capture_output=True).stdout
            out = subprocess.run(["openssl", "x509", "-noout", "-serial"], input=pem, check=True, capture_output=True).stdout.decode()
            break
        except subprocess.CalledProcessError:
            continue
    if not out or "=" not in out:
        sys.exit("Could not read the certificate serial from the .p12")
    return norm_serial(out.split("=", 1)[1])


class Asc:
    def __init__(self, token: str, opener=urllib.request.urlopen):
        self.token, self.opener = token, opener

    def call(self, method: str, path: str, body: dict | None = None) -> dict:
        req = urllib.request.Request(API + path, method=method, data=json.dumps(body).encode() if body else None,
                                     headers={"Authorization": f"Bearer {self.token}", "Content-Type": "application/json"})
        try:
            with self.opener(req) as r:
                return json.loads(r.read() or b"{}")
        except urllib.error.HTTPError as e:
            detail = e.read().decode(errors="replace")[:600]
            sys.exit(f"App Store Connect {method} {path.split('?')[0]} answered {e.code}: {detail}")


def find_profile(asc: Asc, serial: str, out_path: str) -> str:
    bundles = asc.call("GET", f"/bundleIds?filter[identifier]={BUNDLE_ID}&limit=20")["data"]
    bundle = next((b for b in bundles if b["attributes"]["identifier"] == BUNDLE_ID), None)
    if not bundle:
        bundle = asc.call("POST", "/bundleIds", {"data": {"type": "bundleIds", "attributes": {"identifier": BUNDLE_ID, "name": "HivesDaily", "platform": "IOS"}}})["data"]
        print(f"Registered bundle id {BUNDLE_ID}")
    certs = asc.call("GET", "/certificates?filter[certificateType]=DISTRIBUTION,IOS_DISTRIBUTION&limit=200")["data"]
    cert = next((c for c in certs if norm_serial(c["attributes"].get("serialNumber", "")) == serial), None)
    if not cert:
        sys.exit("No distribution certificate on the team matches the .p12 in IOS_P12_B64 (serial mismatch)")
    profiles = asc.call("GET", f"/profiles?filter[name]={urllib.parse.quote(PROFILE_NAME)}&include=certificates,bundleId&limit=50")["data"]
    chosen = None
    for p in profiles:
        a, rel = p["attributes"], p.get("relationships", {})
        cert_ids = [c["id"] for c in rel.get("certificates", {}).get("data", [])]
        bundle_ok = rel.get("bundleId", {}).get("data", {}).get("id") == bundle["id"]
        if a.get("profileState") == "ACTIVE" and a.get("profileType") == "IOS_APP_STORE" and cert["id"] in cert_ids and bundle_ok:
            chosen = p
            print(f"Reusing profile {PROFILE_NAME} ({a.get('uuid')})")
            break
    if not chosen:
        chosen = asc.call("POST", "/profiles", {"data": {"type": "profiles", "attributes": {"name": PROFILE_NAME, "profileType": "IOS_APP_STORE"},
            "relationships": {"bundleId": {"data": {"type": "bundleIds", "id": bundle["id"]}},
                              "certificates": {"data": [{"type": "certificates", "id": cert["id"]}]}}}})["data"]
        print(f"Created profile {PROFILE_NAME} ({chosen['attributes'].get('uuid')})")
    content = chosen["attributes"].get("profileContent")
    if not content:
        sys.exit("The profile came back without content")
    with open(out_path, "wb") as f:
        f.write(base64.b64decode(content))
    return chosen["attributes"].get("uuid", "")


import urllib.parse  # noqa: E402  (used above inside find_profile)

if __name__ == "__main__":
    for k in ("ASC_KEY_ID", "ASC_ISSUER_ID", "ASC_KEY_P8", "P12_PATH"):
        if not os.environ.get(k):
            sys.exit(f"{k} is not set")
    token = make_token(os.environ["ASC_KEY_ID"], os.environ["ASC_ISSUER_ID"], os.environ["ASC_KEY_P8"])
    serial = p12_serial(os.environ["P12_PATH"], os.environ.get("IOS_P12_PASSWORD", ""))
    find_profile(Asc(token), serial, sys.argv[1])
