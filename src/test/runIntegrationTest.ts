import * as net from "net";
import * as path from "path";

import { runTests } from "@vscode/test-electron";

async function main(): Promise<void> {
    // Node aborts a slow IPv4 connect once IPv6 fails (ENETUNREACH on GHA runners), so downloading
    // VS Code fails with ETIMEDOUT: https://github.com/nodejs/node/pull/67919
    net.setDefaultAutoSelectFamilyAttemptTimeout(5000);
    try {
        // The folder containing the Extension Manifest package.json
        // Passed to `--extensionDevelopmentPath`
        const extensionDevelopmentPath = path.resolve(__dirname, "../../");

        // The path to the extension test runner script
        const extensionTestsPath = path.resolve(__dirname, "./integ/index");

        // Download VS Code, unzip it and run the integration test
        await runTests({
            launchArgs: [
                "--disable-extensions",
                "--disable-extension=vscode.git",
                "--disable-extension=vscode.git-base",
            ],
            extensionDevelopmentPath,
            extensionTestsPath,
            // Tell vscode-neovim to create a debug connection
            extensionTestsEnv: { NEOVIM_DEBUG: "1" },
        });
    } catch (err) {
        console.error(err);
        console.error("Failed to run tests");
        process.exit(1);
    }
}

main();
