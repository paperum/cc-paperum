// The memes gallery (/motion memes): the example pictures of meme_pics.js.
import { MEME_PICS } from './meme_pics.js';

export const MEME_W = 88, MEME_H = 28;
const NAMES = { choice: 'Choice (example)' };
export const MEMES = Object.entries(MEME_PICS).map(([k, p]) => ({ name: NAMES[k] ?? k, ...p }));
