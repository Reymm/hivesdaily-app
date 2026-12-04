#!/usr/bin/env python3
"""Play Billing gate: Play Console refuses a bundle whose Play Billing Library is older than 8.0.0.

Usage: check-play-billing.py <gradle-dependencies.txt> <app.aab>

1. In the resolved release dependencies (./gradlew :app:dependencies --configuration
   releaseRuntimeClasspath), every com.android.billingclient:billing must resolve to 8.0.0
   or newer, and RevenueCat's purchases library must be 9.0.0 or newer (the first line built
   against Billing 8; an older RevenueCat with a forced Billing 8 can fail at run time).
2. The bundle's manifest must declare com.google.android.play.billingclient.version 8.0.0
   or newer, which is the value Play Console reads.
"""
import re
import sys
import zipfile

MIN_BILLING = (8, 0, 0)
MIN_PURCHASES = (9, 0, 0)


def ver(s):
    return tuple(int(x) for x in re.findall(r"\d+", s)[:3])


def resolved(deps, artifact):
    """Every version Gradle resolved for group:name (the value after '->' when it was changed)."""
    out = set()
    pat = re.compile(re.escape(artifact) + r":([0-9][^\s()]*)(?:\s*->\s*([0-9][^\s()]*))?")
    for m in pat.finditer(deps):
        out.add(m.group(2) or m.group(1))
    return sorted(out, key=ver)


def main():
    deps_path, aab = sys.argv[1], sys.argv[2]
    deps = open(deps_path, encoding="utf8", errors="replace").read()
    ok = True

    billing = resolved(deps, "com.android.billingclient:billing")
    purchases = resolved(deps, "com.revenuecat.purchases:purchases")
    print("Resolved Play Billing Library:", ", ".join(billing) or "none")
    print("Resolved RevenueCat purchases:", ", ".join(purchases) or "none")
    if not billing or any(ver(v) < MIN_BILLING for v in billing):
        print("::error::Play Billing Library must resolve to 8.0.0 or newer")
        ok = False
    if not purchases or any(ver(v) < MIN_PURCHASES for v in purchases):
        print("::error::RevenueCat purchases must be 9.0.0 or newer (built against Billing 8)")
        ok = False

    with zipfile.ZipFile(aab) as z:
        manifest = z.read("base/manifest/AndroidManifest.xml")
    key = b"com.google.android.play.billingclient.version"
    i = manifest.find(key)
    found = None
    if i != -1:
        m = re.search(rb"(\d+\.\d+\.\d+)", manifest[i + len(key): i + len(key) + 200])
        found = m.group(1).decode() if m else None
    print("Bundle manifest billingclient.version:", found)
    if not found or ver(found) < MIN_BILLING:
        print("::error::bundle manifest must declare Play Billing Library 8.0.0 or newer")
        ok = False

    print("Play Billing gate:", "OK" if ok else "FAILED")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
