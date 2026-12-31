import { mkdir, copyFile, cp } from 'node:fs/promises';
const dir = new URL('../public/vendor/pdfjs/', import.meta.url);
await mkdir(dir, {recursive:true});
for (const name of ['pdf.min.mjs','pdf.worker.min.mjs']) {
 await copyFile(new URL('../node_modules/pdfjs-dist/build/'+name, import.meta.url), new URL(name,dir));
}
await copyFile(new URL('../node_modules/pdfjs-dist/LICENSE',import.meta.url),new URL('LICENSE',dir));

for (const name of ['cmaps','standard_fonts','wasm']) {
 await cp(new URL('../node_modules/pdfjs-dist/'+name+'/',import.meta.url), new URL(name+'/',dir),{recursive:true});
}
