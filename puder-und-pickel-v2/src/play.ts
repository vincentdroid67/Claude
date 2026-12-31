// Everything behind the title page: the game itself. It comes in a file of its own, so that nobody has to wait for it
// to see the title page.

import { setHairTest } from './game/spots';
import { hairHides } from './render/hairtest';

// pimples never sit under a fringe
setHairTest(hairHides);

export { Game } from './ui/game';
