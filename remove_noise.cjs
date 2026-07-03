const fs = require('fs');
const path = require('path');

const pagesDir = path.join(__dirname, 'apps/web/src/pages');
const files = fs.readdirSync(pagesDir).filter(f => f.endsWith('.tsx'));

for (const file of files) {
  const filePath = path.join(pagesDir, file);
  const content = fs.readFileSync(filePath, 'utf8');
  if (content.includes('noise.svg')) {
    const newContent = content.split('\n').filter(line => !line.includes('noise.svg')).join('\n');
    fs.writeFileSync(filePath, newContent, 'utf8');
    console.log(`Cleaned ${file}`);
  }
}
