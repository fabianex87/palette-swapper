import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(currentDir, '..');
const sourceCss = resolve(rootDir, 'src', 'paletteSwapper.css');
const targetDir = resolve(rootDir, 'dist');
const targetCss = resolve(targetDir, 'style.css');

mkdirSync(targetDir, { recursive: true });
copyFileSync(sourceCss, targetCss);
