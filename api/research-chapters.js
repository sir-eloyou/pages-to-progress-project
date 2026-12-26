import { timingSafeEqual } from 'node:crypto';
import { chapterPrompt,parseCandidates,safeUrl } from '../src/services/chapterResearch.js';

let calls=0,lastCall=0,inFlight=false;
function reply(res,status,data){res.statusCode=status;res.setHeader('content-type','application/json; charset=utf-8');res.setHeader('cache-control','no-store');res.end(JSON.stringify(data));}
function authorized(value,token){
  if(typeof token!=='string'||token.length<16||typeof value!=='string'||!value.startsWith('Bearer '))return false;
  const expected=Buffer.from(token),actual=Buffer.from(value.slice(7));
  return actual.length===expected.length&&timingSafeEqual(actual,expected);
}
async function readBody(req){
  if(req.body!==undefined){const val=typeof req.body==='string'?req.body:JSON.stringify(req.body);if(val.length>4096)throw Error('Request too large.');return JSON.parse(val);}
  let data='';for await(const chunk of req){data+=chunk;if(data.length>4096)throw Error('Request too large.');}return JSON.parse(data);
}
export function extractGroundedChapters(data){
  if(data?.status!=='completed')return {chapters:[],sources:[]};
  const blocks=(data.steps||[]).filter(s=>s.type==='model_output').flatMap(s=>s.content||[]).filter(x=>x.type==='text');
  const text=blocks.map(b=>b.text).join('\n');
  const sources=[...new Set(blocks.flatMap(b=>b.annotations||[]).filter(a=>a.type==='url_citation').map(a=>safeUrl(a.url)).filter(Boolean))];
  if(!sources.length)return {chapters:[],sources:[]};
  try{return {chapters:parseCandidates(text,sources),sources};}catch{return {chapters:[],sources};}
}
export async function researchHandler(req,res,env=process.env,fetcher=fetch){
  if(req.method!=='POST')return reply(res,405,{error:'Only POST is supported.'});
  const key=env.GEMINI_API_KEY,model=env.GEMINI_MODEL,token=env.CHAPTER_RESEARCH_TOKEN;
  if(!key||!model||!token||token.length<16)return reply(res,503,{error:'AI research is not configured. The owner must configure the server-side Gemini API key, grounded model and access code. You can use the free research prompt.'});
  if(!authorized(req.headers.authorization,token))return reply(res,401,{error:'Enter the correct chapter research access code.'});
  if(inFlight||calls>=20||Date.now()-lastCall<3000)return reply(res,429,{error:'Research request limit reached. Wait or ask the owner to check the usage budget.'});
  let book;try{book=await readBody(req);}catch{return reply(res,400,{error:'Invalid research request.'});}
  if(!book||typeof book.title!=='string'||!book.title.trim()||book.title.length>200||typeof book.author!=='string'||book.author.length>200)return reply(res,400,{error:'A valid book title and author are required.'});
  calls++;lastCall=Date.now();inFlight=true;
  try{
    const response=await fetcher('https://generativelanguage.googleapis.com/v1beta/interactions',{
      method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key,'Api-Revision':'2026-05-20'},
      body:JSON.stringify({model,input:chapterPrompt(book),tools:[{type:'google_search'}],store:false,generation_config:{max_output_tokens:3500}}),
      signal:AbortSignal.timeout(25000)
    });
    if(!response.ok)return reply(res,response.status===429?429:502,{error:'Gemini research is unavailable or quota is exhausted. Check your server configuration; no automatic retries.'});
    const data=await response.json(),result=extractGroundedChapters(data);
    return reply(res,200,{...result,reviewRequired:true});
  }catch{return reply(res,502,{error:'Research timed out or failed. Try again manually.'});}
  finally{inFlight=false;}
}
export default function handler(req,res){return researchHandler(req,res);}
