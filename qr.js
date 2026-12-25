// A small QR code maker for short web addresses (byte mode, level L, versions 1 to 5).
const DATA=[0,19,34,55,80,108],ECC=[0,7,10,15,20,26];
const EXP=[],LOG=[];for(let i=0,x=1;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=0x11d;}
const mul=(a,b)=>a&&b?EXP[(LOG[a]+LOG[b])%255]:0;
function ecc(data,n){
  let g=[1];
  for(let i=0;i<n;i++){const h=Array(g.length+1).fill(0);g.forEach((c,j)=>{h[j]^=c;h[j+1]^=mul(c,EXP[i]);});g=h;}
  const r=[...data,...Array(n).fill(0)];
  for(let i=0;i<data.length;i++){const f=r[i];if(f)g.forEach((c,j)=>{r[i+j]^=mul(c,f);});}
  return r.slice(data.length);
}
function qr(text){
  const bytes=[...Buffer.from(text)],v=[1,2,3,4,5].find(k=>bytes.length<=DATA[k]-2);
  if(!v)throw new Error("Address too long for the QR code");
  let bits="0100"+bytes.length.toString(2).padStart(8,"0")+bytes.map(b=>b.toString(2).padStart(8,"0")).join("");
  bits+="0".repeat(Math.min(4,DATA[v]*8-bits.length));bits+="0".repeat((8-bits.length%8)%8);
  const d=bits.match(/.{8}/g).map(b=>parseInt(b,2));for(let k=0;d.length<DATA[v];k++)d.push(k%2?17:236);
  const stream=[...d,...ecc(d,ECC[v])].map(b=>b.toString(2).padStart(8,"0")).join("");
  const n=17+4*v,m=Array.from({length:n},()=>Array(n).fill(null));
  const put=(r,c,on)=>{if(r>=0&&c>=0&&r<n&&c<n)m[r][c]=on?1:0;};
  for(const[r0,c0]of[[0,0],[0,n-7],[n-7,0]])for(let r=-1;r<8;r++)for(let c=-1;c<8;c++){
    const ring=Math.max(Math.abs(r-3),Math.abs(c-3));put(r0+r,c0+c,ring!==2&&ring<4);}
  if(v>1){const p=n-7;for(let r=-2;r<3;r++)for(let c=-2;c<3;c++)put(p+r,p+c,Math.max(Math.abs(r),Math.abs(c))!==1);}
  for(let i=8;i<n-8;i++){put(6,i,i%2===0);put(i,6,i%2===0);}
  // format: level L (01), mask 0
  let f=0b01000,rem=f<<10;for(let i=14;i>=10;i--)if(rem>>i&1)rem^=0x537<<(i-10);
  f=((f<<10)|rem)^0x5412;const bit=i=>f>>i&1;
  for(let i=0;i<6;i++)put(i,8,bit(i));put(7,8,bit(6));put(8,8,bit(7));put(8,7,bit(8));for(let i=9;i<15;i++)put(8,14-i,bit(i));
  for(let i=0;i<8;i++)put(8,n-1-i,bit(i));for(let i=8;i<15;i++)put(n-15+i,8,bit(i));put(n-8,8,1);
  let k=0,up=true;
  for(let c=n-1;c>0;c-=2){if(c===6)c--;
    for(let i=0;i<n;i++){const r=up?n-1-i:i;for(const cc of[c,c-1])if(m[r][cc]===null){let b=k<stream.length?+stream[k]:0;k++;if((r+cc)%2===0)b^=1;m[r][cc]=b;}}
    up=!up;}
  return m;
}
module.exports={qr};
