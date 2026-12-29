import { copyFileSync } from 'node:fs';

// tsc는 직접 쓴 .d.ts를 dist로 옮기지 않으므로 따로 복사한다.
copyFileSync('src/prisma/contract.d.ts', 'dist/prisma/contract.d.ts');
