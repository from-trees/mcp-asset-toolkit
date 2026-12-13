import test from "node:test";
import assert from "node:assert/strict";
import {inflateSync} from "node:zlib";
import {pngRGBA} from "../packages/asset-generation/png.js";
test("PNG round trip across DEFLATE block boundary",()=>{const w=257,h=129,p=Uint8Array.from({length:w*h*4},(_,i)=>i%251),b=Buffer.from(pngRGBA(w,h,p));assert.equal(b.subarray(0,8).toString("hex"),"89504e470d0a1a0a");let chunks=[];for(let o=8;o<b.length;){const n=b.readUInt32BE(o),type=b.toString("ascii",o+4,o+8);if(type==="IHDR"){assert.equal(b.readUInt32BE(o+8),w);assert.equal(b.readUInt32BE(o+12),h);}if(type==="IDAT")chunks.push(b.subarray(o+8,o+8+n));o+=n+12;}const raw=inflateSync(Buffer.concat(chunks));assert.equal(raw.length,h*(w*4+1));for(let y=0;y<h;y++){assert.equal(raw[y*(w*4+1)],0);assert.deepEqual(raw.subarray(y*(w*4+1)+1,(y+1)*(w*4+1)),Buffer.from(p.subarray(y*w*4,(y+1)*w*4)));}});
test("reject invalid dimensions",()=>assert.throws(()=>pngRGBA(0,1,new Uint8Array())));
