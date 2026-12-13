// Portable RGBA PNG encoder using uncompressed DEFLATE blocks.
export function pngRGBA(w,h,rgba){
if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>16777216||rgba.length!==w*h*4)throw Error("Invalid image");
const u32=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];
const raw=new Uint8Array(h*(w*4+1));for(let y=0;y<h;y++)raw.set(rgba.subarray(y*w*4,(y+1)*w*4),y*(w*4+1)+1);
let a=1,b=0;for(const x of raw){a=(a+x)%65521;b=(b+a)%65521;}
const z=new Uint8Array(2+raw.length+5*Math.ceil(raw.length/65535)+4);z.set([120,1]);let p=2;for(let i=0;i<raw.length;i+=65535){const n=Math.min(65535,raw.length-i);z.set([i+n===raw.length?1:0,n&255,n>>>8,(~n)&255,((~n)>>>8)&255],p);p+=5;z.set(raw.subarray(i,i+n),p);p+=n;}z.set(u32((b<<16)|a),p);
function chunk(type,data){const c=new Uint8Array(data.length+12);c.set(u32(data.length));c.set([...type].map(x=>x.charCodeAt(0)),4);c.set(data,8);let crc=-1;for(let i=4;i<c.length-4;i++){crc^=c[i];for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}c.set(u32(~crc),c.length-4);return c;}
const parts=[Uint8Array.of(137,80,78,71,13,10,26,10),chunk("IHDR",Uint8Array.of(...u32(w),...u32(h),8,6,0,0,0)),chunk("IDAT",z),chunk("IEND",new Uint8Array())];const out=new Uint8Array(parts.reduce((n,x)=>n+x.length,0));p=0;for(const x of parts){out.set(x,p);p+=x.length;}return out;
}
