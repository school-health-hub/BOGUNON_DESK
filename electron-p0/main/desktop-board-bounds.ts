type WorkArea = Readonly<{ x: number; y: number; width: number; height: number }>;
import type {WorkspaceWidthPreset} from '../desktop-surface-protocol.js';

const singleDisplayIconSpace = 0.22;

const ratios:Readonly<Record<WorkspaceWidthPreset,number>>={compact:.4,standard:.55,wide:.75,full:1};
export function desktopBoardBounds(workArea: WorkArea, protectIcons: boolean, iconSpace = singleDisplayIconSpace * 100, preset?:WorkspaceWidthPreset): WorkArea {
  const protectedWidth=protectIcons?Math.round(workArea.width*(100-iconSpace)/100):workArea.width;
  // An omitted preset is the compatibility path: retain the pre-WORKSPACE-UX-01 width.
  const requested=preset?Math.round(workArea.width*ratios[preset]):protectedWidth;
  const width=Math.max(1,Math.min(requested,protectedWidth));
  return {...workArea,x:workArea.x+workArea.width-width,width};
}
