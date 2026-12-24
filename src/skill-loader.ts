/**
 * skill-loader.ts — Resolve named skills for preloading or on-demand use.
 *
 * Roots, in precedence order:
 *   - <cwd>/.pi/skills           (project, Pi's standard)
 *   - <cwd>/.agents/skills       (project, cross-tool Agent Skills spec — https://agentskills.io)
 *   - getAgentDir()/skills       (user, default ~/.pi/agent/skills — Pi's standard)
 *   - ~/.agents/skills           (user, cross-tool Agent Skills spec)
 *   - ~/.pi/skills               (legacy global, pre-Pi)
 *
 * Layout per root:
 *   - <root>/<name>.md            (flat file at the top level)
 *   - <root>/.../<name>/SKILL.md  (directory skill, may be nested — Pi's standard)
 *
 * Recursion skips dotfile entries and node_modules. A directory that itself contains
 * SKILL.md is a skill — we don't descend into it (Pi: skills don't nest).
 *
 * Symlinks are rejected for security (deviation from Pi, which follows them).
 */

import type { Dirent } from "node:fs";
import { accessSync, constants, existsSync, lstatSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { getAgentDir } from "@earendil-works/pi-coding-agent";
import { isSymlink, isUnsafeName, safeReadFile } from "./memory.js";

export interface PreloadedSkill {
  name: string;
  content: string;
}

export function preloadSkills(skillNames: string[], cwd: string): PreloadedSkill[] {
  return skillNames.map((name) => {
    if (isUnsafeName(name)) return { name, content: `(Skill "${name}" skipped: name contains path traversal characters)` };
    const path = findSkillPath(name, cwd);
    const content = path ? safeReadFile(path)?.trim() : undefined;
    return { name, content: content ?? `(Skill "${name}" not found in .pi/skills/, .agents/skills/, or global skill locations)` };
  });
}

/** Pi treats explicit paths as trusted. Omit project roots unless the parent trusts them. */
export function deferredSkillPaths(skillNames: string[], trustedCwd: string | undefined): string[] {
  return skillNames.flatMap(name => findSkillPath(name, trustedCwd) ?? []);
}

function findSkillPath(name: string, cwd: string | undefined): string | undefined {
  if (isUnsafeName(name)) return undefined;
  const roots = [
    ...(cwd ? [join(cwd, ".pi", "skills"), join(cwd, ".agents", "skills")] : []),
    join(getAgentDir(), "skills"), // user — Pi standard
    join(homedir(), ".agents", "skills"), // user — Agent Skills spec
    join(homedir(), ".pi", "skills"), // legacy global, pre-Pi
  ];
  for (const root of roots) {
    const path = findInRoot(root, name);
    if (path !== undefined) return path;
  }
  return undefined;
}

function readableFile(path: string): boolean {
  try {
    if (!lstatSync(path, { throwIfNoEntry: false })?.isFile()) return false;
    accessSync(path, constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

function findInRoot(root: string, name: string): string | undefined {
  if (isSymlink(root)) return undefined; // reject symlinked roots entirely
  const flat = join(root, `${name}.md`);
  if (readableFile(flat)) return flat;
  return findSkillDirectory(root, name);
}

/** BFS under `root` for a directory named `name` containing `SKILL.md`. Pi-conforming filters. */
function findSkillDirectory(root: string, name: string): string | undefined {
  if (!existsSync(root)) return undefined;
  const queue: string[] = [root];

  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined) continue;

    let entries: Dirent<string>[];
    try {
      entries = readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }

    // Deterministic byte-order traversal — locale-independent.
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue;

      // Symlinked dirs already filtered by entry.isDirectory() — Dirent uses lstat semantics.
      const path = join(current, entry.name);
      const skillMd = join(path, "SKILL.md");
      const isSkillDir = existsSync(skillMd);

      if (isSkillDir) {
        if (entry.name === name && readableFile(skillMd)) return skillMd;
        continue; // Pi rule: skills don't nest — don't descend into a skill dir
      }

      queue.push(path);
    }
  }
  return undefined;
}
