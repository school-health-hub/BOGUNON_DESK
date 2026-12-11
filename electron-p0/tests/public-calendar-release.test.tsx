// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {render,cleanup,act} from '@testing-library/react';
import {readFileSync} from 'node:fs';
import {GOOGLE_CALENDAR_ENABLED} from '../calendar-release';
import {GoogleCalendarRuntime} from '../renderer/google-calendar/GoogleCalendarRuntime';
import {googleScopes} from '../main/google-calendar/oauth';
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
it('approved candidate retains the reviewed scope set and does not authenticate on refresh',async()=>{
 const status=vi.fn().mockResolvedValue({phase:'disconnected'}),connect=vi.fn(),calendars=vi.fn();
 vi.stubGlobal('electronGoogleCalendar',{refreshStatus:status,connect});
 vi.stubGlobal('electronGoogleCalendarRead',{calendars});
 expect(GOOGLE_CALENDAR_ENABLED).toBe(true);
 expect(googleScopes).toEqual(['openid','email','https://www.googleapis.com/auth/calendar.calendarlist.readonly','https://www.googleapis.com/auth/calendar.events']);
 render(<GoogleCalendarRuntime><span>local and BOGUNON remain available</span></GoogleCalendarRuntime>);
 await act(async()=>{window.dispatchEvent(new Event('focus'));window.dispatchEvent(new Event('online'));window.dispatchEvent(new Event('google-calendar-session-change'));});
 expect(status).toHaveBeenCalled();expect(connect).not.toHaveBeenCalled();expect(calendars).not.toHaveBeenCalled();
});
it('all sandbox preload Google APIs are guarded while general Finance and BOGUNON bridges remain',()=>{
 const source=readFileSync('electron-p0/preload/preload.cts','utf8');
 const palette=readFileSync('electron-p0/preload/palette-preload.cts','utf8');
 expect(palette).toContain('const GOOGLE_CALENDAR_ENABLED = true;');
 expect(palette.match(/if\s*\(GOOGLE_CALENDAR_ENABLED\)/g)).toHaveLength(1);
 expect(source).toContain('const GOOGLE_CALENDAR_ENABLED = true;');
 expect(source).not.toContain("from '../calendar-release.js'");
 expect(source.match(/if\s*\(GOOGLE_CALENDAR_ENABLED\)/g)).toHaveLength(1);
 expect(source).toContain('electronBogunonCalendar');
 expect(source).toContain("'p2:finance:load'");
});
it('Main does not construct the Google service or touch credentials when disabled',()=>{
 const source=readFileSync('electron-p0/main/main.mts','utf8');
 const start=source.indexOf('const activateGoogleCalendar = async');
 const invoke=source.indexOf('GOOGLE_CALENDAR_ENABLED ? await activateGoogleCalendar()');
 expect(start).toBeGreaterThan(-1);expect(invoke).toBeGreaterThan(start);
 expect(source.slice(start,invoke)).toContain('new GoogleCalendarVault');
 expect(source.slice(start,invoke)).toContain('registerGoogleCalendar');
});
it('ASAR inputs allow only the production OAuth config while preserving Finance and product identity',()=>{
 const builder=JSON.parse(readFileSync('electron-p0/builder.json','utf8'));
 expect(builder.appId).toBe('kr.sungandi.schoolhealthdesk.electronp0');
 expect(builder.files).toContain('google-calendar-product-oauth.json');
 expect(builder.files).not.toContain('google-calendar-oauth.json');
 expect(JSON.stringify(builder)).toContain('my-finance-cli');
 expect(builder.nsis.deleteAppDataOnUninstall).toBe(false);
});
