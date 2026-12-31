import { execFileSync } from "node:child_process";
import { join } from "node:path";

const root = join(__dirname, "..", "..");
const script = join(root, "scripts", "ci", "affected-workflow.mjs");

function runAffected(target: string, changedFiles: string[]): string {
  return execFileSync(process.execPath, [script, target], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...process.env,
      CI_CHANGED_FILES: changedFiles.join("\n"),
      GITHUB_EVENT_NAME: "pull_request",
      GITHUB_EVENT_PATH: "",
      GITHUB_OUTPUT: "",
    },
  });
}

function expectChanged(target: string, changedFiles: string[]) {
  expect(runAffected(target, changedFiles)).toContain("changed=true");
}

function expectUnchanged(target: string, changedFiles: string[]) {
  expect(runAffected(target, changedFiles)).toContain("changed=false");
}

describe("CI affected workflow detector", () => {
  it("marks api images affected by api and shared build inputs", () => {
    expectChanged("api-image", ["apps/api/cmd/api/main.go"]);
    expectChanged("web-image", ["scripts/install-git-hooks.mjs"]);
    expectChanged("web-image", ["packages/api-client/src/index.ts"]);
    expectUnchanged("api-image", ["apps/web/src/router.tsx"]);
    expectChanged("api-image", [".github/workflows/services.yml"]);
    expectUnchanged("api-image", ["k8s/deployment.yaml"]);
    expectUnchanged("api-image", ["packages/obsidian-enhancer/src/index.ts"]);
  });

  it("marks CLI distribution affected only by bundle inputs", () => {
    expectChanged("cli-dist", ["apps/cli/src/index.ts"]);
    expectChanged("cli-dist", [".github/workflows/cli.yml"]);
    expectChanged("cli-dist", ["scripts/run-bun.sh"]);
    expectChanged("cli-dist", ["pnpm-lock.yaml"]);
    expectChanged("cli-dist", ["tsconfig.json"]);
    for(const path of ["dotfiles/home/dot_zshrc.tmpl", "dotfiles/data/packages.yaml", ".chezmoiroot", ".chezmoiversion", "scripts/bootstrap.sh", "scripts/bootstrap.ps1", "scripts/bootstrap-node-runtime.tsv", "scripts/check-dotfiles-assets.mjs"]) expectChanged("cli-dist",[path]);
    expectUnchanged("cli-dist", ["apps/api/cmd/api/main.go"]);
  });
});
