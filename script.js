
// =====================================
// KNIGHT QUEST
// 本格2D横スクロールアクション
// =====================================

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;
const WORLD_WIDTH = 2400;

const ui = {
  world: document.getElementById("world"),
  hp: document.getElementById("hp"),
  coins: document.getElementById("coins"),
  score: document.getElementById("score"),
  message: document.getElementById("message"),
  overlay: document.getElementById("overlay"),
  title: document.getElementById("overlay-title"),
  text: document.getElementById("overlay-text"),
  button: document.getElementById("start-button")
};

const stages = [
  {name:"GREEN FIELDS", sky:"#79c9e9", ground:"#79533b", grass:"#55ad45", mountain:"#639b83"},
  {name:"DARK CAVE", sky:"#292c55", ground:"#51435e", grass:"#7772a0", mountain:"#45436f"},
  {name:"LAVA VOLCANO", sky:"#642e37", ground:"#57382f", grass:"#d46b35", mountain:"#9d4540"},
  {name:"DEMON CASTLE", sky:"#29203d", ground:"#49344d", grass:"#76517e", mountain:"#513b70"}
];

let player;
let platforms;
let blocks;
let enemies;
let coins;
let particles;
let boss;

let stageIndex = 0;
let camera = 0;
let totalCoins = 0;
let score = 0;
let gameState = "title";
let frame = 0;
let keys = {};

function makePlayer() {
  return {
    x: 70, y: 300,
    w: 28, h: 42,
    vx: 0, vy: 0,
    speed: 3.5,
    jumpPower: 11.5,
    hp: 100,
    maxHp: 100,
    lives: 3,
    facing: 1,
    grounded: false,
    jumping: false,
    attacking: 0,
    attackCooldown: 0,
    invincible: 0,
    anim: 0
  };
}

function makeStage() {
  platforms = [
    {x:0,y:390,w:500,h:60},
    {x:570,y:390,w:480,h:60},
    {x:1120,y:390,w:450,h:60},
    {x:1640,y:390,w:760,h:60},

    {x:260,y:315,w:120,h:18},
    {x:430,y:260,w:120,h:18},
    {x:700,y:320,w:130,h:18},
    {x:920,y:270,w:120,h:18},
    {x:1200,y:315,w:120,h:18},
    {x:1440,y:260,w:140,h:18},
    {x:1770,y:320,w:130,h:18}
  ];

  blocks = [
    {x:340,y:210,w:36,h:36,used:false},
    {x:376,y:210,w:36,h:36,used:false},
    {x:810,y:220,w:36,h:36,used:false},
    {x:1260,y:210,w:36,h:36,used:false},
    {x:1840,y:220,w:36,h:36,used:false}
  ];

  enemies = [
    makeEnemy(390,355,330,480),
    makeEnemy(760,355,650,950),
    makeEnemy(1350,355,1200,1500),
    makeEnemy(1810,355,1680,1950)
  ];

  coins = [
    {x:285,y:275,taken:false},
    {x:320,y:275,taken:false},
    {x:455,y:220,taken:false},
    {x:490,y:220,taken:false},
    {x:720,y:280,taken:false},
    {x:950,y:230,taken:false},
    {x:1230,y:275,taken:false},
    {x:1470,y:220,taken:false},
    {x:1810,y:280,taken:false}
  ];

  // 最終ステージだけボスが登場
  boss = stageIndex === 3 ? {
    x:2080, y:300, w:90, h:90,
    hp:300, maxHp:300,
    direction:-1,
    cooldown:0,
    alive:true
  } : null;

  camera = 0;
}

function makeEnemy(x,y,min,max) {
  return {
    x,y,w:30,h:34,
    min,max,
    speed:1.3,
    direction:1,
    hp:2,
    alive:true,
    anim:0
  };
}

function startGame() {
  player = makePlayer();
  stageIndex = 0;
  totalCoins = 0;
  score = 0;
  makeStage();
  gameState = "playing";
  ui.overlay.classList.add("hidden");
  ui.message.textContent = "冒険を始めよう！";
  updateUI();
}

