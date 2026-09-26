// `npm run check`: builds the site, serves dist/, and runs the Lamplight checks
// (spec §8) in Chromium and WebKit. The browser builds are the ones @playwright/test
// 1.61.1 already shares with the splain repo — nothing is installed globally.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: 'tests',
    outputDir: 'test-results',
    timeout: 45_000,
    workers: 2, // the intro is timing-based; keep the machine unhurried
    reporter: 'list',
    use: {
        baseURL: 'http://localhost:8378',
    },
    webServer: {
        command: 'python3 -m http.server 8378 --directory dist',
        url: 'http://localhost:8378/',
        reuseExistingServer: true,
        stdout: 'ignore',
        stderr: 'pipe',
    },
    projects: [
        { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
        { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    ],
});
