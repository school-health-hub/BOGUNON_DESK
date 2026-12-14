import {defineConfig} from '@playwright/test';import {resolve} from 'node:path';
export default defineConfig({testDir:'.',testMatch:'assistant.spec.mjs',workers:1,retries:0,timeout:90000,expect:{timeout:5000},reporter:[['list'],['json',{outputFile:resolve('docs/qa/sudari-ux-02/ELECTRON-RESULTS.json')}]],outputDir:'../../../artifacts/sudari-ux-02/traces',use:{trace:'retain-on-failure'}});
