#!/usr/bin/env node
/* Sito + backend della Piazza sulla stessa origine, solo per provare in locale (in produzione lo fa il reverse proxy).
   1. cd piazza && URL_SITO=http://localhost:8080 npm run dev     → API su :8787
   2. node tools/server-locale.mjs                                 → sito su http://localhost:8080
   Variabili: PORTA (8080), API (http://127.0.0.1:8787), RADICE (cartella del sito, default la radice del repo). */
import {createServer,request} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {join,normalize,extname,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const RADICE=process.env.RADICE||join(dirname(fileURLToPath(import.meta.url)),'..');
const PORTA=Number(process.env.PORTA||8080);
const API=new URL(process.env.API||'http://127.0.0.1:8787');
const TIPI={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.json':'application/json; charset=utf-8','.woff2':'font/woff2','.woff':'font/woff','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.mp3':'audio/mpeg'};

createServer(async(req,res)=>{
  const url=new URL(req.url,'http://locale');
  if(url.pathname.startsWith('/api/')){
    const p=request({host:API.hostname,port:API.port,path:req.url,method:req.method,headers:req.headers},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res)});
    p.on('error',()=>{res.writeHead(502,{'Content-Type':'application/json'});res.end('{"errore":"generico"}')});
    req.pipe(p);return;
  }
  let file=normalize(join(RADICE,decodeURIComponent(url.pathname)));
  if(!file.startsWith(RADICE)){res.writeHead(403);res.end();return}
  try{if((await stat(file)).isDirectory())file=join(file,'index.html');
    const dati=await readFile(file);
    res.writeHead(200,{'Content-Type':TIPI[extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(dati);
  }catch{res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('non trovato')}
}).listen(PORTA,()=>console.log(`sito su http://localhost:${PORTA} · API → ${API.origin} · radice ${RADICE}`));
