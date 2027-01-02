import { strict as assert } from "assert";
import fs from "node:fs";
import path from "node:path";

interface Keybinding {
    command: string;
    key: string;
    when?: string;
    args?: unknown;
}

describe("notebook keybindings", () => {
    const packageJsonPath = path.resolve(__dirname, "../../../package.json");
    const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf-8")) as {
        contributes: { keybindings: Keybinding[] };
    };
    const keybindings = packageJson.contributes.keybindings;
    const notebookWhen = "notebookEditorFocused && !inputFocus && !notebookOutputInputFocused";

    it("includes Vim-equivalent notebook bindings with notebook focus guards", () => {
        const expected: Keybinding[] = [
            { key: "/", command: "notebook.find", when: notebookWhen },
            { key: "y", command: "notebook.cell.copy", when: notebookWhen },
            { key: "shift+y", command: "notebook.cell.copy", when: notebookWhen },
            { key: "d d", command: "notebook.cell.cut", when: notebookWhen },
            { key: "p", command: "notebook.cell.paste", when: notebookWhen },
            { key: "shift+p", command: "notebook.cell.pasteAbove", when: notebookWhen },
            { key: "shift+j", command: "notebook.cell.joinBelow", when: notebookWhen },
            { key: "u", command: "undo", when: notebookWhen },
            { key: "ctrl+r", command: "redo", when: notebookWhen },
            { key: "g t", command: "workbench.action.nextEditor", when: notebookWhen },
            { key: "g shift+t", command: "workbench.action.previousEditor", when: notebookWhen },
            { key: "z c", command: "notebook.cell.collapseCellInput", when: notebookWhen },
            { key: "z o", command: "notebook.cell.expandCellInput", when: notebookWhen },
            { key: "z m", command: "notebook.cell.collapseAllCellInputs", when: notebookWhen },
            { key: "z r", command: "notebook.cell.expandAllCellInputs", when: notebookWhen },
            {
                key: "z a",
                command: "notebook.cell.collapseCellInput",
                when: `${notebookWhen} && !notebookCellInputIsCollapsed`,
            },
            {
                key: "z a",
                command: "notebook.cell.expandCellInput",
                when: `${notebookWhen} && notebookCellInputIsCollapsed`,
            },
            {
                key: "o",
                command: "runCommands",
                when: notebookWhen,
                args: {
                    commands: ["notebook.cell.insertCodeCellBelow", { command: "vscode-neovim.send", args: "i" }],
                },
            },
            {
                key: "shift+o",
                command: "runCommands",
                when: notebookWhen,
                args: {
                    commands: ["notebook.cell.insertCodeCellAbove", { command: "vscode-neovim.send", args: "i" }],
                },
            },
            {
                key: "i",
                command: "runCommands",
                when: notebookWhen,
                args: {
                    commands: ["notebook.cell.edit", { command: "vscode-neovim.send", args: "i" }],
                },
            },
            {
                key: "shift+i",
                command: "runCommands",
                when: notebookWhen,
                args: {
                    commands: ["notebook.cell.edit", { command: "vscode-neovim.send", args: "I" }],
                },
            },
            {
                key: "a",
                command: "runCommands",
                when: notebookWhen,
                args: {
                    commands: ["notebook.cell.edit", { command: "vscode-neovim.send", args: "a" }],
                },
            },
            {
                key: "shift+a",
                command: "runCommands",
                when: notebookWhen,
                args: {
                    commands: ["notebook.cell.edit", { command: "vscode-neovim.send", args: "A" }],
                },
            },
        ];

        for (const entry of expected) {
            const match = keybindings.find(
                (b) => b.key === entry.key && b.command === entry.command && b.when === entry.when,
            );
            assert.ok(match, `Missing notebook keybinding: ${JSON.stringify(entry)}`);
            assert.deepEqual(match.args, entry.args);
        }
    });

    it("excludes non-Vim notebook bindings", () => {
        const excluded = new Set(["ctrl+enter", "ctrl+o", "ctrl+shift+o"]);
        const offending = keybindings.filter(
            (b) => excluded.has(b.key.toLowerCase()) && b.when?.includes("notebookEditorFocused"),
        );
        assert.deepEqual(offending, []);
    });

    it("orders notebook overrides after conflicting list bindings", () => {
        const pairs: [string, string, string][] = [
            ["/", "list.find", "notebook.find"],
            ["o", "list.toggleExpand", "runCommands"],
            ["z c", "list.collapse", "notebook.cell.collapseCellInput"],
            ["z o", "list.expand", "notebook.cell.expandCellInput"],
            ["z m", "list.collapseAll", "notebook.cell.collapseAllCellInputs"],
            ["z a", "list.toggleExpand", "notebook.cell.collapseCellInput"],
            ["z a", "list.toggleExpand", "notebook.cell.expandCellInput"],
        ];

        for (const [key, listCommand, notebookCommand] of pairs) {
            const listIndex = keybindings.findIndex(
                (b) => b.key === key && b.command === listCommand && b.when?.includes("listFocus"),
            );
            const notebookIndex = keybindings.findIndex(
                (b) => b.key === key && b.command === notebookCommand && b.when?.includes("notebookEditorFocused"),
            );
            assert.ok(listIndex >= 0, `Expected list binding ${key} -> ${listCommand}`);
            assert.ok(notebookIndex > listIndex, `Expected notebook binding ${key} -> ${notebookCommand} after list`);
        }
    });

    it("contains no duplicate keybindings", () => {
        const seen = new Set<string>();
        for (const b of keybindings) {
            const id = `${b.command}::${b.key}::${b.when ?? ""}`;
            assert.ok(!seen.has(id), `Duplicate keybinding: ${id}`);
            seen.add(id);
        }
    });
});
