// Read-only local/testnet dashboard. No keys, signing or transactions.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const RPC = 'https://atlantic.dplabs-internal.com';
const CONTRACT = '0x46aF1fe361197b7Fa8459D62419bb793dFB3352E';
const getters = {owner:'0x8da5cb5b',agent:'0xf5ff5c76',inactivityPeriod:'0xd362bd2b',gracePeriod:'0xa06db7dc',lastCheckIn:'0xdb78dabd',recoveryStartedAt:'0xf93d51d2',recoveryPending:'0xd8b6b129',recovered:'0x0e78df61'};
async function rpc(method,params) {
  const res = await fetch(RPC, {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(12000)});
  if (!res.ok) throw new Error('RPC HTTP '+res.status);
  const data=await res.json(); if(data.error || data.result===undefined) throw new Error('RPC error'); return data.result;
}
async function snapshot(){
 const chain=await rpc('eth_chainId',[]); if(BigInt(chain)!==688689n) throw new Error('Wrong chain');
 const block=await rpc('eth_blockNumber',[]); const b=await rpc('eth_getBlockByNumber',[block,false]);
 if(!b || !b.timestamp) throw new Error('Block unavailable');
 const entries=await Promise.all(Object.entries(getters).map(async([name,data])=>{
  const value=await rpc('eth_call',[{to:CONTRACT,data},block]);
  if(!/^0x[\da-f]{64}$/i.test(value)) throw new Error('Invalid contract response');
  return [name,value];
 }));
 const values=Object.fromEntries(entries); const num=k=>BigInt(values[k]).toString();
 const bool=k=>{let n=BigInt(values[k]); if(n!==0n&&n!==1n)throw new Error('Invalid bool'); return n===1n};
 const balance=await rpc('eth_getBalance',[CONTRACT,block]);
 return {chainId:688689, block:Number(BigInt(block)), blockTimestamp:Number(BigInt(b.timestamp)), contract:CONTRACT, owner:'0x'+values.owner.slice(-40), agent:'0x'+values.agent.slice(-40), inactivityPeriod:num('inactivityPeriod'),gracePeriod:num('gracePeriod'),lastCheckIn:num('lastCheckIn'),recoveryStartedAt:num('recoveryStartedAt'),recoveryPending:bool('recoveryPending'),recovered:bool('recovered'),balanceWei:BigInt(balance).toString()};
}
const page=fs.readFileSync(path.join(__dirname,'dashboard.html'));
http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff'); res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET'){res.writeHead(405);res.end('Method not allowed');return}
 if(req.url==='/' || req.url==='/dashboard.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(page);return}
 if(req.url==='/api/state'){
  try{const data=await snapshot();res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(data));}
  catch(e){console.error('Snapshot error:',e.message);res.writeHead(502,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Could not read the testnet contract. Try again later.'}));}return;
 }
 res.writeHead(404);res.end('Not found');
}).listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('Beacon read-only dashboard listening on port '+(process.env.PORT||3000)));
