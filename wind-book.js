(()=>{
// 只改这里即可调整书的尺寸。比例越大，书越矮。
const BOOK_RATIO = 1.42;
const BOOK_WIDTH = 100; // 可用宽度的百分比
// 两个跨页的英文旁白。每行依次是左页和右页。
const lines=[
  ["", "What does wind look like?"],
  ["Does it look different depending", "on where it comes from?"]
];
const root=document.querySelector('#wind'),book=root.querySelector('.spread');
const [prev,next]=root.querySelectorAll('button');
const style=document.createElement('style');
style.textContent=`#wind .spread{aspect-ratio:${BOOK_RATIO}}
#wind .desk{width:${BOOK_WIDTH}%;box-sizing:border-box;margin:auto}
`+ `#wind .paper img{width:200%;max-width:none;height:100%;top:0;left:0;mix-blend-mode:multiply}
#wind .right .paper img{left:-100%}
#wind .voice{position:absolute;text-align:center;left:5%;width:90%;line-height:1.22;font:italic 4cqw/1.2 Georgia,serif;color:var(--ink);text-wrap:balance}
#wind .opening{top:13%}
#wind .closing{bottom:8%;font-size:3.5cqw}
#wind .closing{font-size:2.62cqw;bottom:6.5%;white-space:nowrap}
#wind .leaf:not(.right) .closing{text-align:right;left:2%;width:94%}
#wind .right .closing{text-align:left;left:4%;width:94%}
#wind .opening{top:15%;width:86%;left:7%;transform:rotate(-3deg);border:0;border-radius:50%;padding:7% 4%;box-sizing:border-box;background:transparent}
#wind .paper img{object-fit:contain}
#wind .voice{color:#38302b}
#wind .opening svg+svg{max-width:69%;margin:-2% auto 0}
#wind .closing{transform:rotate(-1deg)}
#wind .right .closing{transform:rotate(1deg)}
`;
document.head.append(style);
// 小猫的手写字，每个字母用圆头笔单独勾画
function lettering(s,n){
 const glyph={
 W:[18,'M1 3Q2 10 5 18Q8 13 9 6Q10 14 13 18Q17 8 17 2'],
 D:[13,'M2 3L2 18M1 3C15 -2 17 17 2 18'],
 a:[10,'M8 10C4 5 0 12 2 16Q4 20 8 13L9 18'],
 c:[9,'M8 10C6 6 1 10 1 14Q2 20 8 16'],
 d:[10,'M8 10C3 6 0 13 2 16Q5 20 8 13M9 2Q8 12 9 18'],
 e:[10,'M2 14Q11 13 8 9C5 6 0 12 2 16Q4 20 9 16'],
 f:[8,'M3 18Q2 -1 8 3M1 10L7 9'],
 g:[10,'M8 10C2 5 -1 16 4 17Q7 17 9 10C10 21 6 26 1 22'],
 h:[10,'M2 2L1 18Q6 1 9 17'],
 i:[4,'M2 9L2 17M2 4L2 4.6'],
 k:[10,'M2 2L2 18M9 8L2 13 9 18'],
 l:[5,'M2 2Q1 18 4 18'],
 m:[15,'M1 9L1 18Q4 1 7 17Q12 1 14 18'],
 n:[10,'M1 9L1 18Q7 0 9 17'],
 o:[10,'M6 9C1 7 -1 18 5 18C10 18 11 9 6 9Z'],
 p:[10,'M2 9L1 23M2 12C8 2 14 17 3 17'],
 r:[8,'M1 9L2 18Q2 9 7 9'],
 s:[9,'M8 9C4 7 -2 12 5 13S7 20 1 17'],
 t:[8,'M4 4Q2 21 7 17M1 10L7 9'],
 w:[14,'M1 9Q4 26 7 11Q10 25 13 8'],
 '?':[10,'M1 6C3 -1 14 3 7 10Q4 12 5 14M5 18v.4']
 };
 let x=1;
 const paths=Array.from(s,(ch,i)=>{
  if(ch===' '){x+=6;return ''}
  const glyphData=glyph[ch];
  if(!glyphData)return '';
  const [width,d]=glyphData;
  const line='<path transform="translate('+x+' '+(.65*Math.sin(i*1.8))+') rotate('+(4*Math.sin(i*2.4))+' 5 13)" d="'+d+'"/>';
  x+=width+1.9;
  return line
 }).join('');
 return '<svg aria-hidden="true" viewBox="0 0 '+(x+2)+' 27" style="display:block;width:100%;height:auto" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" fill="none">'+paths+'</svg>'
}

const art=loadArt();
const sheets=lines.map((words,n)=>[0,1].map(side=>{
 const page=document.createElement('div');
 page.className='leaf '+(side?'right':'left');
 page.innerHTML='<div class="paper"><img draggable="false" alt=""><div class="voice"></div></div>';
 const voice=page.querySelector('.voice');
 voice.classList.add(n?'closing':'opening');
 voice.textContent=words[side];
 if(words[side] && [...words[side]].every(c=>' WDacdefghiklmnoprstw?'.includes(c))){
   voice.setAttribute?.('aria-label',words[side]);
   voice.innerHTML=words[side]==='What does wind look like?'?lettering('What does wind')+lettering('look like?'):lettering(words[side]);
 }
 page.querySelector('img').src=art[n];
 return page;
}));
let pos=0,busy=false;
function display(n){
 pos=n;book.replaceChildren(...sheets[n]);prev.disabled=n===0;
 next.textContent=n===lines.length-1?'Read again ↺':'Next →';
 root.querySelector('span').textContent=(n+1)+' / '+lines.length;book.setAttribute('aria-label',lines[n].join(' ').trim());
}
// 翻页设置：时间单位为毫秒，数值越大越慢
const TURN_MS = 1050;
const CURL = 1.15; // 纸张弯曲程度，建议 0.7 到 1.5
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
let drag=null, motion=null;
function prepare(n,corner){
 const dir=n>pos?1:-1,side=dir===1?1:0;
 const front=sheets[pos][side],back=sheets[n][1-side];
 // 书脊固定在正中。左右各留 4% 给静止的书页边缘。
 const spine=book.clientWidth/2;
 const W=spine*.96,N=56,w=W/N;
 front.replaceWith(sheets[n][side]);
 const shadow=document.createElement('div');
 shadow.className='cast';book.append(shadow);
 const strips=Array.from({length:N},(_,i)=>{
  const cut=document.createElement('div');cut.className='slice';cut.setAttribute('aria-hidden','true');
  const a=front.cloneNode(true),b=back.cloneNode(true);
  a.style.width=b.style.width=W+'px';cut.style.width=w+1+'px';
  a.style.left=-(side?i:N-i-1)*w+'px';b.style.left=-(side?N-i-1:i)*w+'px';
  cut.append(a,b);book.append(cut);return {cut,a,b}
 });
 motion={n,paint(t){
  const lift=Math.sin(Math.PI*t),tilt=corner*lift;
  let x=0,z=0;
  strips.forEach(({cut,a,b},i)=>{
   const u=(i+.5)/N;
   // 外缘先抬起，中缝保持固定；接近落下时逐渐展平。
   const angle=Math.PI*t+CURL*lift*(u-.5);
   const xx=x+dir*w*Math.cos(angle),zz=z+w*Math.sin(angle);
   const scale=1/(1-.13*zz/W);
   const left=x/(1-.13*z/W),right=xx*scale;
   const flip=(right-left)*dir<0;
   a.style.visibility=flip?'hidden':'visible';b.style.visibility=flip?'visible':'hidden';
   cut.style.filter='brightness('+(1-.29*Math.sin(angle)-.06*(1-u)**5)+')';
   const skew=-dir*tilt*u*.055;
   const shift=-tilt*u*u*W*.045;
   const dx=spine+Math.min(left,right);
   cut.style.zIndex=5+i;
   cut.style.transform='matrix('+[(Math.abs(right-left)+.75)/(w+1),0,skew,scale,dx,shift].join(',')+')';
   x=xx;z=zz;
  });
  shadow.style.opacity=.19*lift;
  shadow.style.transform='translateX('+(x*.56)+'px) scaleX('+(1+lift*2)+')';
 }};
}
function settle(from,to){
 busy=true;
 const start=performance.now(),duration=TURN_MS*Math.max(.2,Math.abs(to-from));
 function frame(time){
  const f=Math.min(1,Math.max(0,(time-start)/duration));
  if(f>=1){display(to?motion.n:pos);motion=null;busy=false;return}
  const ease=from===0?f*f*(3-2*f):1-(1-f)**3;
  motion.paint(from+(to-from)*ease);requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
function turn(n){
 if(busy||drag||n===pos||n<0||n>=lines.length)return;
 if(reduce()){display(n);return}
 prepare(n,.75);settle(0,1)
}
prev.onclick=()=>turn(pos-1);next.onclick=()=>turn((pos+1)%lines.length);
book.onpointerdown=e=>{
 if(busy||drag||e.button!==0)return;
 const box=book.getBoundingClientRect();
 const dir=e.clientX>box.left+box.width/2?1:-1;
 if(!sheets[pos+dir])return;
 drag={id:e.pointerId,x:e.clientX,dir,t:0,moved:false,corner:2*(e.clientY-box.top)/box.height-1};
 book.setPointerCapture(e.pointerId)
};
book.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const dist=(drag.x-e.clientX)*drag.dir;
 if(!drag.moved&&Math.abs(dist)<5)return;
 drag.moved=true;
 drag.t=Math.min(1,Math.max(0,dist/(book.clientWidth*.77)));
 if(reduce())return;
 if(!motion)prepare(pos+drag.dir,drag.corner);
 motion.paint(drag.t)
};
function release(e,cancel){
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag;drag=null;
 const done=!cancel&&(!d.moved||d.t>.33);
 if(motion)settle(d.t,done?1:0);
 else if(done)turn(pos+d.dir)
}
book.onpointerup=e=>release(e,false);
book.onpointercancel=book.onlostpointercapture=e=>release(e,true);
root.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();turn(pos+(e.key==='ArrowRight'?1:-1))}};
display(0);

// 漫画角色和场景。坐标系为 1200 × 840。
// 两幅跨页插画。小猫的耳朵、面罩和前爪分别绘制。
function loadArt(){
 const dark='#292523',white='#fff',gray='#ded9d1';
 const p=(d,fill='none',w=4)=>'<path d="'+d+'" fill="'+fill+'" stroke-width="'+w+'"/>';
 const g=(t,s)=>'<g transform="'+t+'">'+s+'</g>';
 const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="none"/>';
 const svg=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="840" viewBox="0 0 1200 840"><g stroke="#292523" stroke-linejoin="round" stroke-linecap="round" fill="none">'+s+'</g></svg>');
 const leaf=p('M-27 3Q-10 -25 28 -5Q11 20 -27 3Z',gray,3)+p('M-38 6Q-16 0 10 -3','none',2);
 const ears=p('M-86 -16L-104 -95Q-74 -87 -38 -56M39 -58Q77 -85 97 -94L85 -12',dark);
 const eye=(x,y)=>dot(x,y,16,white)+dot(x+3,y-3,13,'#100f0e')+dot(x+8,y-9,4,white);
 const face=ears+
 p('M-84 -35Q-61 -79 0 -73Q66 -77 86 -27L96 -4 89 -6Q107 32 81 51L87 56Q11 93 -64 62Q-109 46 -96 13L-104 17Z',white)+
 p('M-83 9Q-75 -19 -47 -26Q-28 -54 -8 -42L0 -52Q31 -51 48 -28Q76 -25 83 2Q89 42 46 42Q20 35 13 12L-8 -36Q-10 -7 -8 7L-11 18Q-20 39 -11 44Q-43 68 -71 40Z','#49423f',0)+
 eye(-36,0)+eye(39,-1)+
 p('M-10 20Q-4 16 10 20L1 28Z',dark,2)+p('M1 27q0 9 -9 9M1 27q1 8 10 7','none',2.5)+
 p('M-52 27l-69 1m70 9 -60 17M54 23l66 -9M54 32l67 10','none',2.5);
 const paws=p('M-56 142Q-50 190 -46 229L-4 231 0 193 6 231 47 230 55 141 17 164 1 149 -11 172Z',dark,2)+
 p('M-44 218C-68 243 -48 249 -8 245Q5 244 -5 221Z M7 222Q-6 248 17 246Q68 249 46 220Z',white,3)+p('M-32 236l-2 9m15 -8 -1 8m42 -9 1 9m13 -9 2 9','none',2);
 const fur=p('M-75 32Q-99 69 -90 113L-97 108Q-151 236 -88 238H79Q140 234 94 112L87 118Q99 75 67 30',gray)+p('M-83 45Q-111 100 -77 130L-83 134Q-39 162 -14 163L0 190 13 158Q70 149 82 111L76 117Q98 59 68 40',white,3);
 const first=p('M106 707Q308 704 501 708','none',3)+
 g('translate(321 399) scale(1.23)',fur+p('M-80 202C-141 244 -164 188 -148 162C-126 124 -170 125 -180 175Q-189 260 -74 233Z',dark)+paws+g('translate(8 -1) rotate(-13)',face))+
 g('translate(439 249) rotate(-31)',leaf)+p('M491 230C661 157 772 432 953 377C1068 343 977 247 915 320C855 396 1039 478 1165 392M591 261Q663 294 697 337M815 443Q879 471 945 456','none',3)+p('M430 211l-2 -18m26 19 9 -15','none',3);
 const rear=ears+p('M-85 -33Q-41 -84 33 -65Q87 -55 95 0L103 18 93 16Q98 44 69 59Q90 77 84 113L92 102Q131 222 78 233Q0 246 -86 232Q-128 221 -90 110L-84 117Q-90 79 -63 55Q-105 35 -94 3L-100 6Z',white)+
 p('M-86 192Q-58 126 -8 142Q39 125 79 178L87 193Q59 170 45 181Q-18 205 -86 192Z',gray,0)+
 p('M27 222Q110 240 158 206C192 180 213 217 166 238Q114 266 25 244Q9 237 27 222Z',dark);
 const tree=p('M0 0l-5 -70M-5 -31l-24 -23M-6 -50l18 -22')+p('M-30 -50Q-58 -55 -36 -84Q-55 -117 -19 -117Q4 -150 17 -116Q53 -108 33 -78Q47 -47 10 -50', 'none',3);
 const second=p('M34 433Q314 428 594 434Q724 432 842 376T1174 377M36 657Q322 673 437 592T731 514Q890 478 1168 531','none',4)+
 p('M78 510q26 15 50 -4q26 16 54 0M201 566q22 14 45 0t43 0M346 483q25 14 45 0t46 0M77 592q14 9 33 0M102 312q18 -10 29 6q12 -18 30 -15','none',3)+
 g('translate(1044 411) rotate(-10)',tree)+g('translate(952 415) scale(.68)',tree)+
 p('M45 202C209 134 186 331 358 280C429 259 379 202 350 243S435 330 514 278M90 180Q150 167 184 205M1154 215C1044 205 1018 305 899 268Q836 237 794 269M1072 232q-41 38 -85 54','none',3)+
 g('translate(454 230) rotate(22) scale(.7)',leaf)+g('translate(785 292) rotate(153) scale(.65)',leaf)+
 g('translate(503 436) scale(.88)',rear)+p('M350 648q89 -7 195 1m134 -4 76 4M748 605l-6 -19m13 17 8 -12','none',3);
 return [svg(first),svg(second)]
}

})();