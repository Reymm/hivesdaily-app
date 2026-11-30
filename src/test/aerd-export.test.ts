import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ native:vi.fn(), write:vi.fn(), share:vi.fn(), remove:vi.fn() }));
vi.mock('@capacitor/core', () => ({Capacitor:{isNativePlatform:mocks.native}}));
vi.mock('@capacitor/filesystem', () => ({Filesystem:{writeFile:mocks.write,deleteFile:mocks.remove},Directory:{Cache:'CACHE'}}));
vi.mock('@capacitor/share', () => ({Share:{share:mocks.share}}));
import { exportFile } from '@/lib/aerd-export';
beforeEach(() => { vi.clearAllMocks(); mocks.write.mockResolvedValue({uri:'file://cache/export'}); mocks.share.mockResolvedValue({}); mocks.remove.mockResolvedValue(undefined); });
describe('export destination', () => {
  it('opens the native share sheet with a file URI, never a browser download', async () => {
    mocks.native.mockReturnValue(true);
    await exportFile('{"version":1}','HivesDaily-backup.json','application/json');
    expect(mocks.write).toHaveBeenCalledWith(expect.objectContaining({directory:'CACHE',data:btoa('{"version":1}')}));
    expect(mocks.share).toHaveBeenCalledWith({files:['file://cache/export']});
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it('retains browser file download', async () => {
    mocks.native.mockReturnValue(false);
    URL.createObjectURL = vi.fn().mockReturnValue('blob:export');
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(() => {});
    await exportFile('profile,data','HivesDaily-data.csv','text/csv');
    expect(click).toHaveBeenCalledOnce();
    expect(mocks.share).not.toHaveBeenCalled();
    click.mockRestore();
  });
});