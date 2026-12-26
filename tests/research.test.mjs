import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseCandidates,chapterPrompt} from '../src/services/chapterResearch.js';
import {extractGroundedChapters,researchHandler} from '../api/research-chapters.js';
const cited='https://publisher.example/contents';
const data={chapters:[{title:'Introduction',sourceUrl:cited},{title:'Invented',sourceUrl:'https://example.org/fake'},{title:'XSS',sourceUrl:'javascript:alert(1)'},{title:'Introduction',sourceUrl:cited}]};
test('requires safe URLs, matching grounding and unique titles; no raw code',()=>{assert.equal(parseCandidates(data,[cited]).length,1);assert.equal(parseCandidates(data,[]).length,0);assert.match(chapterPrompt({title:'Example',author:'Author'}),/Never invent/);});
test('extracts only chapters which refer to actual grounding annotations',()=>{
 const grounded={status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify(data),annotations:[{type:'url_citation',url:cited}]}]}]};
 assert.equal(extractGroundedChapters(grounded).chapters.length,1);
 assert.equal(extractGroundedChapters({...grounded,status:'incomplete'}).chapters.length,0);
});
test('fails closed without configuration, token, or authorized valid book',async()=>{
 function response(){return {setHeader(){},end(body){this.body=JSON.parse(body)}}}
 let r=response();let fetchCalls=0;const fake=async()=>{fetchCalls++;throw Error('must not fetch')};
 await researchHandler({method:'POST',headers:{},body:{title:'Book',author:'A'}},r,{},fake);assert.equal(r.statusCode,503);
 r=response();await researchHandler({method:'POST',headers:{},body:{title:'Book',author:'A'}},r,{GEMINI_API_KEY:'mock',GEMINI_MODEL:'mock',CHAPTER_RESEARCH_TOKEN:'valid-test-only-token'},fake);assert.equal(r.statusCode,401);assert.equal(fetchCalls,0);
 r=response();const env={GEMINI_API_KEY:'mock',GEMINI_MODEL:'mock',CHAPTER_RESEARCH_TOKEN:'valid-test-only-token'};
 await researchHandler({method:'POST',headers:{authorization:'Bearer valid-test-only-token'},body:{title:'Book',author:'A'}},r,env,async(url,options)=>{fetchCalls++;assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/interactions');assert.equal(options.headers['x-goog-api-key'],'mock');assert.equal(JSON.parse(options.body).store,false);return {ok:true,json:async()=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify(data),annotations:[{type:'url_citation',url:cited}]}]}]})}});assert.equal(r.statusCode,200);assert.equal(r.body.chapters.length,1);assert.equal(fetchCalls,1);
});