function updateUI() {
  ui.world.textContent = (stageIndex + 1) + "-1";
  ui.hp.textContent = player.hp + " / " + player.maxHp;
  ui.coins.textContent = totalCoins;
  ui.score.textContent = score;
}

function showOverlay(title,text,button) {
  ui.title.textContent = title;
  ui.text.textContent = text;
  ui.button.textContent = button;
  ui.overlay.classList.remove("hidden");
}

function nextStage() {
  if (stageIndex >= 3) {
    gameState = "victory";
    showOverlay(
      "LEGENDARY HERO!",
      "魔王を倒し、王国に平和が戻った！<br>最終スコア：" + score,
      "もう一度冒険する"
    );
    return;
  }

  stageIndex++;
  player.x = 70;
  player.y = 300;
  player.vx = 0;
  player.vy = 0;
  player.hp = player.maxHp;
  player.invincible = 90;

  makeStage();
  updateUI();

  ui.message.textContent =
    "WORLD " + (stageIndex + 1) + " : " + stages[stageIndex].name;
}

function rects(a,b) {
  return a.x < b.x+b.w &&
    a.x+a.w > b.x &&
    a.y < b.y+b.h &&
    a.y+a.h > b.y;
}

function gainScore(amount) {
  score += amount;
  updateUI();
}

function addParticles(x,y,color,count=8) {
  for (let i=0;i<count;i++) {
    particles.push({
      x,y,
      vx:(Math.random()-.5)*5,
      vy:-Math.random()*5,
      life:30,
      color
    });
  }
}

function hurtPlayer(amount) {
  if (player.invincible > 0 || gameState !== "playing") return;

  player.hp -= amount;
  player.invincible = 75;
  player.vy = -5;

  addParticles(player.x+14,player.y+20,"#ff6969",8);

  if (player.hp <= 0) {
    player.lives--;

    if (player.lives <= 0) {
      player.hp = 0;
      gameState = "gameover";
      showOverlay("GAME OVER","騎士の冒険はここで終わった。<br>スコア："+score,"もう一度挑戦");
    } else {
      player.hp = player.maxHp;
      player.x = Math.max(70,player.x-150);
      player.y = 250;
      player.vx = 0;
      player.vy = 0;
      ui.message.textContent = "残りライフ：" + player.lives;
    }
  }

  updateUI();
}

function attack() {
  if (gameState !== "playing") return;
  if (player.attackCooldown > 0) return;

  player.attacking = 13;
  player.attackCooldown = 25;

  const sword = {
    x:player.facing === 1 ? player.x+player.w : player.x-35,
    y:player.y+10,
    w:38,
    h:25
  };

  enemies.forEach(e => {
    if (!e.alive || !rects(sword,e)) return;

    e.alive = false;
    gainScore(100);
    addParticles(e.x+15,e.y+15,"#64ed9b",12);
    ui.message.textContent = "敵を倒した！ +100";
  });

  if (boss && boss.alive && rects(sword,boss)) {
    boss.hp -= 25;
    addParticles(boss.x+40,boss.y+40,"#ffca72",10);

    if (boss.hp <= 0) {
      boss.hp = 0;
      boss.alive = false;
      gainScore(1000);
      ui.message.textContent = "ドラゴンを倒した！";
    }
  }
}

