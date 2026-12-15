(() => {
  "use strict";
  const SIZE = 8, EMPTY = 0, BLACK = 1, WHITE = -1;
  const DIRS = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  const WEIGHTS = [
    [120,-25,20,5,5,20,-25,120],[-25,-45,-5,-5,-5,-5,-45,-25],
    [20,-5,15,3,3,15,-5,20],[5,-5,3,3,3,3,-5,5],
    [5,-5,3,3,3,3,-5,5],[20,-5,15,3,3,15,-5,20],
    [-25,-45,-5,-5,-5,-5,-45,-25],[120,-25,20,5,5,20,-25,120]
  ];
  let board, current, busy, gameOver, lastMove, audioCtx, musicTimer, musicOn=true, soundOn=true, musicStep=0;
  const $ = id => document.getElementById(id);
  const boardEl = $("board");

  function initialBoard(){
    const b=Array.from({length:SIZE},()=>Array(SIZE).fill(EMPTY));
    b[3][3]=WHITE;b[3][4]=BLACK;b[4][3]=BLACK;b[4][4]=WHITE;return b;
  }
  function inside(r,c){return r>=0&&r<8&&c>=0&&c<8}
  function flipsFor(b,r,c,player){
    if(!inside(r,c)||b[r][c]!==EMPTY)return [];
    const result=[];
    for(const [dr,dc] of DIRS){
      let rr=r+dr,cc=c+dc,line=[];
      while(inside(rr,cc)&&b[rr][cc]===-player){line.push([rr,cc]);rr+=dr;cc+=dc}
      if(line.length&&inside(rr,cc)&&b[rr][cc]===player)result.push(...line);
    }
    return result;
  }
  function movesFor(b,player){
    const moves=[];
    for(let r=0;r<8;r++)for(let c=0;c<8;c++){const flips=flipsFor(b,r,c,player);if(flips.length)moves.push({r,c,flips})}
    return moves;
  }
  function count(b){let black=0,white=0;for(const row of b)for(const v of row){if(v===BLACK)black++;if(v===WHITE)white++}return {black,white}}
  function playTone(freq,duration=.09,type="sine",volume=.035,delay=0){
    if(!soundOn)return;const ctx=getAudio();if(!ctx)return;
    const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type;osc.frequency.value=freq;
    gain.gain.setValueAtTime(0.0001,ctx.currentTime+delay);gain.gain.exponentialRampToValueAtTime(volume,ctx.currentTime+delay+.01);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+delay+duration);
    osc.connect(gain);gain.connect(ctx.destination);osc.start(ctx.currentTime+delay);osc.stop(ctx.currentTime+delay+duration+.02);
  }
  function getAudio(){try{if(!audioCtx)audioCtx=new(window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==="suspended")audioCtx.resume();return audioCtx}catch(e){return null}}
  function sfx(kind){if(kind==="place")playTone(420,.07,"triangle",.045);if(kind==="flip"){playTone(620,.06,"sine",.025);playTone(820,.07,"sine",.02,.06)}if(kind==="win"){[523,659,784].forEach((f,i)=>playTone(f,.22,"sine",.04,i*.16))}}
  function startMusic(){
    stopMusic();if(!musicOn)return;
    const melody=[261.63,329.63,392,329.63,293.66,349.23,440,349.23,220,293.66,349.23,293.66,246.94,329.63,392,329.63];
    musicTimer=setInterval(()=>{if(!musicOn)return;const f=melody[musicStep++%melody.length];playTone(f,.32,"sine",.009);if(musicStep%4===0)playTone(f/2,.45,"triangle",.006)},390);
  }
  function stopMusic(){if(musicTimer)clearInterval(musicTimer);musicTimer=null}
  function render(){
    const legal=(!gameOver&&!busy&&current===BLACK)?movesFor(board,BLACK):[];
    boardEl.innerHTML="";
    for(let r=0;r<8;r++)for(let c=0;c<8;c++){
      const cell=document.createElement("button");cell.className="cell";cell.type="button";cell.setAttribute("role","gridcell");cell.setAttribute("aria-label",`第${r+1}列第${c+1}行`);
      if(lastMove&&lastMove[0]===r&&lastMove[1]===c)cell.classList.add("last-move");
      if(board[r][c]!==EMPTY){const piece=document.createElement("span");piece.className=`piece ${board[r][c]===BLACK?"black":"white"}`;if(lastMove&&lastMove[0]===r&&lastMove[1]===c)piece.classList.add("flip");cell.append(piece)}
      else if(legal.some(m=>m.r===r&&m.c===c)){const dot=document.createElement("span");dot.className="legal-dot";cell.append(dot);cell.title="合法落子位置"}
      cell.disabled=gameOver||busy||current!==BLACK||board[r][c]!==EMPTY||!flipsFor(board,r,c,BLACK).length;
      cell.addEventListener("click",()=>humanMove(r,c));boardEl.append(cell);
    }
    updatePanel();
  }
  function updatePanel(){
    const {black,white}=count(board),total=black+white,bp=Math.round(black/total*100),wp=100-bp;
    $("blackScore").textContent=black;$("whiteScore").textContent=white;
    $("blackPercent").textContent=bp+"%";$("whitePercent").textContent=wp+"%";
    $("blackMeter").style.width=bp+"%";$("whiteMeter").style.width=wp+"%";
    $("blackTurn").classList.toggle("active",!gameOver&&current===BLACK);
    $("whiteTurn").classList.toggle("active",!gameOver&&current===WHITE);
    $("gameState").textContent=gameOver?"對局結束":busy?"電腦思考中":current===BLACK?"玩家回合":"電腦回合";
    $("statusText").textContent=gameOver?"本局已結束":busy?"電腦正在計算最佳位置…":current===BLACK?"請選擇棋盤上發光的位置落子":"輪到電腦思考";
    $("statusHint").textContent=`黑棋 ${black} · 白棋 ${white} · ${gameOver?"感謝遊玩":"黑棋先行"}`;
  }
  function applyMove(b,move,player){const next=b.map(row=>row.slice());next[move.r][move.c]=player;for(const [r,c] of move.flips)next[r][c]=player;return next}
  function humanMove(r,c){
    if(busy||gameOver||current!==BLACK)return;const flips=flipsFor(board,r,c,BLACK);if(!flips.length)return;
    board=applyMove(board,{r,c,flips},BLACK);lastMove=[r,c];sfx("place");if(flips.length)sfx("flip");advance(BLACK);
  }
  function advance(previous){
    const opponent=-previous,opponentMoves=movesFor(board,opponent),sameMoves=movesFor(board,previous);
    if(opponentMoves.length){current=opponent}else if(sameMoves.length){current=previous;$("statusText").textContent="對手沒有合法位置，自動跳過回合"}else{finish();return}
    busy=current===WHITE;render();
    if(busy)setTimeout(computerMove,420);
  }
  function computerMove(){
    if(gameOver)return;const move=chooseAiMove(board,WHITE,4);
    if(!move){busy=false;current=BLACK;advance(WHITE);return}
    board=applyMove(board,move,WHITE);lastMove=[move.r,move.c];sfx("place");if(move.flips.length)sfx("flip");busy=false;advance(WHITE);
  }
  function evaluate(b,player){
    let score=0,disc=0;for(let r=0;r<8;r++)for(let c=0;c<8;c++){if(b[r][c]===player){score+=WEIGHTS[r][c];disc++}else if(b[r][c]===-player){score-=WEIGHTS[r][c]}}
    const myMoves=movesFor(b,player).length,oppMoves=movesFor(b,-player).length;
    const {black,white}=count(b),discDiff=player===BLACK?black-white:white-black;
    const empties=64-black-white;
    score+= (myMoves-oppMoves)*7;
    score+= empties<14?discDiff*3:discDiff*.5;
    return score;
  }
  function minimax(b,player,depth,alpha,beta,rootPlayer,passed=false){
    const moves=movesFor(b,player);
    if(depth===0||(!moves.length&&!movesFor(b,-player).length))return evaluate(b,rootPlayer);
    if(!moves.length)return minimax(b,-player,depth-1,alpha,beta,rootPlayer,true);
    const maximizing=player===rootPlayer;let best=maximizing?-Infinity:Infinity;
    for(const move of moves){const value=minimax(applyMove(b,move,player),-player,depth-1,alpha,beta,rootPlayer);
      if(maximizing){best=Math.max(best,value);alpha=Math.max(alpha,best)}else{best=Math.min(best,value);beta=Math.min(beta,best)}
      if(beta<=alpha)break;
    }return best;
  }
  function chooseAiMove(b,player,depth){
    const moves=movesFor(b,player);let best=null,bestScore=-Infinity;
    for(const move of moves){const score=minimax(applyMove(b,move,player),-player,depth-1,-Infinity,Infinity,player);if(score>bestScore){bestScore=score;best=move}}
    return best;
  }
  function finish(){
    gameOver=true;busy=false;const {black,white}=count(board);const title=black>white?"恭喜你，獲得勝利！":black<white?"電腦獲勝":"平手！";
    $("modalTitle").textContent=title;$("modalMessage").textContent=`最終比分：黑棋 ${black} 比 ${white} 白棋。${black>white?"你的策略成功掌握了棋盤！":black<white?"再試一次，爭取控制角落與棋盤優勢。":"雙方勢均力敵！"}`;
    $("modalSymbol").textContent=black>white?"♛":black<white?"✦":"◇";render();sfx("win");setTimeout(()=>$("messageDialog").showModal(),350);
  }
  function reset(){board=initialBoard();current=BLACK;busy=false;gameOver=false;lastMove=null;$("messageDialog").close();render();$("statusText").textContent="請選擇棋盤上發光的位置落子"}
  $("restartBtn").addEventListener("click",reset);$("modalRestart").addEventListener("click",reset);
  $("helpBtn").addEventListener("click",()=>$("helpDialog").showModal());
  $("closeHelp").addEventListener("click",()=>$("helpDialog").close());$("closeHelp2").addEventListener("click",()=>$("helpDialog").close());
  $("soundToggle").addEventListener("click",()=>{soundOn=!soundOn;$("soundToggle").classList.toggle("off",!soundOn);$("soundToggle").querySelector("span").textContent=soundOn?"音效開啟":"音效關閉";if(soundOn)sfx("place")});
  $("musicToggle").addEventListener("click",()=>{musicOn=!musicOn;$("musicToggle").classList.toggle("off",!musicOn);$("musicToggle").querySelector("span").textContent=musicOn?"音樂開啟":"音樂關閉";if(musicOn){getAudio();startMusic()}else stopMusic()});
  document.addEventListener("pointerdown",()=>{if(musicOn&&audioCtx===undefined){getAudio();startMusic()}},{once:true});
  board=initialBoard();current=BLACK;busy=false;gameOver=false;lastMove=null;render();
  // Browsers require a user gesture before audio playback; begin the synthesized BGM after the first interaction.
  document.addEventListener("click",()=>{if(musicOn&&!musicTimer){getAudio();startMusic()}},{once:true});
})();