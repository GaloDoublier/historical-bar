import test from "node:test";
import assert from "node:assert/strict";
import { framePortrait } from "../src/features/chat/framing.ts";
import { newRig } from "../src/features/puppet/rig.ts";

test("photo fills the mask at the limits of the framing controls",()=>{
  for(const ratio of [.5,1,2]){
    const rig=newRig(1000*ratio,1000);
    for(const x of [-15,15]){
      const frame=framePortrait(rig,{x,y:10,zoom:1});
      assert.ok(frame.left<=0 && frame.top<=0);
      assert.ok(frame.left+frame.width>=100 && frame.top+frame.height>=100);
      assert.ok(Math.abs(frame.width*.75/frame.height-ratio)<1e-8);
    }
  }
});

test("centers eye guides in a cropped portrait",()=>{
  const rig=newRig(1200,800);
  rig.crop={x:.2,y:0,width:.5,height:1};
  rig.regions.leftEye=[{x:.3,y:.4}];
  rig.regions.rightEye=[{x:.6,y:.4}];
  const frame=framePortrait(rig,{x:0,y:0,zoom:1});
  assert.ok(Math.abs(frame.left+.45*frame.width-50)<1e-8);
  assert.ok(Math.abs(frame.top+.4*frame.height-49)<1e-8);
});
