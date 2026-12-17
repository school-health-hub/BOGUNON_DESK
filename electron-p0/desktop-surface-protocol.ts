export const paletteStarterGeometry = {
  'widget-clock': {x:9,y:0,w:3,h:2},
  'widget-today-summary': {x:4,y:0,w:5,h:2},
  'widget-today-tasks': {x:9,y:2,w:3,h:3},
  'widget-monthly-calendar': {x:3,y:2,w:6,h:8},
} as const;

/** C preset is used only when creating a new profile or explicitly applying defaults. */
export const modernRoseStarterGeometry = {
 'widget-clock':{x:3,y:0,w:3,h:3},
 'widget-today-summary':{x:6,y:0,w:6,h:3},
 'widget-monthly-calendar':{x:3,y:3,w:5,h:8},
 'widget-today-tasks':{x:8,y:3,w:4,h:6},
} as const;
export function getModernRoseStarterGeometry(id:string){return Object.hasOwn(modernRoseStarterGeometry,id)?modernRoseStarterGeometry[id as keyof typeof modernRoseStarterGeometry]:undefined;}

export const schoolSystemsWidget={id:'widget-school-systems',type:'school-systems',x:0,y:0,w:12,h:2,visible:true} as const;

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
export type WorkspaceWidthPreset = 'compact' | 'standard' | 'wide' | 'full';
export const defaultBoardPlacement: BoardPlacement = { preset: 'shared', target: null, iconSpace: 25 };
export const legacyBoardPlacement: BoardPlacement = { preset: 'dedicated', target: null, iconSpace: 22 };
export type DesktopSurfaceDocument=Readonly<{version:2;mode:DesktopSurfaceMode;profiles:Readonly<Record<string,DesktopSurfaceProfile>>;dockProfileKey:string|null;boardPlacement?:BoardPlacement;workspaceWidth?:WorkspaceWidthPreset}>;
export interface DesktopSurfaceBridge {
  read():Promise<DesktopSurfaceDocument>;
  write(mode:DesktopSurfaceMode):Promise<DesktopSurfaceDocument>;
  placeBoard(placement: BoardPlacement): Promise<DesktopSurfaceDocument>;
  setWorkspaceWidth(preset: WorkspaceWidthPreset | null): Promise<DesktopSurfaceDocument>;
}
