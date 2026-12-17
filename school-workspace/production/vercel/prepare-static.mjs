import {cp} from 'node:fs/promises';
await cp(new URL('../../../build/workspace-web/',import.meta.url),new URL('./public/',import.meta.url),{recursive:true});
