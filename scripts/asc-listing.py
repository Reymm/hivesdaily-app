#!/usr/bin/env python3
"""Fill or read back an app's App Store page through the App Store Connect API. NEVER submits for review.

  asc-listing.py readback      read only: prints the page as App Store Connect holds it, field by field against
                               store/listing.json (MATCH / DIFF / MISSING), and the screenshot sets
  asc-listing.py fill          writes the copy and the approved panels, then prints the same read-back

What fill writes, and nothing else:
  - the iOS version in preparation (1.0, created if there is none): description, keywords, promotional text,
    support and marketing URLs, per locale (en-US, en-CA from the English copy; fr-CA from the French)
  - the app info per locale: name, subtitle, privacy policy URL
  - screenshots per locale: iPhone 6.9" (APP_IPHONE_67), iPhone 6.5" (APP_IPHONE_65), iPad 13"
    (APP_IPAD_PRO_3GEN_129), from store/panels/<en-CA|fr-CA>/<size>/<n>.jpg, replacing what is in each set
  - the subscription group's and each existing subscription's name and description per locale, and the review note
It does not select a build, create subscription products or prices, upload the subscription review screenshot (that is
the real purchase sheet from TestFlight), or submit anything. "What's New" is left out: Apple refuses it on a first version.

Environment: ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8 (never printed), BUNDLE_ID.
"""
import base64, hashlib, json, os, sys, time, urllib.error, urllib.request
from pathlib import Path

API = "https://api.appstoreconnect.apple.com/v1"
ROOT = Path(__file__).resolve().parent.parent
STORE = ROOT / "store"
LOCALES = {"en-US": ("en", "en-CA"), "en-CA": ("en", "en-CA"), "fr-CA": ("fr", "fr-CA")}  # ASC locale: (copy, panels)
SETS = {"APP_IPHONE_67": "iphone-6.9", "APP_IPHONE_65": "iphone-6.5", "APP_IPAD_PRO_3GEN_129": "ipad-13"}
EDITABLE = {"PREPARE_FOR_SUBMISSION", "DEVELOPER_REJECTED", "REJECTED", "METADATA_REJECTED", "INVALID_BINARY"}


def b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def make_token(key_id: str, issuer: str, p8: str) -> str:
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import ec
    from cryptography.hazmat.primitives.asymmetric.utils import decode_dss_signature
    now = int(time.time())
    head = b64url(json.dumps({"alg": "ES256", "kid": key_id, "typ": "JWT"}, separators=(",", ":")).encode())
    body = b64url(json.dumps({"iss": issuer, "iat": now, "exp": now + 1080, "aud": "appstoreconnect-v1"}, separators=(",", ":")).encode())
    key = serialization.load_pem_private_key(p8.encode(), password=None)
    r, s = decode_dss_signature(key.sign(f"{head}.{body}".encode(), ec.ECDSA(hashes.SHA256())))
    return f"{head}.{body}.{b64url(r.to_bytes(32, 'big') + s.to_bytes(32, 'big'))}"


