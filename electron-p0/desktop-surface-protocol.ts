export const paletteStarterGeometry = {
  'widget-clock': {x:0,y:0,w:3,h:2},
  'widget-today-summary': {x:3,y:0,w:4,h:2},
  'widget-today-tasks': {x:7,y:0,w:5,h:2},
  'widget-monthly-calendar': {x:0,y:2,w:7,h:5},
  'widget-quick-memo': {x:7,y:2,w:5,h:2},
  'widget-quick-launcher': {x:7,y:4,w:5,h:3},
} as const;

export const paletteStarterWidgetIds = Object.keys(paletteStarterGeometry);

export function getPaletteStarterGeometry(id: string) {
  return Object.hasOwn(paletteStarterGeometry,id)
    ? paletteStarterGeometry[id as keyof typeof paletteStarterGeometry]
    : undefined;
}

export type DesktopSurfaceMode='window'|'palette';
export type MonitorIdentity=Readonly<{fingerprint:string;label:string;lastDisplayId:number;workArea:Readonly<{x:number;y:number;width:number;height:number}>;scaleFactor:number}>;
export type DesktopSurfaceProfile=Readonly<{visible:boolean;layout:unknown|null;ownedWidgetIds:readonly string[];monitor:MonitorIdentity;dormant:boolean;updatedAt:string}>;
export type BoardPlacement = Readonly<{ preset: 'shared' | 'dedicated'; target: string | null; iconSpace: number }>;
export const defaultBoardPlacement: BoardPlacement = { preset: 'shared', target: null, iconSpace: 25 };
export const legacyBoardPlacement: BoardPlacement = { preset: 'dedicated', target: null, iconSpace: 22 };
export type DesktopSurfaceDocument=Readonly<{version:2;mode:DesktopSurfaceMode;profiles:Readonly<Record<string,DesktopSurfaceProfile>>;dockProfileKey:string|null;boardPlacement?:BoardPlacement}>;
export interface DesktopSurfaceBridge {
  read():Promise<DesktopSurfaceDocument>;
  write(mode:DesktopSurfaceMode):Promise<DesktopSurfaceDocument>;
  placeBoard(placement: BoardPlacement): Promise<DesktopSurfaceDocument>;
}
