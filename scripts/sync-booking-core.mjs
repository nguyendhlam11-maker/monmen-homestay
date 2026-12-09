import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const path = new URL('google-apps-script/MonMenCalendar.gs', root);
const source = readFileSync(path, 'utf8');
const core = ['pricing.js','availability.js'].map(file => readFileSync(new URL('website/'+file,root),'utf8')).join('\n');
const marker = '// END SHARED BOOKING CORE';
const original = source.includes(marker) ? source.slice(source.indexOf(marker)+marker.length).trimStart() : source;
writeFileSync(path, '// Tự đồng bộ bằng node scripts/sync-booking-core.mjs\n'+core+'\n'+marker+'\n'+original);