function update() {
  if (gameState !== "playing") return;

  frame++;
  player.anim++;

  if (player.attackCooldown > 0) player.attackCooldown--;
  if (player.attacking > 0) player.attacking--;
  if (player.invincible > 0) player.invincible--;

  // 左右移動
  let direction = 0;

  if (keys.ArrowLeft || keys.a) direction--;
  if (keys.ArrowRight || keys.d) direction++;

  player.vx = direction * player.speed;

  if (direction !== 0) player.facing = direction;

  player.x += player.vx;
  player.x = Math.max(0,Math.min(WORLD_WIDTH-player.w,player.x));

  // 重力
  const oldY = player.y;
  player.vy += 0.55;
  player.vy = Math.min(player.vy,13);
  player.y += player.vy;
  player.grounded = false;

  // 足場との衝突
  for (const p of platforms) {
    if (
      player.x+player.w > p.x &&
      player.x < p.x+p.w &&
      oldY+player.h <= p.y &&
      player.y+player.h >= p.y &&
      player.vy >= 0
    ) {
      player.y = p.y-player.h;
      player.vy = 0;
      player.grounded = true;
    }
  }

  // ブロックとの衝突
  for (const b of blocks) {
    if (
      player.x+player.w > b.x &&
      player.x < b.x+b.w &&
      oldY >= b.y+b.h &&
      player.y <= b.y+b.h &&
      player.vy < 0
    ) {
      player.y = b.y+b.h;
      player.vy = 0;

      if (!b.used) {
        b.used = true;
        totalCoins++;
        gainScore(50);
        addParticles(b.x+18,b.y,"#ffd65a",10);
        ui.message.textContent = "ブロックからコインが出た！";
      }
    }
  }

  // 落下
  if (player.y > H+80) {
    hurtPlayer(100);

    if (gameState === "playing") {
      player.x = Math.max(70,player.x-120);
      player.y = 230;
      player.vy = 0;
    }
  }

  // 敵の移動
  enemies.forEach(e => {
    if (!e.alive) return;

    e.anim++;
    e.x += e.speed*e.direction;

    if (e.x < e.min || e.x > e.max) {
      e.direction *= -1;
    }

    if (!rects(player,e)) return;

    // 上から踏んだら倒す
    if (player.vy > 0 && player.y+player.h-e.y < 18) {
      e.alive = false;
      player.vy = -8;
      gainScore(150);
      addParticles(e.x+15,e.y,"#70f49c",10);
      ui.message.textContent = "敵を踏みつけた！ +150";
    } else {
      hurtPlayer(20);
    }
  });

  // コイン
  coins.forEach(c => {
    if (c.taken) return;

    const coinBox = {x:c.x-9,y:c.y-9,w:18,h:18};

    if (rects(player,coinBox)) {
      c.taken = true;
      totalCoins++;
      gainScore(50);
      addParticles(c.x,c.y,"#ffe56b",7);
      ui.message.textContent = "コイン GET！";
    }
  });

  // ボス
  if (boss && boss.alive) {
    if (player.x > 1850) {
      boss.x += boss.x > player.x ? -1.1 : 1.1;
      boss.x = Math.max(1920,Math.min(2240,boss.x));
    }

    boss.cooldown--;

    if (rects(player,boss) && boss.cooldown <= 0) {
      hurtPlayer(25);
      boss.cooldown = 75;
    }
  }

  // ステージのゴール
  if (player.x > 2320 && (!boss || !boss.alive)) {
    nextStage();
  }

  // カメラ
  camera = Math.max(0,Math.min(
    WORLD_WIDTH-W,
    player.x-W*0.35
  ));

  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.15;
    p.life--;
  });

  particles = particles.filter(p => p.life>0);

  updateUI();
}

// =====================================
// 描画
// =====================================

function box(x,y,w,h,color) {
  ctx.fillStyle = color;
  ctx.fillRect(
    Math.round(x-camera),
    Math.round(y),
    w,h
  );
}

function drawBackground() {
  const s = stages[stageIndex];

  ctx.fillStyle = s.sky;
  ctx.fillRect(0,0,W,H);

  // 太陽・月
  ctx.fillStyle = stageIndex === 2 ? "#ff9b47" : "#ffe99b";
  ctx.fillRect(650,65,45,45);

  // 遠くの山
  for (let i=0;i<10;i++) {
    const x=i*330-(camera*.25%330);
    ctx.fillStyle=s.mountain;
    ctx.beginPath();
    ctx.moveTo(x,390);
    ctx.lineTo(x+160,160+(i%3)*30);
    ctx.lineTo(x+330,390);
    ctx.fill();
  }

  // 雲
  if (stageIndex === 0) {
    ctx.fillStyle="#f4ffff";
    for (let i=0;i<8;i++) {
      const x=(i*260-camera*.5%260);
      ctx.fillRect(x,90+(i%3)*35,65,15);
      ctx.fillRect(x+15,78+(i%3)*35,35,15);
    }
  }
}

