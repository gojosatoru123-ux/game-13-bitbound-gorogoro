import type Tileset from './engine/Tileset';
import type MapClass from './engine/Map';

export interface Particle {
  x: number;
  y: number;
  dx: number;
  dy: number;
  life: number;
  color: string;
  size: number;
}

export interface GameState {
  lvl: number;
  currentMap: MapClass | null;
  backgroundColor: string;
  fps: number;
  lastfps: number;
  fpsTimer: number;
  state: 'menu' | 'play' | 'dead' | 'win';
  shake: number;
  respawnTimer?: number;
  particles: Particle[];
  message: string | null;
}

export interface Entity {
  x: number;
  y: number;
  w: number;
  h: number;
  g?: number;
  pX?: number;
  pY?: number;
  no?: string;
  m?: number;
  active?: boolean;
  dx?: number;
  dy?: number;
  ddx?: number;
  ddy?: number;
  mdx?: number;
  mdy?: number;
  l?: boolean;
  r?: boolean;
  j?: boolean;
  jm?: boolean;
  fal?: boolean;
  cli?: boolean;
  djd?: boolean;
  f?: number;
  a?: number;
  enemy?: boolean;
  k?: number;
  cX?: number;
  cY?: number;
  c?: number;
  sX?: number;
  sY?: number;
}

export interface LevelData {
  layers: Array<{
    data?: number[];
    objects?: any[];
  }>;
}
