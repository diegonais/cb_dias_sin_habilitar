import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';

const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.png':'image/png','.woff2':'font/woff2'};
createServer(async(req,res)=>{
  const name=req.url.split('?')[0].slice(1)||'index.html';
  try {
    if(!/^[\w.-]+$/.test(name)||!types[extname(name)]) throw Error();
    const file=await readFile(new URL('./docs/'+name,import.meta.url));
    res.writeHead(200,{'Content-Type':types[extname(name)],'Cache-Control':'no-store'});
    res.end(file);
  } catch { res.writeHead(404).end(); }
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'));
