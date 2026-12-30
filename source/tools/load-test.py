"""Local-only reproducible static delivery load test, no external traffic."""
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.request import Request,urlopen
import gzip,hashlib, json, statistics, threading,time, sys
root=Path(__file__).resolve().parents[1]/'dist'
files={('/' if p.name=='index.html' else '/'+str(p.relative_to(root))):p.read_bytes() for p in root.rglob('*') if p.is_file() and p.name!='.nojekyll'}
compressed={name:gzip.compress(raw,compresslevel=9,mtime=0) for name,raw in files.items()}
class Server(ThreadingHTTPServer): request_queue_size=256
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*a): pass
 def do_GET(self):
  if self.path not in compressed:self.send_error(404);return
  body=compressed[self.path]; self.send_response(200); self.send_header('Content-Encoding','gzip'); self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
server=Server(('127.0.0.1',0),Handler);threading.Thread(target=server.serve_forever,daemon=True).start();base='http://127.0.0.1:'+str(server.server_port)
initial=[p for p in files if not p.endswith('.json')];full=list(files)
def scenario(paths,users,concurrent):
 def visitor(_):
  begin=time.perf_counter(); n=0
  try:
   for p in paths:
    with urlopen(Request(base+p,headers={'Accept-Encoding':'gzip'}),timeout=15) as response:
     data=response.read(); assert response.status==200 and len(data)==len(compressed[p]); assert gzip.decompress(data)==files[p];n+=len(data)
   return (True,time.perf_counter()-begin,n)
  except Exception:return (False,time.perf_counter()-begin,n)
 t=time.perf_counter()
 with ThreadPoolExecutor(max_workers=concurrent) as e: results=list(e.map(visitor,range(users)))
 d=time.perf_counter()-t; lat=sorted(r[1] for r in results)
 return {'visitors':users,'max_concurrent':concurrent,'success':sum(r[0] for r in results),'seconds':round(d,3),'p50_ms':round(statistics.median(lat)*1000,1),'p95_ms':round(lat[int(.95*(len(lat)-1))]*1000,1),'compressed_bytes':sum(r[2] for r in results)}
try:
 print(json.dumps({'scope':'Local static server, not GitHub Pages; requests and gzip content checked byte-for-byte; no application server computation','initial_gzip_bytes':sum(len(compressed[p]) for p in initial),'full_gzip_bytes':sum(map(len,compressed.values())),'initial_raw_bytes':sum(len(files[p]) for p in initial),'full_raw_bytes':sum(map(len,files.values())),'homepage':scenario(initial,200,40),'full_visit':scenario(full,200,40)},indent=2))
finally:server.shutdown()