function drawPlatforms() {
  const s=stages[stageIndex];

  platforms.forEach(p => {
    box(p.x,p.y,p.w,p.h,s.ground);
    box(p.x,p.y,p.w,10,s.grass);

    // 地面の模様
    for(let x=p.x+10;x<p.x+p.w;x+=40) {
      box(x,p.y+20,5,5,"#302e39");
      box(x+15,p.y+35,8,5,"#302e39");
    }
  });

  blocks.forEach(b => {
    box(b.x,b.y,b.w,b.h,b.used?"#8b7553":"#e9a33f");
    box(b.x+4,b.y+4,b.w-8,b.h-8,b.used?"#66543e":"#ffd66c");

    ctx.fillStyle="#533d2b";
    ctx.font="bold 22px monospace";
    ctx.fillText(b.used?"·":"?",b.x-camera+10,b.y+27);
  });
}

function drawKnight() {
  const x=Math.round(player.x-camera);
  const y=Math.round(player.y);
  const moving=Math.abs(player.vx)>0.1;
  const step=moving?Math.floor(player.anim/6)%2:0;

  if(player.invincible>0 && frame%8<4) return;

  ctx.save();

  if(player.facing===-1) {
    ctx.translate(x*2+player.w,0);
    ctx.scale(-1,1);
  }

  const px=player.facing===1?x:-x-player.w;

  // 足
  ctx.fillStyle="#342b40";
  ctx.fillRect(px+5,y+33+(step?2:0),8,9);
  ctx.fillRect(px+17,y+33+(step?0:2),8,9);

  // 鎧
  ctx.fillStyle="#527bba";
  ctx.fillRect(px+4,y+15,21,20);
  ctx.fillStyle="#9bb9d8";
  ctx.fillRect(px+7,y+18,15,12);

  // 腕
  ctx.fillStyle="#e0e4ed";
  ctx.fillRect(px+1,y+18,6,13);
  ctx.fillRect(px+22,y+18,6,13);

  // 顔
  ctx.fillStyle="#f1c59b";
  ctx.fillRect(px+7,y+5,16,13);

  // 兜
  ctx.fillStyle="#bbc9d9";
  ctx.fillRect(px+5,y,20,9);
  ctx.fillRect(px+8,y-4,14,5);

  // 兜の飾り
  ctx.fillStyle="#d94d50";
  ctx.fillRect(px+13,y-8,5,6);

  // 目
  ctx.fillStyle="#242438";
  ctx.fillRect(px+19,y+10,3,3);

  // 剣
  if(player.attacking>0) {
    ctx.fillStyle="#fff5be";
    ctx.fillRect(px+25,y+17,27,6);
    ctx.fillStyle="#b8c7e5";
    ctx.fillRect(px+32,y+12,18,5);
    ctx.fillStyle="#76502c";
    ctx.fillRect(px+29,y+21,5,12);
  } else {
    ctx.fillStyle="#d7e4f5";
    ctx.fillRect(px+25,y+19,6,21);
    ctx.fillStyle="#795333";
    ctx.fillRect(px+23,y+25,10,4);
  }

  ctx.restore();
}

function drawEnemies() {
  enemies.forEach(e => {
    if(!e.alive) return;

    const x=e.x-camera;

    // ゴブリン風の敵
    ctx.fillStyle="#399d60";
    ctx.fillRect(x+3,e.y+8,24,24);
    ctx.fillRect(x,e.y+18,30,16);

    ctx.fillStyle="#fff";
    ctx.fillRect(x+7,e.y+14,5,6);
    ctx.fillRect(x+19,e.y+14,5,6);

    ctx.fillStyle="#222";
    ctx.fillRect(x+9,e.y+16,2,3);
    ctx.fillRect(x+21,e.y+16,2,3);

    ctx.fillStyle="#493326";
    ctx.fillRect(x+5,e.y+30,8,4);
    ctx.fillRect(x+19,e.y+30,8,4);
  });
}

