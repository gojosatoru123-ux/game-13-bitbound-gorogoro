export default class Tileset {
  i: HTMLImageElement;
  tW: number;
  tH: number;
  tI: number;

  constructor(i: string, tW: number, tH: number, tI: number, ctx: CanvasRenderingContext2D) {
    this.i = new Image();
    this.i.src = i;
    this.tW = tW;
    this.tH = tH;
    this.tI = tI;

    this.i.onload = () => {
      ctx.imageSmoothingEnabled = false;
    };
  }
}
