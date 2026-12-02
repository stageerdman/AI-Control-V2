/* Runs first: the recorded replay takes the place of the network and storage before the app's own
   modules load (main.ts imports this before src/main.tsx, and ES modules run in import order). */
import rec from './recording.json';
import type { Recording } from './recording';
import { install } from './replay';
import { keepHashInFrame } from './srcdoc';
import { startInOffice } from './start';

install(rec as unknown as Recording);
keepHashInFrame();
startInOffice();
