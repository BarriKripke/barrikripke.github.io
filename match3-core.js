/* Kripke Games Match-3 deterministic game engine. Same file is used for server verification. */
(function (root) {
  'use strict';
  const SIZE=7, TYPES=6;
  const LEVELS=Object.freeze([{target:750,moves:25},{target:1200,moves:27},{target:1800,moves:30}]);
  const cap=Number.MAX_SAFE_INTEGER;
  function rnd(s){let x=s.rng|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x|0;return (x>>>0)/4294967296}
  function randomGem(s){return Math.floor(rnd(s)*TYPES)}
  function matches(board){let sets=[];for(let y=0;y<SIZE;y++){for(let x=0;x<SIZE;){let start=x,t=board[y*SIZE+x];while(x<SIZE&&board[y*SIZE+x]===t)x++;if(t>=0&&x-start>=3){let g=[];for(let z=start;z<x;z++)g.push(y*SIZE+z);sets.push(g)}}}for(let x=0;x<SIZE;x++){for(let y=0;y<SIZE;){let start=y,t=board[y*SIZE+x];while(y<SIZE&&board[y*SIZE+x]===t)y++;if(t>=0&&y-start>=3){let g=[];for(let z=start;z<y;z++)g.push(z*SIZE+x);sets.push(g)}}}return sets}
  function isAdjacent(a,b){if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=SIZE*SIZE||b>=SIZE*SIZE)return false;const dx=Math.abs((a%SIZE)-(b%SIZE)),dy=Math.abs(Math.floor(a/SIZE)-Math.floor(b/SIZE));return dx+dy===1}
  function legal(board){for(let i=0;i<board.length;i++){for(const j of [i+1,i+SIZE]){if(j>=board.length||!isAdjacent(i,j)||board[i]===board[j])continue;[board[i],board[j]]=[board[j],board[i]];const found=matches(board).length>0;[board[i],board[j]]=[board[j],board[i]];if(found)return [i,j]}}return null}
  function makeBoard(s){for(let attempts=0;attempts<250;attempts++){const a=[];for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){let options=[];for(let t=0;t<TYPES;t++){if(x>1&&a[y*SIZE+x-1]===t&&a[y*SIZE+x-2]===t)continue;if(y>1&&a[(y-1)*SIZE+x]===t&&a[(y-2)*SIZE+x]===t)continue;options.push(t)}a.push(options[Math.floor(rnd(s)*options.length)])}if(legal(a))return a}throw Error('board generation failed')}
  function newGame(seed){if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('invalid seed');const s={seed,rng:(seed||0x12345678)|0,board:[],level:1,stageScore:0,score:0,movesLeft:LEVELS[0].moves,turns:0,status:'playing',lastGain:0,lastMatches:[],cascades:0,reshuffled:false};s.board=makeBoard(s);return s}
  function move(s,a,b){if(s.status!=='playing'||!isAdjacent(a,b)||s.board[a]===s.board[b])return {ok:false,reason:'invalid'};[s.board[a],s.board[b]]=[s.board[b],s.board[a]];if(!matches(s.board).length){[s.board[a],s.board[b]]=[s.board[b],s.board[a]];return {ok:false,reason:'no-match'}}s.movesLeft--;s.turns++;let gained=0,all=[],cascades=0;
    for(;cascades<40;cascades++){const groups=matches(s.board);if(!groups.length)break;const removed=new Set(groups.flat());all.push([...removed]);let points=0;for(const g of groups)points+=g.length*25+(g.length-3)*45;points=Math.round(points*(1+cascades*0.55));gained+=points;
      for(let x=0;x<SIZE;x++){const kept=[];for(let y=SIZE-1;y>=0;y--){const index=y*SIZE+x;if(!removed.has(index))kept.push(s.board[index])}for(let y=SIZE-1;y>=0;y--)s.board[y*SIZE+x]=SIZE-1-y<kept.length?kept[SIZE-1-y]:randomGem(s)}
    }
    if(cascades===40)throw Error('too many cascades');
    s.stageScore+=gained;s.score+=gained;s.lastGain=gained;s.lastMatches=all;s.cascades=cascades;s.reshuffled=false;
    if(s.stageScore>=LEVELS[s.level-1].target){const bonus=s.movesLeft*20;s.stageScore+=bonus;s.score+=bonus;s.lastGain+=bonus;s.status=s.level===LEVELS.length?'won':'cleared'}
    else if(s.movesLeft<=0)s.status='lost';
    else if(!legal(s.board)){s.board=makeBoard(s);s.reshuffled=true}
    return {ok:true,gained:s.lastGain,cascades:s.cascades,status:s.status};
  }
  function nextLevel(s){if(s.status!=='cleared'||s.level>=LEVELS.length)return false;s.level++;s.stageScore=0;s.movesLeft=LEVELS[s.level-1].moves;s.board=makeBoard(s);s.lastGain=0;s.lastMatches=[];s.cascades=0;s.reshuffled=false;s.status='playing';return true}
  function replay(seed,events){if(!Array.isArray(events)||events.length>120)return null;let s;try{s=newGame(seed);for(const e of events){if(!Array.isArray(e)||e.length!==2||!e.every(Number.isInteger))return null;if(e[0]===-1&&e[1]===-1){if(!nextLevel(s))return null;continue}if(!move(s,e[0],e[1]).ok)return null}return s}catch{return null}}
  root.Match3Core={SIZE,TYPES,LEVELS,newGame,move,nextLevel,replay,legal,matches};
  if(typeof module==='object'&&module.exports)module.exports=root.Match3Core;
})(globalThis);
