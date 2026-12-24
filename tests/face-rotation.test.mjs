import test from "node:test";
import assert from "node:assert/strict";
import { cropRig, fullPortrait, photoPoint, resizeRotated } from "../src/features/puppet/crop.ts";
import { newRig } from "../src/features/puppet/rig.ts";

const photo={width:1200,height:800};
const crop={x:.3,y:.1,width:.4,height:.8,angle:25.5};
function samePoint(a,b){
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-10);
}

test("rotation uses photo pixels and keeps the guide on its source feature",()=>{
  samePoint(photoPoint({...crop,angle:90},{x:1,y:.5},photo),{x:.5,y:.8});
  const rig=newRig(photo.width,photo.height);
  rig.regions.leftEye=[{x:.4,y:.45},{x:.45,y:.4},{x:.43,y:.48}];
  const fitted=cropRig(rig,crop);
  const restored=cropRig(fitted,fullPortrait);
  samePoint(restored.pivot,rig.pivot);
  rig.regions.leftEye.forEach((p,i)=>samePoint(restored.regions.leftEye[i],p));
});

test("resizing a rotated mask preserves its angle and opposite handle",()=>{
  const resized=resizeRotated(crop,"se",-.03,-.02,photo);
  const anchor={x:.08,y:.08};
  assert.equal(resized.angle,crop.angle);
  assert.ok(resized.width<crop.width);
  samePoint(photoPoint(crop,anchor,photo),photoPoint(resized,anchor,photo));
});
