import {defineConfig} from '@playwright/test';import {resolve} from 'node:path';
export default defineConfig({testDir:'.',testMatch:'bridge.spec.mjs',workers:1,retries:0,timeout:90000,reporter:[['list'],['json',{outputFile:resolve('docs/qa/sudari-skill-06a/ELECTRON-RESULTS.json')}]],outputDir:'../../../artifacts/sudari-06a/traces',use:{trace:'retain-on-failure'}});
