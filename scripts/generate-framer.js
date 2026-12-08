const fs = require('fs');
const path = require('path');
const { convertHtmlToFramerTsx, getTsxFilenameForHtml } = require('../backend/reactConverter');

const rootDir = path.resolve(__dirname, '..');
const designsDir = path.join(rootDir, 'designs');
const publicBaseUrl = String(process.env.PUBLIC_URL || 'https://framevault.cloud').replace(/\/+$/, '');

function walkHtmlFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'images') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtmlFiles(full, out);
    } else if (entry.name.toLowerCase().endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

const htmlFiles = walkHtmlFiles(designsDir);
const generated = [];

for (const htmlFile of htmlFiles) {
  const relFromDesigns = path.relative(designsDir, htmlFile).replace(/\\/g, '/');
  const parts = relFromDesigns.split('/');
  const section = parts[0] || 'general';
  const dirName = path.basename(path.dirname(htmlFile));
  const folderPath = `designs/${path.posix.dirname(relFromDesigns)}/`;
  const rawHtml = fs.readFileSync(htmlFile, 'utf8');

  const result = convertHtmlToFramerTsx(rawHtml, {
    section,
    name: dirName,
    id: `${section}-${dirName}`,
    folderPath,
    publicBaseUrl
  });

  const baseTsx = getTsxFilenameForHtml(htmlFile, dirName);
  const framerFilename = baseTsx.replace(/\.tsx$/i, '.framer.tsx');
  const framerPath = path.join(path.dirname(htmlFile), framerFilename);
  fs.writeFileSync(framerPath, result.tsx, 'utf8');
  generated.push({
    html: path.relative(rootDir, htmlFile).replace(/\\/g, '/'),
    framer: path.relative(rootDir, framerPath).replace(/\\/g, '/'),
    componentName: result.componentName
  });
}

console.log(`Generated ${generated.length} Framer Code Component (.framer.tsx) files alongside original .html files.`);
console.log('Sample:', generated.slice(0, 5));
