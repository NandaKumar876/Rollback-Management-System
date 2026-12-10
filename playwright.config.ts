import {defineConfig} from "@playwright/test";
export default defineConfig({testDir:"./tests/e2e",workers:1,timeout:150000,expect:{timeout:20000},use:{baseURL:"http://127.0.0.1:3017",trace:"retain-on-failure"},
 webServer:{command:"node tests/e2e/serve.mjs",url:"http://127.0.0.1:3017/login",timeout:150000,reuseExistingServer:false}});
