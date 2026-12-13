import {resolve} from 'node:path';
import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'.',testMatch:'skills.spec.mjs',workers:1,retries:0,timeout:60000,reporter:[['list'],['json',{outputFile:resolve('artifacts/sudari-skills/RESULTS.json')}]],outputDir:'../../../artifacts/sudari-skills/traces',use:{trace:'retain-on-failure'}});
