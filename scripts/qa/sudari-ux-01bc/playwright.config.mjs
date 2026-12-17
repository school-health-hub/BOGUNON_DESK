import {defineConfig} from '@playwright/test';import {resolve} from 'node:path';
export default defineConfig({testDir:'.',testMatch:'compact.spec.mjs',workers:1,retries:0,timeout:120000,reporter:[['list'],['json',{outputFile:resolve('docs/qa/sudari-ux-01bc/ELECTRON-RESULTS.json')}]],outputDir:'../../../artifacts/sudari-ux-01bc/traces',use:{trace:'retain-on-failure'}});
