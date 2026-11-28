/* © 2026 Professor Esmael (@esmaelssz). Todos os direitos reservados. */
/* Leitor OMR em JavaScript puro (sem OpenCV). Entrada: {data:RGBA,width,height}.
   Usa a mesma geometria (mm) do cartão gerado em cardSVG. */
const OMR=(()=>{
 const MARC=[[12,12],[198,12],[12,285],[198,285]];            // TL,TR,BL,BR (centros, mm)
 const MARCADA=0.5,DUVIDA=0.2,RAIO=1.7;                       // limiares calibrados
 const bolha=(q,k)=>{const c=Math.floor(q%45/15),r=q%15;return[18+c*62+12+k*8,98+r*11]};
 function gray(im){const{data:d,width:w,height:h}=im,g=new Float32Array(w*h);for(let i=0;i<w*h;i++)g[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];return g}
 function binarizar(g,w,h){const win=Math.max(15,w>>3)|1,s=win>>1,I=new Float64Array((w+1)*(h+1));
  for(let y=0;y<h;y++){let r=0;for(let x=0;x<w;x++){r+=g[y*w+x];I[(y+1)*(w+1)+x+1]=I[y*(w+1)+x+1]+r}}
  const b=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const x0=Math.max(0,x-s),x1=Math.min(w,x+s+1),y0=Math.max(0,y-s),y1=Math.min(h,y+s+1);
   const m=(I[y1*(w+1)+x1]-I[y0*(w+1)+x1]-I[y1*(w+1)+x0]+I[y0*(w+1)+x0])/((x1-x0)*(y1-y0));
   b[y*w+x]=g[y*w+x]<m*0.78?1:0}
  return b}
 function componentes(b,w,h){const vis=new Uint8Array(w*h),out=[],st=[];
  for(let i=0;i<w*h;i++){if(!b[i]||vis[i])continue;let x0=w,y0=h,x1=0,y1=0,n=0,sx=0,sy=0;st.push(i);vis[i]=1;
   while(st.length){const p=st.pop(),x=p%w,y=(p/w)|0;n++;sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
    for(const q of[p-1,p+1,p-w,p+w]){if(q<0||q>=w*h||vis[q]||!b[q])continue;if((q===p-1&&x===0)||(q===p+1&&x===w-1))continue;vis[q]=1;st.push(q)}}
   out.push({w:x1-x0+1,h:y1-y0+1,n,cx:sx/n,cy:sy/n})}
  return out}
 function marcadores(b,w,h){let c=componentes(b,w,h).filter(k=>k.w>w*.012&&k.w<w*.14&&k.h>w*.012&&k.h<w*.14&&k.w/k.h>.7&&k.w/k.h<1.43&&k.n/(k.w*k.h)>.8);
  if(c.length<4)return null;const med=c.map(k=>k.w).sort((a,b)=>a-b)[c.length>>1];c=c.filter(k=>k.w>med*.6&&k.w<med*1.6);
  const by=f=>c.reduce((a,k)=>f(k)<f(a)?k:a);
  const m=[by(k=>k.cx+k.cy),by(k=>-(k.cx-k.cy)),by(k=>k.cx-k.cy),by(k=>-(k.cx+k.cy))];
  return new Set(m).size===4?m.map(k=>[k.cx,k.cy]):null}
 function homografia(S,D){const A=[];for(let i=0;i<4;i++){const[x,y]=S[i],[u,v]=D[i];A.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])}
  for(let i=0;i<8;i++){let p=i;for(let r=i+1;r<8;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];
   for(let r=0;r<8;r++){if(r===i)continue;const f=A[r][i]/A[i][i];for(let c=i;c<9;c++)A[r][c]-=f*A[i][c]}}
  const h=A.map((r,i)=>r[8]/r[i]);return(x,y)=>{const d=h[6]*x+h[7]*y+1;return[(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d]}}
 function reduzir(g,w,h,f){const W=Math.max(1,Math.floor(w*f)),H=Math.max(1,Math.floor(h*f)),o=new Float32Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const x0=Math.floor(x/f),x1=Math.max(x0+1,Math.min(w,Math.floor((x+1)/f))),y0=Math.floor(y/f),y1=Math.max(y0+1,Math.min(h,Math.floor((y+1)/f)));let s=0,n=0;
   for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){s+=g[j*w+i];n++}o[y*W+x]=s/n}
  return{g:o,w:W,h:H}}
 const rgba=(g,n)=>{const d=new Uint8ClampedArray(n*4);for(let i=0;i<n;i++){d[i*4]=d[i*4+1]=d[i*4+2]=g[i];d[i*4+3]=255}return d};
 // tenta várias escalas e versões (cinza e binarizada), pois fotos de celular variam em nitidez e ruído
 function lerQR(g,w,h){for(const f of[1,.6,.4,.25]){const r=f===1?{g,w,h}:reduzir(g,w,h,f);
   const b=binarizar(r.g,r.w,r.h),bg=b.map(v=>v?0:255);
   for(const x of[r.g,bg]){try{const q=jsQR(rgba(x,r.w*r.h),r.w,r.h,{inversionAttempts:'attemptBoth'});if(q){const o=JSON.parse(q.data);if(o&&o.prova)return o}}catch{}}}
  return null}
 function ler(im0){
  let g=gray(im0),w=im0.width,h=im0.height;const f=Math.min(1,1600/Math.max(w,h));if(f<1){const r=reduzir(g,w,h,f);g=r.g;w=r.w;h=r.h}
  const qr=lerQR(g,w,h);
  if(!qr)return{erro:'QR Code não encontrado ou ilegível'};
  const b=binarizar(g,w,h),mk=marcadores(b,w,h);
  if(!mk)return{erro:'Os 4 marcadores dos cantos não foram encontrados (enquadre a folha inteira)',qr};
  const T=homografia(MARC,mk),N=qr.questoes,A=qr.alternativas,pg=(qr.pagina||1)-1,ini=pg*45,fim=Math.min(N,ini+45);
  const resp=Array(N).fill(''),fills=[],duvidas=[];
  for(let q=ini;q<fim;q++){const f=[];
   for(let k=0;k<A;k++){const[cx,cy]=bolha(q,k);let on=0,tot=0;
    for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const dx=i*RAIO/3,dy=j*RAIO/3;if(dx*dx+dy*dy>RAIO*RAIO)continue;
     const[px,py]=T(cx+dx,cy+dy),X=Math.round(px),Y=Math.round(py);tot++;if(X>=0&&Y>=0&&X<w&&Y<h&&b[Y*w+X])on++}
    f.push(on/tot)}
   fills[q]=f;const m=f.map((v,k)=>v>=MARCADA?k:-1).filter(k=>k>=0);
   resp[q]=m.length===1?'ABCDE'[m[0]]:m.length>1?'*':'';
   if(f.some(v=>v>=DUVIDA&&v<MARCADA)||m.length>1)duvidas.push(q+1)}
  return{qr,respostas:resp,fills,duvidas,ini,fim}}
 return{ler,_:{gray,binarizar,marcadores}}})();
if(typeof module!=='undefined')module.exports=OMR;
