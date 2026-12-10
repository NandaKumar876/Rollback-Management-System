import { defineConfig } from "vitest/config";
export default defineConfig({test:{include:["tests/{unit,integration}/**/*.test.ts"],testTimeout:30000,hookTimeout:30000,
 setupFiles:["./tests/database-setup.ts"],fileParallelism:false}});
