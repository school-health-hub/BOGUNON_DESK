import {defineConfig} from '@playwright/test';import {resolve} from 'node:path';
export default defineConfig({testDir:'.',testMatch:'safety.spec.mjs',workers:1,retries:0,timeout:60000,reporter:[['list'],['json',{outputFile:resolve('artifacts/common-ai-safety/RESULTS.json')}]],outputDir:'../../../artifacts/common-ai-safety/traces',use:{trace:'retain-on-failure'}});
