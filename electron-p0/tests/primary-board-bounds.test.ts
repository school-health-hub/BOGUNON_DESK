import { expect, it } from 'vitest';
import { desktopBoardBounds } from '../main/desktop-board-bounds';
import { parseBoardPlacement, validateDesktopSurfaceDocument } from '../main/desktop-surface-mode';

it('reserves 22 percent of a single work area in DIP while preserving its origin offsets', () => {
  const workArea = { x: -1536, y: 20, width: 1536, height: 820 };
  expect(desktopBoardBounds(workArea, true)).toEqual({ x: -1198, y: 20, width: 1198, height: 820 });
  expect(workArea.x).toBe(-1536);
});

it('retains the existing schema and restores an optional board preference', () => {
  const legacy = { version: 2, mode: 'palette', profiles: {}, dockProfileKey: null };
  expect(validateDesktopSurfaceDocument(legacy)).toEqual(legacy);
  const next = { ...legacy, boardPlacement: { preset: 'shared', target: null, iconSpace: 25 } };
  expect(validateDesktopSurfaceDocument(next)).toEqual(next);
  expect(validateDesktopSurfaceDocument({...next,workspaceWidth:'wide'})).toEqual({...next,workspaceWidth:'wide'});
  expect(()=>validateDesktopSurfaceDocument({...next,workspaceWidth:'oversized'})).toThrow();
  expect(() => parseBoardPlacement({ ...next.boardPlacement, iconSpace: 99 })).toThrow();
  expect(desktopBoardBounds({ x: 10, y: 0, width: 1000, height: 700 }, true, 25))
    .toEqual({ x: 260, y: 0, width: 750, height: 700 });
});

it('preserves the existing work area for multi-display profiles', () => {
  const workArea = { x: -1280, y: -120, width: 1280, height: 720 };
  expect(desktopBoardBounds(workArea, false)).toEqual(workArea);
});

it.each([['compact',400],['standard',550],['wide',750],['full',750]] as const)('applies %s against the DIP work area without entering the icon reserve', (preset,width) => {
  expect(desktopBoardBounds({x:10,y:0,width:1000,height:700},true,25,preset)).toEqual({x:1010-width,y:0,width,height:700});
});

it('does not limit a dedicated Wide or Full workspace to the shared icon reserve',()=>{
  expect(desktopBoardBounds({x:0,y:0,width:1920,height:1080},false,25,'wide').width).toBe(1440);
  expect(desktopBoardBounds({x:0,y:0,width:1920,height:1080},false,25,'full').width).toBe(1920);
});

it.each([
  [1920, 1040, 422],
  [1600, 860, 352],
  [1366, 728, 301],
  [1536, 832, 338],
  [1280, 688, 282],
  [1093, 582, 240],
])('fits the right-hand board into a %i × %i DIP work area', (width, height, inset) => {
  const workArea = { x: 0, y: 0, width, height };
  const board = desktopBoardBounds(workArea, true);
  expect(board).toEqual({ x: inset, y: 0, width: width - inset, height });
});
