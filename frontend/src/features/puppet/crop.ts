import type { Point, PortraitCrop, PuppetRigV1, RegionName } from "./rig";

export const fullPortrait: PortraitCrop = { x: 0, y: 0, width: 1, height: 1 };

export function cropBetween(a: Point, b: Point): PortraitCrop {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
}

export function validCrop(crop: PortraitCrop, portrait: { width: number; height: number }) {
  return [crop.angle??0,crop.x, crop.y, crop.width, crop.height].every(Number.isFinite)
    && crop.x >= 0 && crop.y >= 0 && crop.width > 0 && crop.height > 0
    && crop.x + crop.width <= 1.000001 && crop.y + crop.height <= 1.000001
    && crop.width * portrait.width >= 64 && crop.height * portrait.height >= 64;
}

type Photo = {width:number; height:number};

// Normalized coordinates have unequal units on a non-square photograph.
export function rotateOffset(p:Point, degrees:number, photo:Photo):Point {
  const radians=degrees*Math.PI/180;
  const cos=Math.cos(radians), sin=Math.sin(radians);
  return {
    x:p.x*cos-p.y*sin*photo.height/photo.width,
    y:p.y*cos+p.x*sin*photo.width/photo.height,
  };
}

export function photoPoint(c:PortraitCrop,p:Point,photo:Photo):Point {
  const delta=rotateOffset({x:(p.x-.5)*c.width,y:(p.y-.5)*c.height},c.angle??0,photo);
  return {x:c.x+c.width/2+delta.x,y:c.y+c.height/2+delta.y};
}

/** Keep guides on the same source pixels when the visible face rectangle changes. */
export function cropRig(rig: PuppetRigV1, crop: PortraitCrop): PuppetRigV1 {
  const previous = rig.crop ?? fullPortrait;
  const remap = (p:Point):Point=>{
    const source=photoPoint(previous,p,rig.portrait);
    const delta=rotateOffset({
      x:source.x-crop.x-crop.width/2,
      y:source.y-crop.y-crop.height/2,
    },-(crop.angle??0),rig.portrait);
    return {x:.5+delta.x/crop.width,y:.5+delta.y/crop.height};
  };
  const inside = (p: Point) => p.x >= -1e-10 && p.x <= 1+1e-10 && p.y >= -1e-10 && p.y <= 1+1e-10;
  const regions = { ...rig.regions };
  for (const key of Object.keys(regions) as RegionName[]) {
    const points = regions[key].map(remap);
    regions[key] = points.every(inside) ? points.map(p=>({x:Math.max(0,Math.min(1,p.x)),y:Math.max(0,Math.min(1,p.y))})) : [];
  }
  const pivot = remap(rig.pivot);
  return { ...rig, crop, regions, pivot: { x: Math.max(0, Math.min(1, pivot.x)), y: Math.max(0, Math.min(1, pivot.y)) } };
}

export function centeredFace(photo:{width:number;height:number}):PortraitCrop {
  const ratio=.75*photo.height/photo.width;
  const width=Math.min(1,ratio),height=Math.min(1,1/ratio);
  return {x:(1-width)/2,y:(1-height)/2,width,height};
}

export function moveFace(c:PortraitCrop,dx:number,dy:number):PortraitCrop {
  return {...c,x:Math.max(0,Math.min(1-c.width,c.x+dx)),y:Math.max(0,Math.min(1-c.height,c.y+dy))};
}

// Keep the opposite corner fixed while scaling the whole silhouette.
export function resizeFace(c:PortraitCrop,corner:string,dx:number,dy:number):PortraitCrop {
  const left=corner.includes("w"),top=corner.includes("n");
  const sx=(left?-dx:dx)/c.width,sy=(top?-dy:dy)/c.height;
  const scale=Math.min((left?c.x+c.width:1-c.x)/c.width,(top?c.y+c.height:1-c.y)/c.height,
    Math.max(.05,1+(Math.abs(sx)>Math.abs(sy)?sx:sy)));
  const width=c.width*scale,height=c.height*scale;
  return {...c,x:left?Math.max(0,c.x+c.width-width):c.x,y:top?Math.max(0,c.y+c.height-height):c.y,width,height};
}

// Project the drag onto the rotated diagonal and keep the opposite grip fixed.
export function resizeRotated(c:PortraitCrop,corner:string,dx:number,dy:number,photo:Photo):PortraitCrop {
  const grip={x:corner.includes("w") ? .08 : .92,y:corner.includes("n") ? .08 : .92};
  const anchor=photoPoint(c,{x:1-grip.x,y:1-grip.y},photo);
  const handle=photoPoint(c,grip,photo);
  const vx=(handle.x-anchor.x)*photo.width,vy=(handle.y-anchor.y)*photo.height;
  const factor=1+(dx*photo.width*vx+dy*photo.height*vy)/(vx*vx+vy*vy);
  const scale=Math.max(.05,Math.min(factor,1/c.width,1/c.height));
  const width=c.width*scale,height=c.height*scale;
  return moveFace({...c,width,height,
    x:anchor.x+(c.x-anchor.x)*scale,
    y:anchor.y+(c.y-anchor.y)*scale,
  },0,0);
}
