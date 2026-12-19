// Architecture hygiene: deterministic generation in src/{tree,foliage,scene}/ (no Math.random)
// and strict module isolation (tree, foliage, scene, ui never import directly from each other;
// cross-module contracts flow through src/contracts.ts and shared src/random.ts / src/shading/).
import { describe, expect, it } from 'vitest';

const SOURCES = import.meta.glob<string>('../src/**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const DETERMINISTIC_MODULES = new Set(['tree', 'foliage', 'scene']);
const ISOLATED_MODULES = new Set(['tree', 'foliage', 'scene', 'ui']);

function toSrcRelative(globKey: string): string {
  return globKey.replace(/^\.\.\/src\//, '');
}

function resolveRelative(fromSrcRel: string, specifier: string): string {
  const parts = fromSrcRel.split('/').slice(0, -1);
  for (const segment of specifier.split('/')) {
    if (segment === '.' || segment === '') continue;
    if (segment === '..') parts.pop();
    else parts.push(segment);
  }
  return parts.join('/');
}

function extractRelativeSpecifiers(source: string): string[] {
  const stripped = source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '');
  const specs: string[] = [];
  const staticRe = /\b(?:import|export)\s+(?:[^'"]*?\bfrom\s+)?['"](\.[^'"]+)['"]/g;
  const dynamicRe = /\bimport\s*\(\s*['"](\.[^'"]+)['"]\s*\)/g;
  for (const re of [staticRe, dynamicRe]) {
    for (const match of stripped.matchAll(re)) {
      specs.push(match[1]);
    }
  }
  return specs;
}

describe('architecture hygiene', () => {
  it('forbids Math.random in src/{tree,foliage,scene}/', () => {
    const entries = Object.entries(SOURCES)
      .map(([key, text]) => [toSrcRelative(key), text] as const)
      .filter(([rel]) => DETERMINISTIC_MODULES.has(rel.split('/')[0]));

    expect(entries.length).toBeGreaterThanOrEqual(14);

    const hits: string[] = [];
    for (const [rel, text] of entries) {
      const lines = text.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        if (/\bMath\.random\b/.test(lines[i])) {
          hits.push(`src/${rel}:${i + 1}: ${lines[i].trim()}`);
        }
      }
    }

    expect(hits, 'generation modules must use seeded src/random.ts, never Math.random').toEqual([]);
  });

  it('prevents cross-module imports between tree, foliage, scene, and ui (communicate via src/contracts.ts)', () => {
    const entries = Object.entries(SOURCES)
      .map(([key, text]) => [toSrcRelative(key), text] as const)
      .filter(([rel]) => ISOLATED_MODULES.has(rel.split('/')[0]));

    expect(entries.length).toBeGreaterThanOrEqual(18);

    let checkedImports = 0;
    const violations: string[] = [];

    for (const [rel, text] of entries) {
      const ownerModule = rel.split('/')[0];
      for (const spec of extractRelativeSpecifiers(text)) {
        checkedImports++;
        const resolved = resolveRelative(rel, spec);
        const targetModule = resolved.split('/')[0];
        if (ISOLATED_MODULES.has(targetModule) && targetModule !== ownerModule) {
          violations.push(`src/${rel} imports "${spec}" (-> src/${resolved}), crossing from ${ownerModule}/ into ${targetModule}/`);
        }
      }
    }

    expect(checkedImports).toBeGreaterThanOrEqual(20);
    expect(
      violations,
      'feature modules must not import each other directly; cross-communicate through src/contracts.ts',
    ).toEqual([]);
  });
});
