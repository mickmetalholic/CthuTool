import type { ToolkitRelease, ToolkitTarget } from './ai-toolkit';

type Skill = ToolkitRelease['skills'][number];

export type SkillDependencies = Pick<
  Skill,
  'requiresSkills' | 'requires' | 'requiresAny' | 'whenAny'
>;
export type SkippedComponent = {
  kind: 'skill' | 'mcp';
  name: string;
  reason: string;
};

// Validate every edge even if an optional MCP would hide a broken declaration.
// Keep the original declaration order for package and catalog stability.
export function resolveToolkitSkills(
  target: ToolkitTarget,
  selected: Skill[],
  declared: ReadonlySet<string>,
  bound: ReadonlySet<string>,
) {
  const skills = new Map(selected.map((skill) => [skill.name, skill]));
  const visiting = new Set<string>();
  const resolved = new Map<string, string | undefined>();
  function visit(name: string): string | undefined {
    if (resolved.has(name)) return resolved.get(name);
    const skill = skills.get(name);
    if (!skill || visiting.has(name)) {
      const path = [...visiting, name].join(' → ');
      throw new Error(
        `${target} ${skill ? 'skill dependency cycle' : 'missing skill dependency'}: ${path}`,
      );
    }
    visiting.add(name);
    let reason: string | undefined;
    for (const dependency of skill.requiresSkills) {
      const skipped = visit(dependency);
      if (skipped) reason ??= `${dependency} → ${skipped}`;
    }
    for (const binding of skill.whenAny) {
      if (!declared.has(binding))
        throw new Error(
          `${target} has no declared ${binding} conditional MCP for ${name}`,
        );
    }
    if (
      skill.whenAny.length &&
      !skill.whenAny.some((binding) => bound.has(binding))
    )
      reason ??= `No configured MCP · ${skill.whenAny.join(' or ')}`;
    if (!reason) {
      for (const binding of skill.requires) {
        if (!bound.has(binding))
          throw new Error(`${target} has no ${binding} binding for ${name}`);
      }
      if (
        skill.requiresAny.length &&
        !skill.requiresAny.some((binding) => bound.has(binding))
      )
        throw new Error(
          `${target} has none of ${skill.requiresAny.join(', ')} required for ${name}`,
        );
    }
    visiting.delete(name);
    resolved.set(name, reason);
    return reason;
  }
  const skipped: SkippedComponent[] = [];
  const active = selected.filter(({ name }) => {
    const reason = visit(name);
    if (reason) skipped.push({ kind: 'skill', name, reason });
    return !reason;
  });
  return { active, skipped };
}
