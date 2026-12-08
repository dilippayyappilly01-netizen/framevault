const crypto = require('crypto');
const { slugify } = require('./reactConverter');

function getComponentCliSlug(comp) {
  if (!comp) return 'component';
  const raw = comp.id ? String(comp.id).replace(/__/g, '-') : `${comp.section || 'ui'}-${comp.name || 'component'}`;
  return slugify(raw);
}

function buildCliCommands(registryUrl) {
  const url = String(registryUrl || '').trim();
  return {
    pnpm: `pnpm dlx shadcn@latest add ${url}`,
    npm: `npx shadcn@latest add ${url}`,
    yarn: `yarn dlx shadcn@latest add ${url}`,
    bun: `bunx --bun shadcn@latest add ${url}`
  };
}

function buildUsageSnippet(componentName, targetPath) {
  const importPath = `@/${String(targetPath || `components/framevault/${componentName}.tsx`).replace(/\.tsx$/i, '')}`;
  return [
    `import ${componentName} from '${importPath}';`,
    '',
    'export default function Example() {',
    '  return (',
    '    <div className="relative h-[480px] w-full overflow-hidden rounded-2xl">',
    `      <${componentName} width="100%" height="100%" />`,
    '    </div>',
    '  );',
    '}'
  ].join('\n');
}

function buildShadcnRegistryItem(comp, reactOut) {
  const slug = getComponentCliSlug(comp);
  const componentName = reactOut.componentName;
  const filename = reactOut.filename || `${componentName}.tsx`;
  const targetPath = `components/framevault/${filename}`;
  const title = comp.displayTitle || comp.rawTitle || comp.name || componentName;
  const engine = comp.engine || 'WEBGL 3D';
  const section = comp.section || 'components';

  return {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: slug,
    type: 'registry:component',
    title,
    description: `FrameVault ${engine} component from the ${section} collection.`,
    author: 'FrameVault',
    dependencies: [],
    registryDependencies: [],
    files: [
      {
        path: targetPath,
        type: 'registry:component',
        target: targetPath,
        content: reactOut.tsx
      }
    ],
    meta: {
      id: comp.id,
      section,
      engine,
      componentName
    }
  };
}

function createCliTokenStore(maxEntries = 1000, ttlMs = 24 * 60 * 60_000) {
  const map = new Map();

  function prune(now) {
    for (const [key, entry] of map.entries()) {
      if (now - entry.createdAt > ttlMs) {
        map.delete(key);
      }
    }
    while (map.size >= maxEntries) {
      const oldestKey = map.keys().next().value;
      map.delete(oldestKey);
    }
  }

  function create({ compId, slug, controlParameterSet = null, ownerTag = '' }) {
    const now = Date.now();
    prune(now);
    const token = `fv_${crypto.randomBytes(12).toString('hex')}`;
    map.set(token, {
      compId,
      slug,
      controlParameterSet: controlParameterSet ? JSON.parse(JSON.stringify(controlParameterSet)) : null,
      ownerTag,
      createdAt: now
    });
    return token;
  }

  function get(token) {
    if (!token || typeof token !== 'string') return null;
    const entry = map.get(token);
    if (!entry) return null;
    if (Date.now() - entry.createdAt > ttlMs) {
      map.delete(token);
      return null;
    }
    return entry;
  }

  return { create, get, clear: () => map.clear() };
}

function buildSlugIndex(catalog) {
  const bySlug = new Map();
  const list = Array.isArray(catalog?.components) ? catalog.components : [];
  // First pass: register canonical slugs and exact component IDs
  for (const comp of list) {
    const slug = getComponentCliSlug(comp);
    if (!bySlug.has(slug)) {
      bySlug.set(slug, comp);
    }
    if (comp.id && !bySlug.has(comp.id)) {
      bySlug.set(comp.id, comp);
    }
    if (comp.id) {
      const lowerId = String(comp.id).toLowerCase();
      if (!bySlug.has(lowerId)) bySlug.set(lowerId, comp);
    }
  }
  // Second pass: register short name slugs (e.g. "orb-1") as non-colliding aliases
  for (const comp of list) {
    if (comp.name) {
      const shortSlug = slugify(String(comp.name));
      if (shortSlug && !bySlug.has(shortSlug)) {
        bySlug.set(shortSlug, comp);
      }
    }
  }
  return bySlug;
}

module.exports = {
  getComponentCliSlug,
  buildCliCommands,
  buildUsageSnippet,
  buildShadcnRegistryItem,
  createCliTokenStore,
  buildSlugIndex
};