class Asc:
    def __init__(self):
        self.key = (os.environ["ASC_KEY_ID"], os.environ["ASC_ISSUER_ID"], os.environ["ASC_KEY_P8"])
        self.token, self.made = None, 0

    def call(self, method, path, body=None, ok_missing=False):
        if not self.token or time.time() - self.made > 900:
            self.token, self.made = make_token(*self.key), time.time()
        url = path if path.startswith("http") else API + path
        req = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body else None,
                                     headers={"Authorization": f"Bearer {self.token}", "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req) as r:
                return json.loads(r.read() or b"{}")
        except urllib.error.HTTPError as e:
            if ok_missing and e.code in (403, 404):
                return {"data": []}
            sys.exit(f"App Store Connect {method} {path.split('?')[0]} answered {e.code}: {e.read().decode(errors='replace')[:700]}")

    def all(self, path):
        out, nxt = [], path
        while nxt:
            r = self.call("GET", nxt)
            out += r.get("data", [])
            nxt = r.get("links", {}).get("next")
        return out


def rel(kind, id_):
    return {"data": {"type": kind, "id": id_}}


def mark(have, want):
    if not have:
        return "MISSING"
    return "MATCH" if have.strip() == want.strip() else "DIFF"


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "readback"
    if mode not in ("readback", "fill"):
        sys.exit("mode is readback or fill")
    fill = mode == "fill"
    L = json.loads((STORE / "listing.json").read_text())
    urls = L["urls"]
    asc = Asc()
    bundle = os.environ["BUNDLE_ID"]
    apps = asc.call("GET", f"/apps?filter[bundleId]={bundle}")["data"]
    if not apps:
        sys.exit(f"No app with bundle id {bundle} in App Store Connect")
    app = apps[0]
    out = [f"# App Store read-back: {app['attributes']['name']} ({bundle}, app id {app['id']})", "",
           f"Mode: **{mode}**. Primary locale {app['attributes'].get('primaryLocale')}. Nothing was submitted."]

    # The version in preparation (the only one this tool edits).
    versions = asc.all(f"/apps/{app['id']}/appStoreVersions?filter[platform]=IOS&limit=50")
    ver = next((v for v in versions if v["attributes"].get("appStoreState") in EDITABLE), None)
    if not ver and fill:
        ver = asc.call("POST", "/appStoreVersions", {"data": {"type": "appStoreVersions", "attributes": {"platform": "IOS", "versionString": "1.0"},
                                                             "relationships": {"app": rel("apps", app["id"])}}})["data"]
    states = ", ".join(f"{v['attributes']['versionString']} {v['attributes'].get('appStoreState')}" for v in versions) or "none"
    out += ["", f"Versions: {states}"]
    if not ver:
        out.append("No editable version: nothing to read back or fill.")
        return finish(out)
    vid = ver["id"]
    build = asc.call("GET", f"/appStoreVersions/{vid}/build", ok_missing=True).get("data")
    out.append(f"Editing version {ver['attributes']['versionString']} ({ver['attributes'].get('appStoreState')}); "
               f"build attached: {build['attributes']['version'] if build else 'none (Muse selects the build)'}")

    # App info (name, subtitle, privacy URL) lives on the app info that is being prepared.
    infos = asc.all(f"/apps/{app['id']}/appInfos")
    info = next((i for i in infos if (i["attributes"].get("appStoreState") or i["attributes"].get("state")) not in ("READY_FOR_SALE", "READY_FOR_DISTRIBUTION")), infos[0])

    vlocs = {l["attributes"]["locale"]: l for l in asc.all(f"/appStoreVersions/{vid}/appStoreVersionLocalizations")}
    ilocs = {l["attributes"]["locale"]: l for l in asc.all(f"/appInfos/{info['id']}/appInfoLocalizations")}
    for loc, (lang, panels) in LOCALES.items():
        c = L["appStore"][lang]
        vwant = {"description": c["description"], "keywords": c["keywords"], "promotionalText": c["promotionalText"],
                 "supportUrl": urls["support"], "marketingUrl": urls["marketing"]}
        iwant = {"name": c["name"], "subtitle": c["subtitle"], "privacyPolicyUrl": urls["privacy"]}
        if fill:
            if loc in ilocs:
                ilocs[loc] = asc.call("PATCH", f"/appInfoLocalizations/{ilocs[loc]['id']}", {"data": {"type": "appInfoLocalizations", "id": ilocs[loc]["id"], "attributes": iwant}})["data"]
            else:
                ilocs[loc] = asc.call("POST", "/appInfoLocalizations", {"data": {"type": "appInfoLocalizations", "attributes": {"locale": loc, **iwant},
                                                                                "relationships": {"appInfo": rel("appInfos", info["id"])}}})["data"]
            if loc in vlocs:
                vlocs[loc] = asc.call("PATCH", f"/appStoreVersionLocalizations/{vlocs[loc]['id']}", {"data": {"type": "appStoreVersionLocalizations", "id": vlocs[loc]["id"], "attributes": vwant}})["data"]
            else:
                vlocs[loc] = asc.call("POST", "/appStoreVersionLocalizations", {"data": {"type": "appStoreVersionLocalizations", "attributes": {"locale": loc, **vwant},
                                                                                        "relationships": {"appStoreVersion": rel("appStoreVersions", vid)}}})["data"]
            upload_screens(asc, vlocs[loc]["id"], panels)
        out += ["", f"## {loc} (copy: {lang}, panels: {panels})", "", "| Field | State | App Store Connect holds |", "|---|---|---|"]
        ia = (ilocs.get(loc) or {}).get("attributes", {})
        va = (vlocs.get(loc) or {}).get("attributes", {})
        for k, v in iwant.items():
            out.append(f"| {k} | {mark(ia.get(k), v)} | {cell(ia.get(k))} |")
        for k, v in vwant.items():
            out.append(f"| {k} | {mark(va.get(k), v)} | {cell(va.get(k))} |")
        if loc in vlocs:
            for s in asc.all(f"/appStoreVersionLocalizations/{vlocs[loc]['id']}/appScreenshotSets"):
                t = s["attributes"]["screenshotDisplayType"]
                shots = asc.all(f"/appScreenshotSets/{s['id']}/appScreenshots")
                st = [x["attributes"].get("assetDeliveryState", {}).get("state", "?") for x in shots]
                names = [x["attributes"].get("fileName") for x in shots]
                out.append(f"| screenshots {t} | {len(shots)} ({', '.join(sorted(set(st))) or 'none'}) | {', '.join(n for n in names if n)} |")

    subs_readback(asc, app, L, fill, out)
    finish(out)


def cell(v):
    if v is None:
        return "(empty)"
    v = str(v).replace("\n", " ⏎ ").replace("|", "\\|")
    return v if len(v) <= 160 else v[:160] + f"… ({len(str(v))} characters)"


def upload_screens(asc, vloc_id, panels):
    sets = {s["attributes"]["screenshotDisplayType"]: s for s in asc.all(f"/appStoreVersionLocalizations/{vloc_id}/appScreenshotSets")}
    for kind, folder in SETS.items():
        files = sorted((STORE / "panels" / panels / folder).glob("*.jpg"))
        if not files:
            sys.exit(f"No panels in store/panels/{panels}/{folder}")
        s = sets.get(kind) or asc.call("POST", "/appScreenshotSets", {"data": {"type": "appScreenshotSets", "attributes": {"screenshotDisplayType": kind},
                                                                              "relationships": {"appStoreVersionLocalization": rel("appStoreVersionLocalizations", vloc_id)}}})["data"]
        for old in asc.all(f"/appScreenshotSets/{s['id']}/appScreenshots"):
            asc.call("DELETE", f"/appScreenshots/{old['id']}")
        for f in files:
            data = f.read_bytes()
            shot = asc.call("POST", "/appScreenshots", {"data": {"type": "appScreenshots", "attributes": {"fileName": f.name, "fileSize": len(data)},
                                                                "relationships": {"appScreenshotSet": rel("appScreenshotSets", s["id"])}}})["data"]
            for op in shot["attributes"]["uploadOperations"]:
                part = data[op["offset"]:op["offset"] + op["length"]]
                req = urllib.request.Request(op["url"], method=op["method"], data=part, headers={h["name"]: h["value"] for h in op.get("requestHeaders", [])})
                with urllib.request.urlopen(req):
                    pass
            asc.call("PATCH", f"/appScreenshots/{shot['id']}", {"data": {"type": "appScreenshots", "id": shot["id"],
                                                                         "attributes": {"uploaded": True, "sourceFileChecksum": hashlib.md5(data).hexdigest()}}})
            print(f"uploaded {panels}/{folder}/{f.name}")
    # Wait for Apple to finish processing, so the read-back shows the final state.
    for _ in range(40):
        pending = [x for s in asc.all(f"/appStoreVersionLocalizations/{vloc_id}/appScreenshotSets")
                   for x in asc.all(f"/appScreenshotSets/{s['id']}/appScreenshots")
                   if x["attributes"].get("assetDeliveryState", {}).get("state") not in ("COMPLETE", "FAILED")]
        if not pending:
            break
        time.sleep(6)


def subs_readback(asc, app, L, fill, out):
    S = L["subscriptions"]
    out += ["", "## Subscriptions"]
    groups = asc.all(f"/apps/{app['id']}/subscriptionGroups")
    if not groups:
        out.append("No subscription group in App Store Connect: the group and its products are created by Muse first.")
        return
    g = next((x for x in groups if x["attributes"]["referenceName"] in (S["group"]["en"],)), groups[0])
    out.append(f"Group: {g['attributes']['referenceName']}")
    glocs = {l["attributes"]["locale"]: l for l in asc.all(f"/subscriptionGroups/{g['id']}/subscriptionGroupLocalizations")}
    subs = {s["attributes"]["productId"]: s for s in asc.all(f"/subscriptionGroups/{g['id']}/subscriptions")}
    out += ["", "| Item | Locale | State | App Store Connect holds |", "|---|---|---|---|"]
    for loc, (lang, _) in LOCALES.items():
        want = S["group"][lang]
        if fill:
            if loc in glocs:
                glocs[loc] = asc.call("PATCH", f"/subscriptionGroupLocalizations/{glocs[loc]['id']}", {"data": {"type": "subscriptionGroupLocalizations", "id": glocs[loc]["id"], "attributes": {"name": want}}})["data"]
            else:
                glocs[loc] = asc.call("POST", "/subscriptionGroupLocalizations", {"data": {"type": "subscriptionGroupLocalizations", "attributes": {"locale": loc, "name": want},
                                                                                         "relationships": {"subscriptionGroup": rel("subscriptionGroups", g["id"])}}})["data"]
        have = (glocs.get(loc) or {}).get("attributes", {}).get("name")
        out.append(f"| group name | {loc} | {mark(have, want)} | {cell(have)} |")
    for p in S["products"]:
        sub = subs.get(p["id"])
        if not sub:
            out.append(f"| {p['id']} | all | MISSING | product not created in App Store Connect (Muse creates it, price {p['price']}) |")
            continue
        if fill:
            asc.call("PATCH", f"/subscriptions/{sub['id']}", {"data": {"type": "subscriptions", "id": sub["id"], "attributes": {"reviewNote": S["reviewNote"]}}})
            sub = asc.call("GET", f"/subscriptions/{sub['id']}")["data"]
        slocs = {l["attributes"]["locale"]: l for l in asc.all(f"/subscriptions/{sub['id']}/subscriptionLocalizations")}
        for loc, (lang, _) in LOCALES.items():
            want = p[lang]
            if fill:
                attrs = {"name": want["name"], "description": want["description"]}
                if loc in slocs:
                    slocs[loc] = asc.call("PATCH", f"/subscriptionLocalizations/{slocs[loc]['id']}", {"data": {"type": "subscriptionLocalizations", "id": slocs[loc]["id"], "attributes": attrs}})["data"]
                else:
                    slocs[loc] = asc.call("POST", "/subscriptionLocalizations", {"data": {"type": "subscriptionLocalizations", "attributes": {"locale": loc, **attrs},
                                                                                         "relationships": {"subscription": rel("subscriptions", sub["id"])}}})["data"]
            a = (slocs.get(loc) or {}).get("attributes", {})
            out.append(f"| {p['id']} name | {loc} | {mark(a.get('name'), want['name'])} | {cell(a.get('name'))} |")
            out.append(f"| {p['id']} description | {loc} | {mark(a.get('description'), want['description'])} | {cell(a.get('description'))} |")
        sa = sub["attributes"]
        out.append(f"| {p['id']} review note | all | {mark(sa.get('reviewNote'), S['reviewNote'])} | {cell(sa.get('reviewNote'))} |")
        out.append(f"| {p['id']} state | all | {sa.get('state')} | review screenshot: Muse adds it from TestFlight |")


def finish(out):
    text = "\n".join(out) + "\n"
    print(text)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as f:
            f.write(text)


if __name__ == "__main__":
    main()
