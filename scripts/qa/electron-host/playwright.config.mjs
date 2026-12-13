import {resolve} from 'node:path';
import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'.',testMatch:'host.spec.mjs',workers:1,retries:0,timeout:60000,reporter:[['list'],['json',{outputFile:resolve(process.env.HOST_RESULT_NAME||'artifacts/electron-host/RESULTS.json')}]],outputDir:resolve('artifacts/electron-host/traces'),use:{trace:'retain-on-failure'}});
