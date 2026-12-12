#!/usr/bin/env python3
"""Registers this app's own sign-in return address (<app id>://auth-callback) in the native projects, so a Google or
Apple sign in that finishes in the system browser comes back into the app (src/lib/fleet-backup/oauth.ts). Idempotent:
safe on every build, after `npx cap sync`. Changes nothing else. Usage: python3 scripts/add-auth-callback.py <app id>"""
import pathlib, plistlib, re, sys

app_id = sys.argv[1]
if not re.fullmatch(r"[a-z][a-z0-9.]+", app_id):
    sys.exit(f"bad app id: {app_id}")

manifest = pathlib.Path("android/app/src/main/AndroidManifest.xml")
if manifest.exists():
    text = manifest.read_text()
    if f'android:scheme="{app_id}"' not in text:
        block = (
            "            <intent-filter>\n"
            '                <action android:name="android.intent.action.VIEW" />\n'
            '                <category android:name="android.intent.category.DEFAULT" />\n'
            '                <category android:name="android.intent.category.BROWSABLE" />\n'
            f'                <data android:scheme="{app_id}" android:host="auth-callback" />\n'
            "            </intent-filter>\n"
        )
        m = re.search(r'(<activity[^>]*android:name="\.MainActivity"[^>]*>.*?)(\s*</activity>)', text, re.S)
        if not m:
            sys.exit("MainActivity not found in AndroidManifest.xml")
        text = text[: m.end(1)] + "\n" + block.rstrip("\n") + text[m.end(1):]
        manifest.write_text(text)
        print(f"Android: {app_id}://auth-callback added")
    else:
        print("Android: already there")

plist_path = pathlib.Path("ios/App/App/Info.plist")
if plist_path.exists():
    data = plistlib.loads(plist_path.read_bytes())
    types = data.setdefault("CFBundleURLTypes", [])
    if not any(app_id in t.get("CFBundleURLSchemes", []) for t in types):
        types.append({"CFBundleURLName": f"{app_id}.auth", "CFBundleURLSchemes": [app_id]})
        plist_path.write_bytes(plistlib.dumps(data))
        print(f"iOS: {app_id}:// added")
    else:
        print("iOS: already there")
