const fs = require('fs');
const path = require('path');

const projectRoot = path.join(__dirname, 'src');

const moves = [
  { old: 'database', new: 'core/database' },
  { old: 'redis', new: 'core/redis' },
  { old: 'audit', new: 'core/audit' },
  { old: 'common', new: 'core/common' },
  { old: 'gateway', new: 'core/gateway' },
  { old: 'auth', new: 'modules/auth' },
  { old: 'order', new: 'modules/customer/order' },
  { old: 'payment', new: 'modules/customer/payment' },
  { old: 'checkin', new: 'modules/staff/checkin' }
];

// 1. Move directories
for (const m of moves) {
  const oldPath = path.join(projectRoot, m.old);
  const newPath = path.join(projectRoot, m.new);
  
  if (fs.existsSync(oldPath)) {
    fs.mkdirSync(path.dirname(newPath), { recursive: true });
    fs.renameSync(oldPath, newPath);
    console.log(`Moved ${m.old} to ${m.new}`);
  }
}

// 2. Create parent modules
const customerModulePath = path.join(projectRoot, 'modules/customer/customer.module.ts');
fs.writeFileSync(customerModulePath, `import { Module } from '@nestjs/common';\nimport { OrderModule } from './order/order.module';\nimport { PaymentModule } from './payment/payment.module';\n\n@Module({\n  imports: [OrderModule, PaymentModule],\n})\nexport class CustomerModule {}\n`);

const staffModulePath = path.join(projectRoot, 'modules/staff/staff.module.ts');
fs.writeFileSync(staffModulePath, `import { Module } from '@nestjs/common';\nimport { CheckinModule } from './checkin/checkin.module';\n\n@Module({\n  imports: [CheckinModule],\n})\nexport class StaffModule {}\n`);

const adminModulePath = path.join(projectRoot, 'modules/admin/admin.module.ts');
fs.mkdirSync(path.dirname(adminModulePath), { recursive: true });
fs.writeFileSync(adminModulePath, `import { Module } from '@nestjs/common';\n\n@Module({})\nexport class AdminModule {}\n`);

const organizerModulePath = path.join(projectRoot, 'modules/organizer/organizer.module.ts');
fs.mkdirSync(path.dirname(organizerModulePath), { recursive: true });
fs.writeFileSync(organizerModulePath, `import { Module } from '@nestjs/common';\n\n@Module({})\nexport class OrganizerModule {}\n`);

// 3. Update imports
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

const allFiles = walk(projectRoot);

// We need to determine the mapping BEFORE the move, so we can map old paths to new paths.
// Since the files are already moved, the "absolute" path computed from current file location 
// might be tricky if we use the old relative path.
// Wait! If the file was moved, its location relative to src has changed!
// The import p2 in the file is RELATIVE TO THE OLD LOCATION of the file!
// So:
// fileOldRelativePath = find where the file WAS.
// absoluteImportPath = path.resolve(fileOldDir, p2)
// relativeImportedToSrc = absoluteImportPath relative to src.
// Check if relativeImportedToSrc was moved -> newImportedToSrc
// fileNewRelativePath = where the file is NOW.
// newP2 = path.relative(fileNewDir, newImportedToSrc)

for (const file of allFiles) {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;
  
  // Find where this file WAS before the move
  const currentRelative = path.relative(projectRoot, file).replace(/\\/g, '/');
  let oldRelative = currentRelative;
  
  // Reverse the move to find old location
  for (const m of moves) {
    if (currentRelative === m.new || currentRelative.startsWith(m.new + '/')) {
      oldRelative = m.old + currentRelative.substring(m.new.length);
      break;
    }
  }
  
  const oldDir = path.dirname('/' + oldRelative); // pretend src is root /
  const newDir = path.dirname('/' + currentRelative);
  
  const importRegex = /(from\s+['"])([^'"]+)(['"])/g;
  
  content = content.replace(importRegex, (match, p1, p2, p3) => {
    if (!p2.startsWith('.')) return match; // ignore external
    
    // Determine the absolute path of the import from the OLD location
    const importedOldAbs = path.resolve(oldDir, p2).replace(/\\/g, '/');
    const importedOldRelative = importedOldAbs.substring(1); // remove leading /
    
    // Find where the imported thing IS NOW
    let importedNewRelative = importedOldRelative;
    for (const m of moves) {
      if (importedOldRelative === m.old || importedOldRelative.startsWith(m.old + '/')) {
        importedNewRelative = m.new + importedOldRelative.substring(m.old.length);
        break;
      }
    }
    
    // Compute the new relative path from the NEW location to the NEW imported location
    let newP2 = path.relative(newDir, '/' + importedNewRelative).replace(/\\/g, '/');
    if (!newP2.startsWith('.')) {
      newP2 = './' + newP2;
    }
    
    if (p2 !== newP2) {
      changed = true;
      return `${p1}${newP2}${p3}`;
    }
    return match;
  });
  
  if (changed) {
    fs.writeFileSync(file, content);
    console.log(`Updated imports in ${currentRelative}`);
  }
}

// 4. Update app.module.ts imports explicitly to use new parent modules instead of child modules
let appModuleContent = fs.readFileSync(path.join(projectRoot, 'app.module.ts'), 'utf8');
appModuleContent = appModuleContent.replace(/import \{ OrderModule \} from '.*?';\n/, '');
appModuleContent = appModuleContent.replace(/import \{ PaymentModule \} from '.*?';\n/, '');
appModuleContent = appModuleContent.replace(/import \{ CheckinModule \} from '.*?';\n/, '');

// Add new imports
const newImports = `import { CustomerModule } from './modules/customer/customer.module';\nimport { StaffModule } from './modules/staff/staff.module';\nimport { AdminModule } from './modules/admin/admin.module';\nimport { OrganizerModule } from './modules/organizer/organizer.module';\n`;
appModuleContent = newImports + appModuleContent;

// Replace in imports array
appModuleContent = appModuleContent.replace('OrderModule,', 'CustomerModule,');
appModuleContent = appModuleContent.replace('CheckinModule,', 'StaffModule,');
appModuleContent = appModuleContent.replace('PaymentModule,', 'AdminModule,\n    OrganizerModule,');

fs.writeFileSync(path.join(projectRoot, 'app.module.ts'), appModuleContent);
console.log('Updated app.module.ts');
