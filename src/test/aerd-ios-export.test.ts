import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { expect, it } from 'vitest';

it('includes the export privacy declaration in iOS App resources, once across repeated builds', () => {
  const dir = mkdtempSync(join(tmpdir(),'aerd-ios-'));
  try {
    mkdirSync(join(dir,'App.xcodeproj')); mkdirSync(join(dir,'App'));
    const project = join(dir,'App.xcodeproj','project.pbxproj');
    const plist = join(dir,'App','Info.plist');
    writeFileSync(plist,'<?xml version="1.0"?><plist version="1.0"><dict></dict></plist>');
    writeFileSync(project,`/* Begin PBXBuildFile section */
/* End PBXBuildFile section */
/* Begin PBXFileReference section */
/* End PBXFileReference section */
AAAAAAAAAAAAAAAAAAAAAAAA /* App */ = {
 isa = PBXNativeTarget;
 buildPhases = (BBBBBBBBBBBBBBBBBBBBBBBB /* Resources */);
\t\t};
BBBBBBBBBBBBBBBBBBBBBBBB /* Resources */ = {
 isa = PBXResourcesBuildPhase;
 files = ();
};
CCCCCCCCCCCCCCCCCCCCCCCC /* Build configuration list for PBXNativeTarget "App" */ = {
 isa = XCConfigurationList;
 buildConfigurations = (DDDDDDDDDDDDDDDDDDDDDDDD /* Release */);
};
DDDDDDDDDDDDDDDDDDDDDDDD /* Release */ = {
 isa = XCBuildConfiguration;
 buildSettings = {
\t\t\t\tMARKETING_VERSION = 1.0;
\t\t\t};
};`);
    for (const build of ['2','3']) {
      const result = spawnSync('python3',['scripts/configure-ios-build.py',build,project,plist],{encoding:'utf8'});
      expect(result.stderr).toBe(''); expect(result.status).toBe(0);
    }
    const manifest = readFileSync(join(dir,'App','PrivacyInfo.xcprivacy'),'utf8');
    expect(manifest).toContain('NSPrivacyAccessedAPICategoryFileTimestamp');
    expect(manifest.match(/C617\.1/g)).toHaveLength(1);
    const text = readFileSync(project,'utf8');
    expect(text).toContain('CURRENT_PROJECT_VERSION = 3;');
    expect(text).toContain('path = "App/PrivacyInfo.xcprivacy";');
    expect(text.match(/isa = PBXBuildFile;/g)).toHaveLength(1);
    expect(text).toMatch(/files = \(\s*AEFD00000000000000000002 \/\* PrivacyInfo.xcprivacy in Resources \*\//);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});