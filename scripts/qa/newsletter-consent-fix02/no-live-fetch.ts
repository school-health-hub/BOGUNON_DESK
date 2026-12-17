import {vi} from 'vitest';
// Focused tests inject synthetic provider ports. An accidental global fetch must fail.
vi.stubGlobal('fetch',vi.fn(()=>{throw new Error('Live network fetch prohibited in Newsletter consent QA');}));
