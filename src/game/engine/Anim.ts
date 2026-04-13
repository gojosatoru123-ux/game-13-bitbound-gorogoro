import { timestamp } from '../helpers';
import type Tileset from './Tileset';

export default class Anim {
  t: Tileset;
  f: string[];
  cF: number;
  fT: number;
  fD: number;

  constructor(t: Tileset, f: string[], fD: number) {
    this.t = t;
    this.f = f;
    this.cF = 0;
    this.fT = timestamp();
    this.fD = fD;
  }
}