function drawCoins() {
  coins.forEach(c => {
    if(c.taken) return;

    const y=c.y+Math.sin(frame*.09+c.x)*3;

    ctx.fillStyle="#ad6c23";
    ctx.fillRect(c.x-camera-7,y-10,14,20);

    ctx.fillStyle="#ffe06c";
    ctx.fillRect(c.x-camera-5,y-9,10,18);

    ctx.fillStyle="#fff3ad";
    ctx.fillRect(c.x-camera-2,y-6,3,10);
  });
}

function drawBoss() {
  if(!boss || !boss.alive) return;

  const x=boss.x-camera;
  const y=boss.y;

  // ドラゴン
  ctx.fillStyle="#743e9d";
  ctx.fillRect(x+15,y+20,60,65);
  ctx.fillRect(x,y+35,90,35);

  // 翼
  ctx.fillStyle="#aa5bbd";
  ctx.fillRect(x-15,y+5,35,40);
  ctx.fillRect(x+70,y+5,35,40);

  // 角
  ctx.fillStyle="#e4c3a0";
  ctx.fillRect(x+20,y+2,8,17);
  ctx.fillRect(x+63,y+2,8,17);

  // 目
  ctx.fillStyle="#ffe35e";
  ctx.fillRect(x+23,y+30,10,8);
  ctx.fillRect(x+58,y+30,10,8);

  // HPバー
  ctx.fillStyle="#222";
  ctx.fillRect(240,22,320,22);
  ctx.fillStyle="#ed4056";
  ctx.fillRect(244,26,312*(boss.hp/boss.maxHp),14);

  ctx.fillStyle="white";
  ctx.font="14px monospace";
  ctx.fillText("DRAGON BOSS",350,17);
}

function drawGoal() {
  const x=2350-camera;

  box(x,270,8,120,"#e8d6ae");
  box(x+8,270,45,25,"#e34c56");
  box(x+8,295,25,25,"#fff0aa");
}

function drawParticles() {
  particles.forEach(p => {
    ctx.globalAlpha=Math.max(0,p.life/30);
    box(p.x,p.y,5,5,p.color);
  });

  ctx.globalAlpha=1;
}

function draw() {
  drawBackground();
  drawPlatforms();
  drawCoins();
  drawEnemies();
  drawBoss();
  drawGoal();
  drawKnight();
  drawParticles();

  // ステージ名
  ctx.fillStyle="white";
  ctx.font="bold 16px monospace";
  ctx.fillText(stages[stageIndex].name,15,28);

  // 残機
  ctx.fillStyle="white";
  ctx.font="13px monospace";
  ctx.fillText("LIVES: "+player.lives,15,48);
}

// =====================================
// 操作とゲームループ
// =====================================

document.addEventListener("keydown",e => {
  if(["ArrowLeft","ArrowRight","ArrowUp","Space"].includes(e.code)) {
    e.preventDefault();
  }

  keys[e.key.toLowerCase()]=true;
  keys[e.code]=true;

  if(gameState!=="playing") return;

  if(
    (e.code==="Space" || e.code==="ArrowUp" || e.key.toLowerCase()==="w") &&
    player.grounded
  ) {
    player.vy=-player.jumpPower;
    player.grounded=false;
  }

  if(e.key.toLowerCase()==="j") {
    attack();
  }

  if(e.key.toLowerCase()==="r") {
    startGame();
  }
});

document.addEventListener("keyup",e => {
  keys[e.key.toLowerCase()]=false;
  keys[e.code]=false;
});

ui.button.addEventListener("click",() => {
  startGame();
});

function loop() {
  if(gameState==="playing") {
    update();
  }

  if(gameState==="title") {
    // タイトル用の背景
    ctx.fillStyle="#293858";
    ctx.fillRect(0,0,W,H);
    ctx.fillStyle="#f8d67a";
    ctx.fillRect(620,80,50,50);
  } else {
    draw();
  }

  requestAnimationFrame(loop);
}

// 初期化
particles=[];
player=makePlayer();
makeStage();
updateUI();
loop();


