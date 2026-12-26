// The other places as the stage needs them: a picture at the back, what moves, and what stands in front of it.

import type { AwayId } from '../data/places';
import { Surf, drawHut, drawShore } from './beach';
import { Haunting, drawCastle, drawGate, drawHall } from './castle';

type Ctx = CanvasRenderingContext2D;
/** wall: from the top to the bottom of the room */
type Layer = (ctx: Ctx, w: number, h: number, wall: readonly string[], night: boolean) => void;

export interface Moving {
  update(dt: number): void;
  draw(ctx: Ctx): void;
}

interface Scene {
  back: Layer;
  moving: (w: number, h: number, night: boolean) => Moving;
  front: Layer;
  postcard: (ctx: Ctx, w: number, h: number) => void;
}

export const SCENES: Record<AwayId, Scene> = {
  strand: {
    back: (ctx, w, h, _wall, night) => drawShore(ctx, w, h, night),
    moving: (w, h, night) => new Surf(w, h, night),
    front: (ctx, w, h, wall, night) => drawHut(ctx, w, h, wall[0], night),
    postcard: (ctx, w, h) => {
      drawShore(ctx, w, h);
      new Surf(w, h, false).draw(ctx);
    },
  },
  schloss: {
    back: drawHall,
    moving: (w, h, night) => new Haunting(w, h, night),
    front: (ctx, w, h, wall, night) => drawGate(ctx, w, h, wall[0], night),
    postcard: drawCastle,
  },
};
