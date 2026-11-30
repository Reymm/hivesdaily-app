#!/usr/bin/env python3
"""Scope manual signing settings to the App target's Release configuration.

Passing PROVISIONING_PROFILE_SPECIFIER / CODE_SIGN_STYLE / DEVELOPMENT_TEAM /
CODE_SIGN_IDENTITY on the xcodebuild command line applies them to EVERY
target in the workspace, and the CocoaPods framework targets (Capacitor,
CapacitorCordova, Pods-App) then fail the archive with
"<target> does not support provisioning profiles". Setting the same values
on the App target only avoids that: the Pods targets keep their own
(profile-less) settings and are signed when embedded into the app.

Run after `cap add ios` / `cap sync ios`, before `xcodebuild archive`.

Usage: python3 scripts/configure-signing.py [path-to-project.pbxproj]
Default path: ios/App/App.xcodeproj/project.pbxproj
"""
import re
import sys

SETTINGS = {
    "CODE_SIGN_STYLE": "Manual",
    "DEVELOPMENT_TEAM": "JB29F6U3F3",
    "CODE_SIGN_IDENTITY": '"Apple Distribution"',
    "PROVISIONING_PROFILE_SPECIFIER": '"BroncDaily App Store"',
}

path = sys.argv[1] if len(sys.argv) > 1 else "ios/App/App.xcodeproj/project.pbxproj"
src = open(path).read()

# 1. Find the App target's configuration list and its Release config id.
m = re.search(
    r'/\* Build configuration list for PBXNativeTarget "App" \*/ = \{'
    r"\s*isa = XCConfigurationList;\s*buildConfigurations = \((.*?)\);",
    src,
    re.S,
)
assert m, "App target configuration list not found"
release_id = None
for entry_id, entry_name in re.findall(r"([0-9A-F]{24}) /\* (\w+) \*/", m.group(1)):
    if entry_name == "Release":
        release_id = entry_id
assert release_id, "Release configuration not found for App target"

# 2. Find that XCBuildConfiguration's buildSettings block.
block_re = re.compile(
    re.escape(release_id)
    + r" /\* Release \*/ = \{\s*isa = XCBuildConfiguration;.*?"
      r"buildSettings = \{(.*?)\n\t\t\t\};",
    re.S,
)
m = block_re.search(src)
assert m, "Release buildSettings block not found"
new_body = m.group(1)

# 3. Replace existing keys, insert missing ones, inside that block only.
for key, value in SETTINGS.items():
    line = f"\n\t\t\t\t{key} = {value};"
    if re.search(rf"\n\t\t\t\t{re.escape(key)} = ", new_body):
        new_body = re.sub(
            rf"\n\t\t\t\t{re.escape(key)} = [^;]*;", line, new_body, count=1
        )
    else:
        new_body += line

src = src[: m.start(1)] + new_body + src[m.end(1):]
open(path, "w").write(src)

# 4. Verify by re-reading: all four settings present in the App Release block,
#    and the profile specifier appears exactly once in the whole project.
check = open(path).read()
m = block_re.search(check)
assert m, "verification: Release block lost after edit"
for key, value in SETTINGS.items():
    assert f"{key} = {value};" in m.group(1), f"verification failed for {key}"
assert check.count("PROVISIONING_PROFILE_SPECIFIER") == 1, (
    "profile specifier should appear exactly once (App target only)"
)
print(f"App target Release ({release_id}) signing settings set:")
for k, v in SETTINGS.items():
    print(f"  {k} = {v}")
