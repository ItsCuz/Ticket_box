const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach((file) => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else {
      if (file.endsWith('.ts')) results.push(file);
    }
  });
  return results;
}

const allFiles = walk(srcDir);

const fileMap = {};
for (const file of allFiles) {
  const base = path.basename(file, '.ts');
  fileMap[base] = file.slice(0, -3).replace(/\\/g, '/');
}

for (const file of allFiles) {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;
  
  const importRegex = /(from\s+['"])([^'"]+)(['"])/g;
  
  content = content.replace(importRegex, (match, p1, p2, p3) => {
    if (!p2.startsWith('.')) return match;
    
    if (p2.includes(':/')) {
      const targetBase = path.basename(p2);
      const targetFullPath = fileMap[targetBase];
      if (targetFullPath) {
        let newP2 = path.relative(path.dirname(file), targetFullPath).replace(/\\/g, '/');
        if (!newP2.startsWith('.')) {
          newP2 = './' + newP2;
        }
        changed = true;
        return `${p1}${newP2}${p3}`;
      }
    }
    return match;
  });
  
  if (changed) {
    fs.writeFileSync(file, content);
    console.log(`Fixed imports in ${path.relative(srcDir, file)}`);
  }
}
