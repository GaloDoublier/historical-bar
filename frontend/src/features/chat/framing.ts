import type { PuppetRigV1 } from "../puppet/rig";

export type Fit = { x:number; y:number; zoom:number };

/** Percentages relative to the fixed head mask, whose aspect ratio is 3:4. */
export function framePortrait(rig:PuppetRigV1, fit:Fit) {
  const {leftEye,rightEye} = rig.regions;
  const eyes = [...leftEye,...rightEye];
  const cx = eyes.length ? eyes.reduce((sum,p)=>sum+p.x,0)/eyes.length : .5;
  const cy = eyes.length ? eyes.reduce((sum,p)=>sum+p.y,0)/eyes.length : .48;
  const crop = rig.crop;
  const {width,height} = rig.portrait;
  const ratio = width*(crop?.width??1)/(height*(crop?.height??1));
  const span = Math.max(...eyes.map(p=>p.x))-Math.min(...eyes.map(p=>p.x));
  // The eye line sits halfway down the reference head, with both eyes spanning ~60%.
  const scale = Math.max(1, .61/(span || 1), ratio/.75)*fit.zoom;
  // Clamp the photo inside the mask when the original lacks forehead or side margins.
  const verticalScale=scale*.75/ratio;
  const offset=(target:number,center:number,size:number)=>
    Math.min(0,Math.max(100*(1-size),target-center*size*100));
  return {
    width: scale*100, height: verticalScale*100,
    left: offset(50+fit.x,cx,scale), top: offset(49+fit.y,cy,verticalScale),
  };
}
