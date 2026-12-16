(() => {
"use strict";
const N=8,EMPTY=0,HUMAN=1,AI=-1;
const DIRS=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const WEIGHTS=[[120,-25,20,5,5,20,-25,120],[-25,-45,-5,-5,-5,-5,-45,-25],[20,-5,15,3,3,15,-5,20],[5,-5,3,3,3,3,-5,5],[5,-5,3,3,3,3,-5,5],[20,-5,15,3,3,15,-5,20],[-25,-45,-5,-5,-5,-5,-45,-25],[120,-25,20,5,5,20,-25,120]];
const $=id=>document.getElementById(id);
let settings={name:"PLAYER 1",hint:true,mode:"normal",difficulty:"hard",board:"classic",pieces:"mono",music:true,sfx:true};
let audioUnlocked=false, startLocked=false;
let board,current,gameOver,busy,lastMove,history=[],skillsUsed={},extraMoves=0,hintMove=null,round=1,audioCtx=null,musicTimer=null,musicStep=0,toastTimer=null;

function makeInitial(){const b=Array.from({length:N},()=>Array(N).fill(EMPTY));b[3][3]=AI;b[3][4]=HUMAN;b[4][3]=HUMAN;b[4][4]=AI;return b}
function inside(r,c){return r>=0&&r<8&&c>=0&&c<8}
function flipsFor(b,r,c,p){if(!inside(r,c)||b[r][c]!==EMPTY)return[];const all=[];for(const[dr,dc]of DIRS){let rr=r+dr,cc=c+dc,line=[];while(inside(rr,cc)&&b[rr][cc]===-p){line.push([rr,cc]);rr+=dr;cc+=dc}if(line.length&&inside(rr,cc)&&b[rr][cc]===p)all.push(...line)}return all}
function movesFor(b,p){const a=[];for(let r=0;r<8;r++)for(let c=0;c<8;c++){const f=flipsFor(b,r,c,p);if(f.length)a.push({r,c,flips:f})}return a}
function count(){let h=0,a=0;for(const row of board)for(const v of row){if(v===HUMAN)h++;if(v===AI)a++}return{h,a}}
function cloneState(){return{board:board.map(row=>row.slice()),current,lastMove:lastMove&&lastMove.slice(),extraMoves,round}}
function saveHistory(){history.push(cloneState());if(history.length>100)history.shift()}
function restoreState(s){board=s.board.map(row=>row.slice());current=s.current;lastMove=s.lastMove&&s.lastMove.slice();extraMoves=s.extraMoves;round=s.round;hintMove=null}
function getAudio(){try{if(!audioCtx)audioCtx=new(window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==="suspended")audioCtx.resume();return audioCtx}catch(e){return null}}
function tone(freq,dur=.09,type="square",vol=.025,delay=0){if(!settings.sfx)return;const ctx=getAudio();if(!ctx)return;const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.0001,ctx.currentTime+delay);g.gain.exponentialRampToValueAtTime(vol,ctx.currentTime+delay+.01);g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+delay+dur);o.connect(g);g.connect(ctx.destination);o.start(ctx.currentTime+delay);o.stop(ctx.currentTime+delay+dur+.02)}
function sfx(k){if(k==="move")tone(440,.07,"square",.035);if(k==="flip"){tone(660,.06,"square",.02);tone(880,.07,"square",.018,.06)}if(k==="skill"){tone(523,.1,"triangle",.035);tone(784,.16,"triangle",.03,.1)}if(k==="end"){[523,659,784].forEach((f,i)=>tone(f,.2,"square",.025,i*.15))}}
function stopMusic(){if(musicTimer)clearInterval(musicTimer);musicTimer=null}
function startMusic(){stopMusic();if(!settings.music)return;const seq=[261.6,329.6,392,329.6,293.7,349.2,440,349.2,220,293.7,349.2,293.7,246.9,329.6,392,329.6];musicTimer=setInterval(()=>{const ctx=getAudio();if(!ctx||!settings.music)return;const f=seq[musicStep++%seq.length];const o=ctx.createOscillator(),g=ctx.createGain();o.type="square";o.frequency.value=f;g.gain.value=.012;o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.12)},300)}
function unlockAudio(){
 if(audioUnlocked)return;
 audioUnlocked=true;
 const ctx=getAudio();
 if(ctx&&settings.music)startMusic();
}
function playMenuClick(){
 if(!settings.sfx)return;
 tone(520,.045,"square",.018);
}
function playSkillAnimation(type){
 const layer=$("effectLayer");
 const names={
  double:["捷足先登","EXTRA TURN UNLOCKED"],
  undo:["悔到過去","TIME REWIND"],
  invert:["顛倒是非","BOARD INVERSION"]
 };
 const fx=document.createElement("div");
 fx.className="skill-fx "+type;
 fx.innerHTML=`<div class="skill-fx-card"><small>★ SPECIAL SKILL ACTIVATED ★</small><strong>${names[type][0]}</strong><em>${names[type][1]}</em></div>`;
 layer.appendChild(fx);
 setTimeout(()=>fx.remove(),1450);
}
function showToast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),1800)}
function pickGroup(id,value){const group=$(id);group.querySelectorAll("button").forEach(b=>b.classList.toggle("selected",b.dataset.value===value))}
function setupEvents(){
 $("playerName").addEventListener("input",()=>{
  const name=$("playerName").value.trim().slice(0,12)||"PLAYER ONE";
  $("welcomeText").textContent="WELCOME, "+name.toUpperCase();
 });
 $("menuScreen").addEventListener("click",e=>{
  if(e.target.closest("button"))playMenuClick();
 });
 document.addEventListener("pointerdown",()=>{
  if(!audioUnlocked){unlockAudio();if(settings.music)startMusic()}
 },{once:true,capture:true});
  document.querySelectorAll("#hintOptions button").forEach(b=>b.onclick=()=>{settings.hint=b.dataset.value==="on";pickGroup("hintOptions",b.dataset.value)});
  document.querySelectorAll("#modeOptions button").forEach(b=>b.onclick=()=>{settings.mode=b.dataset.value;pickGroup("modeOptions",b.dataset.value);$("modeDescription").textContent=settings.mode==="skill"?"解鎖三種特殊技能，改變戰局！":"經典規則，專注棋盤策略。"});
  document.querySelectorAll("#difficultyOptions button").forEach(b=>b.onclick=()=>{settings.difficulty=b.dataset.value;pickGroup("difficultyOptions",b.dataset.value);$("difficultyDescription").textContent={easy:"AI 隨機選擇合法位置，適合入門。",hard:"會思考位置與翻轉收益。",hell:"深度搜尋與局面評估，極具挑戰。"}[settings.difficulty]});
  document.querySelectorAll("#boardColors button").forEach(b=>b.onclick=()=>{settings.board=b.dataset.value;pickGroup("boardColors",b.dataset.value)});
  document.querySelectorAll("#pieceColors button").forEach(b=>b.onclick=()=>{settings.pieces=b.dataset.value;pickGroup("pieceColors",b.dataset.value)});
  $("musicOptions").querySelector('[data-value="on"]').onclick=()=>{settings.music=!settings.music;$("musicOptions").querySelector('[data-value="on"]').classList.toggle("selected",settings.music);if(settings.music){unlockAudio();startMusic()}else stopMusic()};
  $("musicOptions").querySelector('[data-value="sfx"]').onclick=()=>{settings.sfx=!settings.sfx;$("musicOptions").querySelector('[data-value="sfx"]').classList.toggle("selected",settings.sfx)};
  $("startGame").onclick=startGame;$("skipIntro").onclick=showMenu;
  $("backToMenu").onclick=()=>{stopMusic();$("gameScreen").classList.add("hidden");$("menuScreen").classList.remove("hidden")};
  $("restartButton").onclick=()=>{if(confirm("確定要重新開始這一局嗎？"))newGame()};
  $("hintButton").onclick=showHint;$("musicToggle").onclick=()=>{settings.music=!settings.music;if(settings.music){startMusic();$("musicToggle").textContent="♫ BGM ON"}else{stopMusic();$("musicToggle").textContent="♫ BGM OFF"}};
  $("soundToggle").onclick=()=>{settings.sfx=!settings.sfx;$("soundToggle").textContent=settings.sfx?"♪ SFX ON":"♪ SFX OFF";if(settings.sfx)tone(600)};
  $("playAgain").onclick=()=>{$("resultDialog").close();newGame()};
  $("resultMenu").onclick=()=>{$("resultDialog").close();stopMusic();$("gameScreen").classList.add("hidden");$("menuScreen").classList.remove("hidden")};
  $("closeRules").onclick=$("rulesOk").onclick=()=>$("rulesDialog").close();
  document.querySelectorAll(".skill-card").forEach(b=>b.onclick=()=>useSkill(b.dataset.skill));
}
function showMenu(){
 $("bootScreen").classList.add("hidden");
 $("menuScreen").classList.remove("hidden");
 $("menuScreen").classList.add("menu-enter");
 if(settings.music)startMusic();
}
function startGame(){
 if(startLocked)return;
 startLocked=true;
 settings.name=$("playerName").value.trim().slice(0,12)||"PLAYER 1";
 $("transitionTitle").textContent="READY "+settings.name.toUpperCase();
 const overlay=$("transitionOverlay");
 overlay.classList.remove("hidden");
 tone(330,.12,"square",.025);tone(494,.16,"square",.025,.13);tone(659,.2,"square",.025,.27);
 setTimeout(()=>{
  $("menuScreen").classList.add("hidden");
  $("gameScreen").classList.remove("hidden");
  $("humanName").textContent=settings.name;
  $("footerPlayer").textContent=settings.name;
  overlay.classList.add("hidden");
  startLocked=false;
  startMusic();
  newGame();
 },1050);
}
function newGame(){board=makeInitial();current=HUMAN;gameOver=false;busy=false;lastMove=null;history=[];skillsUsed={double:false,undo:false,invert:false};extraMoves=0;hintMove=null;round=1;$("resultDialog").close();$("modeBadge").textContent=settings.mode==="skill"?"★ SKILL MODE":"NORMAL MODE";$("difficultyBadge").textContent="AI · "+settings.difficulty.toUpperCase();$("roundBadge").textContent="ROUND 01";$("skillPanel").classList.toggle("hidden",settings.mode!=="skill");$("hintButton").classList.toggle("hidden",!settings.hint);$("hintButton").textContent="✦ NEXT HINT";$("board").className="board theme-"+settings.board;updateSkillButtons();render();$("statusText").textContent="選擇棋盤上閃爍的位置落子！";if(musicTimer)startMusic()}
function updateSkillButtons(){document.querySelectorAll(".skill-card").forEach(b=>{const used=!!skillsUsed[b.dataset.skill];b.disabled=used||gameOver||current!==HUMAN||busy;b.classList.toggle("used",used);b.querySelector("em").textContent=used?"USED":"USE"})}
function render(){const boardEl=$("board");boardEl.innerHTML="";const legal=(!gameOver&&!busy&&current===HUMAN)?movesFor(board,HUMAN):[];for(let r=0;r<8;r++)for(let c=0;c<8;c++){const cell=document.createElement("button");cell.type="button";cell.className="cell";cell.setAttribute("role","gridcell");cell.setAttribute("aria-label",`第${r+1}列第${c+1}行`);if(lastMove&&lastMove[0]===r&&lastMove[1]===c)cell.classList.add("last-move");if(hintMove&&hintMove.r===r&&hintMove.c===c)cell.classList.add("hint-cell");if(board[r][c]!==EMPTY){const p=document.createElement("span");p.className=`piece ${board[r][c]===HUMAN?"human":"ai"} ${settings.pieces}`;cell.append(p)}else if(legal.some(m=>m.r===r&&m.c===c)){if(settings.hint){const dot=document.createElement("span");dot.className="legal-dot";cell.append(dot)}cell.classList.add("legal-cell")}cell.disabled=gameOver||busy||current!==HUMAN||board[r][c]!==EMPTY||!flipsFor(board,r,c,HUMAN).length;cell.onclick=()=>humanMove(r,c);boardEl.append(cell)}updatePanels();updateSkillButtons()}
function updatePanels(){const{h,a}=count();$("humanScore").textContent=h;$("aiScore").textContent=a;$("humanTurn").classList.toggle("active",!gameOver&&!busy&&current===HUMAN);$("aiTurn").classList.toggle("active",!gameOver&&(busy||current===AI));$("humanTurn").textContent=!gameOver&&!busy&&current===HUMAN?"● YOUR TURN":"○ WAITING";$("aiTurn").textContent=busy||current===AI?"● AI THINKING":"○ WAITING";$("roundBadge").textContent="ROUND "+String(round).padStart(2,"0")}
function applyMove(b,m,p){const next=b.map(row=>row.slice());next[m.r][m.c]=p;for(const[r,c]of m.flips)next[r][c]=p;return next}
function humanMove(r,c){if(gameOver||busy||current!==HUMAN)return;const flips=flipsFor(board,r,c,HUMAN);if(!flips.length)return;saveHistory();board=applyMove(board,{r,c,flips},HUMAN);lastMove=[r,c];hintMove=null;sfx("move");if(flips.length)sfx("flip");if(extraMoves>0){extraMoves--;if(movesFor(board,HUMAN).length){current=HUMAN;$("statusText").textContent="捷足先登！再下一顆棋子！";round++;render();return}else showToast("沒有第二個合法位置，額外回合結束。")}finishTurn(HUMAN)}
function finishTurn(previous){const next=-previous;let nextMoves=movesFor(board,next),sameMoves=movesFor(board,previous);if(nextMoves.length){current=next}else if(sameMoves.length){current=previous;showToast(next===AI?"電腦無棋可下，跳過回合！":"你沒有合法位置，跳過回合！")}else{endGame();return}if(current===AI){busy=true;$("statusText").textContent="ARCADE AI 正在思考…";render();const delay=settings.difficulty==="easy"?350:650;setTimeout(aiMove,delay)}else{$("statusText").textContent="輪到你了，選擇下一步！";round++;render()}}
function aiMove(){if(gameOver)return;const m=chooseAiMove(board,AI);if(!m){busy=false;current=HUMAN;finishTurn(AI);return}saveHistory();board=applyMove(board,m,AI);lastMove=[m.r,m.c];busy=false;hintMove=null;sfx("move");if(m.flips.length)sfx("flip");finishTurn(AI)}
function evaluate(b,p){let s=0,h=0,a=0;for(let r=0;r<8;r++)for(let c=0;c<8;c++){if(b[r][c]===p){s+=WEIGHTS[r][c];h++}else if(b[r][c]===-p){s-=WEIGHTS[r][c];a++}}const mobility=movesFor(b,p).length-movesFor(b,-p).length;const empties=64-h-a;s+=mobility*8;s+=empties<14?(h-a)*4:(h-a)*.4;return s}
function minimax(b,p,d,alpha,beta,root){const moves=movesFor(b,p);if(d===0||(!moves.length&&!movesFor(b,-p).length))return evaluate(b,root);if(!moves.length)return minimax(b,-p,d-1,alpha,beta,root);const max=p===root;let best=max?-Infinity:Infinity;for(const m of moves){const val=minimax(applyMove(b,m,p),-p,d-1,alpha,beta,root);if(max){best=Math.max(best,val);alpha=Math.max(alpha,best)}else{best=Math.min(best,val);beta=Math.min(beta,best)}if(beta<=alpha)break}return best}
function chooseAiMove(b,p){const moves=movesFor(b,p);if(!moves.length)return null;if(settings.difficulty==="easy")return moves[Math.floor(Math.random()*moves.length)];const depth=settings.difficulty==="hard"?2:4;let best=null,score=-Infinity;for(const m of moves){const v=minimax(applyMove(b,m,p),-p,depth-1,-Infinity,Infinity,p);if(v>score){score=v;best=m}}return best}
function showHint(){if(!settings.hint||gameOver||busy||current!==HUMAN)return;const moves=movesFor(board,HUMAN);if(!moves.length){showToast("目前沒有合法位置。");return}hintMove=moves.reduce((best,m)=>{const val=evaluate(applyMove(board,m,HUMAN),HUMAN);return !best||val>best.val?{...m,val}:best},null);render();$("statusText").textContent="提示已標示：粉紅色框線是建議位置。";sfx("skill")}
function useSkill(type){
 if(settings.mode!=="skill"||gameOver||busy||current!==HUMAN||skillsUsed[type])return;
 if(type==="double"){
  if(!movesFor(board,HUMAN).length){showToast("目前沒有合法位置，無法使用。");return}
  skillsUsed.double=true;extraMoves=1;
  $("statusText").textContent="捷足先登啟動！本回合可額外落子一次。";
  showToast("技能發動：本回合可以多下一顆！");
 }
 if(type==="undo"){
  if(!history.length){showToast("還沒有可以悔棋的步驟！");return}
  const previous=history.pop();restoreState(previous);skillsUsed.undo=true;current=HUMAN;busy=false;gameOver=false;
  $("statusText").textContent="時光倒流！已撤銷上一手棋。";
  showToast("悔到過去：已回到上一手之前！");
 }
 if(type==="invert"){
  if(!board.some(row=>row.some(v=>v!==EMPTY))){showToast("目前棋盤沒有棋子。");return}
  saveHistory();board=board.map(row=>row.map(v=>-v));skillsUsed.invert=true;lastMove=null;hintMove=null;
  $("statusText").textContent="顛倒是非！棋盤上的雙方棋子已全部交換。";
  showToast("顛倒是非：雙方棋子已交換！");
 }
 sfx("skill");render();playSkillAnimation(type);
}
function endGame(){gameOver=true;busy=false;const{h,a}=count();let title=h>a?"YOU WIN!":h<a?"AI WINS!":"DRAW GAME";$("resultTitle").textContent=title;$("resultMessage").textContent=`${settings.name} ${h} : ${a} ARCADE AI。${h>a?"漂亮的策略！你成功掌握棋盤。":h<a?"這次惜敗，再挑戰一次吧！":"勢均力敵！再來一局分勝負。"}`;render();sfx("end");setTimeout(()=>$("resultDialog").showModal(),350)}
setupEvents();
setTimeout(()=>{if(!$("bootScreen").classList.contains("hidden"))showMenu()},3300);
})();