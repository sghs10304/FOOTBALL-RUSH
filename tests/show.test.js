import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyResult,pickLineup} from '../src/view/showPlan.js';
function result(score,awayScore,goals=[],period=2){
 return {score,awayScore,players:[{id:17},{id:21},{id:24}],match:{goalLog:goals.map(away=>({away})),stats:{17:{away:false},7:{away:true}},period}};
}
test('full time presentation derives comeback and extra time from the local goal timeline',()=>{
 const s=result(2,1,[true,false,false]);
 assert.equal(classifyResult(s),'comeback');s.match.period=3;
 assert.equal(classifyResult(s),'gold');
 assert.equal(classifyResult(result(5,1)),'rout');
 assert.equal(classifyResult(result(1,0)),'win');
 assert.equal(classifyResult(result(1,2)),'loss');
});
test('forfeit precedes score and a dismissed player cannot lead the presentation',()=>{
 const s=result(0,3);s.match.forfeit=7;s.match.ratings=[{id:22,away:false},{id:7,away:true},{id:21,away:false}];
 assert.equal(classifyResult(s),'win');s.match.forfeit=17;assert.equal(classifyResult(s),'loss');
 assert.deepEqual(pickLineup(s).map(p=>p.id),[21,17,24]);
 // Final red triggers a forfeit without removing the player from the team.
 s.match.stats[21]={red:true};
 assert.deepEqual(pickLineup(s).map(p=>p.id),[17,24]);
});
