import { rmSync } from 'node:fs';
import { URL } from 'node:url';

rmSync(new URL('../backend/.data/e2e', import.meta.url), { recursive: true, force: true });
