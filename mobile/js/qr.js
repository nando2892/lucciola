/* QR code in locale, senza librerie esterne né CDN (G5, LUC-110 §6): lo usa l'app del bambino per MOSTRARE il codice di abbinamento.
   Modo byte, correzione M, versioni 1-10 (fino a 213 byte). Algoritmo dello standard ISO/IEC 18004, come il generatore di Nayuki.
   Uso: LuQR.svg('testo', {etichetta:'…'}) → stringa <svg> con 4 moduli di margine bianco. */
(function(g){
  /* correzione M: codeword di correzione per blocco e numero di blocchi, versioni 1-10 */
  const ECC=[0,10,16,26,18,24,16,18,22,22,26],BLOCCHI=[0,1,1,1,2,2,4,4,4,5,5];
  const raw=v=>{let r=(16*v+128)*v+64;if(v>=2){const n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36}return r};
  const datiCw=v=>Math.floor(raw(v)/8)-ECC[v]*BLOCCHI[v];
  const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z};
  function divisore(n){const r=new Array(n).fill(0);r[n-1]=1;let root=1;
    for(let i=0;i<n;i++){for(let j=0;j<n;j++){r[j]=mul(r[j],root);if(j+1<n)r[j]^=r[j+1]}root=mul(root,2)}return r}
  function resto(dati,div){const r=new Array(div.length).fill(0);
    for(const b of dati){const f=b^r.shift();r.push(0);div.forEach((c,i)=>r[i]^=mul(c,f))}return r}
  function allineamenti(v){if(v===1)return[];const n=Math.floor(v/7)+2,size=v*4+17,step=Math.ceil((v*4+4)/(n*2-2))*2,r=[6];
    for(let p=size-7;r.length<n;p-=step)r.splice(1,0,p);return r}

  function matrice(testo){
    const byte=[...new TextEncoder().encode(testo)];
    let v=1;while(v<=10&&4+(v<10?8:16)+byte.length*8>datiCw(v)*8)v++;
    if(v>10)throw new Error('testo troppo lungo per il QR');
    /* bit dei dati: modo byte (0100), lunghezza, byte, terminatore, riempimento */
    const bit=[];const push=(x,n)=>{for(let i=n-1;i>=0;i--)bit.push((x>>>i)&1)};
    push(4,4);push(byte.length,v<10?8:16);byte.forEach(b=>push(b,8));
    const cap=datiCw(v)*8;push(0,Math.min(4,cap-bit.length));push(0,(8-bit.length%8)%8);
    for(let p=0xEC;bit.length<cap;p^=0xEC^0x11)push(p,8);
    const dati=[];for(let i=0;i<bit.length;i+=8)dati.push(parseInt(bit.slice(i,i+8).join(''),2));
    /* blocchi con correzione e interfogliamento */
    const nb=BLOCCHI[v],ecl=ECC[v],tot=Math.floor(raw(v)/8),corti=nb-tot%nb,lc=Math.floor(tot/nb),div=divisore(ecl),bl=[];
    for(let i=0,k=0;i<nb;i++){const d=dati.slice(k,k+lc-ecl+(i<corti?0:1));k+=d.length;const e=resto(d,div);if(i<corti)d.push(0);bl.push(d.concat(e))}
    const cw=[];for(let i=0;i<bl[0].length;i++)bl.forEach((b,j)=>{if(i!==lc-ecl||j>=corti)cw.push(b[i])});

    const size=v*4+17,M=[...Array(size)].map(()=>new Array(size).fill(false)),F=[...Array(size)].map(()=>new Array(size).fill(false));
    const fn=(x,y,on)=>{M[y][x]=on;F[y][x]=true};
    for(let i=0;i<size;i++){fn(6,i,i%2===0);fn(i,6,i%2===0)}
    for(const [cx,cy] of [[3,3],[size-4,3],[3,size-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
      const x=cx+dx,y=cy+dy,d=Math.max(Math.abs(dx),Math.abs(dy));if(x>=0&&x<size&&y>=0&&y<size)fn(x,y,d!==2&&d!==4)}
    const al=allineamenti(v),n=al.length;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){if((i===0&&j===0)||(i===0&&j===n-1)||(i===n-1&&j===0))continue;
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)fn(al[i]+dx,al[j]+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}
    const formato=mask=>{const d=mask;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=((d<<10)|r)^0x5412,g=i=>((b>>>i)&1)===1;
      for(let i=0;i<=5;i++)fn(8,i,g(i));fn(8,7,g(6));fn(8,8,g(7));fn(7,8,g(8));for(let i=9;i<15;i++)fn(14-i,8,g(i));
      for(let i=0;i<8;i++)fn(size-1-i,8,g(i));for(let i=8;i<15;i++)fn(8,size-15+i,g(i));fn(8,size-8,true)};
    formato(0);
    if(v>=7){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=(v<<12)|r;
      for(let i=0;i<18;i++){const on=((b>>>i)&1)===1,a=size-11+i%3,c=Math.floor(i/3);fn(a,c,on);fn(c,a,on)}}
    /* codeword a zigzag, dal basso a destra */
    let i=0;for(let right=size-1;right>=1;right-=2){if(right===6)right=5;
      for(let vert=0;vert<size;vert++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)===0,y=up?size-1-vert:vert;
        if(!F[y][x]&&i<cw.length*8){M[y][x]=((cw[i>>>3]>>>(7-(i&7)))&1)===1;i++}}}
    /* maschera: si prova tutte e otto e si tiene quella con meno penalità (regole 1, 2 e 4) */
    const MASK=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,x=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,
      (x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
    const applica=m=>{for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!F[y][x]&&MASK[m](x,y))M[y][x]=!M[y][x]};
    const penalita=()=>{let p=0,scuri=0;
      for(let a=0;a<size;a++){let rr=1,rc=1;for(let b=1;b<size;b++){
        if(M[a][b]===M[a][b-1]){rr++;if(rr===5)p+=3;else if(rr>5)p++}else rr=1;
        if(M[b][a]===M[b-1][a]){rc++;if(rc===5)p+=3;else if(rc>5)p++}else rc=1}}
      for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++){const c=M[y][x];if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1])p+=3}
      M.forEach(r=>r.forEach(c=>{if(c)scuri++}));return p+Math.floor(Math.abs(scuri*20-size*size*10)/(size*size))*10};
    let best=0,min=Infinity;
    for(let m=0;m<8;m++){applica(m);formato(m);const p=penalita();if(p<min){min=p;best=m}applica(m)}
    applica(best);formato(best);
    return M;
  }

  function svg(testo,opz={}){const M=matrice(testo),n=M.length,q=4,s=n+q*2;let d='';
    M.forEach((r,y)=>r.forEach((on,x)=>{if(on)d+=`M${x+q} ${y+q}h1v1h-1z`}));
    const et=opz.etichetta?` role="img" aria-label="${String(opz.etichetta).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}"`:' aria-hidden="true"';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges"${et}><rect width="${s}" height="${s}" fill="#fff"/><path fill="#000" d="${d}"/></svg>`}

  g.LuQR={svg,matrice};
})(typeof window!=='undefined'?window:globalThis);
