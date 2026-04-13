import type Anim from './Anim';

export default class Player {
  sA: Record<string, Anim>;
  cS: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  ddx: number;
  ddy: number;
  mdx: number;
  mdy: number;
  l: boolean;
  r: boolean;
  j: boolean;
  st: boolean;
  jm: boolean;
  fal: boolean;
  cli: boolean;
  djd: boolean;
  f: number;
  a: number;
  i: number;
  c: {
    m: number;
    c: number;
    x: number;
    y: number;
    n: number;
  };
  k: number[];
  cs: number[];
  g: number[];
  win: boolean;
  s: number;
  d: number;

  constructor(sA: Record<string, Anim>, sS: string, x: number, y: number, lvl: number = 0) {
    this.sA = sA;
    this.cS = sS;
    this.x = x;
    this.y = y;
    this.dx = 0;
    this.dy = 0;
    this.ddx = 0;
    this.ddy = 0;
    this.mdx = 8 * 7;
    this.mdy = 8 * 20;
    this.l = false;
    this.r = false;
    this.j = false;
    this.st = false;
    this.jm = false;
    this.fal = false;
    this.cli = false;
    this.djd = false;
    this.f = this.mdx / (1 / 20);
    this.a = this.mdx / (1 / 10);
    this.i = 8 * 1700;
    this.c = {
      m: lvl,
      c: 0,
      x: x,
      y: y,
      n: 0
    };
    this.k = [];
    this.cs = [];
    this.g = [];
    this.win = false;
    this.s = 120;
    this.d = 0;
  }
}
