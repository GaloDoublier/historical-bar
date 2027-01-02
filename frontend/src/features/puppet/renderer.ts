import { faceOutline, clamp, upperLip, validPolygon, type PuppetRigV1 } from "./rig";
import { prepareFace, neutralFace, type FaceFrame } from "./face-renderer";

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  return canvas;
}

export type PhotoFrame = { width:number; height:number; left:number; top:number };

/** Prepared once per image/rig. All reconstruction samples the original photograph. */
export function preparePuppet(image: HTMLImageElement, rig: PuppetRigV1, cutout=false, frame?:PhotoFrame) {
  const crop = rig.crop ?? { x: 0, y: 0, width: 1, height: 1 };
  const sourceWidth = image.naturalWidth * crop.width, sourceHeight = image.naturalHeight * crop.height;
  const scale = Math.min(1, 1400 / Math.max(sourceWidth, sourceHeight));
  const w = Math.max(1, Math.round(sourceWidth * scale)), h = Math.max(1, Math.round(sourceHeight * scale));
  const original = surface(w,h), base = surface(w,h), jaw = surface(w,h);
  const originalCtx = original.getContext("2d")!;
  // Undo the angle of the fitted template so the selected face sits upright.
  originalCtx.save();
  originalCtx.translate(w/2,h/2);
  originalCtx.scale(w/sourceWidth,h/sourceHeight);
  originalCtx.rotate(-(crop.angle??0)*Math.PI/180);
  originalCtx.drawImage(image,-(crop.x+crop.width/2)*image.naturalWidth,-(crop.y+crop.height/2)*image.naturalHeight);
  originalCtx.restore();
  const drawFace=prepareFace(original,rig);
  const ctx = base.getContext("2d")!, jctx = jaw.getContext("2d")!;
  ctx.drawImage(original,0,0);
  const polygon = rig.regions.jaw;
  const outline=new Path2D();
  if(cutout) outline.addPath(new Path2D(faceOutline),new DOMMatrix().scale(w/1000,h/1000));
  const framing=frame && new DOMMatrix([frame.width/100,0,0,frame.height/100,w*frame.left/100,h*frame.top/100]);
  const path = new Path2D();
  polygon.forEach((p,i) => i ? path.lineTo(p.x*w,p.y*h) : path.moveTo(p.x*w,p.y*h)); path.closePath();
  if (validPolygon(polygon)) {
    // Intersect the jaw with the fitted silhouette at rest, in photo coordinates.
    // Only these pixels may travel outside the stationary outline.
    jctx.save();
    if(cutout) {
      const mask=new Path2D();
      mask.addPath(outline,framing?.inverse());
      jctx.clip(mask);
    }
    jctx.clip(path); jctx.drawImage(original,0,0); jctx.restore();
    const pixels = originalCtx.getImageData(0,0,w,h), repaired = ctx.getImageData(0,0,w,h);
    // Scanline interpolation from skin/background immediately OUTSIDE the cutout.
    // The original chin is completely removed from the stationary base.
    for (let y=0;y<h;y++) {
      const intersections: number[] = [];
      polygon.forEach((a,i) => {
        const b=polygon[(i+1)%polygon.length], row=(y+.5)/h;
        if ((a.y<=row && b.y>row)||(b.y<=row && a.y>row)) intersections.push((a.x+(row-a.y)*(b.x-a.x)/(b.y-a.y))*w);
      });
      intersections.sort((a,b)=>a-b);
      for (let k=0;k+1<intersections.length;k+=2) {
        const left=Math.max(0,Math.floor(intersections[k])), right=Math.min(w-1,Math.ceil(intersections[k+1]));
        const l=Math.max(0,left-3), r=Math.min(w-1,right+3);
        for(let x=left;x<=right;x++) for(let c=0;c<3;c++) {
          const t=(x-left)/Math.max(1,right-left);
          repaired.data[(y*w+x)*4+c]=pixels.data[(y*w+l)*4+c]*(1-t)+pixels.data[(y*w+r)*4+c]*t;
        }
      }
    }
    // Clip the repair so antialiased boundary pixels remain consistent.
    const repair=surface(w,h); repair.getContext("2d")!.putImageData(repaired,0,0);
    ctx.save(); ctx.clip(path); ctx.drawImage(repair,0,0); ctx.restore();
  }
  const lip=upperLip(polygon,w,h);
  // Reserve space for jaw travel and rotation below the fitted head.
  const outputHeight=cutout?Math.ceil(h*1.25):h;
  return { width:w, height:outputHeight, draw(target: HTMLCanvasElement, amount:number, face:FaceFrame=neutralFace) {
    if(target.width!==w || target.height!==outputHeight) { target.width=w; target.height=outputHeight; }
    const out=target.getContext("2d")!;
    out.clearRect(0,0,w,outputHeight);
    out.save();
    if(cutout) out.clip(outline);
    if(framing) out.setTransform(framing);
    const open=clamp(amount);
    if(open<=.001 || !validPolygon(polygon)) { out.drawImage(original,0,0); drawFace(out,face); out.restore(); return; }
    out.drawImage(base,0,0);
    const dy=open*rig.travel*h;
    const angle=open*rig.rotation*Math.PI/180;
    // Trace the full gap between the fixed and transformed lip. Use the
    // same transform for the lower edge and photo, including legacy framing.
    out.save();
    out.clip(path);
    out.fillStyle="#190e0d";
    out.beginPath();
    for (const p of lip) out.lineTo(p.x*w,p.y*h);
    out.translate(rig.pivot.x*w,rig.pivot.y*h+dy);
    out.rotate(angle); out.translate(-rig.pivot.x*w,-rig.pivot.y*h);
    const jawTransform=out.getTransform();
    for (let i=lip.length-1;i>=0;i--) out.lineTo(lip[i].x*w,lip[i].y*h);
    out.closePath();
    out.fill();
    out.restore();
    drawFace(out,face);
    out.restore();
    out.save();
    out.setTransform(jawTransform);
    out.drawImage(jaw,0,0); out.restore();
  }};
}
