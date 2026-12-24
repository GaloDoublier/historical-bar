import test from "node:test";
import assert from "node:assert/strict";
import { spanishVoices } from "../src/features/chat/voices.ts";
import { centeredFace, moveFace, resizeFace } from "../src/features/puppet/crop.ts";

test("only Spanish voices, with Google Español es-ES preferred and a Spanish fallback",()=>{
  const voices=[
    {name:"English",lang:"en-US"},
    {name:"Google español de Estados Unidos",lang:"es-US"},
    {name:"Local",lang:"es-ES"},
    {name:"Google Español",lang:"es-ES"},
  ];
  assert.deepEqual(spanishVoices(voices),[voices[3],voices[2],voices[1]]);
  assert.equal(spanishVoices(voices.slice(0,3))[0],voices[2]);
  assert.deepEqual(spanishVoices(voices.slice(0,1)),[]);
});

test("face template moves and scales at all four corners without stretching",()=>{
  for(const photo of [{width:1280,height:720},{width:600,height:1200}]){
    const c=centeredFace(photo);
    for(const corner of ["nw","ne","sw","se"]){
      const resized=resizeFace(c,corner,corner.includes("w")?.1:-.1,0);
      assert.ok(resized.width<c.width);
      assert.ok(Math.abs(resized.width*photo.width/(resized.height*photo.height)-.75)<1e-8);
      const moved=moveFace(resized,-1,2);
      assert.equal(moved.x,0);
      assert.equal(moved.y+moved.height,1);
    }
  }
});
