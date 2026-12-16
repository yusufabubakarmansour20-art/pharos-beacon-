#!/usr/bin/env node
// Read-only check-in simulation. Never signs, broadcasts, or asks for a key.
const RPC = 'https://atlantic.dplabs-internal.com';
const CONTRACT = '0x46aF1fe361197b7Fa8459D62419bb793dFB3352E';
const CHAIN = 688689n;
async function rpc(method, params) {
 const response = await fetch(RPC, {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}), signal:AbortSignal.timeout(15000)});
 if(!response.ok) throw new Error(`RPC HTTP ${response.status}`);
 const value=await response.json(); if(value.error) throw new Error(`RPC ${value.error.code}: ${value.error.message}`); if(value.result===undefined) throw Error('Invalid RPC response'); return value.result;
}
function decodeAddress(word){ if(!/^0x[0-9a-f]{64}$/i.test(word) || !/^0x0{24}/i.test(word)) throw Error('Invalid address result');return '0x'+word.slice(-40); }
async function preview(){
 if(BigInt(await rpc('eth_chainId',[]))!==CHAIN) throw Error('Wrong chain; stopped');
 const block=await rpc('eth_blockNumber',[]);
 const agent=decodeAddress(await rpc('eth_call',[{to:CONTRACT,data:'0xf5ff5c76'},block]));
 const call={from:agent,to:CONTRACT,data:'0x183ff085'};
 let simulation;
 try { const result=await rpc('eth_call',[call,block]); simulation={status:'SUCCESS', returnData:result}; }
 catch(e){ simulation={status:'FAILED_OR_UNAVAILABLE',detail:e.message}; }
 return {network:'Pharos Atlantic testnet', chainId:Number(CHAIN),block:Number(BigInt(block)),contract:CONTRACT,agent,action:'checkIn()',simulation, notice:'Read-only eth_call; NO transaction sent and NO state changed. Not a native 0x53 simulation; sponsorship, activation, signatures, fee payer and quota were not checked. Success does not guarantee a later transaction will succeed.'};
}
if(require.main===module) preview().then(r=>{console.log(JSON.stringify(r,null,2)); if(r.simulation.status!=='SUCCESS')process.exitCode=1}).catch(e=>{console.error('Preview unavailable:',e.message);process.exitCode=2});
module.exports={decodeAddress};
