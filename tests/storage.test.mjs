import {test,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {startReadingChallenge,hasStartedChallenge,getBooks,createBookEntry,updateBookEntry,removeBookEntry,logBookPage,getChallengeStatus,getActivityStats} from '../src/services/storage.js';
let data;
beforeEach(()=>{data=new Map();global.localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};global.window=new EventTarget();});
test('challenge locks all book mutation, keeps old local books, and starts only once',()=>{
 const old=[{id:'legacy',title:'Saved',author:'A',currentPage:12,totalPages:50,chapters:[]}];localStorage.setItem('ptp_books',JSON.stringify(old));
 assert.equal(hasStartedChallenge(),false);
 assert.equal(createBookEntry({title:'New'}),null);
 assert.equal(updateBookEntry('legacy',{currentPage:13}),null);
 assert.equal(removeBookEntry('legacy'),false);
 assert.deepEqual(getBooks(),old);
 startReadingChallenge(90,2);const status=getChallengeStatus();startReadingChallenge(1,1);assert.equal(getChallengeStatus().startedAt,status.startedAt);assert.equal(getChallengeStatus().bookGoal,2);
 assert.equal(getBooks()[0].currentPage,12);
 assert.ok(createBookEntry({title:'New',totalPages:100}));
 assert.equal(createBookEntry({title:'Overflow'}),null);
});
test('unknown total does not mark first logged page completed; known page clamps',()=>{
 startReadingChallenge(365,20);
 const b=createBookEntry({title:'No pages'});
 logBookPage(b.id,10);assert.equal(getBooks()[0].completed,false);assert.equal(getBooks()[0].totalPages,0);
 const second=createBookEntry({title:'Known book',totalPages:25});logBookPage(second.id,30);
 assert.equal(getBooks()[1].currentPage,25);assert.equal(getBooks()[1].completed,true);
 assert.equal(getActivityStats().todayPages,35);
 assert.equal(getActivityStats().streak,1);
});
test('duplicates are not inserted; chapter completion preserves citations',()=>{
 startReadingChallenge();const b=createBookEntry({title:'Example',author:'A',chapters:[{id:'one',title:'First',sourceUrl:'https://example.org/contents',completed:false}]});
 assert.equal(createBookEntry({title:'Example',author:'A'}).id,b.id);
 updateBookEntry(b.id,book=>({...book,chapters:book.chapters.map(c=>({...c,completed:true}))}));
 assert.equal(getBooks().length,1);assert.equal(getBooks()[0].completed,true);assert.equal(getBooks()[0].chapters[0].sourceUrl,'https://example.org/contents');
});
