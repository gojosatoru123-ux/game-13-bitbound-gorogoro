import type Tileset from './Tileset';

export default class MapClass {
  d: number[];
  t: Tileset;
  w: number;
  h: number;

  constructor(d: number[], t: Tileset) {
    this.d = d;
    this.t = t;
    this.w = 16;
    this.h = 16;
  }
}
