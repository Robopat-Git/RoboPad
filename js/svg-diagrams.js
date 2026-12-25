/* RoboPad Tutor Portal — Interactive SVG Visualisations & Worked-Solution Diagrams */
(function (root) {
  "use strict";
  root.ZofTutor = root.ZofTutor || {};

/* ---------- SVG helpers ---------- */
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function T(x,y,s,o){o=o||{};return '<text x="'+x+'" y="'+y+'" font-size="'+(o.size||15)+'" fill="'+(o.fill||"#1f2a44")+'" text-anchor="'+(o.anchor||"start")+'" font-weight="'+(o.w||600)+'"'+(o.italic?' font-style="italic"':'')+'>'+esc(s)+'</text>';}
function R(x,y,w,h,fill,o){o=o||{};return '<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+h+'" rx="'+(o.rx==null?4:o.rx)+'" fill="'+fill+'" stroke="'+(o.stroke||"#3a4a70")+'" stroke-width="'+(o.sw==null?1.5:o.sw)+'"'+(o.dash?' stroke-dasharray="'+o.dash+'"':'')+(o.cls?' class="'+o.cls+'"':'')+(o.data||'')+'/>';}
function L(x1,y1,x2,y2,o){o=o||{};return '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+(o.stroke||"#3a4a70")+'" stroke-width="'+(o.sw||2)+'"'+(o.dash?' stroke-dasharray="'+o.dash+'"':'')+'/>';}
function P(d,fill,o){o=o||{};return '<path d="'+d+'" fill="'+fill+'" stroke="'+(o.stroke||"#3a4a70")+'" stroke-width="'+(o.sw==null?1.5:o.sw)+'"'+(o.dash?' stroke-dasharray="'+o.dash+'"':'')+'/>';}
function SVG(w,h,inner,label){return '<svg viewBox="0 0 '+w+' '+h+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(label||"diagram")+'" font-family="-apple-system,Segoe UI,Roboto,Arial,sans-serif">'+inner+'</svg>';}
const C={blue:"#7fa6f5",blueD:"#3b6fe0",pink:"#ffb3cf",pinkD:"#e0528a",green:"#8fdcb3",greenD:"#1f9d62",amber:"#ffd27a",amberD:"#c9850c",purple:"#c3b4ff",purpleD:"#7a5af8",grey:"#e3e8f3",gone:"#f6d3d3",white:"#fff",shade:"#9db8f0",ink:"#1f2a44",red:"#d9485f"};

/* units row: draws n unit blocks, optionally clickable */
function units(x,y,n,uw,h,fill,o){o=o||{};let s="";for(let i=0;i<n;i++){const f=(o.tapped&&o.tapped.includes(i))?"#ffe08a":fill;s+=R(x+i*uw,y,uw,h,f,{stroke:o.stroke});if(o.label)s+=T(x+i*uw+uw/2,y+h/2+5,o.label,{anchor:"middle",size:o.ls||14});if(o.click)s+=R(x+i*uw,y,uw,h,"transparent",{stroke:"transparent",sw:0,data:' data-act="'+o.click+'" data-i="'+i+'" style="cursor:pointer"'});}return s;}

/* ---------- Q1 / Q7 bar models ---------- */
function barEqual(id,st){
  const q7=id===7, stage=q7?st.q7Stage:st.q1Stage, tapped=(q7?st.q7Tapped:st.q1Tapped).length>0;
  const A=q7?"Chloe":"Maya", B=q7?"Ryan":"Noah", gA=q7?18:24, gB=q7?27:72, u=q7?15:16, atFirst=q7?33:88;
  const x0=96, uw=78, h=42, yA=62, yB=146;
  const wA=q7?52:58;
  const eqX=q7 ? x0+uw+wA : x0+4*uw+wA;       // dashed "equal start" line
  let s="";
  s+=T(16,yA+27,A,{w:800})+T(16,yB+27,B,{w:800});
  if(stage===0){
    const w=eqX-x0;
    s+=R(x0,yA,w,h,C.blue)+R(x0,yB,w,h,C.pink);
    s+=T(eqX+12,yA+27,"?",{w:800})+T(eqX+12,yB+27,"?",{w:800});
    s+=L(eqX,yA-14,eqX,yB+h+14,{dash:"6 5",stroke:C.purpleD,sw:2.5});
    s+=T(eqX,yA-20,"Equal at first",{anchor:"middle",fill:C.purpleD,w:800});
    s+=T(380,228,"Both bars are the same length at the start. Click '2' to see what happens next.",{anchor:"middle",fill:"#5b6785"});
    return SVG(720,244,s,A+" and "+B+" bar model");
  }
  const uLab=tapped?("1u = "+u):null;
  const nA=q7?1:4;
  s+=units(x0,yA,nA,uw,h,tapped?"#ffe08a":C.blue,{click:q7?"q7tap":"q1tap"});
  s+=T(x0+nA*uw/2,yA+27,uLab||(nA+"u"),{anchor:"middle",w:800,fill:tapped?"#7a4f00":"#fff"});
  const ax=x0+nA*uw;
  s+=R(ax,yA,eqX-ax,h,C.gone,{dash:"6 4",stroke:C.red})+T((ax+eqX)/2,yA+27,"−"+gA,{anchor:"middle",fill:C.red,size:14,w:800});
  if(!q7){
    s+=units(x0,yB,1,uw,h,tapped?"#ffe08a":C.pink,{click:"q1tapB"});
    s+=T(x0+uw/2,yB+27,uLab||"1u",{anchor:"middle",w:800,fill:tapped?"#7a4f00":"#fff",size:tapped?13:15});
    s+=R(x0+uw,yB,eqX-x0-uw,h,C.gone,{dash:"6 4",stroke:C.red})+T((x0+uw+eqX)/2,yB+27,"−"+gB+" given away",{anchor:"middle",fill:C.red,size:14,w:800});
  } else {
    s+=units(x0,yB,4,uw,h,tapped?"#ffe08a":C.pink,{click:"q7tapB"});
    s+=T(x0+2*uw,yB+27,uLab?("4u = "+(4*u)):"4u",{anchor:"middle",w:800,fill:tapped?"#7a4f00":"#fff"});
    const rEnd=x0+4*uw, yb=yB-12;
    s+=L(eqX,yb,rEnd,yb,{stroke:C.greenD,sw:3})+L(eqX,yb-6,eqX,yb+6,{stroke:C.greenD,sw:3})+L(rEnd,yb-6,rEnd,yb+6,{stroke:C.greenD,sw:3});
    s+=T((eqX+rEnd)/2,yb-7,"+"+gB+" bought",{anchor:"middle",fill:"#14693f",size:13,w:800});
  }
  s+=L(eqX,yA-14,eqX,yB+h+16,{dash:"6 5",stroke:C.purpleD,sw:2.5});
  s+=T(eqX,yA-20,"Equal start",{anchor:"middle",fill:C.purpleD,w:800,size:14});
  s+=T(704,yA-20,"At first: "+atFirst+" each",{anchor:"end",size:14,fill:"#5b6785"});
  if(stage>=2){
    const yk=yB+h+34;
    if(!q7){
      const bx1=x0+uw, bx2=x0+4*uw;
      s+=L(bx1,yk,bx2,yk,{stroke:C.purpleD,sw:2.5})+L(bx1,yk-7,bx1,yk+7,{stroke:C.purpleD,sw:2.5})+L(bx2,yk-7,bx2,yk+7,{stroke:C.purpleD,sw:2.5});
      s+=T((bx1+bx2)/2,yk+22,"3u = "+gB+" − "+gA+" = 48",{anchor:"middle",fill:C.purpleD,w:800,size:16});
    } else {
      s+=T(380,yB+h+40,"Gap between Ryan (4u) and Chloe (1u) at the end = "+gA+" + "+gB+" = 45 = 3u",{anchor:"middle",fill:C.purpleD,w:800,size:16});
    }
  }
  return SVG(720,262,s,A+" and "+B+" bar model");
}

/* ---------- Branching trees ---------- */
function branchTree(id,step){
  const q8=id===8;
  let s="";
  const box=(x,y,w,h,fill,lines,show,dash)=>{let t=R(x,y,w,h,show?fill:C.grey,{dash:dash});const arr=[].concat(lines);arr.forEach((ln,i)=>{t+=T(x+w/2,y+h/2+5+(i-(arr.length-1)/2)*17,show?ln:"?",{anchor:"middle",size:14,w:700});});return t;};
  if(!q8){
    s+=box(270,10,160,40,C.amber,["Total = $90"],step>=3);
    s+=L(320,50,170,90)+L(380,50,520,90);
    s+=box(60,90,220,46,C.pink,["Boba pearls: 1/3","= $30"],step>=3);
    s+=box(420,90,220,46,C.blue,["Remaining: 2/3","= $60"],step>=2);
    s+=L(500,136,380,180)+L(560,136,640,180);
    s+=box(270,180,220,46,C.purple,["Sunglasses: 3/5 of rem.","= $36"],step>=2);
    s+=box(530,180,160,46,C.green,["Left = $24","= 2/5 of rem."],step>=1);
    if(step>=4){ s+=R(52,84,556,150,"none",{stroke:C.pinkD,dash:"7 5",sw:2.5,rx:14})+T(350,262,"Spent altogether = $30 + $36 = $90 − $24 = $66",{anchor:"middle",fill:C.pinkD,w:800,size:17}); }
    else s+=T(350,262,["Click 'Next step' to grow the tree.","Start from the $24 left: it is 2/5 of the remaining.","Work back: remaining = $60.","Work back: total = $90.","Spent altogether = total − left."][step],{anchor:"middle",fill:"#5b6785"});
  } else {
    s+=box(270,10,160,40,C.amber,["Total = $120"],step>=4);
    s+=L(320,50,170,90)+L(380,50,520,90);
    s+=box(60,90,220,46,C.green,["Glitter slime: 2/5","= $48"],step>=2);
    s+=box(420,90,220,46,C.blue,["Remaining: 3/5","= $72"],step>=1);
    s+=L(500,136,380,180)+L(560,136,640,180);
    s+=box(270,180,220,46,C.pink,["Squishy paws: 1/3 of rem.","= 1/5 of total = $24"],step>=2);
    s+=box(530,180,160,46,C.grey,["Left over"],step>=1);
    if(step>=3){ s+=T(350,262,"Difference: slime 2/5 − paws 1/5 = 1/5 of total = $24",{anchor:"middle",fill:C.purpleD,w:800,size:16}); }
    if(step>=4){ s+=T(350,286,"1/5 = $24 → Total = 5 × $24 = $120",{anchor:"middle",fill:C.greenD,w:800,size:17}); }
    if(step<3) s+=T(350,262,["Click 'Next step' to grow the tree.","Split total into slime (2/5) and remaining (3/5).","Turn the paws into a fraction of the TOTAL: 1/3 × 3/5 = 1/5."][step],{anchor:"middle",fill:"#5b6785"});
  }
  return SVG(700,q8?300:280,s,"branching tree");
}

/* ---------- Geometry ---------- */
function geomQ3(st,explain){
  const showBase=explain?true:st.q3ShowBase, showH=explain?true:st.q3ShowHeight;
  const k=22, x0=110, y0=40, W=20*k, H=12*k; // A top-left, B bottom-left, C bottom-right, D top-right
  const Ax=x0,Ay=y0,Bx=x0,By=y0+H,Cx=x0+W,Cy=y0+H,Dx=x0+W,Dy=y0, Ex=x0+6*k, Ey=y0;
  let s="";
  s+=P("M"+Bx+","+By+" L"+Dx+","+Dy+" L"+Ex+","+Ey+" Z",C.shade);
  s+=R(x0,y0,W,H,"none",{sw:2.5,rx:0});
  s+=L(Bx,By,Ex,Ey,{sw:2.5});
  s+=T(Ax-10,Ay-8,"A",{anchor:"end",w:800})+T(Bx-10,By+18,"B",{anchor:"end",w:800})+T(Cx+10,Cy+18,"C",{w:800})+T(Dx+10,Dy-8,"D",{w:800})+T(Ex,Ey-10,"E",{anchor:"middle",w:800});
  s+=T((Ax+Ex)/2,Ay-10,"6 cm",{anchor:"middle",size:14});
  s+=T(Ax-34,(Ay+By)/2+5,"12 cm",{anchor:"middle",size:14});
  s+=T(explain?((Bx+Cx)/2-120):((Bx+Cx)/2),By+26,"20 cm",{anchor:"middle",size:14});
  s+=T((Ex+Bx+Dx)/3+10,(Ey+By+Dy)/3+10,"BDE",{anchor:"middle",fill:"#1d3f8f",w:800});
  if(showBase){
    s+=L(Ex,Ay+18,Dx,Ay+18,{stroke:C.red,sw:3})+L(Ex,Ay+13,Ex,Ay+23,{stroke:C.red,sw:3})+L(Dx,Ay+13,Dx,Ay+23,{stroke:C.red,sw:3});
    s+=T((Ex+Dx)/2,Ay+38,"DE = 20 − 6 = 14 cm",{anchor:"middle",fill:C.red,w:800,size:15});
  }
  if(showH){
    s+=L(Bx-14,By,Bx-14,Ay,{stroke:C.greenD,sw:3,dash:"5 4"});
    s+=T(Bx-52,(Ay+By)/2-16,"height",{anchor:"middle",fill:C.greenD,w:800,size:13});
  }
  if(explain){ s+=T(440,By+30,"Area = 1/2 × 14 × 12 = 84 cm²",{anchor:"middle",w:800,size:18,fill:"#14693f"}); }
  return SVG(700,explain?356:320,s,"rectangle ABCD with shaded triangle BDE");
}
function geomQ9(st,explain){
  const gap=explain?true:st.q9ShowGap, areas=explain?true:st.q9ShowAreas;
  const k=22,x0=90,y0=40,W=24*k,h1=4*k,h2=6*k;
  const Px=x0,Py=y0,Qx=x0,Qy=y0+h1+h2,Rx=x0+W,Ry=Qy,Sx=x0+W,Sy=y0, My=y0+h1;
  let s="";
  // unshaded background
  s+=R(x0,y0,W,h1+h2,"#eef7f1",{rx:0,sw:0,stroke:"none"});
  // top shaded triangle: P, S and middle-left M? Top strip spans full width: triangle from left end of dividing line to S? Use vertices: (x0,My) bottom-left of top strip, S, and P.
  s+=P("M"+x0+","+My+" L"+Sx+","+Sy+" L"+Px+","+Py+" Z",C.shade);
  // bottom shaded triangle base 20 from Q along bottom to 20cm, apex at right end of dividing line (Rx, My)
  s+=P("M"+Qx+","+Qy+" L"+(Qx+20*k)+","+Qy+" L"+Rx+","+My+" Z",C.shade);
  s+=R(x0,y0,W,h1+h2,"none",{rx:0,sw:2.5});
  s+=L(x0,My,Rx,My,{sw:2});
  s+=T(Px-10,Py-8,"P",{anchor:"end",w:800})+T(Qx-10,Qy+18,"Q",{anchor:"end",w:800})+T(Rx+10,Ry+18,"R",{w:800})+T(Sx+10,Sy-8,"S",{w:800});
  s+=T((Px+Sx)/2,Py-10,"24 cm",{anchor:"middle",size:14});
  s+=T(Sx+34,Py+h1/2+5,"4 cm",{anchor:"middle",size:14})+T(Sx+34,My+h2/2+5,"6 cm",{anchor:"middle",size:14});
  s+=T(Qx+10*k,Qy+24,"20 cm",{anchor:"middle",size:14,fill:"#1d3f8f",w:800});
  if(gap){
    s+=R(Qx+20*k,My,4*k,h2,"#ffe08a",{stroke:C.amberD,dash:"5 4",rx:0});
    s+=L(Qx+20*k,Qy+40,Rx,Qy+40,{stroke:C.amberD,sw:3});
    s+=T(Qx+22*k,Qy+58,"4 cm gap!",{anchor:"middle",fill:C.amberD,w:800,size:14});
  }
  if(areas){
    s+=T(x0+W*0.36,Py+h1/2+18,"48 cm²",{anchor:"middle",fill:"#1d3f8f",w:800,size:14});
    s+=T(Qx+12*k,Qy-h2/2+20,"60 cm²",{anchor:"middle",fill:"#1d3f8f",w:800,size:14});
  }
  if(explain){ s+=T(350,Qy+86,"Unshaded = 24 × 10 − (48 + 60) = 240 − 108 = 132 cm²",{anchor:"middle",w:800,size:17,fill:"#14693f"}); }
  return SVG(700,explain?Qy+100:Qy+76,s,"rectangle PQRS with shaded triangles");
}

/* ---------- Ticket builders (HTML, not SVG) ---------- */
const BUILDERS={
  4:{need:[5,4],names:["grown-up","baby"],items:[{k:"pa",nm:"Package A",sub:"1 grown-up + 1 baby • $21",p:21,a:1,b:1},{k:"pb",nm:"Package B",sub:"2 grown-ups + 1 baby • $38",p:38,a:2,b:1},{k:"a",nm:"Single grown-up",sub:"$16",p:16,a:1,b:0},{k:"c",nm:"Single baby",sub:"$8",p:8,a:0,b:1}],best:100},
  10:{need:[4,3],names:["grown-up","kitten"],items:[{k:"pb",nm:"Package B",sub:"2 grown-up + 2 kitten cupcakes • $40",p:40,a:2,b:2},{k:"pa",nm:"Package A",sub:"1 grown-up + 1 kitten cupcake • $25",p:25,a:1,b:1},{k:"a",nm:"Single grown-up cupcake",sub:"$18",p:18,a:1,b:0},{k:"c",nm:"Single kitten cupcake",sub:"$9",p:9,a:0,b:1}],best:80}
};
function builderHTML(id,st){
  const B=BUILDERS[id], cnt=st["b"+id];
  let a=0,b=0,cost=0,items="";
  B.items.forEach(it=>{const n=cnt[it.k]||0;a+=n*it.a;b+=n*it.b;cost+=n*it.p;
    items+='<div class="bitem"><div class="nm">'+it.nm+'</div><div class="sub">'+it.sub+'</div><div class="stepper"><button data-act="bminus" data-q="'+id+'" data-k="'+it.k+'" aria-label="fewer '+it.nm+'">−</button><span class="cnt">'+n+'</span><button data-act="bplus" data-q="'+id+'" data-k="'+it.k+'" aria-label="more '+it.nm+'">+</button></div></div>';});
  const okA=a>=B.need[0], okB=b>=B.need[1], valid=okA&&okB;
  const spare=(a>B.need[0]||b>B.need[1]);
  let totals='<div class="stat '+(okA?"ok":"no")+'"><small>'+B.names[0]+'s covered</small>'+a+' / '+B.need[0]+(okA?" ✓":" ✗")+'</div>'
    +'<div class="stat '+(okB?"ok":"no")+'"><small>'+B.names[1]+'s covered</small>'+b+' / '+B.need[1]+(okB?" ✓":" ✗")+'</div>'
    +'<div class="stat"><small>Total cost</small>$'+cost+'</div>'
    +'<div class="stat '+(valid&&cost===B.best?"best":"")+'"><small>Status</small>'+(!valid?"Not everyone has one yet":(cost===B.best?"🎉 Cheapest found: $"+B.best:"Everyone covered"+(spare?" (with spare)":"")))+'</div>';
  return '<div class="builder">'+items+'</div><div class="btotals">'+totals+'</div><div class="controls" style="margin-top:10px"><button class="btn small" data-act="breset" data-q="'+id+'">Clear builder</button></div>';
}

/* ---------- Q5 beads ---------- */
function beadsQ5(st,explain){
  const sA=explain?[0,1]:st.q5ShadedA, sB=explain?[0]:st.q5ShadedB;
  const uw=80,h=50,x0=120;let s="";
  s+=T(16,52,"Box A",{w:800})+T(16,72,"(3 × B)",{size:13,fill:"#5b6785"});
  s+=T(16,142,"Box B",{w:800});
  for(let i=0;i<6;i++){const on=sA.includes(i);s+=R(x0+i*uw,25,uw,h,on?C.blueD:C.grey,{data:explain?'':' data-act="q5a" data-i="'+i+'" style="cursor:pointer"'});if(on)s+=T(x0+i*uw+uw/2,55,"blue",{anchor:"middle",fill:"#fff",size:13});}
  for(let i=0;i<2;i++){const on=sB.includes(i);s+=R(x0+i*uw,115,uw,h,on?C.blueD:C.grey,{data:explain?'':' data-act="q5b" data-i="'+i+'" style="cursor:pointer"'});if(on)s+=T(x0+i*uw+uw/2,145,"blue",{anchor:"middle",fill:"#fff",size:13});}
  s+=T(x0+6*uw+14,55,"6 units",{size:14,fill:"#5b6785"})+T(x0+2*uw+14,145,"2 units",{size:14,fill:"#5b6785"});
  const blue=sA.length+sB.length;
  s+=T(350,200,"Blue units: "+blue+"   •   Total units: 8   •   Blue ÷ Total = "+blue+"/8",{anchor:"middle",w:800,size:16,fill:blue===3?"#14693f":C.ink});
  if(explain) s+=T(350,226,"Box A: 1/3 of 6u = 2u blue.  Box B: 1/2 of 2u = 1u blue.  →  3/8",{anchor:"middle",size:15,fill:C.purpleD,w:700});
  return SVG(700,240,s,"unit model of beads in Box A and Box B");
}

/* ---------- Patterns ---------- */
function patternTiles(id,st,explain){
  const q12=id===12;
  const tiles=q12?[5,3,2,0,2,1,2,0,2,1,2,0,2,1]:[3,1,0,2,1,3,1,0,2,1,3,1,0,2,1];
  const tw=q12?44:42, x0=22, y=70, h=46;
  const box=explain?true:(q12?st.q12ShowCycle:st.q6BoxCycle);
  const extra=explain?true:(q12?st.q12ShowIntro:st.q6ShowRem);
  let s="";
  tiles.forEach((v,i)=>{
    let fill=C.grey;
    if(q12&&extra&&i<2) fill=C.amber;
    if(!q12&&extra&&i>=10&&i<13) fill=C.pink;
    if(q12&&extra&&i>=10&&i<12) fill=C.pink;
    s+=R(x0+i*tw,y,tw-4,h,fill,{rx:8});
    s+=T(x0+i*tw+(tw-4)/2,y+30,String(v),{anchor:"middle",size:20,w:800});
    s+=T(x0+i*tw+(tw-4)/2,y+h+18,String(i+1),{anchor:"middle",size:11,fill:"#7a86a6"});
  });
  s+=T(x0+tiles.length*tw+2,y+30,"...",{size:22,w:800});
  const cycStart=q12?2:0, cycLen=q12?4:5;
  if(box){
    s+=R(x0+cycStart*tw-4,y-8,cycLen*tw+4,h+16,"none",{stroke:C.purpleD,sw:3,rx:10});
    s+=T(x0+cycStart*tw+cycLen*tw/2-2,y-16,"1 cycle: "+cycLen+" numbers, sum = "+(q12?5:7),{anchor:"middle",fill:C.purpleD,w:800,size:14});
    s+=R(x0+(cycStart+cycLen)*tw-4,y-8,cycLen*tw+4,h+16,"none",{stroke:C.purpleD,sw:2,rx:10,dash:"6 4"});
  }
  if(q12&&extra){ s+=T(x0+tw-2,y+h+40,"intro (never repeats)",{anchor:"middle",fill:C.amberD,w:800,size:13}); }
  if(!q12&&extra){ s+=T(x0+11.5*tw,y+h+40,"remainder 3 → 3 + 1 + 0 = 4",{anchor:"middle",fill:C.pinkD,w:800,size:13}); }
  if(q12&&extra){ s+=T(x0+11*tw-2,y+h+40,"remainder 2 → 2 + 0 = 2",{anchor:"middle",fill:C.pinkD,w:800,size:13}); }
  let foot;
  if(q12) foot=explain?"Intro 8 + 24 groups × 5 = 120 + remainder 2 = 130   (98 ÷ 4 = 24 R 2)":"Small numbers under the tiles show each tile's position.";
  else foot=explain?"19 groups × 7 = 133 + remainder 4 = 137   (98 ÷ 5 = 19 R 3)":"Small numbers under the tiles show each tile's position.";
  s+=T(350,y+h+66,foot,{anchor:"middle",size:15,w:explain?800:600,fill:explain?"#14693f":"#5b6785"});
  return SVG(700,y+h+80,s,"repeating pattern tiles");
}

/* ---------- Q11 comparison ---------- */
function compQ11(st,explain){
  const mode=explain?"wed":st.q11Mode, eq=explain?true:st.q11ShowEq;
  const uw=70,h=38,x0=120;let s="";
  const rows = mode==="wed" ? [["Tuesday",1,"+ 6",35],["Wednesday",1,"",29],["Thursday",2,"",58],["Friday",2,"+ 10",68]]
                            : [["Tuesday",1,"",35],["Wednesday",1,"− 6",29],["Thursday",2,"− 12",58],["Friday",2,"− 2",68]];
  const cols=[C.blue,C.pink,C.green,C.amber];
  rows.forEach((r,i)=>{
    const y=46+i*54;
    s+=T(16,y+25,r[0],{w:800});
    s+=units(x0,y,r[1],uw,h,cols[i],{label:"1u",ls:14});
    let xe=x0+r[1]*uw;
    if(r[2]){const plus=r[2][0]==="+";const w=plus?44:44;s+=R(xe,y,w,h,plus?C.green:C.gone,{dash:plus?"":"5 4",stroke:plus?C.greenD:C.red});s+=T(xe+w/2,y+25,r[2],{anchor:"middle",size:14,fill:plus?"#14693f":C.red,w:800});xe+=w;}
    if(eq) s+=T(xe+12,y+25,"= "+r[3]+" pages",{size:14,fill:"#5b6785"});
  });
  s+=T(350,24,mode==="wed"?"View B: Wednesday = 1u (smallest day)":"View A: Tuesday = 1u",{anchor:"middle",fill:C.purpleD,w:800,size:16});
  const foot = mode==="wed" ? "Total: 6u + 16 = 190 → 6u = 174 → 1u = 29 → Tuesday = 29 + 6 = 35" : "Total: 6u − 20 = 190 → 6u = 210 → 1u = 35 (Tuesday). Watch the brackets: Thu = 2 × (1u − 6) = 2u − 12!";
  s+=T(350,272,foot,{anchor:"middle",size:14.5,w:700,fill:explain?"#14693f":C.ink});
  return SVG(700,286,s,"comparison model for pages read");
}

/* ---------- Q8/Q2 fraction-of-total strip for explanations (reuse branch) ---------- */

/* Dispatcher: interactive exploration visual */
function visualFor(q,st){
  switch(q.id){
    case 1: case 7: {
      const q7=q.id===7, stage=q7?st.q7Stage:st.q1Stage;
      const labels=q7?["1. Equal Start","2. Chloe −18, Ryan +27","3. Show Gap = 45"]:["1. Equal Start","2. Given Away (24 & 72)","3. Show 3u = 48"];
      let c='<div class="controls">'+labels.map((l,i)=>'<button class="btn small'+(stage===i?" on":"")+'" data-act="'+(q7?"q7stage":"q1stage")+'" data-v="'+i+'">'+l+'</button>').join("")+'<button class="btn small" data-act="'+(q7?"q7tapall":"q1tapall")+'">Tap units to reveal 1u</button></div>';
      return c+barEqual(q.id,st)+'<div class="viznote">'+(stage===0?"Notice both bars are equal at the start — draw a dashed 'equal start' line.":q7?"Chloe's bar shrank by 18 and Ryan's bar grew by 27, so the gap is 18 + 27. Tap a unit block to check its value.":"Both gave stickers away (same direction), so the gap is 72 − 24. Tap a unit block to reveal its value.")+'</div>';
    }
    case 2: case 8: {
      const step=q.id===2?st.q2Step:st.q8Step;
      let c='<div class="controls"><button class="btn small" data-act="bstep" data-q="'+q.id+'" data-v="-1">◀ Previous step</button><button class="btn small primary" data-act="bstep" data-q="'+q.id+'" data-v="1">Next step ▶</button><span class="unit" style="align-self:center">Step '+step+' of 4</span></div>';
      return c+branchTree(q.id,step)+'<div class="viznote">Branching rule: every time you read "of the remaining", split that branch again.</div>';
    }
    case 3:
      return '<div class="controls"><button class="btn small'+(st.q3ShowBase?" on":"")+'" data-act="q3base">Show base DE = 20 − 6 = 14 cm</button><button class="btn small'+(st.q3ShowHeight?" on":"")+'" data-act="q3height">Show height = 12 cm</button></div>'+geomQ3(st,false)+'<div class="viznote">Good habit: label the triangle\'s own base on the diagram before writing 1/2 × base × height.</div>';
    case 4: case 10:
      return builderHTML(q.id,st)+'<div class="viznote">Use + and − to try different combinations. Watch the live headcount and total cost'+(q.id===10?", and remember a spare cupcake is allowed if it is cheaper!":"!")+'</div>';
    case 5:
      return '<div class="controls"><button class="btn small" data-act="q5clear">Clear shading</button></div>'+beadsQ5(st,false)+'<div class="viznote">Click the blocks to shade the blue beads. Every block is the same size, so you can count shaded blocks out of all blocks.</div>';
    case 6: case 12: {
      const q12=q.id===12;
      let c='<div class="controls"><button class="btn small'+((q12?st.q12ShowCycle:st.q6BoxCycle)?" on":"")+'" data-act="'+(q12?"q12cycle":"q6box")+'">Box 1 cycle</button><button class="btn small'+((q12?st.q12ShowIntro:st.q6ShowRem)?" on":"")+'" data-act="'+(q12?"q12intro":"q6rem")+'">'+(q12?"Highlight intro & remainder":"Highlight remainder tiles")+'</button></div>';
      return c+patternTiles(q.id,st,false)+'<div class="viznote">'+(q12?"The intro 5, 3 never repeats — set it aside before dividing.":"Box one full cycle, find its sum, then divide.")+'</div>';
    }
    case 9:
      return '<div class="controls"><button class="btn small'+(st.q9ShowGap?" on":"")+'" data-act="q9gap">Spot the 4 cm Gap</button><button class="btn small'+(st.q9ShowAreas?" on":"")+'" data-act="q9areas">Show triangle areas</button></div>'+geomQ9(st,false)+'<div class="viznote">Before using the half-rectangle shortcut, check that each shaded triangle spans the full width of its strip.</div>';
    case 11:
      return '<div class="controls"><button class="btn small'+(st.q11Mode==="tue"?" on":"")+'" data-act="q11mode" data-v="tue">View A: Set Tue = 1u</button><button class="btn small'+(st.q11Mode==="wed"?" on":"")+'" data-act="q11mode" data-v="wed">View B: Set Wed = 1u</button><button class="btn small'+(st.q11ShowEq?" on":"")+'" data-act="q11eq">Reveal page counts</button></div>'+compQ11(st,false)+'<div class="viznote">Compare the two views: which one avoids minus signs?</div>';
  }
  return "";
}
/* Visual explanation inside every worked solution */
function explainFor(q,st){
  switch(q.id){
    case 1: case 7: return barEqual(q.id,Object.assign({},st,{q1Stage:2,q7Stage:2,q1Tapped:[0,1,2,3],q7Tapped:[0,1,2,3]}));
    case 2: case 8: return branchTree(q.id,4);
    case 3: return geomQ3(st,true);
    case 4: return ticketSummary(4);
    case 10: return ticketSummary(10);
    case 5: return beadsQ5(st,true);
    case 6: case 12: return patternTiles(q.id,st,true);
    case 9: return geomQ9(st,true);
    case 11: return compQ11(st,true);
  }
  return "";
}
function ticketSummary(id){
  const rows = id===4 ? [["4 × Package A + 1 grown-up","$84 + $16","$100",true],["1 × Package B + 3 × Package A","$38 + $63","$101",false],["2 × Package B + 1 × Package A + 1 baby","$76 + $21 + $8","$105",false],["All separate","$80 + $32","$112",false]]
                      : [["2 × Package B (1 spare kitten cupcake)","2 × $40","$80",true],["1 × Package B + 1 × Package A + 1 grown-up","$40 + $25 + $18","$83",false],["3 × Package A + 1 grown-up","$75 + $18","$93",false],["All separate","$72 + $27","$99",false]];
  let s=T(350,26,id===4?"Compare every combination":"Compare combinations — including the one with a spare!",{anchor:"middle",w:800,size:16,fill:C.purpleD});
  rows.forEach((r,i)=>{const y=44+i*46;s+=R(30,y,640,38,r[3]?"#e3f7ec":"#f4f6fb",{stroke:r[3]?C.greenD:"#c9d2e6",rx:10});
    s+=T(46,y+25,r[0],{size:15,w:700})+T(470,y+25,r[1],{size:15,anchor:"end",fill:"#5b6785"})+T(560,y+25,r[2],{size:17,anchor:"end",w:800,fill:r[3]?"#14693f":C.ink})+(r[3]?T(580,y+25,"✓ least",{size:14,fill:"#14693f",w:800}):"");});
  return SVG(700,44+rows.length*46+6,s,"comparison of ticket combinations");
}


  root.ZofTutor.SVG = {
    esc: esc,
    visualFor: visualFor,
    explainFor: explainFor
  };
})(window);
