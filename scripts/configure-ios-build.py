#!/usr/bin/env python3
"""Set the build number and export-compliance declaration on the
generated Capacitor iOS project.

Run after `cap add ios` / `cap sync ios`, before `xcodebuild archive`.

1. Build number: the Capacitor template regenerates the iOS project on
   every CI run with CURRENT_PROJECT_VERSION = 1, and App Store Connect
   rejects a second upload whose build number matches an earlier one.
   This sets CURRENT_PROJECT_VERSION on the App target (Debug and
   Release) to the given number — in CI, the GitHub run number, which
   increases on every run. MARKETING_VERSION is left untouched.

2. Encryption declaration: the template ships a real Info.plist file
   (INFOPLIST_FILE = App/Info.plist; there is no GENERATE_INFOPLIST_FILE
   and no INFOPLIST_KEY_* build settings), so the declaration that
   survives `cap sync` is the key written into the plist itself:
   ITSAppUsesNonExemptEncryption = false. The app uses no non-exempt
   encryption; having the key in the bundle means an upload is never
   held waiting on the export-compliance question in App Store Connect.

Usage: python3 scripts/configure-ios-build.py <build-number> \
           [path-to-project.pbxproj] [path-to-Info.plist]
Defaults: ios/App/App.xcodeproj/project.pbxproj, ios/App/App/Info.plist
"""
import plistlib
import re
import sys
from pathlib import Path

build_number = sys.argv[1] if len(sys.argv) > 1 else ""
assert build_number.isdigit() and int(build_number) > 0, (
    f"build number must be a positive integer, got {build_number!r}"
)
pbx_path = (
    sys.argv[2] if len(sys.argv) > 2 else "ios/App/App.xcodeproj/project.pbxproj"
)
plist_path = sys.argv[3] if len(sys.argv) > 3 else "ios/App/App/Info.plist"

# --- 1. CURRENT_PROJECT_VERSION on every App target configuration ---
src = open(pbx_path).read()

m = re.search(
    r'/\* Build configuration list for PBXNativeTarget "App" \*/ = \{'
    r"\s*isa = XCConfigurationList;\s*buildConfigurations = \((.*?)\);",
    src,
    re.S,
)
assert m, "App target configuration list not found"
configs = re.findall(r"([0-9A-F]{24}) /\* (\w+) \*/", m.group(1))
assert configs, "no App target configurations found"


def block_pattern(config_id, name):
    return re.compile(
        re.escape(config_id)
        + r" /\* "
        + re.escape(name)
        + r" \*/ = \{\s*isa = XCBuildConfiguration;.*?"
        + r"buildSettings = \{(.*?)\n\t\t\t\};",
        re.S,
    )


for config_id, name in configs:
    pattern = block_pattern(config_id, name)
    m = pattern.search(src)
    assert m, f"buildSettings block not found for App {name}"
    body = m.group(1)
    line = f"\n\t\t\t\tCURRENT_PROJECT_VERSION = {build_number};"
    if re.search(r"\n\t\t\t\tCURRENT_PROJECT_VERSION = ", body):
        body = re.sub(
            r"\n\t\t\t\tCURRENT_PROJECT_VERSION = [^;]*;", line, body, count=1
        )
    else:
        body += line
    src = src[: m.start(1)] + body + src[m.end(1):]

open(pbx_path, "w").write(src)

# --- 2. ITSAppUsesNonExemptEncryption = false in Info.plist ---
with open(plist_path, "rb") as f:
    plist = plistlib.load(f)
plist["ITSAppUsesNonExemptEncryption"] = False
with open(plist_path, "wb") as f:
    plistlib.dump(plist, f)

# --- 3. Verify by re-reading both files ---
check = open(pbx_path).read()
for config_id, name in configs:
    m = block_pattern(config_id, name).search(check)
    assert m, f"verification: App {name} block lost after edit"
    body = m.group(1)
    assert f"CURRENT_PROJECT_VERSION = {build_number};" in body, (
        f"verification failed: CURRENT_PROJECT_VERSION in App {name}"
    )
    assert "MARKETING_VERSION = 1.0;" in body, (
        f"verification failed: MARKETING_VERSION changed in App {name}"
    )
with open(plist_path, "rb") as f:
    verify = plistlib.load(f)
assert verify.get("ITSAppUsesNonExemptEncryption") is False, (
    "verification failed: ITSAppUsesNonExemptEncryption is not false"
)

print(f"App target build number set to {build_number} "
      f"({', '.join(name for _, name in configs)}); "
      f"MARKETING_VERSION unchanged (1.0)")
print("Info.plist: ITSAppUsesNonExemptEncryption = false")

# Filesystem exports use Apple's required-reason file timestamp API. Add the
# privacy manifest to App's resources, not merely to the source directory.
manifest_path = Path(plist_path).with_name("PrivacyInfo.xcprivacy")
manifest = {}
if manifest_path.exists():
    with manifest_path.open("rb") as f:
        manifest = plistlib.load(f)
apis = manifest.setdefault("NSPrivacyAccessedAPITypes", [])
category = "NSPrivacyAccessedAPICategoryFileTimestamp"
entry = next((x for x in apis if x.get("NSPrivacyAccessedAPIType") == category), None)
if entry is None:
    apis.append({"NSPrivacyAccessedAPIType": category, "NSPrivacyAccessedAPITypeReasons": ["C617.1"]})
elif "C617.1" not in entry.setdefault("NSPrivacyAccessedAPITypeReasons", []):
    entry["NSPrivacyAccessedAPITypeReasons"].append("C617.1")
with manifest_path.open("wb") as f:
    plistlib.dump(manifest, f)

src = Path(pbx_path).read_text()
if "PrivacyInfo.xcprivacy in Resources" not in src:
    file_id = "AEFD00000000000000000001"
    build_id = "AEFD00000000000000000002"
    # Paths are relative to the Xcode project directory (SOURCE_ROOT).
    relative = manifest_path.relative_to(Path(pbx_path).parent.parent)
    for marker, text in [
        ("/* End PBXFileReference section */", f'\t\t{file_id} /* PrivacyInfo.xcprivacy */ = {{isa = PBXFileReference; lastKnownFileType = text.xml; path = "{relative}"; sourceTree = SOURCE_ROOT; }};\n'),
        ("/* End PBXBuildFile section */", f'\t\t{build_id} /* PrivacyInfo.xcprivacy in Resources */ = {{isa = PBXBuildFile; fileRef = {file_id} /* PrivacyInfo.xcprivacy */; }};\n'),
    ]:
        assert marker in src, f"privacy manifest: missing {marker}"
        src = src.replace(marker, text + marker)
    target = re.search(r'/\* App \*/ = \{\s*isa = PBXNativeTarget;(.*?)\n\t\t\};', src, re.S)
    assert target, "privacy manifest: App target not found"
    resources_id = re.search(r'([0-9A-F]{24}) /\* Resources \*/', target.group(1))
    assert resources_id, "privacy manifest: App resources phase not found"
    resource = re.search(re.escape(resources_id.group(1)) + r' /\* Resources \*/ = \{\s*isa = PBXResourcesBuildPhase;.*?files = \(', src, re.S)
    assert resource, "privacy manifest: resources list not found"
    src = src[:resource.end()] + f'\n\t\t\t\t{build_id} /* PrivacyInfo.xcprivacy in Resources */,' + src[resource.end():]
    Path(pbx_path).write_text(src)
print("PrivacyInfo.xcprivacy: file timestamp reason C617.1 included in App resources")
