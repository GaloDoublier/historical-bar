import test from "node:test";
import assert from "node:assert/strict";
import { cropBetween, cropRig, fullPortrait, validCrop } from "../src/features/puppet/crop.ts";
import { newRig, rigErrors } from "../src/features/puppet/rig.ts";
import { historyReducer } from "../src/features/puppet/editor-history.ts";
import { blinkAt } from "../src/features/puppet/expressions.ts";

test("face selection works in either drag direction and rejects tiny/outside rectangles", () => {
  const face = cropBetween({x:.8,y:.9},{x:.2,y:.1});
  assert.equal(face.x,.2);assert.equal(face.y,.1);
  assert.ok(Math.abs(face.width-.6)<1e-10);assert.ok(Math.abs(face.height-.8)<1e-10);
  assert.equal(validCrop(face,{width:1000,height:800}),true);
  assert.equal(validCrop({...face,width:.01},{width:1000,height:800}),false);
  assert.equal(validCrop({...face,x:.9},{width:1000,height:800}),false);
  assert.equal(validCrop({...face,height:NaN},{width:1000,height:800}),false);
});

test("recropping preserves guide source pixels, clears excluded regions and is undoable", () => {
  const original=newRig(1000,1000);
  original.regions.leftEye=[{x:.4,y:.4},{x:.5,y:.4},{x:.45,y:.5}];
  original.regions.rightEye=[{x:.8,y:.4},{x:.9,y:.4},{x:.85,y:.5}];
  original.blinkInterval=7;
  const cropped=cropRig(original,{x:.2,y:.2,width:.5,height:.6});
  assert.ok(Math.abs(cropped.regions.leftEye[0].x-.4)<1e-10);
  assert.deepEqual(cropped.regions.rightEye,[]);
  assert.equal(cropped.blinkInterval,7);
  const restored=cropRig(cropped,fullPortrait);
  original.regions.leftEye.forEach((p,i)=>{
    assert.ok(Math.abs(restored.regions.leftEye[i].x-p.x)<1e-10);
    assert.ok(Math.abs(restored.regions.leftEye[i].y-p.y)<1e-10);
  });
  let state=historyReducer({past:[],present:original,future:[]},{type:"edit",value:cropped});
  state=historyReducer(state,{type:"undo"});assert.deepEqual(state.present,original);
  state=historyReducer(state,{type:"redo"});assert.deepEqual(state.present,cropped);
  assert.ok(rigErrors({...cropped,crop:{x:0,y:0,width:0,height:1}}).some(e=>e.startsWith("Encuadre")));
});

test("blink cadence changes frequency while preserving duration and legacy defaults", () => {
  for(const interval of [1,2,4.6,8,12]) {
    assert.equal(blinkAt(0,interval),0);
    assert.equal(blinkAt(interval-.25,interval),1);
    for(let t=0;t<interval*2;t+=.017) {
      const value=blinkAt(t,interval);
      assert.ok(value>=0&&value<=1);
      assert.ok(Math.abs(value-blinkAt(t+interval,interval))<1e-10);
    }
  }
  assert.equal(blinkAt(4.35),blinkAt(4.35,4.6));
  assert.equal(blinkAt(4.35,NaN),blinkAt(4.35));
  assert.ok(rigErrors({...newRig(100,100),blinkInterval:0}).some(e=>e.startsWith("Parpadeo")));
});
