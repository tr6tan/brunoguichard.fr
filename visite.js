/* Visite virtuelle. Script classique (pas de module) : fonctionne aussi en ouvrant visite.html par double-clic. */
(function(){
'use strict';
var T0=performance.now();window.__t={};
var $=function(id){return document.getElementById(id)};
var btn=$('enter'),msg=$('msg');
function fail(t){btn.textContent='Visite indisponible';btn.disabled=true;msg.hidden=false;msg.textContent=t}
if(typeof THREE==='undefined'||!window.OEUVRES||!window.ACCROCHAGE){fail('Les fichiers de la visite n’ont pas pu être chargés. Les œuvres restent visibles sur le site.');return}
var canvas=$('c'),renderer;
try{renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,powerPreference:'high-performance'})}
catch(e){fail('Ce navigateur ne permet pas l’affichage en trois dimensions. Les œuvres restent visibles sur le site.');return}
try{

/* ================= RÉGLAGES PRINCIPAUX ================= */
var CFG={
  H:5.5,            /* hauteur sous plafond (m) */
  D:14,             /* profondeur de la halle (m) */
  ROOMS:[[0,30]],   /* une seule grande halle de 30 x 14 m (plan A : cimaises libres et mur courbe) */
  DOOR:[6.1,7.9],   /* entrée au milieu du mur ouest, en z */
  DOORH:2.9,
  WIN:[9,17,25],    /* axes des portes-fenêtres, mur sud */
  WINW:1.6,WINH:3.6,
  MID:1.5,          /* hauteur de la ligne médiane d'accrochage (m) */
  EYE:1.55,         /* hauteur du regard (m) */
  SIZE:[1.1],       /* grand côté des tableaux (m) : hypothèse de mise en scène */
  FOV:55,
  HEMI:2.35,SUN:8,FILL:.5,   /* intensités lumineuses */
  EXPO:1.12,        /* exposition (courbe neutre : linéaire jusqu'aux hautes lumières, puis épaule douce) */
  HQ:2,             /* à l'arrêt, l'image est recalculée avec jusqu'à 2 fois plus de pixels par côté */
  MAXPR:2,          /* densité de pixels maximale */
  HIRES:8,          /* nombre de tableaux gardés en haute définition */
  BAKE:true,        /* lumière précalculée dans Blender (lumiere/bake/) pour murs, sols et plafonds ; repli sur la lumière peinte si absente */
  BAKEK:6.4,        /* étalonnage de la lumière précalculée */
  BAKET:[.94,.98,1.06]   /* balance des blancs de la lumière précalculée : neutralise la chaleur des spots et du soleil */
};
/* Éclairage : jour des verrières, avec un appoint discret de lèche-murs en fente de plafond (piste « jour », choisie le 13/12/2026).
   Plus de spot par tableau. Pour comparer : visite.html?lumiere=actuel (30 spots, ancien éclairage) | velum | murs. */
var PISTE=(location.search.match(/[?&]lumiere=(\w+)/)||[])[1]||'jour',SPOTS=PISTE==='actuel';
var H=CFG.H,D=CFG.D,ROOMS=CFG.ROOMS,DZ=CFG.DOOR,DH=CFG.DOORH,AX=(DZ[0]+DZ[1])/2,WALLT=.42;
var XMAX=ROOMS[ROOMS.length-1][1];
var PART=[];for(var pi=0;pi<ROOMS.length-1;pi++)PART.push([ROOMS[pi][1],ROOMS[pi+1][0]]);
/* Galerie blanche contemporaine : une grande halle (béton ciré, murs nus, verrières, rails de spots noirs) */
function MODERN(ri){return true}
var ENTREE=true;   /* salle 1 : ouverture sur un vestibule d'entrée (sinon porte fermée affleurante) */
function roomAt(x){for(var i=0;i<ROOMS.length;i++)if(x<ROOMS[i][1]+.2)return i;return ROOMS.length-1}
/* verrière de chaque salle : centre, ouverture au plafond (m), profondeur du puits, évasement (retrait du vitrage de chaque côté), travées ; elle reste à l'intérieur du cadre des rails */
/* fente du lèche-mur (pistes jour et murs) : axe à off m des murs, largeur w, gorge creuse de d au-dessus du plafond */
var SLOT={off:.7,w:.15,d:.3};
var SKYS=[[{x:7.5,z:7,w:5.5,d:2.6,h:1.4,sp:.45,nx:5,nz:2},{x:15,z:7,w:5.5,d:2.6,h:1.4,sp:.45,nx:5,nz:2},{x:22.5,z:7,w:5.5,d:2.6,h:1.4,sp:.45,nx:5,nz:2}]];   /* trois verrières par salle */
/* x, z, longueur, largeur (emprise d'évitement), modèle, rotation autour de y (radians, facultative) */
var BENCH=[[12,12.75,1.9,.5,'monolithe'],[26.6,12.1,1.58,1.58,'longue',2.36],[24.2,12.9,.4,.34,'tabouret',.35],[4.4,12.8,.4,.34,'tabouret',-.5],[1.1,13.0,.9,.9,'olivier',Math.PI],
  [11.6,3.5,1.7,.5,'pierre'],[28.9,1.1,.9,.9,'olivier',1.9],[19.6,9.9,1.6,.42,'chene']];
var ROUND={pouf:1,olivier:1};   /* le tabouret galet n'est plus rond */
/* salle 2 : foyer contemporain (ouverture cerclée d'acier noir sur un socle de pierre blanche) à la place de la cheminée de marbre */
var FIRE=null;   /* plus de cheminée dans la halle */
/* Cimaises libres (centre, longueur ; parallèles au mur nord) et mur courbe (centre, rayon, angles en degrés, ouvert au sud) */
var CIM=[{x:6,z:5,L:5.6},{x:17,z:4.2,L:5.6},{x:25,z:7.5,L:5.6}],CT=.3,CH=3.6,SOC=.06;   /* SOC : hauteur du socle en retrait */
var ARC={x:12,z:11.6,r:3.5,a0:200*Math.PI/180,a1:340*Math.PI/180,t:.3,h:3.6};

/* Accrochage : [salle, mur (N, S, O, E), position le long du mur], dans l'ordre du parcours */
var POS=[
 [0,'O',3],[0,'C',4.65,5-CT/2,0,-1],[0,'C',7.35,5-CT/2,0,-1],[0,'N',3],[0,'N',7],[0,'N',11],
 [0,'C',15.65,4.2-CT/2,0,-1],[0,'C',18.35,4.2-CT/2,0,-1],[0,'N',15],[0,'N',19],[0,'N',23],[0,'N',27],
 [0,'E',4.5],[0,'E',9.5],[0,'C',23.65,7.5-CT/2,0,-1],[0,'C',26.35,7.5-CT/2,0,-1],[0,'C',26.35,7.5+CT/2,0,1],[0,'C',23.65,7.5+CT/2,0,1],
 [0,'S',21],[0,'C',18.35,4.2+CT/2,0,1],[0,'C',15.65,4.2+CT/2,0,1],
 [0,'A',322.5],[0,'A',287.5],[0,'A',252.5],[0,'A',217.5],
 [0,'S',14.5],[0,'S',5],[0,'O',11],[0,'C',7.35,5+CT/2,0,1],[0,'C',4.65,5+CT/2,0,1]
];
var BYN={};window.OEUVRES.forEach(function(o){BYN[+o.n]=o});
var HANG=window.ACCROCHAGE.slice(0,POS.length).map(function(n,i){
  var o=BYN[n],p=POS[i],r=ROOMS[p[0]],ar=o.w/o.h,L=CFG.SIZE[p[0]],pw=ar>=1?L:L*ar,ph=ar>=1?L/ar:L,x,z,nx=0,nz=0;
  if(p[1]==='N'){x=p[2];z=0;nz=1}else if(p[1]==='S'){x=p[2];z=D;nz=-1}else if(p[1]==='O'){x=r[0];z=p[2];nx=1}
  else if(p[1]==='C'){x=p[2];z=p[3];nx=p[4];nz=p[5]}
  else if(p[1]==='A'){ /* mur courbe, face concave : le tableau, plan, est avancé de la flèche de l'arc pour ne pas entrer dans le mur */
    var th=p[2]*Math.PI/180,ri=ARC.r-ARC.t/2-(pw*pw/(8*(ARC.r-ARC.t/2))+.006);x=ARC.x+ri*Math.cos(th);z=ARC.z+ri*Math.sin(th);nx=-Math.cos(th);nz=-Math.sin(th)}
  else{x=r[1];z=p[2];nx=-1}
  return{arc:p[1]==='A'?p[2]*Math.PI/180:null,i:i,n:o.n,c:o.c,bg:o.bg,room:p[0],wall:p[1],x:x,z:z,nx:nx,nz:nz,pw:pw,ph:ph};
});
var NW=HANG.length;

/* ================= RENDU ================= */
var V3=THREE.Vector3,M4=THREE.Matrix4;
renderer.outputColorSpace=THREE.SRGBColorSpace;
/* Courbe de rendu neutre (Khronos PBR Neutral) : les couleurs restent fidèles, les blancs montent sans brûler */
THREE.ShaderChunk.tonemapping_pars_fragment=THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
 'vec3 CustomToneMapping( vec3 color ) {\n color *= toneMappingExposure;\n float x = min( color.r, min( color.g, color.b ) );\n float off = x < 0.08 ? x - 6.25 * x * x : 0.04;\n color -= off;\n float peak = max( color.r, max( color.g, color.b ) );\n if ( peak < 0.76 ) return color;\n float d = 0.24;\n float np = 1.0 - d * d / ( peak + d - 0.76 );\n color *= np / peak;\n float g = 1.0 - 1.0 / ( 0.15 * ( peak - np ) + 1.0 );\n return mix( color, vec3( np ), g );\n}');
renderer.toneMapping=THREE.CustomToneMapping;renderer.toneMappingExposure=CFG.EXPO;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
/* Ombres du soleil à pénombre variable : nettes au contact (petits bois, bas des baies), plus douces loin de ce qui les porte (linteaux).
   Recherche des occultants puis filtrage sur un disque dont le rayon suit la distance ; le biais suit la pente de la surface (pas d'acné).
   Grand écran seulement : le palier léger garde le filtrage ordinaire. */
function sunPCSS(){
  var C=THREE.ShaderChunk,k='#if defined( SHADOWMAP_TYPE_PCF )';if(C.shadowmap_pars_fragment.indexOf(k)<0)return;
  C.shadowmap_pars_fragment='#define SUN_PCSS\nuniform float sunQ;\n'+C.shadowmap_pars_fragment.replace(k,[
  '#if defined( SUN_PCSS )',
  ' const vec2 PD[16] = vec2[16]( vec2(-0.9420,-0.3991), vec2(0.9456,-0.7689), vec2(-0.0942,-0.9294), vec2(0.3450,0.2939), vec2(-0.9159,0.4577), vec2(-0.8154,-0.8791), vec2(-0.3828,0.2768), vec2(0.9748,0.7565), vec2(0.4432,-0.9751), vec2(0.5374,-0.4737), vec2(-0.2650,-0.4189), vec2(0.7920,0.1909), vec2(-0.2419,0.9971), vec2(-0.8141,0.9144), vec2(0.1998,0.7864), vec2(0.1438,-0.1410) );',
  ' vec2 ts = 1.0 / shadowMapSize;',
  ' vec3 sdx = dFdx( shadowCoord.xyz ), sdy = dFdy( shadowCoord.xyz );',
  ' float sdet = sdx.x * sdy.y - sdx.y * sdy.x;',
  ' vec2 dz = abs( sdet ) > 1e-14 ? vec2( sdy.y * sdx.z - sdx.y * sdy.z, sdx.x * sdy.z - sdy.x * sdx.z ) / sdet : vec2( 0.0 );',
  ' dz = clamp( dz, vec2( -2.5 ), vec2( 2.5 ) );',
  ' float sa = 6.2832 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );',
  ' mat2 srot = mat2( cos( sa ), sin( sa ), -sin( sa ), cos( sa ) );',
  ' float zr = shadowCoord.z, sb = 0.0, nb = 0.0;',
  ' bool lq = sunQ < 0.5;',
  ' for ( int i = 0; i < 16; i += 2 ) { if ( lq && ( i & 2 ) != 0 ) continue; vec2 o = srot * PD[ i ] * 8.0 * ts; float d = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + o ) ); if ( d < zr + dot( dz, o ) - 0.0006 ) { sb += d; nb += 1.0; } }',
  ' if ( nb < 0.5 ) { shadow = 1.0; } else if ( nb > ( lq ? 3.5 : 7.5 ) ) { shadow = 0.0; } else {',
  '  float pen = clamp( ( zr - sb / nb ) * shadowMapSize.x * 0.0125 * shadowRadius, 1.1, 8.0 );',
  '  shadow = 0.0;',
  '  for ( int i = 0; i < 16; i ++ ) { if ( lq && ( i & 1 ) != 0 ) continue; vec2 o = srot * PD[ i ] * pen * ts; shadow += step( zr + dot( dz, o ), unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + o ) ) ); }',
  '  shadow /= ( lq ? 8.0 : 16.0 );',
  ' }',
  '#elif defined( SHADOWMAP_TYPE_PCF )'].join('\n'));
}
/* Petit écran ou écran tactile : textures, carte d'ombre, anisotropie et finition à l'arrêt allégées */
var LOW=Math.min(window.innerWidth,window.innerHeight)<700||!!(window.matchMedia&&matchMedia('(pointer: coarse)').matches);
if(!LOW)sunPCSS();
var pr=Math.min(window.devicePixelRatio||1,LOW?1.5:CFG.MAXPR);   /* téléphone : 1,5 pendant les déplacements, l'image est affinée à l'arrêt */
renderer.setPixelRatio(pr);
var scene=new THREE.Scene();scene.background=new THREE.Color(0xffffff);
var cam=new THREE.PerspectiveCamera(CFG.FOV,1,.15,48);cam.rotation.order='YXZ';
var MAXANI=Math.min(LOW?4:16,renderer.capabilities.getMaxAnisotropy());
var dirty=true;function redraw(){dirty=true}

/* ================= OUTILS DE GÉOMÉTRIE ================= */
var batch={};
/* LIFT : pendant la construction d'un tableau, on note où ses pièces (cadre, chants, ombre) tombent dans chaque lot fusionné,
   pour pouvoir l'avancer seul au survol sans casser la fusion */
var LIFT=null,FGEN={},FMESH={};
function put(name,geo,m){var g=geo.index?geo.toNonIndexed():geo;if(g!==geo)geo.dispose();if(m)g.applyMatrix4(m);var b=batch[name]||(batch[name]=[]);
  if(LIFT){var off=0,j,c=g.attributes.position.count;for(j=0;j<b.length;j++)off+=b[j].attributes.position.count;var r=LIFT.r[name];if(!r)LIFT.r[name]={g:(FGEN[name]||0)+1,s:off,e:off+c};else r.e=off+c}
  b.push(g)}
function merge(list){
  var n=0,i;for(i=0;i<list.length;i++)n+=list[i].attributes.position.count;
  var P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),C=new Uint8Array(n*3).fill(255),o=0;
  for(i=0;i<list.length;i++){var g=list[i],c=g.attributes.position.count;P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);if(g.attributes.uv)U.set(g.attributes.uv.array,o*2);if(g.attributes.color)C.set(g.attributes.color.array,o*3);o+=c;g.dispose()}
  var out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(P,3));out.setAttribute('normal',new THREE.BufferAttribute(N,3));out.setAttribute('uv',new THREE.BufferAttribute(U,2));out.setAttribute('color',new THREE.BufferAttribute(C,3,true));return out;
}
function flush(name,mat,cast,recv){if(!batch[name])return null;var m=new THREE.Mesh(merge(batch[name]),mat);FGEN[name]=(FGEN[name]||0)+1;FMESH[name+'#'+FGEN[name]]=m;m.castShadow=!!cast;m.receiveShadow=recv!==false;m.matrixAutoUpdate=false;scene.add(m);delete batch[name];return m}
function T(x,y,z){return new M4().makeTranslation(x,y,z)}
/* Repère d'un mur : s le long du mur (vers la droite quand on le regarde), y vers le haut, o vers l'intérieur de la salle */
function Wall(ox,oz,ux,uz,L){this.ox=ox;this.oz=oz;this.ux=ux;this.uz=uz;this.nx=-uz;this.nz=ux;this.L=L;
  this.m=new M4().makeBasis(new V3(ux,0,uz),new V3(0,1,0),new V3(-uz,0,ux)).setPosition(ox,0,oz)}
Wall.prototype.s=function(x,z){return(x-this.ox)*this.ux+(z-this.oz)*this.uz};
function lbox(W,name,s0,s1,y0,y1,o0,o1){put(name,new THREE.BoxGeometry(s1-s0,y1-y0,o1-o0),new M4().multiplyMatrices(W.m,T((s0+s1)/2,(y0+y1)/2,(o0+o1)/2)))}
/* Profil balayé : pts = [a, b, occlusion] dans le repère local (x le long, y = b, z = a).
   Les deux bouts sont coupés en biais (onglet) : x début = s0 + a*o.a0 + b*o.b0, x fin = s1 - a*o.a1 - b*o.b1.
   Normales lissées entre facettes voisines de moins de 40 degrés, arêtes franches au-delà. Bouts fermés si o.cap. */
function strip(name,pts,m,s0,s1,o){
  o=o||{};var n=pts.length,i,k,ar=0,P=[],N=[],U=[],C=[];
  for(i=0;i<n;i++){var q=pts[(i+1)%n];ar+=pts[i][0]*q[1]-q[0]*pts[i][1]}
  var sg=ar>0?1:-1,sn=[],cum=[0];
  for(i=0;i<n-1;i++){var da=pts[i+1][0]-pts[i][0],db=pts[i+1][1]-pts[i][1],l=Math.hypot(da,db)||1;sn.push([sg*db/l,-sg*da/l]);cum.push(cum[i]+l)}
  function vn(i,side){ /* normale du segment i à son début (0) ou à sa fin (1) */
    var a=sn[i],b=side?sn[i+1]:sn[i-1];if(!b||a[0]*b[0]+a[1]*b[1]<.766)return a;var x=a[0]+b[0],y=a[1]+b[1],l=Math.hypot(x,y);return[x/l,y/l]}
  function X(p,e){return e?s1-p[0]*(o.a1||0)-p[1]*(o.b1||0):s0+p[0]*(o.a0||0)+p[1]*(o.b0||0)}
  function v(p,e,nr,ci){P.push(X(p,e),p[1],p[0]);N.push(nr[0],nr[1],nr[2]);U.push(X(p,e)*(o.us||1)+(o.uo||0),cum[ci]*(o.vs||1)+(o.vo||0));var c=Math.round(255*(p[2]==null?1:p[2]));C.push(c,c,c)}
  function tri(a,b,c){ /* a, b, c : [point, bout, normale, rang] ; sens choisi d'après la normale */
    var ax=X(a[0],a[1]),bx=X(b[0],b[1]),cx=X(c[0],c[1]),e1=[bx-ax,b[0][1]-a[0][1],b[0][0]-a[0][0]],e2=[cx-ax,c[0][1]-a[0][1],c[0][0]-a[0][0]];
    var nx=e1[1]*e2[2]-e1[2]*e2[1],ny=e1[2]*e2[0]-e1[0]*e2[2],nz=e1[0]*e2[1]-e1[1]*e2[0],f=a[2];
    if(nx*f[0]+ny*f[1]+nz*f[2]<0){var t=b;b=c;c=t}
    v(a[0],a[1],a[2],a[3]);v(b[0],b[1],b[2],b[3]);v(c[0],c[1],c[2],c[3]);
  }
  for(i=0;i<n-1;i++){
    var p=pts[i],q2=pts[i+1];if(o.skip&&p[0]<=o.skip&&q2[0]<=o.skip)continue;
    var n0=vn(i,0),n1=vn(i,1),A=[0,n0[1],n0[0]],B=[0,n1[1],n1[0]];
    tri([p,0,A,i],[q2,0,B,i+1],[q2,1,B,i+1]);tri([p,0,A,i],[q2,1,B,i+1],[p,1,A,i]);
  }
  if(o.cap){var f2=THREE.ShapeUtils.triangulateShape(pts.map(function(p){return new THREE.Vector2(p[0],p[1])}),[]);
    [0,1].forEach(function(e){if(!(o.cap&(e+1)))return;var nr=[e?1:-1,0,0];f2.forEach(function(t){tri([pts[t[0]],e,nr,0],[pts[t[1]],e,nr,0],[pts[t[2]],e,nr,0])})})}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));
  g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(U),2));g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(C),3,true));put(name,g,m);
}
/* Moulure : profil [avancée, hauteur] balayé le long du mur. j0, j1 : onglet d'angle rentrant au début, à la fin (sinon bout fermé). */
function sweep(W,pts,s0,s1,y0,name,j0,j1){
  if(s1-s0<.02)return;
  strip(name||'trim',pts,new M4().multiplyMatrices(W.m,T(0,y0,0)),s0,s1,{a0:j0?1:0,a1:j1?1:0,cap:(j0?0:1)|(j1?0:2)});
}
/* Cadre mouluré (anneau rectangulaire chanfreiné) posé sur le mur */
function ring(W,s0,s1,y0,y1,wd,th,name,off){
  var sh=new THREE.Shape();sh.moveTo(s0,y0);sh.lineTo(s1,y0);sh.lineTo(s1,y1);sh.lineTo(s0,y1);sh.closePath();
  var h=new THREE.Path();h.moveTo(s0+wd,y0+wd);h.lineTo(s0+wd,y1-wd);h.lineTo(s1-wd,y1-wd);h.lineTo(s1-wd,y0+wd);h.closePath();sh.holes.push(h);
  var b=Math.min(th*.45,wd*.3);
  var g=new THREE.ExtrudeGeometry(sh,{depth:th-b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2,curveSegments:1});
  put(name||'trim',g,new M4().multiplyMatrices(W.m,T(0,0,off||0)));
}
/* Chambranle : anneau ouvert en bas autour d'une baie */
function casing(W,s0,s1,y1,wd,th,name){
  var sh=new THREE.Shape();sh.moveTo(s0-wd,0);sh.lineTo(s0,0);sh.lineTo(s0,y1);sh.lineTo(s1,y1);sh.lineTo(s1,0);sh.lineTo(s1+wd,0);sh.lineTo(s1+wd,y1+wd);sh.lineTo(s0-wd,y1+wd);sh.closePath();
  var b=th*.35;
  var g=new THREE.ExtrudeGeometry(sh,{depth:th-b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2,curveSegments:1});
  put(name||'trim',g,W.m.clone());
  var sh2=new THREE.Shape(),w2=.028;sh2.moveTo(s0-wd,0);sh2.lineTo(s0-wd+w2,0);sh2.lineTo(s0-wd+w2,y1+wd-w2);sh2.lineTo(s1+wd-w2,y1+wd-w2);sh2.lineTo(s1+wd-w2,0);sh2.lineTo(s1+wd,0);sh2.lineTo(s1+wd,y1+wd);sh2.lineTo(s0-wd,y1+wd);sh2.closePath();
  put(name||'trim',new THREE.ExtrudeGeometry(sh2,{depth:th+.012,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelOffset:-.006,bevelSegments:1,curveSegments:1}),W.m.clone());
}

/* ================= TEXTURES PEINTES (éclairage simulé) ================= */
function cv(w,h){var c=document.createElement('canvas');c.width=Math.max(2,Math.round(w));c.height=Math.max(2,Math.round(h));return c}
function tex(c,srgb){var t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.anisotropy=MAXANI;return t}
var PPM=40;
/* dégradé d'occlusion : décroissance continue (huit paliers), sans cassure visible */
function grad(g,x0,y0,x1,y1,col,a,w,h){var gr=g.createLinearGradient(x0,y0,x1,y1);for(var k=0;k<=8;k++){var u=k/8;gr.addColorStop(u,'rgba('+col+','+(a*Math.pow(1-u,2.4)).toFixed(4)+')')}g.fillStyle=gr;g.fillRect(0,0,w,h)}
/* bruit d'un demi-niveau dans les textures peintes : casse les paliers des dégradés en 8 bits */
var DITH=(function(){var c=cv(128,128),g=c.getContext('2d'),im=g.createImageData(128,128),d=im.data,r=1234567;for(var i=0;i<d.length;i+=4){r=(r*1664525+1013904223)|0;var k=(r>>>10)%3;d[i]=d[i+1]=d[i+2]=k===1?255:0;d[i+3]=k?1:0}g.putImageData(im,0,0);return c})();
function dith(g,w,h){g.save();g.globalCompositeOperation='source-over';g.shadowColor='transparent';g.fillStyle=g.createPattern(DITH,'repeat');g.fillRect(0,0,w,h);g.restore()}
/* Occlusion (angles, sol, dessous de corniche) et lumière ajoutée d'un mur. La lumière est calculée point par point :
   faisceau de chaque spot (cosinus sur distance au carré, bord de faisceau adouci), jour venu des baies,
   rebond chaud du parquet sur le bas du mur. */
var SPOT={o:2.05,y:H-.12,aim:CFG.MID+.1,sig:.34,k:.2};
function bakeWall(L,o){
  o=o||{};var HH=o.h||H,w=L*PPM,h=HH*PPM,LP=PPM/2,ca=cv(w,h),a=ca.getContext('2d'),cl=cv(L*LP,HH*LP),l=cl.getContext('2d'),wl=cl.width,hl=cl.height;w=ca.width;h=ca.height;   /* la lumière, sans détail fin, est calculée à 5 cm par point */
  a.fillStyle='#fff';a.fillRect(0,0,w,h);
  if(o.dim||o.modern){a.fillStyle='rgba(0,0,0,'+((o.dim||0)+(o.modern?.07:0))+')';a.fillRect(0,0,w,h)}
  grad(a,0,h,0,h-.55*PPM,o.modern?'16,16,16':'22,16,10',.2,w,h);
  if(o.modern){grad(a,0,0,0,.45*PPM,'12,12,16',.16,w,h);grad(a,0,0,0,.08*PPM,'12,12,16',.12,w,h)}   /* angle net du plafond, sans corniche */
  else grad(a,0,.3*PPM,0,.95*PPM,'12,12,16',.3,w,h);   /* ombre douce sous la corniche */
  var cL=o.cl==null?.2:o.cl,cR=o.cr==null?.2:o.cr;
  grad(a,0,0,.8*PPM,0,'12,12,14',cL,w,h);grad(a,w,0,w-.8*PPM,0,'12,12,14',cR,w,h);
  grad(a,0,0,.16*PPM,0,'12,12,14',cL*.9,w,h);grad(a,w,0,w-.16*PPM,0,'12,12,14',cR*.9,w,h);   /* contact serré dans l'angle */
  if(o.fire!=null){ /* la cheminée assombrit légèrement le mur autour d'elle */
    a.save();a.shadowColor='rgba(18,14,10,.34)';a.shadowBlur=.3*PPM;a.shadowOffsetX=2000;a.fillStyle='#000';a.fillRect((o.fire-.74)*PPM-2000,h-1.26*PPM,1.48*PPM,1.3*PPM);a.restore()}
  dith(a,w,h);
  var im=l.createImageData(wl,hl),d=im.data,x,y,i=0,q,v,rnd=97531;
  var add=(o.add||0)+.07,sk=Math.abs(o.spill||0),pools=o.pools||[],halo=o.halo||[],bn=o.bounce==null?.05:o.bounce;
  var ay=SPOT.aim-SPOT.y,az=SPOT.o,al=Math.hypot(ay,az);ay/=al;az/=al;
  for(y=0;y<hl;y++){
    var Y=HH-(y+.5)/LP,bo=bn*Math.exp(-Y/.75),dy=Y-SPOT.y;
    for(x=0;x<wl;x++,i+=4){
      var S=(x+.5)/LP,r=add,g=add*(o.modern?.996:.988),b=add*(o.modern?.99:.965);
      if(sk){v=o.spill>0?1-S/L:S/L;v=v<.6?sk*(1-v/.6*.75):sk*.25*(1-(v-.6)/.4);r+=v;g+=v*.988;b+=v*.957}
      for(q=0;q<halo.length;q++){v=Math.hypot(S-halo[q],Y-1.6);if(v<2.6){v=.1*Math.min(1,(2.6-v)/2.1);r+=v;g+=v*.992;b+=v*.973}}
      if(o.modern){r+=bo*.98;g+=bo*.98;b+=bo*.975;v=o.modern*Math.exp(-(HH-Y)/1.1);r+=v*.98;g+=v;b+=v*1.03}   /* rebond gris du béton ; jour de la verrière qui lèche le haut des murs */
      else{r+=bo;g+=bo*.86;b+=bo*.66}
      for(q=0;q<pools.length;q++){
        var dx=S-pools[q].s;if(dx>2.6||dx<-2.6)continue;var dd=dx*dx+dy*dy+SPOT.o*SPOT.o,dl=Math.sqrt(dd),an=Math.acos(Math.min(1,(dy*ay+SPOT.o*az)/dl));
        if(an<1.1){v=(o.modern?2.6*Math.exp(-Math.pow(an/.5,3.2)):Math.exp(-Math.pow(an/SPOT.sig,2.4)))*SPOT.k*al*al*al/(dd*dl);r+=v;g+=v*(o.modern?.95:.9);b+=v*(o.modern?.87:.75)}   /* LED de galerie, 3500 K environ ; halogène plus chaud dans les salles classiques */
      }
      rnd=(rnd*1664525+1013904223)|0;var nz=((rnd>>>8)&255)/255-.5;   /* demi-niveau de bruit : pas de paliers */
      d[i]=r*255+nz;d[i+1]=g*255+nz;d[i+2]=b*255+nz;d[i+3]=255;
    }
  }
  l.putImageData(im,0,0);
  return{ao:tex(ca),light:tex(cl)};
}
/* murs contemporains : un blanc un peu moins clair, pour que les faisceaux des spots ressortent au lieu de se perdre dans le blanc saturé */
var WALLC=0xe0e0de;
var mats=[],WALLS=[];   /* faces de murs, aussi utilisées pour arrêter les rayons de visée */
function wallMat(b,L,mo){var nm=plaster.clone();nm.repeat.set(L/.6,H/.6);nm.needsUpdate=true;var cm=plasterMap.clone();cm.repeat.set(L/1.5,H/1.5);cm.needsUpdate=true;
  var m=new THREE.MeshStandardMaterial({color:mo?WALLC:0xfffefb,map:cm,roughness:.93,metalness:0,aoMap:b.ao,aoMapIntensity:1,lightMap:b.light,lightMapIntensity:Math.PI,normalMap:nm,normalScale:new THREE.Vector2(.3,.3)});m.shadowSide=THREE.DoubleSide;mats.push(m);return m}
function wallFace(W,holes,opt){
  var HH=(opt&&opt.h)||H,sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(W.L,0);sh.lineTo(W.L,HH);sh.lineTo(0,HH);sh.closePath();
  (holes||[]).forEach(function(q){var p=new THREE.Path();p.moveTo(q[0],q[2]);p.lineTo(q[0],q[3]);p.lineTo(q[1],q[3]);p.lineTo(q[1],q[2]);p.closePath();sh.holes.push(p)});
  var g=new THREE.ShapeGeometry(sh),uv=g.attributes.uv;for(var i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/W.L,uv.getY(i)/HH);
  if(opt&&opt.y0)g.translate(0,opt.y0,0);g.applyMatrix4(W.m);var m=new THREE.Mesh(g,wallMat(bakeWall(W.L,opt),W.L,opt&&opt.modern));m.castShadow=true;m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m);WALLS.push(m);return m;
}

/* ================= MATIÈRES ================= */
var mTrim=new THREE.MeshStandardMaterial({color:0xfffefb,roughness:.46,metalness:0,emissive:0xfffaf2,emissiveIntensity:.085});mTrim.shadowSide=THREE.DoubleSide;mTrim.userData.env=.14;   /* v3 : peinture satinée, elle prend un reflet doux de la salle (voir MOBENV) */
/* Les moulures n'ont pas de carte d'occlusion : la même pénombre que celle des murs (angles, pied du mur) et le rebond chaud du parquet
   sont calculés d'après la position dans la salle. */
mTrim.onBeforeCompile=function(sh){
  var rooms=ROOMS.map(function(r){return' if ( vTrimW.x > '+(r[0]-.05).toFixed(3)+' && vTrimW.x < '+(r[1]+.05).toFixed(3)+' ) tdx = min( tdx, min( abs( vTrimW.x - '+r[0].toFixed(3)+' ), abs( '+r[1].toFixed(3)+' - vTrimW.x ) ) );'}).join('\n');
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vTrimW;').replace('#include <project_vertex>','#include <project_vertex>\nvTrimW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vTrimW;').replace('#include <color_fragment>','#include <color_fragment>\n{ float tdx = 9.0;\n'+rooms+'\n float tc = max( tdx, min( abs( vTrimW.z ), abs( '+D.toFixed(3)+' - vTrimW.z ) ) );\n float ta = 1.0 - 0.2 * pow( clamp( 1.0 - tc / 0.8, 0.0, 1.0 ), 2.4 ) - 0.16 * pow( clamp( 1.0 - tc / 0.16, 0.0, 1.0 ), 2.4 );\n ta *= 1.0 - 0.17 * pow( clamp( 1.0 - vTrimW.y / 0.55, 0.0, 1.0 ), 2.4 );\n diffuseColor.rgb *= ta * mix( vec3( 1.0 ), vec3( 1.035, 1.0, 0.945 ), exp( - max( vTrimW.y, 0.0 ) / 0.75 ) ); }');
};
var mBlack=new THREE.MeshStandardMaterial({color:0x17161a,roughness:.5,metalness:.6});
var mLeather=new THREE.MeshStandardMaterial({color:0x1d1a18,roughness:.55,metalness:0});
var mBrass=new THREE.MeshStandardMaterial({color:0xa6853f,roughness:.3,metalness:1});
var mEdge=new THREE.MeshStandardMaterial({color:0xece7dc,roughness:.9,metalness:0});
var mSoot=new THREE.MeshStandardMaterial({color:0x121110,roughness:1,metalness:0});
var mGap=new THREE.MeshStandardMaterial({color:0x48474a,roughness:1,metalness:0});   /* fond des joints creux (plinthe, porte affleurante) */
var mGlow=new THREE.MeshBasicMaterial({color:new THREE.Color(5,5,5),toneMapped:false});
var mLens=new THREE.MeshBasicMaterial({color:0xfff2dc,toneMapped:false});

function hash(i,j){var n=Math.sin(i*127.1+j*311.7)*43758.5453;return n-Math.floor(n)}
/* bruit de valeur sur table (rapide), périodique de période px, py (256 au plus) */
var HT=(function(){var t=new Float32Array(65536),r=20261205;for(var i=0;i<65536;i++){r=(r*1664525+1013904223)|0;t[i]=(r>>>8)/16777216}return t})();
function pn(x,y,px,py){var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;xf=xf*xf*(3-2*xf);yf=yf*yf*(3-2*yf);
  var x0=((xi%px)+px)%px,x1=(x0+1)%px,y0=(((yi%py)+py)%py)<<8,y1=((((yi+1)%py)+py)%py)<<8,a=HT[y0|x0],b=HT[y0|x1],c=HT[y1|x0],d=HT[y1|x1];return a+(b-a)*xf+(c-a)*yf+(a-b-c+d)*xf*yf}
/* carte de normales tirée d'un relief (périodique) */
function normalOf(hgt,w,h,k){var c=cv(w,h),g=c.getContext('2d'),im=g.createImageData(w,h),e=im.data,x,y,i=0;
  for(y=0;y<h;y++)for(x=0;x<w;x++,i++){var dx=hgt[y*w+(x+1)%w]-hgt[y*w+(x+w-1)%w],dy=hgt[((y+1)%h)*w+x]-hgt[((y+h-1)%h)*w+x],nx=-dx*k,ny=dy*k,inv=1/Math.sqrt(nx*nx+ny*ny+1);
    e[i*4]=(nx*inv*.5+.5)*255;e[i*4+1]=(ny*inv*.5+.5)*255;e[i*4+2]=(inv*.5+.5)*255;e[i*4+3]=255}
  g.putImageData(im,0,0);var t=tex(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
/* enduit fin : grain très léger, sans motif repérable */
var plaster=(function(){ /* v3 : peau de rouleau (grain de 2 à 3 mm), reprises d'enduit larges et très douces ; dalle de 60 cm */
  var S=LOW?256:512,q=512/S,hg=new Float32Array(S*S),x,y,i=0;
  for(y=0;y<S;y++)for(x=0;x<S;x++,i++){var a=pn(x*.5,y*.5,S/2,S/2),b=pn(x*.25+11,y*.25+5,S/4,S/4),c=pn(x*.125+3,y*.125+17,S/8,S/8),l=pn(x/S*6,y/S*6+2,6,6);
    hg[i]=(.42*a+.3*b+.2*c)/q+1.6*l+.06*HT[i&65535]}
  return normalOf(hg,S,S,1.25)})();
/* v3 : peinture mate, passes de rouleau verticales et nuages à peine visibles (3 % au plus) ; dalle de 1,5 m */
var plasterMap=(function(){var S=LOW?128:256,c=cv(S,S),g=c.getContext('2d'),im=g.createImageData(S,S),d=im.data,x,y,i=0;
  for(y=0;y<S;y++)for(x=0;x<S;x++,i++){var X=x/S,Y=y/S,k=255*(.976+.024*(.5*pn(X*12,Y*3,12,3)+.3*pn(X*5+3,Y*5+1,5,5)+.2*pn(X*40+7,Y*24,40,24)));d[i*4]=k;d[i*4+1]=k;d[i*4+2]=k;d[i*4+3]=255}
  g.putImageData(im,0,0);var t=tex(c,true);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
/* Bois : fil droit, cernes, pores ouverts. Une seule passe donne la teinte du chêne, celle du frêne noirci, le relief et la brillance.
   La dalle couvre 1,28 m dans le sens du fil et 16 cm en travers ; chaque barre de cadre y prend un départ différent. */
var WOODL=1.28,WOODW=.16;
function wood(){
  var w=LOW?512:1024,h=w/4,co=cv(w,h),go=co.getContext('2d'),io=go.createImageData(w,h),o=io.data,ca=cv(w,h),ga=ca.getContext('2d'),ia=ga.createImageData(w,h),a=ia.data,cr=cv(w,h),gr=cr.getContext('2d'),ir=gr.createImageData(w,h),r=ir.data,hg=new Float32Array(w*h),x,y,i=0;
  for(y=0;y<h;y++)for(x=0;x<w;x++,i++){
    /* v3 : cernes resserrés et ondulés (bois d'été plus brun), fibres longues, pores en traits courts dans le bois de printemps, maille claire du chêne */
    var X=x/w,Y=y/h,rc=Y*4+1.5*pn(.5,Y*11+2,1,11)+1.9*pn(X*2,Y*2+9,2,2)+.45*pn(X*7,Y*5,7,5)+.12*pn(X*24,Y*12+4,24,12),f=rc-Math.floor(rc);
    var lw=sstep(.5,.92,f)*(1-sstep(.94,1,f))*(.4+.6*pn(Math.floor(rc)*.37+1.5,X*3,256,3)),early=1-sstep(.15,.5,f);
    var fib=pn(X*28,Y*256,28,256),fib2=pn(X*90+7,Y*256+50,90,256),pz=pn(X*170+170*HT[y*7+3],Y*256+31,170,256),pz2=pn(X*60+60*HT[(y>>1)*13+5],Y*128+9,60,128);   /* départ différent à chaque rang : pas de colonnes de pores */
    var pore=Math.min(1,sstep(.64,.76,pz)*(.2+.8*early)+.5*sstep(.72,.8,pz2)*early),fig=pn(X*3,Y*2+3,3,2),ray=sstep(.8,.9,pn(X*110+13,Y*20+2,110,20))*(1-lw);
    var k=1-.11*lw-.12*pore+.09*(fib-.5)+.06*(fib2-.5)+.1*(fig-.5)+.05*ray;
    o[i*4]=(188-10*lw)*k;o[i*4+1]=(152-15*lw)*k;o[i*4+2]=(110-17*lw)*k;o[i*4+3]=255;
    var ka=1+.45*(fib-.5)+.3*lw-.6*pore;a[i*4]=27*ka;a[i*4+1]=25.5*ka;a[i*4+2]=24*ka;a[i*4+3]=255;
    hg[i]=-.55*pore-.08*lw+.07*fib+.04*fib2;
    r[i*4]=255;r[i*4+1]=255*Math.min(1,.46+.14*(1-fib)+.38*pore-.07*lw-.05*ray);r[i*4+2]=0;r[i*4+3]=255;
  }
  go.putImageData(io,0,0);ga.putImageData(ia,0,0);gr.putImageData(ir,0,0);
  function rp(t){t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
  return{oak:rp(tex(co,true)),ash:rp(tex(ca,true)),rough:rp(tex(cr)),normal:normalOf(hg,w,h,1.5*w/1024)};
}
/* laiton brossé : fines rayures dans le sens de la longueur (brillance et relief) */
function brushed(){
  /* v3 : trois familles de traits (longs, moyens, courts), quelques rayures d'usage plus marquées, voile mat par plaques */
  var w=LOW?512:1024,h=LOW?64:128,q=w/512,cr=cv(w,h),gr=cr.getContext('2d'),ir=gr.createImageData(w,h),r=ir.data,hg=new Float32Array(w*h),x,y,i=0;
  for(y=0;y<h;y++)for(x=0;x<w;x++,i++){var X=x/q,Y=y/q,s=.45*pn(X*10/512,Y*2,10,128)+.35*pn(X*36/512+3,Y,36,64)+.2*pn(X*.25+9,Y*2+7,128,128),sc=sstep(.83,.9,pn(X*15/512+5,Y*.5+3,15,32)),cl=pn(X/64,Y/16+1,8,4);
    hg[i]=s-.5*sc;r[i*4]=255;r[i*4+1]=255*(.17+.16*s+.08*cl+.12*sc);r[i*4+2]=255;r[i*4+3]=255}
  gr.putImageData(ir,0,0);var t=tex(cr);t.wrapS=t.wrapT=THREE.RepeatWrapping;return{rough:t,normal:normalOf(hg,w,h,.9*q)};
}
/* coordonnées de texture d'une pièce de bois d'après sa position : fil le long de x */
function woodUV(g,seed){var p=g.attributes.position,uv=g.attributes.uv,uo=hash(seed,21)*9,vo=hash(seed,22)*9;for(var i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/WOODL+uo,(p.getZ(i)+p.getY(i))/WOODW+vo);return g}
/* occlusion peinte dans les sommets : assombrit selon z (du fond vers la face) */
function shadeZ(g,back,front){var p=g.attributes.position,c=new Uint8Array(p.count*3);for(var i=0;i<p.count;i++){var k=Math.round(255*(p.getZ(i)<0?back:front));c[i*3]=c[i*3+1]=c[i*3+2]=k}g.setAttribute('color',new THREE.BufferAttribute(c,3,true));return g}
function vnoise(x,y){var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;xf=xf*xf*(3-2*xf);yf=yf*yf*(3-2*yf);var a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),d=hash(xi+1,yi+1);return a+(b-a)*xf+(c-a)*yf+(a-b-c+d)*xf*yf}
function sstep(a,b,x){x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}

/* Parquet en point de Hongrie : couleur, relief (normales) et brillance calculés une fois. Dalle de 2 m, 4 bandes, lames de 9 cm coupées à 45 degrés. */
function parquet(){
  var t0p=performance.now();
  var S=LOW?512:1024,BW=S/4,PW=S/16,Z=1024/S,M=S-1,c=cv(S,S),g=c.getContext('2d'),img=g.createImageData(S,S),d=img.data,hgt=new Float32Array(S*S),rg=new Uint8ClampedArray(S*S);
  var x,y,i=0,q,TN=[],H5=[],H9=[];
  for(q=0;q<64;q++){TN[q]=.94+.1*hash(q,7);H5[q]=hash(q,5)*.05;H9[q]=.09*hash(q,9)}
  for(y=0;y<S;y++)for(x=0;x<S;x++,i++){
    var band=Math.floor(x/BW),u=x-band*BW,dir=(band&1)?1:-1,v=((y+dir*u)%S+S)%S,bi=Math.floor(v/PW),t=v-bi*PW,id=band*16+bi,uz=u*Z,tz=t*Z;
    /* v3 : chaque lame a ses cernes (droits ou en flamme selon la lame), ses fibres, ses pores et sa nuance ; joints fins à arête adoucie */
    var h1=hash(id,11),h2=hash(id,13),n1=pn(uz*.007+id*17.3,tz*.03+id*3.1,256,256),n2=pn(uz*.045+id*5.1,tz*1.4+id*1.7,256,256),n3=pn(uz*.14+id*9.7,tz*3.1+id*.7,256,256),n4=pn(uz*.3+id*2.3,tz*4.3+id*6.1,256,256);
    /* cernes à écartement irrégulier (bruit le long de la largeur), plus ou moins marqués d'un cerne à l'autre */
    var rc=tz*(.05+.07*h1)+id*.37+2.6*pn(tz*.11+id*7.7,id*1.3+uz*.002,256,256)+(.7+1.8*h2*h2)*(n1-.5),fr=rc-Math.floor(rc),lw=sstep(.5,.92,fr)*(1-sstep(.94,1,fr))*(.35+.65*pn(Math.floor(rc)*.71+id,3.5,256,256)),pore=sstep(.66,.78,n4)*(1-.7*lw),gr=.5*n2+.3*n3+.2*n1;
    var gap=Math.min(t,PW-t)*.7071*Z,seam=Math.min(u+.5,BW-u-.5)*Z,groove=sstep(0,2*Z,gap)*sstep(0,1.8*Z,seam),bev=sstep(0,3.4*Z,gap)*sstep(0,3.2*Z,seam);   /* largeurs en texels : le joint reste filtré au palier 512 */
    var k=TN[id]*(.95+.08*(gr-.5)-.055*lw-.04*pore+.08*(n1-.5))*(.66+.34*groove)*(.98+.02*bev);
    d[i*4]=(186-8*lw)*k;d[i*4+1]=(149-13*lw)*k;d[i*4+2]=(106-15*lw)*k;d[i*4+3]=255;
    hgt[i]=.5*groove+.4*bev+(gr*.04-.05*pore-.02*lw)/Z+H5[id];rg[i]=groove<.5?225:Math.round(255*(.23+.1*(1-gr)+.14*pore-.03*lw+H9[id]));
  }
  g.putImageData(img,0,0);
  var cn=cv(S,S),gn=cn.getContext('2d'),im2=gn.createImageData(S,S),e=im2.data,cr=cv(S,S),gr2=cr.getContext('2d'),im3=gr2.createImageData(S,S),f=im3.data;
  for(y=0,i=0;y<S;y++)for(x=0;x<S;x++,i++){
    var dx=hgt[y*S+((x+1)&M)]-hgt[y*S+((x-1)&M)],dy=hgt[((y+1)&M)*S+x]-hgt[((y-1)&M)*S+x],nx=-dx*1.6/Z,ny=dy*1.6/Z,inv=1/Math.sqrt(nx*nx+ny*ny+1);
    e[i*4]=(nx*inv*.5+.5)*255;e[i*4+1]=(ny*inv*.5+.5)*255;e[i*4+2]=(inv*.5+.5)*255;e[i*4+3]=255;
    f[i*4]=255;f[i*4+1]=rg[i];f[i*4+2]=0;f[i*4+3]=255;
  }
  gn.putImageData(im2,0,0);gr2.putImageData(im3,0,0);
  function rep(t){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=MAXANI;return t}
  var tt=performance.now()-t0p;if(window.__t)window.__t.parquet=tt;
  return{map:rep(tex(c,true)),normal:rep(tex(cn)),rough:rep(tex(cr))};
}
function marble(){ /* marbre gris clair, nuages doux et quelques veines fines */
  var S=512,c=cv(S,S),g=c.getContext('2d'),img=g.createImageData(S,S),d=img.data,i=0,x,y;
  for(y=0;y<S;y++)for(x=0;x<S;x++,i++){var k=.8+.16*vnoise(x*.007+3,y*.007)+.08*vnoise(x*.03,y*.03+7)-.05*vnoise(x*.12,y*.12);d[i*4]=206*k;d[i*4+1]=207*k;d[i*4+2]=210*k;d[i*4+3]=255}
  g.putImageData(img,0,0);g.lineCap='round';
  for(var n=0;n<16;n++){
    var px=hash(n,1)*S,py=hash(n,2)*S,an=.5+hash(n,3)*.9,dark=hash(n,4)>.45;
    g.strokeStyle=dark?'rgba(96,98,106,'+(.1+.22*hash(n,5))+')':'rgba(250,250,250,'+(.2+.3*hash(n,5))+')';g.lineWidth=.6+hash(n,6)*(dark?2.2:1.4);
    g.beginPath();g.moveTo(px,py);for(var q=0;q<60;q++){an+=(vnoise(q*.35,n*9.1)-.5)*.6;px+=Math.cos(an)*9;py+=Math.sin(an)*9;g.lineTo(px,py)}g.stroke();
  }
  var t=tex(c,true);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=MAXANI;return t;
}
/* v3. Travertin adouci, gris-beige : lits horizontaux ondulés (trois échelles), alvéoles allongées dans le sens du lit, ouvertes (sombres, en creux)
   ou rebouchées (résine un peu plus lisse). Dalle de 2 m sur 1 m : couleur, brillance et relief. */
function travertine(){
  var w=LOW?512:1024,h=w/2,co=cv(w,h),go=co.getContext('2d'),io=go.createImageData(w,h),o=io.data,cr=cv(w,h),gr=cr.getContext('2d'),ir=gr.createImageData(w,h),r=ir.data,hg=new Float32Array(w*h),x,y,i=0;
  for(y=0;y<h;y++)for(x=0;x<w;x++,i++){
    var X=x/w,Y=y/h,yb=Y+.045*pn(X*4,Y*2,4,2)+.012*pn(X*14+3,Y*8+5,14,8);
    var b1=pn(.5,yb*22,1,22),b2=pn(.5,yb*80+7,1,80),b3=pn(.5,yb*256+3,1,256),tone=.5*b1+.3*b2+.2*b3,cl=pn(X*6+2,Y*5+1,6,5),fine=pn(X*128+1,Y*128+7,128,128);
    var dens=sstep(.4,.7,b2),p1=sstep(.85-.09*dens,.94-.09*dens,pn(X*128,yb*256+11,128,256)),p2=sstep(.85,.92,pn(X*72+3,yb*180+2,72,180))*dens,pore=Math.min(1,p1+p2),open=sstep(.6,.68,pn(X*24+9,Y*12+4,24,12)),po=pore*open,pf=pore*(1-open);
    var k=(.93+.15*(tone-.5)+.07*(cl-.5)+.04*(fine-.5))*(1-.3*po-.07*pf);
    o[i*4]=(198+7*(b1-.5)-6*pf)*k;o[i*4+1]=(188-8*pf)*k;o[i*4+2]=(171-10*(b1-.5)-14*pf)*k;o[i*4+3]=255;
    hg[i]=-po-.12*pf+.06*b3+.04*fine;
    r[i*4]=255;r[i*4+1]=255*Math.min(1,.5+.14*(1-tone)+.45*po-.12*pf+.06*(fine-.5));r[i*4+2]=0;r[i*4+3]=255;
  }
  go.putImageData(io,0,0);gr.putImageData(ir,0,0);
  function rp(t){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(.5,1);return t}
  return{map:rp(tex(co,true)),rough:rp(tex(cr)),normal:rp(normalOf(hg,w,h,1.4*w/1024))};
}
/* v3. Cuir pleine fleur : grain de peau en cellules (1,4 mm), sillons entre les cellules, rides longues très légères. Carte grise (teintée par la
   couleur de la matière : noir du banc, cognac des poufs), brillance (sommets du grain lustrés, sillons mats) et relief. Dalle de 18 cm. */
function leather(){
  var S=LOW?256:512,N=S/4,JX=new Float32Array(N*N),JY=new Float32Array(N*N),co=cv(S,S),go=co.getContext('2d'),io=go.createImageData(S,S),o=io.data,cr=cv(S,S),gr=cr.getContext('2d'),ir=gr.createImageData(S,S),r=ir.data,hg=new Float32Array(S*S),x,y,i,dx,dy;
  for(i=0;i<N*N;i++){JX[i]=HT[(i*2+17)&65535];JY[i]=HT[(i*2+1+40001)&65535]}   /* tirage libre dans la case : cellules de tailles inégales, pas de trame */
  for(y=0,i=0;y<S;y++)for(x=0;x<S;x++,i++){
    var cx=x>>2,cy=y>>2,f1=1e9,f2=1e9;
    for(dy=-1;dy<2;dy++)for(dx=-1;dx<2;dx++){var q=((cy+dy+N)%N)*N+(cx+dx+N)%N,ex=(cx+dx+JX[q])*4-x,ey=(cy+dy+JY[q])*4-y,d2=ex*ex+ey*ey;if(d2<f1){f2=f1;f1=d2}else if(d2<f2)f2=d2}
    var e=(Math.sqrt(f2)-Math.sqrt(f1))/4,top=sstep(0,.36,e),wn=pn(x/S*5,y/S*5+3,5,5),wl=0*wn,mot=pn(x/S*12+4,y/S*12,12,12),c=255*(.84+.13*top+.02*(mot-.5));
    o[i*4]=o[i*4+1]=o[i*4+2]=c;o[i*4+3]=255;hg[i]=top-.45*wl+.3*mot;
    r[i*4]=255;r[i*4+1]=255*(.34+.3*(1-top)+.04*(mot-.5));r[i*4+2]=0;r[i*4+3]=255;
  }
  go.putImageData(io,0,0);gr.putImageData(ir,0,0);
  function rp(t){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(5.5,5.5);return t}
  return{map:rp(tex(co,true)),rough:rp(tex(cr)),normal:rp(normalOf(hg,S,S,1.2*S/512))};
}
/* v3. Trame de la toile sur la tranche des châssis : armure toile, deux fils par dalle (les UV des tranches comptent 2,5 mm par unité) */
var weave=(function(){var S=64,hg=new Float32Array(S*S),x,y,i=0;for(y=0;y<S;y++)for(x=0;x<S;x++,i++){var X=x/S*2,Y=y/S*2,s=(Math.floor(X)+Math.floor(Y))&1;hg[i]=(s?Math.sin(Math.PI*(X%1)):Math.sin(Math.PI*(Y%1)))+.12*HT[i]}return normalOf(hg,S,S,1.1)})();
var mMarble=new THREE.MeshStandardMaterial({map:marble(),color:0xe9e9ec,roughness:.2,metalness:0});
var tw0=performance.now(),WD=wood(),BR=brushed();window.__t.wood=performance.now()-tw0;
var mOak=new THREE.MeshStandardMaterial({map:WD.oak,normalMap:WD.normal,normalScale:new THREE.Vector2(.5,.5),roughnessMap:WD.rough,roughness:1,metalness:0,vertexColors:true});
var mAsh=new THREE.MeshStandardMaterial({map:WD.ash,normalMap:WD.normal,normalScale:new THREE.Vector2(.9,.9),roughnessMap:WD.rough,roughness:.9,metalness:0,vertexColors:true});
var mLacq=new THREE.MeshStandardMaterial({color:0xf6f4ee,roughness:.1,metalness:0,vertexColors:true});
mBrass.color.set(0xc4a15c);mBrass.roughness=1;mBrass.roughnessMap=BR.rough;mBrass.normalMap=BR.normal;mBrass.normalScale=new THREE.Vector2(.25,.25);mBrass.vertexColors=true;
mTrim.vertexColors=true;mEdge.vertexColors=true;mEdge.normalMap=weave;mEdge.normalScale=new THREE.Vector2(.18,.18);mOak.normalScale.set(.45,.45);
mBrass.color.set(0xc3a460);BR.rough.repeat.set(2,5);BR.normal.repeat.set(2,5);   /* v3 : brossage plus serré, laiton moins orangé */
var mCognac=new THREE.MeshStandardMaterial({color:0x6e4326,roughness:.48,metalness:0});
var mStone=new THREE.MeshStandardMaterial({map:(function(){var c=cv(512,256),g=c.getContext('2d');g.fillStyle='#d7ccb7';g.fillRect(0,0,512,256);
  for(var k=0;k<170;k++){var y=Math.random()*256,h=1+Math.random()*3,a=.04+Math.random()*.09;g.fillStyle='rgba('+(Math.random()<.5?'120,100,70':'255,250,240')+','+a+')';g.fillRect(Math.random()*120-60,y,300+Math.random()*400,h)}
  for(var k2=0;k2<90;k2++){g.fillStyle='rgba(95,80,55,.28)';g.fillRect(Math.random()*512,Math.random()*256,1+Math.random()*3,1+Math.random()*2)}
  return tex(c,true)})(),color:0xffffff,roughness:.8,metalness:0});

/* ================= SOL ET PLAFONDS ================= */
/* Béton ciré gris clair : nuages de lissage (taloche), passes de lame en arcs courts, quelques bulles fermées, lustre irrégulier
   (plus brillant là où la lame a serré). Dalle de BTL mètres : couleur, brillance, relief. */
var BTL=2.4;
function beton(){
  var S=LOW?512:1024,co=cv(S,S),go=co.getContext('2d'),io=go.createImageData(S,S),o=io.data,cr=cv(S,S),gr=cr.getContext('2d'),ir=gr.createImageData(S,S),r=ir.data,hg=new Float32Array(S*S),x,y,i=0,Z=1024/S;
  for(y=0;y<S;y++)for(x=0;x<S;x++,i++){
    var X=x/S,Y=y/S,cl=.55*pn(X*3,Y*3,3,3)+.3*pn(X*7+2,Y*7+5,7,7)+.15*pn(X*16+9,Y*16+1,16,16);
    /* passes de lame : traits allongés, couchés dans un sens ou dans l'autre selon la plaque */
    var dirm=sstep(.42,.58,pn(X*4+5,Y*4+3,4,4)),s1=pn(X*48+3,Y*9+1,48,9),s2=pn(X*9+7,Y*48+5,9,48),s3=pn(X*30+1,Y*30+9,30,30),tr=(s1*(1-dirm)+s2*dirm)*.7+.3*s3;
    var burn=sstep(.55,.8,tr)*sstep(.35,.7,pn(X*5+1,Y*5+8,5,5));   /* lustre de lame, par endroits */
    var fine=HT[(y*Z*1024+x*Z)&65535],bub=sstep(.93,.97,pn(X*220+5,Y*220+3,220,220))*sstep(.5,.6,pn(X*12+3,Y*12+7,12,12));
    var k=.95+.11*(cl-.5)+.04*(tr-.5)+.025*(fine-.5)-.09*bub+.025*burn;
    o[i*4]=158*k;o[i*4+1]=156*k;o[i*4+2]=151*k;o[i*4+3]=255;
    hg[i]=.12*tr+.08*cl-.9*bub+.03*fine;
    r[i*4]=255;r[i*4+1]=255*Math.min(1,.5+.1*(cl-.5)-.16*burn+.06*(tr-.5)+.25*bub);r[i*4+2]=0;r[i*4+3]=255;
  }
  go.putImageData(io,0,0);gr.putImageData(ir,0,0);
  function rp(t){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=MAXANI;return t}
  return{map:rp(tex(co,true)),rough:rp(tex(cr)),normal:rp(normalOf(hg,S,S,1.1*S/1024))};
}
var BT=ROOMS.some(function(r,ri){return MODERN(ri)})?beton():null,FLOORB=[];
var FD=D+WALLT,pq=parquet(),floor;
(function(){
  var w=XMAX*PPM,h=FD*PPM,ca=cv(w,h),a=ca.getContext('2d');w=ca.width;h=ca.height;
  a.fillStyle='#fff';a.fillRect(0,0,w,h);
  ROOMS.forEach(function(r){
    var x0=r[0]*PPM,x1=r[1]*PPM,z1=D*PPM,e=1.3*PPM,col='18,12,6';
    a.save();a.beginPath();a.rect(x0,0,x1-x0,z1);a.clip();
    grad(a,0,0,0,e,col,.5,w,h);grad(a,0,z1,0,z1-e*.8,col,.34,w,h);grad(a,x0,0,x0+e,0,col,.5,w,h);grad(a,x1,0,x1-e,0,col,.5,w,h);
    var e2=.13*PPM;grad(a,0,0,0,e2,col,.3,w,h);grad(a,0,z1,0,z1-e2,col,.2,w,h);grad(a,x0,0,x0+e2,0,col,.3,w,h);grad(a,x1,0,x1-e2,0,col,.3,w,h);   /* contact serré au pied des plinthes */
    a.restore();
  });
  /* embrasures : le sol redevient clair dans le passage et sous les fenêtres */
  /* sous les meubles : pénombre large, plus une ombre de contact serrée pour ce qui repose à même le sol */
  a.shadowOffsetX=2000;a.fillStyle='#000';
  /* fp : emprise réelle au sol du meuble (longueur, largeur), distincte de la zone d'évitement de BENCH */
  var FP={longue:[1.62,.58],pierre:[1.7,.46],olivier:[.55,.55],tabouret:[.35,.3],monolithe:[1.9,.5],chene:[1.56,.41]};
  function sh(b,al,bl,gr,sc){var f=FP[b[4]]||[b[2],b[3]],L=f[0]*(sc||1),W=f[1]*(sc||1);a.shadowColor='rgba(20,14,8,'+al+')';a.shadowBlur=bl*PPM;a.beginPath();
    if(ROUND[b[4]])a.arc(b[0]*PPM-2000,b[1]*PPM,(L/2+gr)*PPM,0,7);
    else{a.save();a.translate(b[0]*PPM-2000,b[1]*PPM);a.rotate(-(b[5]||0));a.rect((-L/2-gr)*PPM,(-W/2-gr)*PPM,(L+2*gr)*PPM,(W+2*gr)*PPM);a.restore()}a.fill()}
  BENCH.forEach(function(b){var t=b[4];
    if(t==='longue'){sh(b,.7,.4,.05);sh(b,.6,.08,0);return}   /* boucle de chêne : le patin court au sol sur toute la longueur */
    if(t==='olivier'){sh(b,.75,.36,.1);sh(b,.6,.08,0);sh(b,.85,.035,-.005);sh(b,.22,1.1,.35);return}   /* pot, plus l'ombre douce de la couronne */
    var sol=t==='pierre'||t==='pouf'||t==='monolithe'||t==='tabouret';sh(b,sol?.8:.78,sol?.42:.3,sol?.08:.03);if(sol)sh(b,.7,.1,0);if(t==='monolithe'||t==='tabouret'||t==='pierre')sh(b,.85,.035,-.005)});
  if(!FIRE){}else if(MODERN(1)){sh([FIRE.x,.2,FIRE.w,.4,''],.7,.3,.03);sh([FIRE.x,.2,FIRE.w,.4,''],.8,.06,0)}else sh([FIRE.x,.08,FIRE.w,.55,''],.6,.3,.03);
  a.shadowColor='transparent';dith(a,w,h);
  var g=new THREE.PlaneGeometry(XMAX,FD);g.setAttribute('uv1',new THREE.BufferAttribute(g.attributes.uv.array.slice(),2));
  var ao=tex(ca);ao.channel=1;
  pq.map.repeat.set(XMAX/2,FD/2);pq.normal.repeat.copy(pq.map.repeat);pq.rough.repeat.copy(pq.map.repeat);
  var m=new THREE.MeshStandardMaterial({map:pq.map,normalMap:pq.normal,normalScale:new THREE.Vector2(.55,.55),roughnessMap:pq.rough,roughness:1,metalness:0,aoMap:ao,aoMapIntensity:1,envMapIntensity:1});mats.push(m);
  /* chaque lame reçoit sa propre nuance, tirée de sa position dans la pièce : la dalle de 2 m ne se répète plus à l'œil */
  m.onBeforeCompile=function(sh){sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',
    '#include <map_fragment>\n{ float pX = vMapUv.x * 4.0; float pb = floor( pX ); float pd = mod( pb, 2.0 ) < 0.5 ? -1.0 : 1.0;\n float pi = floor( ( 1.0 - vMapUv.y ) * 16.0 + pd * ( pX - pb ) * 4.0 );\n float h1 = fract( sin( dot( vec2( pb, pi ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); float h2 = fract( sin( dot( vec2( pb, pi ), vec2( 269.5, 183.3 ) ) ) * 43758.5453 );\n float pt = 1.0 + ( h1 - 0.5 ) * 0.2 - step( 0.92, h2 ) * 0.07;\n diffuseColor.rgb *= pt * vec3( 1.0 + ( h2 - 0.5 ) * 0.05, 1.0, 1.0 - ( h2 - 0.5 ) * 0.09 ); }')
    /* l'occlusion peinte éteint aussi les reflets du vernis : sans cela, le sol reste clair sous les meubles */
    .replace('#include <aomap_fragment>','#include <aomap_fragment>\n#ifdef USE_AOMAP\n reflectedLight.indirectSpecular *= ambientOcclusion; reflectedLight.directSpecular *= ambientOcclusion; reflectedLight.directDiffuse *= mix( 1.0, ambientOcclusion, 0.8 );\n#endif')};
  floor=new THREE.Mesh(g,m);floor.rotation.x=-Math.PI/2;floor.position.set(XMAX/2,0,FD/2);floor.receiveShadow=true;scene.add(floor);floor.updateMatrixWorld();floor.matrixAutoUpdate=false;
  if(ROOMS.every(function(r,ri){return MODERN(ri)}))floor.visible=false;   /* le béton couvre tout : l'ancien plancher, juste dessous, ne sert plus qu'aux clics (il clignotait au loin) */
  /* Salle 1 : béton ciré posé sur le parquet (même occlusion peinte, coordonnées uv1 de la salle entière) ; une carte de lumière
     ajoute le jour de la verrière, en nappe douce sous l'ouverture. */
  ROOMS.forEach(function(r,ri){if(!MODERN(ri))return;
    var L=r[1]-r[0],bg=new THREE.PlaneGeometry(L,FD),p=bg.attributes.position,uv=bg.attributes.uv,u1=new Float32Array(p.count*2),u2=new Float32Array(p.count*2),i;
    for(i=0;i<p.count;i++){var x=p.getX(i)+r[0]+L/2,z=FD/2-p.getY(i);uv.setXY(i,x/BTL,z/BTL);u1[i*2]=x/XMAX;u1[i*2+1]=1-z/FD;u2[i*2]=(x-r[0])/L;u2[i*2+1]=1-z/FD}
    bg.setAttribute('uv1',new THREE.BufferAttribute(u1,2));bg.setAttribute('uv2',new THREE.BufferAttribute(u2,2));
    var lw=Math.round(L*20),lh=Math.round(FD*20),cl=cv(lw,lh),l=cl.getContext('2d');l.fillStyle='#000';l.fillRect(0,0,lw,lh);
    l.filter='blur('+Math.round(1.1*20)+'px)';l.fillStyle='rgba(236,240,246,.16)';SKYS[ri].forEach(function(SKY){l.fillRect((SKY.x-r[0]-SKY.w/2-.3)*20,(SKY.z-SKY.d/2-.4)*20,(SKY.w+.6)*20,(SKY.d+.8)*20)});l.filter='none';dith(l,lw,lh);
    var lm=tex(cl);lm.channel=2;
    var bm=new THREE.MeshStandardMaterial({map:BT.map,normalMap:BT.normal,normalScale:new THREE.Vector2(.4,.4),roughnessMap:BT.rough,roughness:1,metalness:0,aoMap:ao,aoMapIntensity:1,lightMap:lm,lightMapIntensity:Math.PI,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});mats.push(bm);bm.userData.env=.3;
    /* chaque gâchée a sa nuance : grandes plaques de 1,2 à 2 m, à peine visibles */
    bm.onBeforeCompile=function(sh){sh.fragmentShader=sh.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\n#ifdef USE_AOMAP\n reflectedLight.indirectSpecular *= ambientOcclusion; reflectedLight.directSpecular *= ambientOcclusion; reflectedLight.directDiffuse *= mix( 1.0, ambientOcclusion, 0.8 );\n#endif')};
    var fm=new THREE.Mesh(bg,bm);fm.rotation.x=-Math.PI/2;fm.position.set(r[0]+L/2,.0006,FD/2);fm.receiveShadow=true;scene.add(fm);fm.updateMatrixWorld();fm.matrixAutoUpdate=false;FLOORB.push(bm);
  });
  /* seuils en chêne sous les embrasures */
  var mSill=new THREE.MeshStandardMaterial({color:0x9c744a,roughness:.45});mats.push(mSill);
  PART.forEach(function(p,pi){var s=new THREE.Mesh(new THREE.BoxGeometry(p[1]-p[0],.012,DZ[1]-DZ[0]),MODERN(pi)?mBlack:mSill);s.position.set((p[0]+p[1])/2,.004,AX);s.receiveShadow=true;scene.add(s)});
})();
ROOMS.forEach(function(r){
  var L=r[1]-r[0],w=L*PPM,h=D*PPM,ca=cv(w,h),a=ca.getContext('2d'),cl=cv(w,h),l=cl.getContext('2d');w=ca.width;h=ca.height;
  a.fillStyle='#fff';a.fillRect(0,0,w,h);var e=.75*PPM,col='14,14,16';
  grad(a,0,0,0,e,col,.2,w,h);grad(a,0,h,0,h-e,col,.24,w,h);grad(a,0,0,e,0,col,.22,w,h);grad(a,w,0,w-e,0,col,.22,w,h);
  var gr=l.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(252,253,255,.3)');gr.addColorStop(1,'rgba(252,253,255,.22)');l.fillStyle='#000';l.fillRect(0,0,w,h);l.fillStyle=gr;l.fillRect(0,0,w,h);
  /* le plafond reçoit le rebond chaud des taches de soleil du parquet, devant chaque baie */
  l.globalCompositeOperation='lighter';CFG.WIN.forEach(function(wx){if(wx<r[0]||wx>r[1])return;var bx=(wx+.3-r[0])*PPM,by=1.25*PPM,R=2.6*PPM,rg=l.createRadialGradient(bx,by,0,bx,by,R);for(var k=0;k<=8;k++){var u=k/8;rg.addColorStop(u,'rgba(255,226,190,'+(.11*Math.pow(1-u,2)).toFixed(4)+')')}l.fillStyle=rg;l.fillRect(0,0,w,h)});l.globalCompositeOperation='source-over';
  dith(a,w,h);dith(l,w,h);
  var m=new THREE.MeshStandardMaterial({color:MODERN(ROOMS.indexOf(r))?0xf6f7f8:0xf3f7ff,roughness:1,aoMap:tex(ca),lightMap:tex(cl),lightMapIntensity:Math.PI});m.shadowSide=THREE.DoubleSide;mats.push(m);
  var cg=new THREE.PlaneGeometry(L,D);
  if(MODERN(ROOMS.indexOf(r))){ /* plafond percé de la verrière (repère local : x le long de la salle, y vers le sud) */
    function rect(P,e,rev){var a=-L/2+e,b=L/2-e,c=-D/2+e,d=D/2-e;if(rev){P.moveTo(a,c);P.lineTo(a,d);P.lineTo(b,d);P.lineTo(b,c)}else{P.moveTo(a,c);P.lineTo(b,c);P.lineTo(b,d);P.lineTo(a,d)}P.closePath();return P}
    /* piste jour : le plafond est fendu tout autour, à 0,7 m des murs (gorge du lèche-mur, voir SLOT) : une couronne et un panneau central */
    var sl=(PISTE==='jour'||PISTE==='murs')&&SLOT,s=rect(new THREE.Shape(),sl?SLOT.off+SLOT.w/2:0),shapes=[s];
    if(sl){var s0=rect(new THREE.Shape(),0);s0.holes.push(rect(new THREE.Path(),SLOT.off-SLOT.w/2,true));shapes.push(s0)}
    SKYS[ROOMS.indexOf(r)].forEach(function(SKY){var hx=SKY.x-(r[0]+r[1])/2,hz=SKY.z-D/2,ho=new THREE.Path();ho.moveTo(hx-SKY.w/2,hz-SKY.d/2);ho.lineTo(hx-SKY.w/2,hz+SKY.d/2);ho.lineTo(hx+SKY.w/2,hz+SKY.d/2);ho.lineTo(hx+SKY.w/2,hz-SKY.d/2);ho.closePath();s.holes.push(ho)});
    cg=new THREE.ShapeGeometry(shapes);var cu=cg.attributes.uv,cp=cg.attributes.position;for(var k=0;k<cp.count;k++)cu.setXY(k,(cp.getX(k)+L/2)/L,(cp.getY(k)+D/2)/D);
  }
  var c=new THREE.Mesh(cg,m);c.rotation.x=Math.PI/2;c.position.set((r[0]+r[1])/2,H,D/2);c.castShadow=true;c.receiveShadow=true;scene.add(c);
});
/* Verrière en lanterne profonde (piste A + C, 13/12/2026) : puits enduit de 1,4 m, évasé vers le bas, dont les parois s'éclairent
   en dégradé vers le haut (le jour y tombe) ; vitrage dépoli tout en haut, sur une résille fine d'acier gris clair. */
var mMull=new THREE.MeshStandardMaterial({color:0xc9cbcd,roughness:.55,metalness:.1});mats.push(mMull);
ROOMS.forEach(function(r,ri){if(!MODERN(ri))return;SKYS[ri].forEach(function(SKY){
  var sp=SKY.sp||0,x0=SKY.x-SKY.w/2,x1=SKY.x+SKY.w/2,z0=SKY.z-SKY.d/2,z1=SKY.z+SKY.d/2,yt=H+SKY.h,
    wt=SKY.w-2*sp,dt=SKY.d-2*sp,u0=x0+sp,u1=x1-sp,v0=z0+sp,v1=z1-sp,
    mW=new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide});   /* hors du soleil direct de la scène (il saturait les parois) : éclairement fixe, sombre au plafond, clair sous le vitrage */
  function well(ax,az,bx,bz,cx,cz,dx,dz,f){ /* paroi évasée : a-b au plafond, au vitrage c au-dessus de b et d au-dessus de a ; sombre en bas, claire en haut */
    var g=new THREE.PlaneGeometry(1,1,1,8),p=g.attributes.position,c=new Uint8Array(p.count*3);
    for(var i=0;i<p.count;i++){var s=p.getX(i)+.5,t=p.getY(i)+.5,k=Math.round(255*f*(.5+.46*Math.pow(t,1.4)));
      p.setXYZ(i,(ax+(bx-ax)*s)*(1-t)+(dx+(cx-dx)*s)*t,H+SKY.h*t,(az+(bz-az)*s)*(1-t)+(dz+(cz-dz)*s)*t);c[i*3]=c[i*3+1]=c[i*3+2]=k}
    g.setAttribute('color',new THREE.BufferAttribute(c,3,true));g.computeVertexNormals();put('well',g,null)}
  well(x0,z1,x0,z0,u0,v0,u0,v1,.95);well(x0,z0,x1,z0,u1,v0,u0,v0,.9);well(x1,z0,x1,z1,u1,v1,u1,v0,.97);well(x1,z1,x0,z1,u0,v1,u1,v1,1);   /* chaque paroi a sa nuance, comme sous un ciel réel */
  put('skyglow',new THREE.PlaneGeometry(wt,dt).rotateX(Math.PI/2),T(SKY.x,yt-.004,SKY.z));
  /* résille fine : fers en T de 30 mm (âme de 40 mm), cadre de 45 mm */
  var fw=.03,fh=.04;
  for(var i=0;i<=SKY.nx;i++){var x=u0+wt*i/SKY.nx,e=(i===0||i===SKY.nx)?fw*1.5:fw;put('mull',new THREE.BoxGeometry(e,.01,dt),T(x,yt-.014,SKY.z));put('mull',new THREE.BoxGeometry(.006,fh,dt),T(x,yt-.019-fh/2,SKY.z))}
  for(var j=0;j<=SKY.nz;j++){var z=v0+dt*j/SKY.nz,e2=(j===0||j===SKY.nz)?fw*1.5:fw;put('mull',new THREE.BoxGeometry(wt,.01,e2),T(SKY.x,yt-.015,z));put('mull',new THREE.BoxGeometry(wt,fh,.006),T(SKY.x,yt-.021-fh/2,z))}
  /* arête du plafond autour de l'ouverture : cornière d'enduit de 15 mm qui accroche la lumière */
  [[SKY.x,z0,SKY.w+.02,.015],[SKY.x,z1,SKY.w+.02,.015],[x0,SKY.z,.015,SKY.d],[x1,SKY.z,.015,SKY.d]].forEach(function(q){put('well',new THREE.BoxGeometry(q[2],.012,q[3]),T(q[0],H+.006,q[1]))});
  flush('well',mW,true);flush('mull',mMull,false);flush('skyglow',new THREE.MeshBasicMaterial({color:new THREE.Color(.9,.925,.96),toneMapped:false}),false,false);
})});

/* Toit d'ombre, jamais visible : il déborde des murs ouest, est et nord et couvre les passages. Sans lui, le soleil
   fuit en un liseré clair dans les angles (les murs n'ont pas d'épaisseur dans la carte d'ombre). */
(function(){var m=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});m.shadowSide=THREE.DoubleSide;
  var r=new THREE.Mesh(new THREE.PlaneGeometry(XMAX+2,D+1),m);r.rotation.x=Math.PI/2;r.position.set(XMAX/2,H+.03,D/2-.5);r.castShadow=true;r.receiveShadow=false;r.updateMatrixWorld();r.matrixAutoUpdate=false;scene.add(r)})();

/* ================= MURS, MOULURES, BAIES ================= */
var CORNICE=[[0,0],[.23,0],[.23,-.026],[.212,-.032],[.206,-.052],[.176,-.064],[.146,-.088],[.118,-.124],[.102,-.164],[.086,-.19],[.06,-.2],[.06,-.222],[.036,-.232],[.03,-.28],[.012,-.286],[.012,-.315],[0,-.315]];
var PLINTH=[[0,0],[.024,0],[.024,.15],[.032,.158],[.032,.172],[.024,.186],[.014,.204],[0,.204]];
var CHAIR=[[0,-.036],[.012,-.036],[.018,-.02],[.032,-.012],[.032,.012],[.018,.02],[.012,.036],[0,.036]];
var RAIL=[[0,-.026],[.014,-.026],[.02,-.01],[.036,0],[.036,.014],[.02,.024],[0,.024]];
var CHY=.78,RAILY=3.1,CW=.12;
/* soubassement : plinthe, cimaise basse et panneaux moulurés entre s0 et s1 */
function dado(W,s0,s1){
  var j0=s0<1e-6,j1=s1>W.L-1e-6;sweep(W,PLINTH,s0,s1,0,null,j0,j1);sweep(W,CHAIR,s0,s1,CHY,null,j0,j1);
  var len=s1-s0,n=Math.max(1,Math.round(len/1.25)),gap=.13,pw=(len-gap*(n+1))/n;
  if(pw<.25)return;
  for(var i=0;i<n;i++){var a=s0+gap+i*(pw+gap);ring(W,a,a+pw,.3,CHY-.1,.03,.014)}
}
function crown(W){sweep(W,CORNICE,0,W.L,H,null,1,1);sweep(W,RAIL,0,W.L,RAILY,null,1,1)}
var poolsOf=function(W,room,wall){if(!SPOTS)return[];return HANG.filter(function(h){return h.room===room&&h.wall===wall}).map(function(h){return{s:W.s(h.x,h.z),y:CFG.MID}})};

/* Salle contemporaine : plinthe en creux (joint d'ombre de 12 mm au pied du mur), pas de corniche ni de lambris */
function reveal(W,s0,s1){if(s1-s0>.02)lbox(W,'gap',s0,s1,0,.012,0,.0015)}
ROOMS.forEach(function(r,ri){
  var x0=r[0],x1=r[1],L=x1-x0,W,mo=MODERN(ri),cr=mo?function(){}:crown,da=mo?reveal:dado,sky=mo?.05:0;
  /* nord */
  W=new Wall(x0,0,1,0,L);wallFace(W,null,{pools:poolsOf(W,ri,'N'),add:.03,fire:null,modern:sky});cr(W);
  if(ri===1&&FIRE){var fs=FIRE.x-x0,fh=mo?FIRE.w/2:.8;da(W,0,fs-fh);da(W,fs+fh,L)}else da(W,0,L);
  /* sud, à contre-jour, percé de portes-fenêtres */
  W=new Wall(x1,D,-1,0,L);var holes=[],cuts=[0];
  CFG.WIN.forEach(function(wx){if(wx>x0&&wx<x1){var s=W.s(wx,D);holes.push([s-CFG.WINW/2,s+CFG.WINW/2,0,CFG.WINH]);cuts.push(s-CFG.WINW/2,s+CFG.WINW/2)}});
  cuts.push(L);cuts.sort(function(a,b){return a-b});
  wallFace(W,holes,{dim:.05,bounce:.09,pools:poolsOf(W,ri,'S'),halo:holes.map(function(q){return(q[0]+q[1])/2}),modern:sky});cr(W);
  for(var k=0;k<cuts.length;k+=2)da(W,cuts[k]+(k&&!mo?.1:0),cuts[k+1]-(k+2<cuts.length&&!mo?.1:0));
  holes.forEach(function(q){(mo?windowModern:windowAt)(W,(q[0]+q[1])/2)});
  /* ouest */
  W=new Wall(x0,D,0,-1,D);var sd0=W.s(x0,DZ[1]),sd1=W.s(x0,DZ[0]);
  wallFace(W,(ri>0||ENTREE)?[[sd0,sd1,0,DH]]:null,{pools:poolsOf(W,ri,'O'),spill:-.1,cl:.1,modern:sky});cr(W);
  if(mo){if(ri===0&&ENTREE){reveal(W,0,sd0);reveal(W,sd1,D)}else{reveal(W,0,D);if(ri===0)flushDoor(W,sd0,sd1)}}
  else{dado(W,0,sd0-CW);dado(W,sd1+CW,D);casing(W,sd0,sd1,DH,CW,.03);if(ri===0)closedDoor(W,sd0,sd1)}
  /* est */
  W=new Wall(x1,0,0,1,D);
  var last=ri===ROOMS.length-1;
  wallFace(W,last?null:[[DZ[0],DZ[1],0,DH]],{pools:poolsOf(W,ri,'E'),spill:.1,cr:.1,modern:sky});cr(W);
  if(last)da(W,0,D);else if(mo){reveal(W,0,DZ[0]);reveal(W,DZ[1],D)}else{dado(W,0,DZ[0]-CW);dado(W,DZ[1]+CW,D);casing(W,DZ[0],DZ[1],DH,CW,.03)}
  /* rail d'éclairage et rosace ; salle contemporaine : rail noir en U de 35 mm, suspendu à 30 mm du plafond par des tiges */
  var o=SPOT.o,y=H-.02,t=.034;
  if(!SPOTS){}else if(mo){var ty=H-.048,tt=.035,rl=[[(x0+x1)/2,o,L-2*o+tt,tt],[(x0+x1)/2,D-o,L-2*o+tt,tt],[x0+o,D/2,tt,D-2*o],[x1-o,D/2,tt,D-2*o]];
    rl.forEach(function(q){put('black',new THREE.BoxGeometry(q[2],.03,q[3]),T(q[0],ty,q[1]));
      var n=Math.max(2,Math.round(Math.max(q[2],q[3])/1.6)),k;for(k=0;k<=n;k++){var f=k/n,px=q[2]>q[3]?q[0]-q[2]/2+.1+f*(q[2]-.2):q[0],pz=q[2]>q[3]?q[1]:q[1]-q[3]/2+.1+f*(q[3]-.2);
        put('black',new THREE.CylinderGeometry(.003,.003,.033,6),T(px,H-.0165,pz));put('black',new THREE.CylinderGeometry(.014,.014,.004,12),T(px,H-.002,pz))}});
  }else{
    put('trim',new THREE.BoxGeometry(L-2*o+t,.03,t),T((x0+x1)/2,y,o));put('trim',new THREE.BoxGeometry(L-2*o+t,.03,t),T((x0+x1)/2,y,D-o));
    put('trim',new THREE.BoxGeometry(t,.03,D-2*o),T(x0+o,y,D/2));put('trim',new THREE.BoxGeometry(t,.03,D-2*o),T(x1-o,y,D/2));
    if(ri<2)rose((x0+x1)/2,D/2,ri===0?.62:.52);
  }
});
/* ================= CIMAISES ET MUR COURBE ================= */
/* Cimaises libres de 3,6 m : deux faces enduites (même lumière peinte que les murs, puis précalculée), chants et dessus blancs, plinthe en creux */
function poolsAt(W,test){if(!SPOTS)return[];return HANG.filter(test).map(function(h){return{s:W.s(h.x,h.z),y:CFG.MID}})}
var mCap=new THREE.MeshStandardMaterial({color:0xf2f2f0,roughness:.9,metalness:0});mats.push(mCap);
var RA=.015;   /* arêtes des cimaises et du mur courbe adoucies au rayon de 15 mm, comme un enduit sur cornière arrondie */
CIM.forEach(function(c){
  var x0=c.x-c.L/2,x1=c.x+c.L/2,zn=c.z-CT/2,zs=c.z+CT/2;
  [[new Wall(x1-RA,zn,-1,0,c.L-2*RA),zn,-1],[new Wall(x0+RA,zs,1,0,c.L-2*RA),zs,1]].forEach(function(q){var W=q[0];
    wallFace(W,null,{h:CH-SOC-RA,y0:SOC,modern:.04,cl:.1,cr:.1,pools:poolsAt(W,function(h){return h.wall==='C'&&Math.abs(h.z-q[1])<.02&&h.nz===q[2]&&Math.abs(h.x-c.x)<c.L/2})})});
  var pl=new THREE.Mesh(new THREE.BoxGeometry(c.L-.05,SOC,CT-.05),mGap);pl.position.set(c.x,SOC/2,c.z);pl.receiveShadow=true;scene.add(pl);   /* socle en retrait : la cimaise semble posée sur une ombre */
  /* coiffe aux arêtes adoucies (rayon RA) : dessus, bouts et leurs arrondis ; ses grandes faces restent 0,5 mm derrière les faces enduites */
  var cf=new THREE.Mesh(new RoundedBoxGeometry(c.L,CH-SOC,CT-.001,5,RA),mCap);cf.position.set(c.x,SOC+(CH-SOC)/2,c.z);cf.castShadow=true;cf.receiveShadow=false;scene.add(cf);WALLS.push(cf);
});
/* Mur courbe : deux faces en bandes (40 pans), coordonnées de texture déroulées le long de l'arc pour la lumière ; dessus et bouts blancs */
(function(){
  var N=40,a0=ARC.a0,a1=ARC.a1,ri=ARC.r-ARC.t/2,ro=ARC.r+ARC.t/2;
  function face(r,inner){
    var b0=a0+RA/r,b1=a1-RA/r,L=(b1-b0)*r,P=[],Nn=[],U=[],I=[],k;   /* la face s'arrête où commence l'arrondi des arêtes */
    for(k=0;k<=N;k++){var a=b0+(b1-b0)*k/N,cx=Math.cos(a),sz=Math.sin(a),sv=inner?(a-b0)*r:(b1-a)*r;
      [SOC,CH-RA].forEach(function(y){P.push(ARC.x+r*cx,y,ARC.z+r*sz);Nn.push(inner?-cx:cx,0,inner?-sz:sz);U.push(sv/L,(y-SOC)/(CH-RA-SOC))})}
    for(k=0;k<N;k++){var b=k*2;if(inner)I.push(b,b+2,b+1,b+1,b+2,b+3);else I.push(b,b+1,b+2,b+1,b+3,b+2)}
    var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
    var pools=inner?HANG.filter(function(h){return h.arc!=null}).map(function(h){return{s:(h.arc-a0)*r-RA,y:CFG.MID}}):[];
    var m=new THREE.Mesh(g,wallMat(bakeWall(L,{h:CH-SOC-RA,modern:.04,cl:.1,cr:.1,pools:pools}),L,true));m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m);WALLS.push(m);
  }
  face(ri,true);face(ro,false);
  (function(){var P=[],I=[],k,r1=ri+.025,r2=ro-.025;for(k=0;k<=N;k++){var a=a0+(a1-a0)*k/N,c=Math.cos(a),z=Math.sin(a);P.push(ARC.x+r1*c,0,ARC.z+r1*z,ARC.x+r1*c,SOC,ARC.z+r1*z,ARC.x+r2*c,0,ARC.z+r2*z,ARC.x+r2*c,SOC,ARC.z+r2*z)}
    for(k=0;k<N;k++){var b=k*4;I.push(b,b+4,b+1,b+1,b+4,b+5,b+2,b+3,b+6,b+3,b+7,b+6)}var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
    var gm=mGap.clone();gm.side=THREE.DoubleSide;var pm=new THREE.Mesh(g,gm);scene.add(pm)})();   /* socle en retrait du mur courbe */
  /* coiffe aux arêtes adoucies : section en rectangle arrondi en haut (rayon RA), balayée le long de l'arc ; aux deux bouts, la section
     se resserre en quart de cercle (bouts arrondis), puis un bouchon plat. Ses flancs restent 0,5 mm derrière les faces enduites. */
  (function(){
    var NC=6,rings=[],k,P=[],I=[];
    function sec(e){var p=[],r0=ri+.0005+e,r1=ro-.0005-e,yt=CH-e,j,t;p.push([r0,SOC]);
      for(j=0;j<=NC;j++){t=Math.PI-j*Math.PI/2/NC;p.push([r0+RA+RA*Math.cos(t),yt-RA+RA*Math.sin(t)])}
      for(j=0;j<=NC;j++){t=Math.PI/2-j*Math.PI/2/NC;p.push([r1-RA+RA*Math.cos(t),yt-RA+RA*Math.sin(t)])}
      p.push([r1,SOC]);return p}
    var st=[[a0,RA]];for(k=1;k<=3;k++){var f=k*Math.PI/8;st.push([a0+RA*(1-Math.cos(f))/ARC.r,RA*(1-Math.sin(f))])}   /* bout de départ, du bouchon au plein */
    for(k=0;k<=N;k++)st.push([a0+RA/ARC.r+(a1-a0-2*RA/ARC.r)*k/N,0]);
    for(k=3;k>=1;k--){var f2=k*Math.PI/8;st.push([a1-RA*(1-Math.cos(f2))/ARC.r,RA*(1-Math.sin(f2))])}
    st.push([a1,RA]);
    var K=0;st.forEach(function(q){var c=Math.cos(q[0]),z=Math.sin(q[0]),S=sec(q[1]);K=S.length;S.forEach(function(v){P.push(ARC.x+v[0]*c,v[1],ARC.z+v[0]*z)})});
    for(k=0;k<st.length-1;k++)for(var j=0;j<K-1;j++){var A=k*K+j,B=A+1,C=A+K,Dd=C+1;I.push(A,C,B,B,C,Dd)}
    var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
    var mcf=mCap.clone();mcf.side=THREE.DoubleSide;mats.push(mcf);var m=new THREE.Mesh(g,mcf);m.castShadow=true;m.receiveShadow=false;scene.add(m);WALLS.push(m);   /* sens des triangles indifférent */
    [0,st.length-1].forEach(function(r){var Q=[],J=[],q,c=Math.cos(st[r][0]),z=Math.sin(st[r][0]);sec(st[r][1]).forEach(function(v){Q.push(ARC.x+v[0]*c,v[1],ARC.z+v[0]*z)});
      for(q=1;q<K-1;q++)J.push(0,q,q+1);var gc=new THREE.BufferGeometry();gc.setAttribute('position',new THREE.Float32BufferAttribute(Q,3));gc.setIndex(J);gc.computeVertexNormals();
      var mc=new THREE.Mesh(gc,mcf);mc.castShadow=true;mc.receiveShadow=false;scene.add(mc);WALLS.push(mc)});
  })();
})();
/* embrasures entre les salles : tableaux et linteau lambrissés */
/* Entrée du musée : le mur ouest de la salle 1 s'ouvre sur un vestibule blanc, fermé au fond par une porte vitrée pleine de jour.
   La visite commence là : on passe le seuil et on arrive dans la grande salle sous la verrière. */
if(ENTREE)(function(){
  var x0=-3.6,x1=-WALLT,z0=DZ[0]-1.75,z1=DZ[1]+1.15,hv=3.05,th=x1-x0,xm=(x0+x1)/2,zm=(z0+z1)/2;
  var mv=new THREE.MeshStandardMaterial({color:0xf1f1ef,roughness:.92,metalness:0,side:THREE.BackSide,emissive:0xf4f5f7,emissiveIntensity:.07});mats.push(mv);
  var bg=new THREE.BoxGeometry(th,hv,z1-z0);bg.setIndex(Array.from(bg.index.array).slice(6));bg.clearGroups();   /* sans la face côté salle : c'est l'ouverture */
  var box=new THREE.Mesh(bg,mv);box.position.set(xm,hv/2,zm);box.receiveShadow=true;scene.add(box);box.updateMatrixWorld();box.matrixAutoUpdate=false;
  if(BT){var fm=new THREE.MeshStandardMaterial({map:BT.map,roughnessMap:BT.rough,normalMap:BT.normal,normalScale:new THREE.Vector2(.4,.4),roughness:1,metalness:0,color:0xe6e6e4,emissive:0x202022,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});mats.push(fm);
    var fg=new THREE.PlaneGeometry(th,z1-z0),fu=fg.attributes.uv;for(var k=0;k<fu.count;k++)fu.setXY(k,fu.getX(k)*th/BTL,fu.getY(k)*(z1-z0)/BTL);
    var f=new THREE.Mesh(fg,fm);f.rotation.x=-Math.PI/2;f.position.set(xm,.0006,zm);f.receiveShadow=true;scene.add(f)}
  /* mur d'entrée côté vestibule, percé de l'ouverture */
  var sh=new THREE.Shape();sh.moveTo(z0,0);sh.lineTo(z1,0);sh.lineTo(z1,hv);sh.lineTo(z0,hv);sh.closePath();
  var ho=new THREE.Path();ho.moveTo(DZ[0],0);ho.lineTo(DZ[0],DH);ho.lineTo(DZ[1],DH);ho.lineTo(DZ[1],0);ho.closePath();sh.holes.push(ho);
  var mf=mv.clone();mf.side=THREE.FrontSide;mats.push(mf);
  var fw0=new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateY(-Math.PI/2),mf);fw0.position.x=x1-.001;fw0.receiveShadow=true;scene.add(fw0);
  /* nom de l'artiste en lettrage vinyle, à gauche de l'ouverture, comme à l'entrée d'une exposition */
  var nc=cv(1024,256),ng=nc.getContext('2d'),NF='"Helvetica Neue","Neue Haas Grotesk Text Pro",Helvetica,Arial,"Liberation Sans",sans-serif';
  ng.fillStyle='#fff';ng.textBaseline='alphabetic';ng.font='500 112px '+NF;ng.fillText('Bruno Guichard',8,128);ng.font='400 52px '+NF;ng.fillText('Peintures',10,214);
  var nt=tex(nc,false);nt.anisotropy=MAXANI;var nw=1.5,nh=nw*256/1024;
  var nm=new THREE.Mesh(new THREE.PlaneGeometry(nw,nh).rotateY(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x2c2c2b,alphaMap:nt,transparent:true,depthWrite:false,roughness:.6,metalness:0,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));
  nm.position.set(x1-.003,1.6,DZ[0]-.2-nw/2);scene.add(nm);
  /* embrasure dans l'épaisseur du mur : tableaux lisses et linteau, seuil d'acier */
  put('trim',new THREE.BoxGeometry(WALLT,DH,.03),T(-WALLT/2,DH/2,DZ[0]+.015));put('trim',new THREE.BoxGeometry(WALLT,DH,.03),T(-WALLT/2,DH/2,DZ[1]-.015));
  put('trim',new THREE.BoxGeometry(WALLT,.03,DZ[1]-DZ[0]),T(-WALLT/2,DH-.015,AX));put('black',new THREE.BoxGeometry(WALLT,.012,DZ[1]-DZ[0]),T(-WALLT/2,.004,AX));
  /* fond : porte vitrée à deux vantaux, profils d'acier noir, jour blanc derrière (aucune vue extérieure) */
  var gw=1.9,gh=2.7,gz0=AX-gw/2,gz1=AX+gw/2,gx=x0+.02;
  put('glow',new THREE.PlaneGeometry(gw,gh).rotateY(Math.PI/2),T(gx-.01,gh/2,AX));
  var fw=.05;[[gz0,gz0+fw],[gz1-fw,gz1],[AX-fw/2,AX+fw/2]].forEach(function(q){put('black',new THREE.BoxGeometry(.06,gh,q[1]-q[0]),T(gx+.03,gh/2,(q[0]+q[1])/2))});
  [0,gh-fw,1.05].forEach(function(y,i){put('black',new THREE.BoxGeometry(.06,i===2?.03:fw,gw),T(gx+.03,y+(i===2?.015:fw/2),AX))});
  [AX-.09,AX+.09].forEach(function(z){put('black',new THREE.CylinderGeometry(.012,.012,.9,10),T(gx+.1,1.1,z))});
})();
PART.forEach(function(p,pi){
  var xm=(p[0]+p[1])/2,th=p[1]-p[0],plain=MODERN(pi);   /* passage qui ouvre sur une salle contemporaine : tableaux lisses, sans lambris */
  put('trim',new THREE.BoxGeometry(th,DH,.03),T(xm,DH/2,DZ[0]+.015));put('trim',new THREE.BoxGeometry(th,DH,.03),T(xm,DH/2,DZ[1]-.015));
  put('trim',new THREE.BoxGeometry(th,.03,DZ[1]-DZ[0]),T(xm,DH-.015,AX));
  var Wa=new Wall(p[0],DZ[0]+.03,1,0,th),Wb=new Wall(p[1],DZ[1]-.03,-1,0,th);
  if(!plain)[Wa,Wb].forEach(function(W){ring(W,.07,th-.07,.3,CHY-.1,.026,.012);ring(W,.07,th-.07,CHY+.12,DH-.2,.026,.012)});
});

function rose(x,z,R){
  var pr=[[0,0],[1,0],[1,-.02],[.96,-.03],[.93,-.022],[.86,-.022],[.83,-.05],[.74,-.06],[.7,-.04],[.6,-.04],[.57,-.07],[.46,-.085],[.4,-.06],[.3,-.06],[.26,-.1],[.14,-.12],[.1,-.09],[0,-.09]];
  var pts=pr.map(function(p){return new THREE.Vector2(p[0]*R,p[1]*R*.9)});
  put('trim',new THREE.LatheGeometry(pts,64),T(x,H,z));
}
/* Porte-fenêtre : embrasure, dormant, deux vantaux à petits bois, crémone. Derrière, un plan blanc lumineux : aucune vue extérieure. */
function windowAt(W,sc){
  var w=CFG.WINW,h=CFG.WINH,a=sc-w/2,b=sc+w/2,dp=WALLT,zf=-dp+.1;   /* o négatif : dans l'épaisseur du mur */
  lbox(W,'trim',a-.03,a,0,h,-dp,0);lbox(W,'trim',b,b+.03,0,h,-dp,0);lbox(W,'trim',a-.03,b+.03,h,h+.03,-dp,0);
  casing(W,a,b,h,.1,.028);
  var f=.05,d0=zf-.03,d1=zf+.03;
  lbox(W,'trim',a,a+f,0,h,d0,d1);lbox(W,'trim',b-f,b,0,h,d0,d1);lbox(W,'trim',a,b,h-f,h,d0,d1);lbox(W,'trim',a,b,0,.05,d0,d1);
  var lw=(w-2*f)/2,st=.052,e0=zf-.022,e1=zf+.022;
  [a+f,a+f+lw].forEach(function(l0,k){
    var l1=l0+lw,y0=.05,y1=h-f;
    lbox(W,'trim',l0,l0+st,y0,y1,e0,e1);lbox(W,'trim',l1-st,l1,y0,y1,e0,e1);lbox(W,'trim',l0,l1,y1-.06,y1,e0,e1);lbox(W,'trim',l0,l1,y0,y0+.1,e0,e1);
    lbox(W,'trim',l0+st,l1-st,y0+.1,y0+.5,zf-.012,zf+.012);lbox(W,'trim',l0,l1,y0+.5,y0+.58,e0,e1);
    ring(W,l0+st+.03,l1-st-.03,y0+.14,y0+.46,.022,.01,'trim',zf+.012);
    var g0=y0+.58,g1=y1-.06,n=4;for(var i=1;i<n;i++){var yy=g0+(g1-g0)*i/n;lbox(W,'trim',l0+st,l1-st,yy-.011,yy+.011,zf-.014,zf+.014)}
  });
  lbox(W,'trim',sc-.024,sc+.024,.05,h-f,zf+.022,zf+.036);
  lbox(W,'brass',sc-.005,sc+.005,.25,h-.25,zf+.036,zf+.046);
  put('brass',new THREE.SphereGeometry(.022,12,8),new M4().multiplyMatrices(W.m,T(sc,1.08,zf+.07)));
  put('brass',new THREE.CylinderGeometry(.007,.007,.04,8).rotateX(Math.PI/2),new M4().multiplyMatrices(W.m,T(sc,1.08,zf+.05)));
  put('glow',new THREE.PlaneGeometry(w+.2,h+.2),new M4().multiplyMatrices(W.m,T(sc,h/2,-dp+.05)));
}
/* Porte-fenêtre d'acier (salle contemporaine) : tableaux enduits sans chambranle, menuiserie en profils d'acier noir de 50 mm,
   deux vantaux et une imposte fixe, poignée bâton. Même plan lumineux derrière. */
function windowModern(W,sc){
  var w=CFG.WINW,h=CFG.WINH,a=sc-w/2,b=sc+w/2,dp=WALLT,zf=-dp+.09,f=.05,d0=zf-.025,d1=zf+.025,e0=zf-.018,e1=zf+.018,ti=h-.62;
  lbox(W,'trim',a-.012,a,0,h,-dp,0);lbox(W,'trim',b,b+.012,0,h,-dp,0);lbox(W,'trim',a-.012,b+.012,h,h+.012,-dp,0);   /* retours d'enduit, arêtes vives */
  lbox(W,'black',a,a+f,0,h,d0,d1);lbox(W,'black',b-f,b,0,h,d0,d1);lbox(W,'black',a,b,h-f,h,d0,d1);lbox(W,'black',a,b,0,.03,d0,d1);   /* dormant */
  lbox(W,'black',a+f,b-f,ti-.025,ti+.025,d0,d1);   /* traverse d'imposte */
  var lw=(w-2*f)/2,st=.042;
  [a+f,a+f+lw].forEach(function(l0){var l1=l0+lw;   /* ouvrants : cadre de 42 mm, parclose fine côté salle */
    lbox(W,'black',l0,l0+st,.03,ti-.025,e0,e1);lbox(W,'black',l1-st,l1,.03,ti-.025,e0,e1);lbox(W,'black',l0,l1,ti-.025-st,ti-.025,e0,e1);lbox(W,'black',l0,l1,.03,.03+st*1.6,e0,e1);
    lbox(W,'black',l0+st,l1-st,.03+st*1.6-.004,.03+st*1.6+.004,e1,e1+.006);lbox(W,'black',l0+st,l1-st,ti-.025-st-.004,ti-.025-st,e1,e1+.006)});
  /* poignées bâton de 450 mm sur platines rondes */
  [sc-.04,sc+.04].forEach(function(s){put('black',new THREE.CylinderGeometry(.009,.009,.45,12),new M4().multiplyMatrices(W.m,T(s,1.1,e1+.05)));
    [.92,1.28].forEach(function(yy){put('black',new THREE.CylinderGeometry(.006,.006,.05,8).rotateX(Math.PI/2),new M4().multiplyMatrices(W.m,T(s,yy,e1+.025)))})});
  put('glow',new THREE.PlaneGeometry(w+.2,h+.2),new M4().multiplyMatrices(W.m,T(sc,h/2,-dp+.05)));
}
/* Porte affleurante (salle contemporaine) : deux vantaux peints comme le mur, joints creux de 6 mm, tirettes d'acier noir */
function flushDoor(W,s0,s1){
  var mid=(s0+s1)/2,g=.006;
  lbox(W,'gap',s0-g,s0,0,DH+g,0,.0015);lbox(W,'gap',s1,s1+g,0,DH+g,0,.0015);lbox(W,'gap',s0,s1,DH,DH+g,0,.0015);lbox(W,'gap',mid-g/2,mid+g/2,0,DH,0,.0015);
  [mid-.07,mid+.07].forEach(function(s){put('black',new THREE.BoxGeometry(.018,.62,.018),new M4().multiplyMatrices(W.m,T(s,1.05,.045)));
    [.8,1.3].forEach(function(yy){put('black',new THREE.CylinderGeometry(.006,.006,.036,8).rotateX(Math.PI/2),new M4().multiplyMatrices(W.m,T(s,yy,.018)))})});
}
/* Porte à deux vantaux, fermée, dans l'axe de l'enfilade */
function closedDoor(W,s0,s1){
  var mid=(s0+s1)/2;lbox(W,'trim',s0,s1,0,DH,.004,.03);
  [[s0,mid-.004],[mid+.004,s1]].forEach(function(q){
    lbox(W,'trim',q[0]+.003,q[1]-.003,.003,DH-.003,.03,.05);
    var a=q[0]+.11,b=q[1]-.11;ring(W,a,b,.16,.86,.035,.018,'trim',.05);ring(W,a,b,.98,2.02,.035,.018,'trim',.05);ring(W,a,b,2.14,DH-.14,.035,.018,'trim',.05);
  });
  [mid-.06,mid+.06].forEach(function(s){put('brass',new THREE.SphereGeometry(.028,14,10),new M4().multiplyMatrices(W.m,T(s,1.05,.1)));put('brass',new THREE.CylinderGeometry(.009,.012,.05,10).rotateX(Math.PI/2),new M4().multiplyMatrices(W.m,T(s,1.05,.072)))});
}
/* Cheminée de marbre et trumeau mouluré, salle 2 (absente de la halle) */
(function(){if(!FIRE||ROOMS.length<2)return;
  var r=ROOMS[1],W=new Wall(r[0],0,1,0,r[1]-r[0]),c=FIRE.x-r[0],mb=function(s0,s1,y0,y1,o0,o1){ /* veinage continu d'un bloc à l'autre : coordonnées de texture tirées de la position */
    var g=new THREE.BoxGeometry(s1-s0,y1-y0,o1-o0).translate((s0+s1)/2,(y0+y1)/2,(o0+o1)/2),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,i;
    for(i=0;i<p.count;i++){var ax=Math.abs(n.getX(i)),az=Math.abs(n.getZ(i));if(az>.5)uv.setXY(i,p.getX(i)/.9,p.getY(i)/.9);else if(ax>.5)uv.setXY(i,p.getZ(i)/.9+.37,p.getY(i)/.9);else uv.setXY(i,p.getX(i)/.9,p.getZ(i)/.9+.61)}
    put('marble',g,W.m.clone())};
  if(MODERN(1)){
    /* socle de pierre blanche adoucie sur toute la largeur, foyer en long au-dessus : fond noirci, cadre d'acier noir de 20 mm, à fleur du mur */
    var hw=FIRE.w/2,y0=.34,y1=.66,fw=.75,dp=.14;   /* foyer en bandeau 1,5 x 0,32 m : caisson d'acier noir de 14 cm posé sur le socle */
    mb(c-hw,c+hw,0,y0,0,.4);
    lbox(W,'gap',c-hw-.003,c+hw+.003,0,.012,.003,.4);   /* joint d'ombre au pied du socle */
    lbox(W,'soot',c-fw,c+fw,y0,y1,0,.006);
    /* braises : lueur chaude au pied des bûches, qui remonte sur le fond noirci (texture peinte, sans lumière ajoutée) */
    var gc=cv(256,64),gg=gc.getContext('2d'),rg;gg.fillStyle='#0c0a09';gg.fillRect(0,0,256,64);
    [[128,64,120,.85],[70,62,60,.55],[190,62,64,.6]].forEach(function(q){rg=gg.createRadialGradient(q[0],q[1],0,q[0],q[1],q[2]);rg.addColorStop(0,'rgba(255,120,40,'+q[3]+')');rg.addColorStop(.35,'rgba(170,50,14,'+(q[3]*.5)+')');rg.addColorStop(1,'rgba(40,12,6,0)');gg.fillStyle=rg;gg.fillRect(0,0,256,64)});
    var gt=tex(gc,true),gm=new THREE.Mesh(new THREE.PlaneGeometry(2*fw,y1-y0),new THREE.MeshBasicMaterial({map:gt}));gm.applyMatrix4(new M4().multiplyMatrices(W.m,T(c,(y0+y1)/2,.0075)));gm.matrixAutoUpdate=false;scene.add(gm);
    lbox(W,'black',c-fw-.012,c-fw,y0,y1+.012,0,dp);lbox(W,'black',c+fw,c+fw+.012,y0,y1+.012,0,dp);lbox(W,'black',c-fw-.012,c+fw+.012,y1,y1+.012,0,dp);
    lbox(W,'black',c-fw,c+fw,y0,y0+.006,.006,dp);   /* sole d'acier */
    [[-.42,.05,0],[-.1,.06,.3],[.25,.05,-.2],[.05,.045,0]].forEach(function(q,i){   /* bûches de céramique, grises, posées en vrac */
      var g=new THREE.CylinderGeometry(q[1],q[1]*1.06,i===3?.5:.42,9).rotateZ(Math.PI/2).rotateY(q[2]);put('gap',g,new M4().multiplyMatrices(W.m,T(c+q[0],y0+.006+q[1]+(i===3?.08:0),.07)))});
    return}
  mb(c-.78,c+.78,0,.025,0,.46);
  [-1,1].forEach(function(k){var s=c+k*.57;mb(s-.1,s+.1,.025,.14,0,.2);mb(s-.085,s+.085,.14,.96,0,.17);mb(s-.1,s+.1,.96,1.02,0,.2);
    ring(W,s-.055,s+.055,.2,.9,.014,.008,'marble',.17)});
  mb(c-.67,c+.67,1.02,1.2,0,.17);mb(c-.2,c+.2,1.05,1.17,.17,.182);
  mb(c-.47,c+.47,.9,1.02,0,.15);
  put('marble',new RoundedBoxGeometry(1.56,.05,.3,3,.016),new M4().multiplyMatrices(W.m,T(c,1.225,.15)));
  mb(c-.72,c+.72,1.2,1.212,0,.24);
  lbox(W,'soot',c-.47,c+.47,.025,.9,0,.012);lbox(W,'black',c-.47,c-.45,.025,.9,.012,.1);lbox(W,'black',c+.45,c+.47,.025,.9,.012,.1);lbox(W,'black',c-.47,c+.47,.88,.9,.012,.1);
  ring(W,c-.6,c+.6,1.36,RAILY-.14,.05,.024);ring(W,c-.5,c+.5,1.46,RAILY-.24,.02,.01);
})();
/* Mobilier de regard : modèles Blender (mobilier/mobilier.js), avec repli sur les formes procédurales ci-dessous si le fichier manque */
var MOBOAK=null,MOBSTONE=null,MOBENV=[],MOBMOD=[],MOBG=[],ENV=null,ENVM=null;
function useMobilier(){
  if(!window.MOBILIER)return false;
  try{
    /* v3 : matières propres au mobilier. Les maillages portent une occlusion par sommet (creux des coutures, jeux, joints d'ombre) ;
       chêne à l'échelle des cadres, travertin et cuir en trois cartes (couleur, brillance, relief), fil de couture à part. */
    var oak=mOak.clone();oak.vertexColors=true;oak.normalScale=new THREE.Vector2(.8,.8);
    ['map','normalMap','roughnessMap'].forEach(function(k){if(mOak[k]){var t=mOak[k].clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/WOODL,8);t.needsUpdate=true;oak[k]=t}});
    var TV=travertine(),st=new THREE.MeshStandardMaterial({map:TV.map,normalMap:TV.normal,normalScale:new THREE.Vector2(.9,.9),roughnessMap:TV.rough,roughness:1,metalness:0,vertexColors:true});
    var LE=leather(),cuir=function(col,ns){return new THREE.MeshStandardMaterial({color:col,map:LE.map,normalMap:LE.normal,normalScale:new THREE.Vector2(ns,ns),roughnessMap:LE.rough,roughness:1,metalness:0,vertexColors:true})};
    var lea=cuir(0x2b2622,.5),cog=cuir(0x7d4c2b,.5),fil=function(col){return new THREE.MeshStandardMaterial({color:col,roughness:.72,metalness:0,vertexColors:true})},filN=fil(0x4d443b),filC=fil(0x9c7147);
    var steel=new THREE.MeshStandardMaterial({color:0x242326,roughness:.32,metalness:.8,vertexColors:true});
    oak.normalScale.set(.45,.45);oak.userData.env=.5;st.userData.env=.35;lea.userData.env=.75;cog.userData.env=.45;steel.userData.env=.95;filN.userData.env=filC.userData.env=.2;MOBENV=[lea,cog,steel,filN,filC,mTrim];
    var mats={cuir:lea,cognac:cog,acier:steel,chene:oak,travertin:st,fil:filN},matsP={cuir:lea,cognac:cog,acier:steel,chene:oak,travertin:st,fil:filC},NOMS={cuir:'banc_cuir',pierre:'travertin',chene:'banc_chene',pouf:'pouf'},gs=[];
    /* salle contemporaine : cuir naturel clair, chêne fumé au fil vertical (tabourets tournés), béton du pot, écorce et feuillage d'olivier */
    var nat=cuir(0x8e6040,.45);nat.userData.env=.5;
    var oakV=oak.clone();oakV.color.set(0x9e9282);   /* les UV du tabouret portent le fil le long de U, comme le banc */oakV.userData.env=.45;
    var bet=new THREE.MeshStandardMaterial({color:0xe2ded8,map:BT?BT.map:null,roughnessMap:BT?BT.rough:null,normalMap:BT?BT.normal:null,normalScale:new THREE.Vector2(.6,.6),roughness:1.15,metalness:0,vertexColors:true});bet.userData.env=.2;
    var terre=new THREE.MeshStandardMaterial({color:0x4a423a,roughness:1,metalness:0,vertexColors:true,normalMap:plaster,normalScale:new THREE.Vector2(2,2)});
    var ecorce=new THREE.MeshStandardMaterial({color:0x857c70,roughness:.95,metalness:0,vertexColors:true,normalMap:LE.normal,normalScale:new THREE.Vector2(1.6,1.6)});ecorce.userData.env=.15;
    var feuille=new THREE.MeshStandardMaterial({color:0x7f8b66,roughness:.58,metalness:0,vertexColors:true,side:THREE.DoubleSide,shadowSide:THREE.DoubleSide});feuille.userData.env=.35;
    /* revers des feuilles d'olivier : gris argenté, plus mat que le dessus */
    var revers=new THREE.MeshStandardMaterial({color:0xaeb3a0,roughness:.75,metalness:0,vertexColors:true,side:THREE.DoubleSide,shadowSide:THREE.DoubleSide});revers.userData.env=.35;
    MOBENV.push(nat,oakV,bet,ecorce,feuille,revers);MOBMOD=[nat,oakV,bet,ecorce,feuille,revers];
    var matsM={feuille_revers:revers,cognac:nat,cuir:nat,acier:steel,chene:oakV,travertin:st,fil:filC,beton:bet,terre:terre,ecorce:ecorce,feuille:feuille};
    NOMS.monolithe='monolithe';NOMS.longue='longue';NOMS.tabouret='tabouret';NOMS.olivier='olivier';
    BENCH.forEach(function(b){var t=b[4]||'cuir',nom=NOMS[t];
      if(!MOBILIER.meubles[nom]){PROC.push(b);return}   /* modèle pas encore exporté : forme simple en attendant */
      var g=MOBILIER.build(THREE,nom,((t in {monolithe:1,longue:1,tabouret:1,olivier:1})||MODERN(roomAt(b[0])))?matsM:t==='pouf'?matsP:mats);g.position.set(b[0],0,b[1]);g.rotation.y=b[5]||0;g.updateMatrixWorld(true);gs.push(g)});
    gs.forEach(function(g){scene.add(g)});MOBG=gs;MOBOAK=oak;MOBSTONE=st;return true;
  }catch(e){console.warn('Mobilier Blender indisponible, repli procédural',e);PROC=BENCH.slice();return false}
}
/* le mobilier (2 Mo) n'est plus sur le chemin critique : il est chargé après l'ouverture de la galerie (voir « Mobilier différé » en fin de fichier).
   Si le fichier est déjà là (page ancienne qui l'inclut encore), on le pose tout de suite. */
var PROC=[],MOBOK=window.MOBILIER?useMobilier():false;
PROC.forEach(function(b){
  var m=b[4]||'cuir',x=b[0],z=b[1],L=b[2],Dp=b[3];
  if(m==='cuir'){
    put('leather',new RoundedBoxGeometry(L,.1,Dp,4,.025),T(x,.42,z));
    [-1,1].forEach(function(k){var xx=x+k*(L/2-.14);put('black',new THREE.BoxGeometry(.03,.37,.03),T(xx,.185,z-Dp/2+.05));put('black',new THREE.BoxGeometry(.03,.37,.03),T(xx,.185,z+Dp/2-.05));put('black',new THREE.BoxGeometry(.03,.03,Dp-.1),T(xx,.355,z))});
    put('black',new THREE.BoxGeometry(L-.28,.025,.03),T(x,.355,z));
  }else if(m==='pierre'){
    /* monolithe de travertin, posé sur un pied en retrait : il semble flotter */
    put('stone',new RoundedBoxGeometry(L,.4,Dp,5,.02),T(x,.04+.2,z));
    put('black',new THREE.BoxGeometry(L-.16,.04,Dp-.16),T(x,.02,z));
  }else if(m==='chene'){
    /* banc à lattes de chêne sur piétement d'acier noirci */
    var n=7,gap=.012,w=(Dp-(n-1)*gap)/n,k;
    for(k=0;k<n;k++)put('oak',woodUV(new RoundedBoxGeometry(L,.04,w,2,.006),40+k),T(x,.42,z-Dp/2+w/2+k*(w+gap)));
    [-1,1].forEach(function(s){var xx=x+s*(L/2-.2);
      put('black',new THREE.BoxGeometry(.03,.4,.03),T(xx,.2,z-Dp/2+.04));put('black',new THREE.BoxGeometry(.03,.4,.03),T(xx,.2,z+Dp/2-.04));
      put('black',new THREE.BoxGeometry(.03,.03,Dp-.05),T(xx,.385,z));put('black',new THREE.BoxGeometry(.03,.03,Dp-.05),T(xx,.06,z))});
  }else if(m==='pouf'){
    var r=L/2,pts=[[0,.002],[r*.9,.002],[r*.98,.04],[r,.14],[r,.34],[r*.94,.4],[r*.7,.44],[r*.3,.455],[0,.46]].map(function(p){return new THREE.Vector2(p[0],p[1])});
    put('cognac',new THREE.LatheGeometry(pts,44),T(x,0,z));
    put('black',new THREE.TorusGeometry(r*.5,.004,6,36).rotateX(Math.PI/2),T(x,.452,z));  /* surpiqûre */
  }else if(m==='monolithe'){
    put('stone',new RoundedBoxGeometry(1.9,.42,.5,4,.012),T(x,.21,z));
  }else if(m==='tabouret'){
    var tp=[[0,0],[.18,0],[.18,.04],[.11,.12],[.09,.22],[.11,.32],[.17,.4],[.17,.44],[0,.43]].map(function(p){return new THREE.Vector2(p[0],p[1])});
    put('oak',new THREE.LatheGeometry(tp,32),T(x,0,z));
  }else if(m==='longue'){
    var lm=new M4().makeRotationY(b[5]||0).setPosition(x,0,z);
    put('cognac',new RoundedBoxGeometry(1.5,.06,.55,3,.02),lm.clone().multiply(T(0,.38,0)));put('black',new THREE.BoxGeometry(1.3,.02,.04),lm.clone().multiply(T(0,.1,0)));
  }else if(m==='olivier'){
    put('stone',new THREE.CylinderGeometry(.275,.25,.5,32),T(x,.25,z));put('oak',new THREE.CylinderGeometry(.04,.06,1.3,10),T(x,1.1,z));
  }
});

window.__t.salle=performance.now()-T0;
/* ================= TABLEAUX ================= */
var picks=[],works=[];
/* Cadres : toile nue sur châssis, caisse américaine en chêne ou en frêne noirci, baguette laquée à gradin, gradin en chêne, filet de laiton */
var FRAMES=['chene','nue','frene','laque','nue','etage','laiton','frene','nue','chene','laque','nue','frene','etage','nue','chene','laiton','nue','laque','frene','nue','etage','chene','nue'];
/* Profils en coupe [u, z, occlusion] : u vers l'extérieur depuis le bord de la toile, z depuis le mur. Chaque profil est
   extrudé sur les quatre côtés et coupé d'onglet à 45 degrés ; les arêtes portent un chanfrein de 1,2 mm qui accroche la lumière.
   zc : recul du dos de la toile (elle repose sur le fond de la caisse ou dans la feuillure). */
function frameSpec(style,th){
  var c=.0012,zc,zf,W,g,zF,P;
  if(style==='nue')return{zc:.005,ext:0,zF:.005+th};
  if(style==='chene'||style==='frene'||style==='laiton'){ /* caisse américaine : jour autour de la toile, toile en retrait de la face */
    var q=style==='chene'?[.012,.008,.011,.004]:style==='frene'?[.012,.01,.015,.006]:[.008,.005,.005,.003];
    zc=q[0];g=q[1];W=g+q[2];zf=zc+th;zF=zf+q[3];
    P=[[W,.002,.7],[W,zF-c],[W-c,zF],[g+c,zF],[g,zF-c],[g,zc,.3],[-.004,zc,.22]];
    return{zc:zc,ext:W,zF:zF,P:P,type:style==='chene'?'oak':style==='frene'?'ash':'brass',back:.3};
  }
  if(style==='laque'){ /* baguette laquée à gradin : listel près de la toile, gorge, plat, chant */
    zc=.01;zf=zc+th;W=.046;var s2=.017,zS=zf+.007,r=.004;zF=zf+.026;
    P=[[W,.002,.7],[W,zF-c],[W-c,zF],[s2+c,zF],[s2,zF-c],[s2,zS+r,.86],[s2-r,zS,.84],[c,zS],[0,zS-c],[0,zf-.001,.8]];
    return{zc:zc,ext:W,zF:zF,P:P,type:'lacq',back:.6};
  }
  /* gradin en chêne : listel haut contre la toile, plat bas vers l'extérieur */
  zc=.01;zf=zc+th;W=.04;var s=.014,zL=zf+.004,zH=zf+.024;zF=zH;
  P=[[W,.002,.7],[W,zL-c],[W-c,zL],[s+.003,zL,.84],[s,zL+.003,.84],[s,zH-c],[s-c,zH],[c,zH],[0,zH-c],[0,zf-.001,.8]];
  return{zc:zc,ext:W,zF:zF,P:P,type:'oak',back:.6};
}
var RZ=[0,1,2,3].map(function(k){return new M4().makeRotationZ(k*Math.PI/2)});
/* Cadres modélisés dans Blender (cadres.js, voir cadres/LISEZ-MOI.md) : coupes balayées à la dimension de chaque tableau,
   versées dans les mêmes lots que le reste (un maillage par matière). Rend null si cadres.js manque ou échoue : on retombe sur frameOf. */
var CADMAT={chene:'oak',frene:'ash',laque:'lacq',laiton:'brass',toile:'edge'};
function cadreOf(base,h,style,seed){
  try{
    var C=window.CADRES;if(!C||!C.types||!C.types[style])return null;
    var r=C.build(style,h.pw,h.ph,seed),k,gs=[];if(!r||!(r.zc>0)||!(r.zF>0))return null;
    for(k in r.parts){if(!CADMAT[k])return null;var d=r.parts[k],g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(d.position,3));g.setAttribute('normal',new THREE.BufferAttribute(d.normal,3));
      g.setAttribute('uv',new THREE.BufferAttribute(d.uv,2));g.setAttribute('color',new THREE.BufferAttribute(d.color,3,true));gs.push([CADMAT[k],g])}
    gs.forEach(function(q){put(q[0],q[1],base)});return r;
  }catch(e){if(window.console&&!cadreOf.dit){cadreOf.dit=1;console.warn('cadres.js : repli sur les cadres intégrés',e)}return null}
}
function frameOf(base,h,sp,seed){
  if(!sp.P)return;
  var pts=sp.P.map(function(p){return[p[1],p[0],p[2]]}),k;
  for(k=0;k<4;k++){var half=(k&1)?h.ph/2:h.pw/2,oth=(k&1)?h.pw/2:h.ph/2;
    strip(sp.type,pts,new M4().multiplyMatrices(base,RZ[k]).multiply(T(0,oth,0)),-half,half,{b0:-1,b1:-1,us:1/WOODL,vs:1/WOODW,uo:hash(seed*4+k,31)*9,vo:hash(seed*4+k,32)*9})}
}
var shadowTex=(function(){ /* carte alpha : ombre de contact serrée et pénombre large, blanc sur noir */
  var c=cv(256,256),g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,256,256);g.globalCompositeOperation='lighter';g.shadowOffsetX=1000;g.fillStyle='#fff';
  g.shadowColor='rgba(72,72,72,1)';g.shadowBlur=30;g.fillRect(38-1000,38,180,180);
  g.shadowColor='rgba(70,70,70,1)';g.shadowBlur=9;g.fillRect(39-1000,39,178,178);return tex(c)})();
/* Cartels : carton plume de 5 mm contrecollé d'un papier mat blanc neutre, 9 x 4,5 cm. Règle d'accrochage : à droite du tableau,
   à 17 cm du bord extérieur du cadre, le bas du carton aligné sur le bas du cadre.
   Une seule fonction dessine le cartel du mur (atlas) et celui qui sort du mur au survol : même mise en page, au millimètre. */
var CART={w:.30,h:.17,t:.0002,gap:.12,y:1.4,cols:4,rows:Math.ceil(POS.length/4)};   /* texte mural : 30 x 17 cm, à 12 cm du cadre */
var CCW=LOW?512:768,CCH=Math.round(CCW*CART.h/CART.w);
var atlas=cv(CCW*CART.cols,CCH*CART.rows),ag=atlas.getContext('2d');ag.clearRect(0,0,atlas.width,atlas.height);
var FIBRE=(function(){ /* grain du papier : mouchetis et fibres courtes, à peine visibles */
  var c=cv(160,160),g=c.getContext('2d'),im=g.createImageData(160,160),d=im.data,r=424242,i;
  for(i=0;i<d.length;i+=4){r=(r*1664525+1013904223)|0;var k=(r>>>9)&255,dk=k&1;d[i]=d[i+1]=d[i+2]=dk?60:255;d[i+3]=(k>>1)*(dk?.085:.11)}
  g.putImageData(im,0,0);g.lineWidth=.7;g.lineCap='round';
  for(i=0;i<46;i++){var x=hash(i,61)*160,y=hash(i,62)*160,a=hash(i,63)*6.283,l=3+hash(i,64)*7;g.strokeStyle=hash(i,65)>.5?'rgba(255,255,255,.34)':'rgba(96,84,64,.1)';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l*.5+hash(i,66)*2-1,y+Math.sin(a)*l*.5+hash(i,67)*2-1,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
  return c})();
/* Lettrage vinyle mat découpé, posé à même le mur (usage des galeries blanches) : trois lignes au même corps, interligne serré,
   la ligne de pied sur le bas du cadre. Dessiné en blanc sur fond transparent : sert de masque à une encre gris anthracite. */
/* Texte mural (13/12/2026) : le titre en grand, lisible de loin, comme les textes muraux des musées ; nom et technique en petit dessous.
   Le pied du texte est sur le bas du cadre. Blanc sur transparent : masque d'une encre gris anthracite. */
function drawVinyl(g,x,y,Wp,n){
  var u=Wp/(CART.w*1000),Hp=Wp*CART.h/CART.w,F='"Helvetica Neue","Neue Haas Grotesk Text Pro",Helvetica,Arial,"Liberation Sans",sans-serif',em=56*u,sz=17*u,w;
  g.save();g.translate(x,y);g.fillStyle='#fff';g.textAlign='left';g.textBaseline='alphabetic';if('letterSpacing' in g)g.letterSpacing=(-.012*em).toFixed(2)+'px';
  g.font='500 '+em.toFixed(2)+'px '+F;w=Math.max(g.measureText('Sans titre').width,g.measureText(String(n)).width);if(w>Wp-4*u){em*=(Wp-4*u)/w;g.font='500 '+em.toFixed(2)+'px '+F}
  var b4=Hp-2*u,b3=b4-sz*1.35,b2=b3-sz*.72-15*u,b1=b2-em*1.02;
  g.fillText('Sans titre',1.5*u,b1);g.fillText(String(n),1.5*u,b2);
  if('letterSpacing' in g)g.letterSpacing='0px';
  g.font='500 '+sz.toFixed(2)+'px '+F;g.fillText('Bruno Guichard',1.5*u,b3);
  g.font='400 '+sz.toFixed(2)+'px '+F;g.fillText('Peinture',1.5*u,b4);
  g.restore();
}
function drawCartel(g,x,y,Wp,n){
  var Hp=Wp*CART.h/CART.w,u=Wp/(CART.w*1000),F='"Helvetica Neue","Neue Haas Grotesk Text Pro",Helvetica,Arial,"Liberation Sans",sans-serif',e=Math.max(1,.45*u),gr;   /* u : pixels par millimètre */
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,Wp,Hp);g.clip();
  g.fillStyle='#f3f2ef';g.fillRect(0,0,Wp,Hp);
  g.fillStyle=g.createPattern(FIBRE,'repeat');g.fillRect(0,0,Wp,Hp);
  /* lumière du spot, venue d'en haut : le haut du carton est un peu plus clair, le bas un peu plus sourd */
  gr=g.createLinearGradient(0,0,0,Hp);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(.45,'rgba(255,255,255,0)');gr.addColorStop(.55,'rgba(70,58,40,0)');gr.addColorStop(1,'rgba(70,58,40,.055)');g.fillStyle=gr;g.fillRect(0,0,Wp,Hp);
  /* arêtes : le papier tourne sur le chant, clair en haut, ombré en bas et sur les côtés */
  g.fillStyle='rgba(255,255,255,.85)';g.fillRect(0,0,Wp,e);
  g.fillStyle='rgba(52,42,28,.2)';g.fillRect(0,Hp-e,Wp,e);
  g.fillStyle='rgba(52,42,28,.09)';g.fillRect(0,0,e,Hp);g.fillRect(Wp-e,0,e,Hp);
  g.textAlign='left';g.textBaseline='alphabetic';
  /* mise en page de cartel de musée : nom et titre en tête, technique calée sur la marge du bas ; encre presque noire, jamais pure */
  g.fillStyle='#1d1d1b';g.font='500 '+(4.4*u).toFixed(2)+'px '+F;g.fillText('Bruno Guichard',7*u,12.5*u);
  g.font='italic 400 '+(4.4*u).toFixed(2)+'px '+F;g.fillText('Sans titre '+n,7*u,18.6*u);
  g.fillStyle='#5f5e5a';g.font='400 '+(3.3*u).toFixed(2)+'px '+F;g.fillText('Peinture',7*u,38*u);
  g.restore();
}
/* le carton : face imprimée et quatre chants (10 triangles), dos contre le mur ; q = [u0, v0, u1, v1] dans la texture */
function cartGeo(q){
  var w=CART.w/2,hh=CART.h/2,t=CART.t,P=[],N=[],U=[],C=[],m=[q[0]+(q[2]-q[0])*.04,(q[1]+q[3])/2],M=[m,m,m,m];
  function quad(v,n,uv,col){[0,1,2,0,2,3].forEach(function(k){P.push(v[k][0],v[k][1],v[k][2]);N.push(n[0],n[1],n[2]);U.push(uv[k][0],uv[k][1]);C.push(col,col,col)})}
  quad([[-w,-hh,t],[w,-hh,t],[w,hh,t],[-w,hh,t]],[0,0,1],[[q[0],q[1]],[q[2],q[1]],[q[2],q[3]],[q[0],q[3]]],255);
  quad([[-w,hh,t],[w,hh,t],[w,hh,0],[-w,hh,0]],[0,1,0],M,250);
  quad([[-w,-hh,0],[w,-hh,0],[w,-hh,t],[-w,-hh,t]],[0,-1,0],M,196);
  quad([[w,-hh,t],[w,-hh,0],[w,hh,0],[w,hh,t]],[1,0,0],M,226);
  quad([[-w,-hh,0],[-w,-hh,t],[-w,hh,t],[-w,hh,0]],[-1,0,0],M,226);
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(N),3));
  g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(U),2));g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(C),3,true));return g;
}
/* Relief de la peinture : la couleur reste celle de la photo, mais les reliefs de la touche (tirés des variations de clarté de l'image)
   prennent la lumière du spot, venue d'en haut et de face, avec un léger lustre d'huile qui suit le regard. Calcul dans le shader :
   quatre lectures voisines de l'image, rien à précalculer ni à télécharger. Les aplats restent intacts (gain neutre en moyenne). */
var RELIEF={rlf:{value:LOW?4:5.2},rls:{value:.95},rlg:{value:.08}};   /* uniformes partagés par les 30 toiles */
function paintRelief(m){
  m.onBeforeCompile=function(sh){
    sh.uniforms.rlf=RELIEF.rlf;sh.uniforms.rls=RELIEF.rls;sh.uniforms.rlg=RELIEF.rlg;
    sh.vertexShader='varying vec3 vObjView;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vObjView = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz - transformed;');
    sh.fragmentShader='varying vec3 vObjView;\nuniform float rlf;\nuniform float rls;\nuniform float rlg;\n'+sh.fragmentShader.replace('#include <map_fragment>',[
      '#include <map_fragment>',
      '#ifdef USE_MAP',
      ' vec2 ts = 1.0 / vec2( textureSize( map, 0 ) );',
      ' const vec3 LW = vec3( 0.299, 0.587, 0.114 );',
      ' float hl = dot( texture2D( map, vMapUv - vec2( ts.x, 0.0 ) ).rgb, LW ), hr = dot( texture2D( map, vMapUv + vec2( ts.x, 0.0 ) ).rgb, LW );',
      ' float hd = dot( texture2D( map, vMapUv - vec2( 0.0, ts.y ) ).rgb, LW ), hu = dot( texture2D( map, vMapUv + vec2( 0.0, ts.y ) ).rgb, LW );',
      ' vec3 rn = normalize( vec3( ( hl - hr ) * rlf, ( hd - hu ) * rlf, 1.0 ) );',
      ' vec3 rL = normalize( vec3( 0.0, 0.62, 0.78 ) );',
      ' float rsh = 1.0 + rls * ( dot( rn, rL ) - rL.z );',
      ' diffuseColor.rgb *= clamp( rsh, 0.72, 1.22 );',
      ' vec3 rV = normalize( vObjView ), rH = normalize( rL + rV );',
      ' float rsp = pow( max( dot( rn, rH ), 0.0 ), 48.0 ) * clamp( length( rn.xy ) * 5.0, 0.0, 1.0 );',
      ' diffuseColor.rgb += rlg * rsp;',
      '#endif'].join('\n'));
  };
  m.customProgramCacheKey=function(){return 'relief'};
}
var lookM=new M4(),upV=new V3(0,1,0);
var cartHits=[],cartM=[],HITMAT=new THREE.MeshBasicMaterial({visible:false});
var LIFTS=[];
HANG.forEach(function(h,i){
  LIFT={i:i,r:{}};
  var W=new Wall(h.x,h.z,h.nz,-h.nx,1),base=new M4().multiplyMatrices(W.m,T(0,CFG.MID,0)),th=.032,style=FRAMES[i%FRAMES.length],cad=cadreOf(base,h,style,i),sp=cad||frameSpec(style,th);
  /* châssis : chants de toile ; nu, 5 mm de jour derrière ; encadré, il repose au fond de la caisse */
  if(!cad){put('edge',shadeZ(new THREE.BoxGeometry(h.pw,h.ph,th),sp.P?sp.back:.72,sp.P?(sp.back<.5?.8:1):1),new M4().multiplyMatrices(base,T(0,0,sp.zc+th/2)));frameOf(base,h,sp,i);}
  /* ombre de contact sur le mur, décalée vers le bas (lumière zénithale) et proportionnée à la saillie */
  put('shadow',new THREE.PlaneGeometry((h.pw+2*sp.ext+.02)/.7,(h.ph+2*sp.ext+.02)/.7),new M4().multiplyMatrices(base,T(.3*sp.zF,-.9*sp.zF,.0025)));
  /* face peinte : image affichée telle quelle, sans éclairage ni tone mapping */
  var mat=new THREE.MeshBasicMaterial({color:new THREE.Color(h.bg),toneMapped:false});paintRelief(mat);
  var m=new THREE.Mesh(new THREE.PlaneGeometry(h.pw,h.ph),mat);m.applyMatrix4(new M4().multiplyMatrices(base,T(0,0,sp.zc+th+.0008)));m.updateMatrixWorld();m.matrixAutoUpdate=false;m.userData.i=i;scene.add(m);picks.push(m);
  LIFT.face=m;LIFT.base=m.matrix.clone();LIFTS[i]=LIFT;LIFT=null;
  works.push({h:h,mat:mat,lo:null,hi:null,state:0});
  /* cartel */
  var cx=(i%CART.cols)*CCW,cy=Math.floor(i/CART.cols)*CCH,fx=(typeof sp!=='undefined'&&sp&&sp.ext)||0;   /* fx : largeur réelle du cadre au-delà de la toile */
  drawVinyl(ag,cx,cy,CCW,h.n);
  var cs=h.pw/2+fx+CART.gap+CART.w/2,cyy=CFG.MID-h.ph/2-fx+CART.h/2,cm;
  if(h.arc!=null){var rf=ARC.r-ARC.t/2-.0015,ta=h.arc+cs/rf;cm=new M4().multiplyMatrices(new Wall(ARC.x+rf*Math.cos(ta),ARC.z+rf*Math.sin(ta),-Math.sin(ta),Math.cos(ta),1).m,T(0,cyy,0))}   /* le lettrage suit la courbure du mur */
  else cm=new M4().multiplyMatrices(W.m,T(cs,cyy,0));cartM[i]=cm;
  var vg=new THREE.PlaneGeometry(CART.w,CART.h,h.arc!=null?16:1,1),vu=vg.attributes.uv,vp=vg.attributes.position;
  if(h.arc!=null)for(var kk=0;kk<vp.count;kk++){var xx=vp.getX(kk);vp.setZ(kk,xx*xx/(2*(ARC.r-ARC.t/2)))}   /* sur le mur courbe, le lettrage épouse la courbure */
  var q=[cx/atlas.width,1-(cy+CCH)/atlas.height,(cx+CCW)/atlas.width,1-cy/atlas.height];
  for(var k=0;k<vu.count;k++)vu.setXY(k,q[0]+vu.getX(k)*(q[2]-q[0]),q[1]+vu.getY(k)*(q[3]-q[1]));
  LIFT=LIFTS[i];LIFT.cm=cm;put('cartel',vg,new M4().multiplyMatrices(cm,T(0,0,.0006)));LIFT=null;   /* film vinyle : 0,1 mm, à fleur du mur */
  var hit=new THREE.Mesh(new THREE.PlaneGeometry(CART.w+.04,CART.h+.04),HITMAT);hit.applyMatrix4(new M4().multiplyMatrices(cm,T(0,0,CART.t+.002)));hit.updateMatrixWorld();hit.matrixAutoUpdate=false;hit.userData.c=i;scene.add(hit);cartHits.push(hit);
  if(SPOTS){
  /* spot sur rail */
  var o=SPOT.o,sm=MODERN(h.room)?'black':'trim',hp=new V3(h.x+h.nx*o,MODERN(h.room)?H-.063:H-.035,h.z+h.nz*o),tg=new V3(h.x,CFG.MID+.1,h.z);
  if(h.wall==='C'||h.wall==='A'){var ra=Math.atan2(h.nz,-h.nx);   /* rail de 1 m parallèle à la cimaise, suspendu par deux tiges */
    put('black',new THREE.BoxGeometry(1,.03,.035),new M4().makeRotationY(Math.atan2(h.nx,h.nz)).setPosition(hp.x,H-.048,hp.z));
    [-.4,.4].forEach(function(k){var px=hp.x+h.nz*k,pz=hp.z-h.nx*k;put('black',new THREE.CylinderGeometry(.003,.003,.033,6),T(px,H-.0165,pz));put('black',new THREE.CylinderGeometry(.014,.014,.004,12),T(px,H-.002,pz))})}
  if(sm==='black')put('black',new THREE.BoxGeometry(.05,.03,.04),T(hp.x,hp.y+.004,hp.z));   /* adaptateur de rail */
  put(sm,new THREE.CylinderGeometry(.007,.007,.07,8),T(hp.x,hp.y-.035,hp.z));
  var bp=new V3(hp.x,hp.y-.085,hp.z);lookM.lookAt(tg,bp,upV);lookM.setPosition(bp);   /* l'axe +Z local pointe vers le tableau */
  put(sm,new THREE.CylinderGeometry(.033,.03,.13,20,1).rotateX(Math.PI/2),lookM.clone());
  put(sm,new THREE.CylinderGeometry(.036,.036,.012,20,1).rotateX(Math.PI/2).translate(0,0,.066),lookM.clone());
  put('lens',new THREE.CircleGeometry(.027,20).translate(0,0,.0725),lookM.clone());
  }
});
var cartelTex=tex(atlas,false);cartelTex.anisotropy=MAXANI;

flush('trim',mTrim,true);flush('marble',mMarble,true);flush('black',mBlack,true);flush('leather',mLeather,true);flush('brass',mBrass,false);
flush('soot',mSoot,false);flush('gap',mGap,false);flush('oak',mOak,true);flush('ash',mAsh,true);flush('lacq',mLacq,true);flush('cognac',mCognac,true);flush('stone',mStone,true);flush('edge',mEdge,false);flush('glow',mGlow,false,false);flush('lens',mLens,false,false);
var mShadow=new THREE.MeshBasicMaterial({color:0x1a130a,alphaMap:shadowTex,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
flush('shadow',mShadow,false,false);
/* papier mat éclairé comme le mur ; la part émise tient lieu du faisceau du spot (peint sur le mur, absent des lumières réelles) */
/* encre du vinyle : anthracite mat satiné, éclairée comme le mur */
flush('cartel',new THREE.MeshStandardMaterial({color:0x2c2c2b,vertexColors:true,alphaMap:cartelTex,transparent:true,depthWrite:false,roughness:.6,metalness:0,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),false,true);
/* Survol d'un tableau (ou de son texte mural) : le tableau se détache du mur, s'avance de 5 cm et grandit de 12 %, son ombre s'élargit ;
   le texte mural fonce et grandit de 15 % depuis son coin bas gauche (pas de filet de couleur : refusé par Tristan).
   On déplace seulement les sommets du tableau dans les lots fusionnés (plages notées par LIFT) et la matrice de sa toile. */
LIFTS.forEach(function(L){var k,r,m,a;L.parts=[];for(k in L.r){r=L.r[k];m=FMESH[k+'#'+r.g];if(!m)continue;a=m.geometry.attributes.position;
  L.parts.push({a:a,c:k==='cartel'?m.geometry.attributes.color:null,s:r.s,e:r.e,o:a.array.slice(r.s*3,r.e*3),sh:k==='shadow',txt:k==='cartel'})}});
var HOV={i:-1,k:0,want:-1},liftM=new M4(),liftS=new M4();
var FIL=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));
FIL.matrixAutoUpdate=false;FIL.visible=false;FIL.renderOrder=2;scene.add(FIL);
function liftMat(out,h,sc,d){return out.makeTranslation(h.x+h.nx*d,CFG.MID,h.z+h.nz*d).multiply(liftS.makeScale(sc,sc,sc)).multiply(liftM.makeTranslation(-h.x,-CFG.MID,-h.z))}
function liftApply(i,k){var L=LIFTS[i],h=HANG[i];if(!L)return;
  var A=liftMat(new M4(),h,1+.12*k,.05*k),S=liftMat(new M4(),h,1+.2*k,0),
      ts=1+.15*k,Tx=new M4().multiplyMatrices(L.cm,T(-CART.w/2+(h.pw*.07+.04)*k,-CART.h/2,.004*k)).multiply(new M4().makeScale(ts,ts,1)).multiply(T(CART.w/2,CART.h/2,0)).multiply(new M4().copy(L.cm).invert());
  L.parts.forEach(function(p){var M=p.txt?Tx:p.sh?S:A,e=M.elements,o=p.o,ar=p.a.array,b=p.s*3,n=o.length,q,x,y,z;
    for(q=0;q<n;q+=3){x=o[q];y=o[q+1];z=o[q+2];ar[b+q]=e[0]*x+e[4]*y+e[8]*z+e[12];ar[b+q+1]=e[1]*x+e[5]*y+e[9]*z+e[13];ar[b+q+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}
    if(p.a.addUpdateRange)p.a.addUpdateRange(b,n);p.a.needsUpdate=true;
    if(p.c){var ca=p.c.array,cv=Math.round(255*(1-.62*k));for(q=b;q<b+n;q++)ca[q]=cv;if(p.c.addUpdateRange)p.c.addUpdateRange(b,n);p.c.needsUpdate=true}});
  L.face.matrix.multiplyMatrices(A,L.base);L.face.matrixWorldNeedsUpdate=true;L.face.updateMatrixWorld(true);
  /* filet : 7 cm x 4 mm, 13 mm sous la ligne de base du numéro, il se trace de gauche à droite */
  var fk=Math.max(0,Math.min(1,(k-.25)/.75)),fw=.07*fk,x0=-CART.w/2+.0015,z0=h.arc!=null?(x0*x0)/(2*(ARC.r-ARC.t/2))+.001:.0009;
  FIL.visible=false;fk=0;if(FIL.visible){FIL.material.color.set(h.c);FIL.matrix.multiplyMatrices(Tx,L.cm).multiply(T(x0+fw/2,CART.h/2-.1198,z0)).multiply(new M4().makeScale(fw,.004,1));FIL.matrixWorldNeedsUpdate=true;FIL.updateMatrixWorld(true)}
}
function hovStep(dt){
  if(HOV.want!==HOV.i&&HOV.k<.01){if(HOV.i>=0)liftApply(HOV.i,0);HOV.i=HOV.want;HOV.k=0}
  if(HOV.i<0)return false;
  var t=HOV.want===HOV.i?1:0,pk=HOV.k;HOV.k+=(t-HOV.k)*(reduce?1:1-Math.exp(-dt*(t?10:14)));if(Math.abs(t-HOV.k)<.003)HOV.k=t;
  if(HOV.k===pk)return false;liftApply(HOV.i,ease(HOV.k));if(HOV.k===0&&t===0)HOV.i=-1;return true;
}
/* plus d'ombre de carton : le vinyle est à fleur du mur. L'étiquette agrandie au survol (ci-dessous) reste inactive : popWant vaut toujours -1. */
function cartMat(t){return new THREE.MeshStandardMaterial({map:t,roughness:.86,metalness:0,vertexColors:true})}

/* Étiquette qui se détache du mur au survol : agrandie, avancée de 10 cm, avec son ombre sur la cimaise */
var popC=cv(CCW*2,CCH*2),popG=popC.getContext('2d'),popTex=tex(popC,true);popTex.anisotropy=MAXANI;
var popMat=cartMat(popTex);popMat.polygonOffset=false;
var popMesh=new THREE.Mesh(cartGeo([0,0,1,1]),popMat);popMesh.frustumCulled=false;popMesh.receiveShadow=true;
var popSh=new THREE.Mesh(new THREE.PlaneGeometry(CART.w,CART.h),new THREE.MeshBasicMaterial({color:0x1a130a,alphaMap:shadowTex,transparent:true,depthWrite:false,toneMapped:false,opacity:0}));
[popSh,popMesh].forEach(function(o,k){o.visible=false;o.matrixAutoUpdate=false;o.renderOrder=4+k;scene.add(o)});
var popI=-1,popK=0,popWant=-1,hoverQ=null;
function drawPop(i){
  /* exactement le cartel du mur : même fonction de dessin, à deux fois la définition */
  drawCartel(popG,0,0,popC.width,HANG[i].n);popTex.needsUpdate=true;
}
var popV=new V3(),popA=new V3(),popB=new V3();
function placePop(){
  if(popI<0)return;var k=ease(popK),cm=cartM[popI],e=cm.elements,m=new M4(),it;
  /* taille : assez grand pour être lu d'où que l'on soit (largeur apparente visée), entre 2,2 et 5 fois le cartel */
  var dist=Math.max(.35,Math.hypot(e[12]-cam.position.x,e[14]-cam.position.z)-.1),ppm=vh/(2*Math.tan(THREE.MathUtils.degToRad(cam.fov/2))*dist);
  var S=Math.min(5,Math.max(2.2,Math.min(vw*.62,Math.max(250,vw*.27))/(CART.w*ppm))),lx=0,ly=0,sc,dx;
  var ml=28/vw,mt=2*58/vh,mb=2*((vw<=820&&!$('fiche').hidden?$('fiche').offsetHeight:0)+14)/vh;
  for(it=0;it<5;it++){
    sc=1+(S-1)*k;dx=(.03-CART.gap-CART.w/2+CART.w*sc/2)*k;   /* grandit vers la droite, son bord gauche à 3 cm du cadre, sans recouvrir le tableau */
    m.multiplyMatrices(cm,T(dx+lx,ly,.1*k)).multiply(new M4().makeScale(sc,sc,1+(sc-1)*.4));
    if(k<.02)break;
    /* le cartel sorti reste dans l'écran : on mesure ses quatre coins, on le réduit puis on le décale si besoin */
    var x0=9,x1=-9,y0=9,y1=-9,ok=true,q;
    for(q=0;q<4;q++){popV.set((q&1?1:-1)*CART.w/2,(q&2?1:-1)*CART.h/2,CART.t).applyMatrix4(m);if(popV.clone().applyMatrix4(cam.matrixWorldInverse).z>-.05)ok=false;popV.project(cam);x0=Math.min(x0,popV.x);x1=Math.max(x1,popV.x);y0=Math.min(y0,popV.y);y1=Math.max(y1,popV.y)}
    if(!ok)break;
    var f=Math.min((2-2*ml)/(x1-x0),(2-mt-mb)/(y1-y0));
    if(f<1){S=Math.max(1.2,S*f*.985);continue}
    if(x1>1-ml&&x0<1-ml-.2&&S>1.2&&!lx){S=Math.max(1.2,S*(1-ml-x0)/(x1-x0)*.98);if(S>1.2)continue}   /* près du bord droit : rétrécir d'abord, glisser vers le tableau en dernier recours */
    var sx=x1>1-ml?1-ml-x1:(x0<ml-1?ml-1-x0:0),sy=y1>1-mt?1-mt-y1:(y0<mb-1?mb-1-y0:0);
    if(!sx&&!sy)break;
    popV.set(0,0,CART.t).applyMatrix4(m).project(cam);popA.set(.1/sc,0,CART.t).applyMatrix4(m).project(cam).sub(popV);popB.set(0,.1/sc,CART.t).applyMatrix4(m).project(cam).sub(popV);
    var det=popA.x*popB.y-popB.x*popA.y;if(Math.abs(det)<1e-7)break;
    lx+=.1*(sx*popB.y-popB.x*sy)/det;ly+=.1*(popA.x*sy-sx*popA.y)/det;lx=Math.max(0,Math.min(1.2,lx));   /* jamais vers la gauche : le cartel ne recouvre pas le tableau */ly=Math.max(-.6,Math.min(.6,ly));
  }
  popMesh.matrix.copy(m);popMesh.matrixWorld.copy(m);popMesh.matrixWorldNeedsUpdate=false;
  var ms=new M4().multiplyMatrices(cm,T(dx+lx+.01*k*sc,ly-.018*k*sc,.0012)).multiply(new M4().makeScale(sc*1.45,sc*1.6,1));
  popSh.matrix.copy(ms);popSh.matrixWorld.copy(ms);popSh.matrixWorldNeedsUpdate=false;popSh.material.opacity=.85*k;
}
function popStep(dt){
  var tgt=popWant>=0?1:0;
  if(popWant>=0&&popWant!==popI){if(popK<.04||popI<0){popI=popWant;drawPop(popI)}else tgt=0}
  var prev=popK;popK+=(tgt-popK)*(reduce?1:1-Math.exp(-dt*15));if(Math.abs(tgt-popK)<.004)popK=tgt;
  if(popK<=.003&&popWant<0)popI=-1;
  popMesh.visible=popSh.visible=popI>=0&&popK>.003;
  placePop();return Math.abs(popK-prev)>1e-4;
}

/* ================= LUMIÈRE ================= */
scene.add(new THREE.HemisphereLight(0xffffff,MODERN(0)?0xcfcecb:0xd9c7b0,CFG.HEMI));   /* le sol renvoie une lumière plus faible que le plafond : grise sur le béton, chaude sur le chêne */
scene.traverse(function(o){if(o.material&&o.material.isMeshStandardMaterial)o.material.dithering=true});
var fill=new THREE.DirectionalLight(0xfbfcff,CFG.FILL);fill.position.set(.1,.45,1);scene.add(fill);
var sun=new THREE.DirectionalLight(MODERN(0)?0xfff7ec:0xfff3df,CFG.SUN);
sun.position.set(XMAX/2-3.2,17,D/2+15.5);sun.target.position.set(XMAX/2,0,D/2);
sun.castShadow=true;if(LOW)sun.shadow.mapSize.set(2048,1024);else sun.shadow.mapSize.set(4096,2048);
(function(c){c.left=-(XMAX/2+2.6);c.right=XMAX/2+2.6;c.top=7.5;c.bottom=-7.5;c.near=4;c.far=40;c.updateProjectionMatrix()})(sun.shadow.camera);
sun.shadow.bias=-.0004;sun.shadow.normalBias=.02;sun.shadow.radius=LOW?2.5:1;   /* grand écran : radius = taille apparente du soleil (1 = voilé léger) */
scene.add(sun,sun.target);

/* ================= IMAGES DES TABLEAUX (chargement progressif) ================= */
var isFile=location.protocol==='file:',dataReady=null,hiQueue=[];
function needData(cb){
  if(window.ART)return cb();
  if(!dataReady){dataReady=[];var s=document.createElement('script');s.src='art-data.js';s.onload=function(){dataReady.forEach(function(f){f()});dataReady=[]};s.onerror=function(){dataReady=[]};document.head.appendChild(s)}
  dataReady.push(cb);
}
function mkTex(img){var t=new THREE.Texture(img);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=MAXANI;t.needsUpdate=true;return t}
function loadImg(src,ok,ko){var im=new Image();im.decoding='async';im.onload=function(){ok(im)};im.onerror=ko||function(){};im.src=src}
var nLo=0;
function setLo(w,img){w.lo=mkTex(img);document.documentElement.setAttribute('data-images',++nLo);if(!w.hi){w.mat.map=w.lo;w.mat.color.set(0xffffff);w.mat.needsUpdate=true;redraw()}}
function loadLo(w){
  if(isFile)return needData(function(){if(window.ART&&window.ART[w.h.n])loadImg(window.ART[w.h.n],function(im){setLo(w,im)})});
  loadImg('art/'+w.h.n+'-560.webp',function(im){setLo(w,im)},function(){needData(function(){if(window.ART&&window.ART[w.h.n])loadImg(window.ART[w.h.n],function(im){setLo(w,im)})})});
}
function loadHi(i){
  var w=works[i];if(!w||isFile||w.hi||w.state)return;w.state=1;
  loadImg('art/'+w.h.n+'.webp',function(im){
    var go=function(src){hiPend.push([i,src]);redraw()};
    if(window.createImageBitmap)createImageBitmap(im,{imageOrientation:'flipY'}).then(go,function(){go(im)});else go(im);
  },function(){w.state=0});
}
/* les images en haute définition arrivent pendant les trajets ; on les envoie à la carte graphique une par image, et seulement à l'arrêt */
var hiPend=[];
function applyHi(){
  if(!hiPend.length||tw)return false;var q=hiPend.shift(),i=q[0],w=works[i],src=q[1];
  var t=mkTex(src);if(src.close)t.flipY=false;renderer.initTexture(t);
  var had=!!w.mat.map;w.hi=t;w.state=0;w.mat.map=t;w.mat.color.set(0xffffff);if(!had)w.mat.needsUpdate=true;
  hiQueue.push(i);while(hiQueue.length>CFG.HIRES){var o=works[hiQueue.shift()];if(o.hi&&o.lo){o.mat.map=o.lo;o.hi.dispose();o.hi=null}}
  return true;
}
works.forEach(loadLo);

/* ================= DÉPLACEMENTS ================= */
var RM=.5;
function roomOf(x){for(var i=0;i<ROOMS.length;i++){if(x<(i<PART.length?(PART[i][0]+PART[i][1])/2:1e9))return i}return ROOMS.length-1}
function inBench(x,z,m){for(var i=0;i<BENCH.length;i++){var b=BENCH[i];if(Math.abs(x-b[0])<b[2]/2+m&&Math.abs(z-b[1])<b[3]/2+m)return b}return null}
/* cimaises et mur courbe, élargis de m */
function inWalls(x,z,m){
  for(var i=0;i<CIM.length;i++){var c=CIM[i];if(Math.abs(x-c.x)<c.L/2+m&&Math.abs(z-c.z)<CT/2+m)return true}
  var dx=x-ARC.x,dz=z-ARC.z,dr=Math.hypot(dx,dz);if(Math.abs(dr-ARC.r)<ARC.t/2+m){var a=Math.atan2(dz,dx);if(a<0)a+=2*Math.PI;var e=(m+ARC.t/2)/ARC.r;if(a>ARC.a0-e&&a<ARC.a1+e)return true}
  var e0=[ARC.x+ARC.r*Math.cos(ARC.a0),ARC.z+ARC.r*Math.sin(ARC.a0)],e1=[ARC.x+ARC.r*Math.cos(ARC.a1),ARC.z+ARC.r*Math.sin(ARC.a1)];   /* bouts arrondis */
  if(Math.hypot(x-e0[0],z-e0[1])<ARC.t/2+m||Math.hypot(x-e1[0],z-e1[1])<ARC.t/2+m)return true;
  return false}
function walkable(x,z){
  if(z<.55||z>D-.5||x<RM-.01||x>XMAX-RM+.01)return false;
  for(var i=0;i<PART.length;i++){var p=PART[i];if(x>p[0]-RM+.02&&x<p[1]+RM-.02&&(z<DZ[0]+.3||z>DZ[1]-.3))return false}
  if(FIRE&&Math.abs(x-FIRE.x)<FIRE.w/2+.3&&z<.85)return false;
  if(inWalls(x,z,.3))return false;
  return!inBench(x,z,.3);
}
function clampPos(x,z,fx){
  x=Math.min(XMAX-RM,Math.max(RM,x));z=Math.min(D-.55,Math.max(.6,z));
  for(var i=0;i<PART.length;i++){var p=PART[i];
    if(x>p[0]-RM&&x<p[1]+RM&&(z<DZ[0]+.35||z>DZ[1]-.35)){
      if(fx<=p[0]-RM+.001)x=p[0]-RM;else if(fx>=p[1]+RM-.001)x=p[1]+RM;else z=Math.min(DZ[1]-.35,Math.max(DZ[0]+.35,z));
    }}
  if(FIRE&&Math.abs(x-FIRE.x)<FIRE.w/2+.35&&z<.9)z=.9;
  var b=inBench(x,z,.35);if(b){var dx=(b[2]/2+.35)-Math.abs(x-b[0]),dz=(b[3]/2+.35)-Math.abs(z-b[1]);if(dx<dz)x+=(x<b[0]?-dx:dx);else z+=(z<b[1]?-dz:dz)}
  return[x,z];
}
function segHits(a,b,bn,m){ /* le segment a-b traverse-t-il le banc élargi de m ? */
  var x0=bn[0]-bn[2]/2-m,x1=bn[0]+bn[2]/2+m,z0=bn[1]-bn[3]/2-m,z1=bn[1]+bn[3]/2+m,t0=0,t1=1,d=[b[0]-a[0],b[1]-a[1]],p=[-d[0],d[0],-d[1],d[1]],q=[a[0]-x0,x1-a[0],a[1]-z0,z1-a[1]];
  for(var i=0;i<4;i++){if(Math.abs(p[i])<1e-9){if(q[i]<0)return false}else{var t=q[i]/p[i];if(p[i]<0){if(t>t1)return false;if(t>t0)t0=t}else{if(t<t0)return false;if(t<t1)t1=t}}}
  return t0<t1;
}
/* Chemins : recherche A* sur une grille de 10 cm qui garde 20 cm de marge autour des murs, des embrasures et des meubles,
   puis lissage par lignes de vue (on ne garde que les points où le chemin doit vraiment tourner). La grille est calculée une fois. */
var GS=.1,GX0=RM,GZ0=.55,GNX=Math.floor((XMAX-RM-GX0)/GS)+1,GNZ=Math.floor((D-.5-GZ0)/GS)+1,GRID=null;
function clearAt(x,z,m){return walkable(x,z)&&walkable(x+m,z)&&walkable(x-m,z)&&walkable(x,z+m)&&walkable(x,z-m)&&walkable(x+m*.7,z+m*.7)&&walkable(x-m*.7,z+m*.7)&&walkable(x+m*.7,z-m*.7)&&walkable(x-m*.7,z-m*.7)}
function grid(){if(GRID)return GRID;GRID=new Uint8Array(GNX*GNZ);for(var iz=0;iz<GNZ;iz++)for(var ix=0;ix<GNX;ix++)GRID[iz*GNX+ix]=clearAt(GX0+ix*GS,GZ0+iz*GS,.2)?1:0;return GRID}
function cellOf(x,z){var ix=Math.round((x-GX0)/GS),iz=Math.round((z-GZ0)/GS);return[Math.max(0,Math.min(GNX-1,ix)),Math.max(0,Math.min(GNZ-1,iz))]}
function nearestFree(c){var G=grid();if(G[c[1]*GNX+c[0]])return c;for(var r=1;r<25;r++)for(var dz=-r;dz<=r;dz++)for(var dx=-r;dx<=r;dx++){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;var x=c[0]+dx,z=c[1]+dz;if(x>=0&&z>=0&&x<GNX&&z<GNZ&&G[z*GNX+x])return[x,z]}return c}
function los(a,b,m){var L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/.05));for(var k=0;k<=n;k++){var t=k/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,near=Math.min(t*L,(1-t)*L)<.25;if(!(near?walkable(x,z):clearAt(x,z,m)))return false}return true}
function route(x0,z0,x1,z1){
  if(los([x0,z0],[x1,z1],.2))return[[x0,z0],[x1,z1]];
  var G=grid(),s=nearestFree(cellOf(x0,z0)),g=nearestFree(cellOf(x1,z1)),N=GNX*GNZ,si=s[1]*GNX+s[0],gi=g[1]*GNX+g[0];
  var gs=new Float32Array(N).fill(1e9),from=new Int32Array(N).fill(-1),done=new Uint8Array(N),heap=[[0,si]];gs[si]=0;
  var H=function(i){var x=i%GNX,z=(i/GNX)|0;return Math.hypot(x-g[0],z-g[1])};
  function push(e){heap.push(e);var k=heap.length-1;while(k>0){var p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;var t=heap[p];heap[p]=heap[k];heap[k]=t;k=p}}
  function pop(){var top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;var k=0;for(;;){var l=2*k+1,r=l+1,m=k;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===k)break;var t=heap[m];heap[m]=heap[k];heap[k]=t;k=m}}return top}
  var D8=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.4142],[1,-1,1.4142],[-1,1,1.4142],[-1,-1,1.4142]];
  while(heap.length){var cur=pop()[1];if(done[cur])continue;done[cur]=1;if(cur===gi)break;var cx=cur%GNX,cz=(cur/GNX)|0;
    for(var k=0;k<8;k++){var nx=cx+D8[k][0],nz=cz+D8[k][1];if(nx<0||nz<0||nx>=GNX||nz>=GNZ)continue;var ni=nz*GNX+nx;if(!G[ni]||done[ni])continue;
      if(D8[k][2]>1&&(!G[cz*GNX+nx]||!G[nz*GNX+cx]))continue;   /* pas de coupe en diagonale contre un angle */
      var ng=gs[cur]+D8[k][2];if(ng<gs[ni]){gs[ni]=ng;from[ni]=cur;push([ng+H(ni),ni])}}}
  if(from[gi]<0&&gi!==si)return[[x0,z0],[x1,z1]];   /* pas de chemin : ligne droite (ne devrait pas arriver) */
  var cells=[],c=gi;while(c>=0){cells.push([GX0+(c%GNX)*GS,GZ0+((c/GNX)|0)*GS]);if(c===si)break;c=from[c]}cells.reverse();
  var pts=[[x0,z0]].concat(cells,[[x1,z1]]),out=[pts[0]],a=0;
  while(a<pts.length-1){var b=pts.length-1;while(b>a+1&&!los(pts[a],pts[b],.17))b--;out.push(pts[b]);a=b}
  return out.filter(function(p,k){return k===0||Math.hypot(p[0]-out[k-1][0],p[1]-out[k-1][1])>.05});
}
function angDiff(a,b){var d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d}
function ease(u){return u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2}
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
/* Mode confort (mal des transports) : déplacements par un fondu bref au lieu d'un travelling, aucune approche automatique,
   pas d'élan du regard, entrée sans travelling. Retenu d'une visite à l'autre ; activé d'office si le système demande moins d'animations. */
var COMFORT=reduce;try{if(localStorage.getItem('confort')==='1')COMFORT=true;if(localStorage.getItem('confort')==='0'&&!reduce)COMFORT=false}catch(_){}
var st={x:1.6,z:AX,ry:-Math.PI/2,rx:0},goal={x:st.x,z:st.z},tw=null,focused=-1;
var idleAt=performance.now(),patK=0;function wake(){idleAt=performance.now()}
/* trajet : polyligne arrondie aux angles, parcourue à vitesse adoucie */
function makePath(pts){
  if(pts.length<3)return{pts:pts};
  var out=[pts[0]],R=.3;
  for(var i=1;i<pts.length-1;i++){
    var a=pts[i-1],b=pts[i],c=pts[i+1],la=Math.hypot(b[0]-a[0],b[1]-a[1]),lc=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(R,la*.45,lc*.45);
    var p0=[b[0]+(a[0]-b[0])/la*r,b[1]+(a[1]-b[1])/la*r],p1=[b[0]+(c[0]-b[0])/lc*r,b[1]+(c[1]-b[1])/lc*r];
    for(var k=0;k<=6;k++){var t=k/6,u=1-t;out.push([u*u*p0[0]+2*u*t*b[0]+t*t*p1[0],u*u*p0[1]+2*u*t*b[1]+t*t*p1[1]])}
  }
  out.push(pts[pts.length-1]);return{pts:out};
}
function flyTo(pts,ry1,rx1){
  popWant=-1;patK=0;LK.on=false;lblHide(true);
  if(COMFORT&&!reduce){var e=pts[pts.length-1],dl=Math.hypot(e[0]-st.x,e[1]-st.z);if(dl>.05||(ry1!=null&&Math.abs(angDiff(st.ry,ry1))>.05)){
    tw={blink:true,t0:performance.now(),dur:Math.min(640,360+dl*25),x1:e[0],z1:e[1],ry1:ry1==null?st.ry:ry1,rx1:rx1||0,done:false,L:dl};redraw();return}}
  var P=makePath(pts).pts,cum=[0],i;for(i=1;i<P.length;i++)cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  var L=cum[cum.length-1],turn=ry1===null?0:Math.abs(angDiff(st.ry,ry1));
  /* profil de vitesse : montée et descente en sinus (ta s), palier à vmax ; une marche, pas un vol (de 2 m/s à 4,7 m/s sur toute l'enfilade) */
  /* un nouveau clic pendant la marche reprend à la vitesse en cours : pas de redémarrage à l'arrêt */
  var now=performance.now(),v0=0;if(tw&&tw.L>.01&&!reduce){var tt=now-tw.t0;if(tt<tw.dur)v0=Math.max(0,(walkS(Math.min(tw.dur,tt+8))-walkS(tt))/8*1000)}
  var ta=Math.min(1,Math.max(.45,.5*Math.sqrt(L))),vm=Math.max(2,L/6);if(vm*ta>L)vm=L/ta;
  var dT=Math.max(1.1,turn/1.1);if(!v0&&L>.01&&L/vm+ta<dT){vm=L/(dT-ta);if(vm*ta>L){ta=dT/2;vm=L/ta}}
  var tu,td=ta,dur;
  if(v0>.05&&L>.01){vm=Math.max(vm,v0);tu=ta*(1-v0/vm);var du=tu*(v0+vm)/2,dd=td*vm/2;
    if(du+dd>L){vm=v0;tu=0;td=2*L/v0}   /* trajet court : on freine directement depuis la vitesse en cours */
    dur=(tu+td+Math.max(0,L-tu*(v0+vm)/2-td*vm/2)/vm)*1000}
  else{tu=ta;v0=0;dur=reduce?1000:(L>.01?L/vm+ta:dT)*1000}
  tw={P:P,cum:cum,L:L,t0:now,dur:dur,tu:tu*1000,ta:td*1000,v0:v0,vm:vm,ry0:st.ry,ry1:ry1,rx0:st.rx,rx1:rx1||0,along:L>3.2&&pts.length>2};
  redraw();
}
/* distance parcourue à t ms : intégrale de la vitesse (rampe en cosinus de durée ta au départ et à l'arrivée) */
function walkS(t){var T=tw.dur,u=tw.tu,a=tw.ta,v=tw.vm/1000,v0=(tw.v0||0)/1000;
  /* montée de v0 à v en u ms (cosinus), palier, descente de v à 0 en a ms */
  function up(x){return u>0?v0*x+(v-v0)*(x/2-u/(2*Math.PI)*Math.sin(Math.PI*x/u)):v0*x}
  function down(y){return v*(y/2-a/(2*Math.PI)*Math.sin(Math.PI*y/a))}
  if(t<=0)return 0;if(t>=T)return tw.L;
  if(t<u)return up(t);var s1=up(u);if(t<T-a)return Math.min(tw.L,s1+v*(t-u));return Math.max(s1,tw.L-down(T-t))}
function pathAt(s){var c=tw.cum,P=tw.P,i=1;while(i<c.length-1&&c[i]<s)i++;var seg=(c[i]-c[i-1])||1,f=Math.min(1,Math.max(0,(s-c[i-1])/seg)),a=P[i-1],b=P[i];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
function stepTween(now){
  if(!tw)return false;
  if(tw.blink){var bu=Math.min(1,(now-tw.t0)/tw.dur),op=bu<.5?sstep(0,.42,bu):1-sstep(.58,1,bu);FADE.style.opacity=op.toFixed(3);   /* fondu blanc, on change de place au milieu */
    if(bu>=.5&&!tw.done){tw.done=true;st.x=goal.x=tw.x1;st.z=goal.z=tw.z1;st.ry=tw.ry1;st.rx=tw.rx1}
    if(bu>=1){FADE.style.opacity=0;tw=null;arrived()}return true}
  var u=Math.min(1,(now-tw.t0)/tw.dur),e=reduce||tw.L<=.01?ease(u):walkS(Math.min(now-tw.t0,tw.dur))/tw.L,p=pathAt(Math.min(1,e)*tw.L);e=Math.min(1,e);
  st.x=p[0];st.z=p[1];st.rx=tw.rx0+(tw.rx1-tw.rx0)*e;
  if(tw.ry1===null){ /* marche libre : on garde le cap */ }
  else if(tw.along){
    var q=pathAt(Math.min(tw.L,e*tw.L+.9)),hd=(Math.hypot(q[0]-p[0],q[1]-p[1])>.05)?Math.atan2(-(q[0]-p[0]),-(q[1]-p[1])):tw.ry1;
    var a=sstep(0,.3,u),b=sstep(.62,1,u),ry=tw.ry0+angDiff(tw.ry0,hd)*a;st.ry=ry+angDiff(ry,tw.ry1)*b;
  }else st.ry=tw.ry0+angDiff(tw.ry0,tw.ry1)*e;
  goal.x=st.x;goal.z=st.z;
  if(u>=1){tw=null;arrived()}
  return true;
}
function cancelFly(){if(tw&&tw.blink){FADE.style.opacity=0}lblHide(true);tw=null;goal.x=st.x;goal.z=st.z;labelI=-1;if(ENT){ENT=null;renderer.toneMappingExposure=CFG.EXPO;st.rx=0;document.body.classList.remove('entering')}}
function viewOf(i){
  var h=HANG[i],t=Math.tan(THREE.MathUtils.degToRad(cam.fov/2)),L=layout();
  var d=Math.max(h.ph/(2*t*L.fh),h.pw/(2*t*cam.aspect*L.fw))+.05;
  var r=ROOMS[h.room],maxd=(h.nx?(r[1]-r[0]):D)-.75;d=Math.min(maxd,Math.max(1.7,d));
  while(d>1.2&&!walkable(h.x+h.nx*d,h.z+h.nz*d))d-=.05;   /* devant une cimaise ou dans le mur courbe : on reste du bon côté */
  return{x:h.x+h.nx*d,z:h.z+h.nz*d,ry:Math.atan2(h.nx,h.nz)};
}
/* Cadrage : le tableau tient dans la zone laissée libre par les panneaux. Grand écran : entre la fiche et le plan.
   Petit écran : au-dessus de la fiche, l'image étant décalée vers le haut sans déformation (décentrement). */
var vw=1,vh=1,offY=0,offGoal=0,offX=0,offXGoal=0;
function layout(){
  if(vw>820)return{fw:.46,fh:.52,oy:0};   /* le tableau prend la moitié de la hauteur : on le voit avec son mur, comme en galerie */
  var f=$('fiche'),m=parseFloat(getComputedStyle(f).left)||0,side=(vw-2*(340+m)-56)/vw;
  if(vw>820&&side>=.34)return{fw:Math.min(.5,side),fh:.56,oy:0};
  var ob=f.hidden?0:Math.min(vh*.5,f.offsetHeight+(vw>820?m:0));
  return{fw:.74,fh:.66*(vh-ob)/vh,oy:ob/2};
}
/* Lire un cartel : on s'avance à 95 cm du mur, on se penche vers le texte, et le regard se resserre (focale plus longue),
   comme quand on s'approche pour lire. Un second clic, Échap ou un geste ramène à la visite. */
var labelI=-1,zoomK=0,fovBase=CFG.FOV,LW=new V3();
function labelFov(){var dy=LW.y-CFG.EYE,d=Math.hypot(.95,dy),hf=2*Math.atan(CART.w/2/d/.4);return Math.max(6,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(hf/2)/cam.aspect)))}
function focusLabel(i){
  i=(i+NW)%NW;var h=HANG[i];LW.setFromMatrixPosition(cartM[i]);
  focused=i;wake();var tx=LW.x+h.nx*.95,tz=LW.z+h.nz*.95,ry=Math.atan2(h.nx,h.nz),rx=Math.atan2(LW.y-CFG.EYE,.95);
  offGoal=layout().oy;flyTo(route(st.x,st.z,tx,tz),ry,rx);labelI=i;showFiche(i);hideHint();
}
function focus(i,quiet){
  i=(i+NW)%NW;labelI=-1;focused=i;wake();var v=viewOf(i);
  offGoal=layout().oy;flyTo(route(st.x,st.z,v.x,v.z),v.ry);
  loadHi(i);loadHi((i+1)%NW);
  showFiche(i);if(!quiet)hideHint();
}
function release(){labelI=-1;if(focused<0)return;focused=-1;offGoal=0;showFiche(-1);redraw()}
function step(d){focus(focused<0?(d>0?nearest():nearest()):focused+d)}
function nearest(){var best=0,bd=1e9;HANG.forEach(function(h,i){if(h.room!==roomOf(st.x))return;var v=viewOf(i),dd=Math.hypot(v.x-st.x,v.z-st.z);if(dd<bd){bd=dd;best=i}});return best}

/* ================= INTERFACE ================= */
var SVGNS='http://www.w3.org/2000/svg',map=$('map');
function el(n,a,parent){var e=document.createElementNS(SVGNS,n);for(var k in a)e.setAttribute(k,a[k]);(parent||map).appendChild(e);return e}
var marks=[],listBtns=[],dot,cone,roomHi,tickEls=[];

(function(){
  el('rect',{x:-.5,y:-.5,width:XMAX+1,height:D+2.2,fill:'#fff'});
  roomHi=el('rect',{x:ROOMS[0][0],y:0,width:ROOMS[0][1]-ROOMS[0][0],height:D,fill:'#efeeeb'});
  var wt=.16,d='';
  d+='M'+(-wt)+' '+(-wt)+'H'+(XMAX+wt)+'V'+(D+wt)+'H'+(-wt)+'Z M0 0V'+D+'H'+XMAX+'V0Z';
  el('path',{d:d,fill:'#111','fill-rule':'evenodd'});
  PART.forEach(function(p){el('rect',{x:p[0],y:0,width:p[1]-p[0],height:DZ[0],fill:'#111'});el('rect',{x:p[0],y:DZ[1],width:p[1]-p[0],height:D-DZ[1],fill:'#111'})});
  CFG.WIN.forEach(function(x){el('rect',{x:x-CFG.WINW/2,y:D-.01,width:CFG.WINW,height:wt+.02,fill:'#fff'});el('line',{x1:x-CFG.WINW/2,y1:D+wt/2,x2:x+CFG.WINW/2,y2:D+wt/2,stroke:'#111','stroke-width':.04})});
  el('rect',{x:-wt-.01,y:DZ[0],width:wt+.02,height:DZ[1]-DZ[0],fill:'#fff'});el('line',{x1:-wt/2,y1:DZ[0],x2:-wt/2,y2:DZ[1],stroke:'#111','stroke-width':.06});
  if(FIRE)el('rect',{x:FIRE.x-FIRE.w/2,y:0,width:FIRE.w,height:.3,fill:'#111'});
  CIM.forEach(function(c){el('rect',{x:c.x-c.L/2,y:c.z-CT/2,width:c.L,height:CT,fill:'#111'})});
  var ad='';for(var k=0;k<=24;k++){var a=ARC.a0+(ARC.a1-ARC.a0)*k/24;ad+=(k?'L':'M')+(ARC.x+ARC.r*Math.cos(a)).toFixed(3)+' '+(ARC.z+ARC.r*Math.sin(a)).toFixed(3)}el('path',{d:ad,fill:'none',stroke:'#111','stroke-width':CT});
  BENCH.forEach(function(b){if(ROUND[b[4]])el('circle',{cx:b[0],cy:b[1],r:b[2]/2,fill:'none',stroke:'#9a9a9a','stroke-width':.05});else el('rect',{x:b[0]-b[2]/2,y:b[1]-b[3]/2,width:b[2],height:b[3],fill:'none',stroke:'#9a9a9a','stroke-width':.05})});
  if(ROOMS.length>1)ROOMS.forEach(function(r,i){var t=el('text',{x:(r[0]+r[1])/2,y:D+1.3});t.textContent=String(i+1)});
  cone=el('path',{d:'M0 0 L1.9 -1.1 A2.2 2.2 0 0 1 1.9 1.1 Z',fill:'#111','fill-opacity':.14});
  dot=el('circle',{r:.2,fill:'#111'});
  HANG.forEach(function(h,i){
    var o=.3,hw=h.pw/2,x1,y1,x2,y2;
    var cx0=h.x+h.nx*o,cz0=h.z+h.nz*o;x1=cx0+h.nz*hw;y1=cz0-h.nx*hw;x2=cx0-h.nz*hw;y2=cz0+h.nx*hw;
    var g=el('g',{'class':'mark'}),ln=el('line',{x1:x1,y1:y1,x2:x2,y2:y2,stroke:'#111','stroke-width':.2},g);
    el('line',{x1:x1,y1:y1,x2:x2,y2:y2,stroke:'#fff','stroke-opacity':0,'stroke-width':1.1,'stroke-linecap':'square'},g);
    var ti=el('title',{},g);ti.textContent='Sans titre '+h.n;
    g.addEventListener('click',function(e){e.stopPropagation();userAct();closePlan();focus(i)});marks.push(ln);
    var li=document.createElement('li'),b=document.createElement('button');b.type='button';
    var sp=document.createElement('span');sp.className='num';sp.textContent=h.n;b.appendChild(sp);b.style.setProperty('--c',h.c);b.title='Sans titre '+h.n;
    b.setAttribute('aria-label','Sans titre '+h.n);b.onclick=function(){userAct();closePlan();focus(i)};li.appendChild(b);$('list').appendChild(li);listBtns.push(b);
  });
  map.addEventListener('click',function(e){
    var pt=map.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;var q=pt.matrixTransform(map.getScreenCTM().inverse());
    if(q.x<0||q.x>XMAX||q.y<0||q.y>D)return;userAct();release();var c=clampPos(q.x,q.y,q.x);if(!walkable(c[0],c[1]))return;closePlan();flyTo(route(st.x,st.z,c[0],c[1]),null);
  });
})();
function pad(n){return(n<10?'0':'')+n}
function showFiche(i){
  var f=i>=0,h=f?HANG[i]:null;
  $('fiche').style.setProperty('--c',f?h.c:'#111');
  tickEls.forEach(function(t,j){t.className=j===i?'on':''});
  $('cur').hidden=!f;   /* le titre n'apparaît que devant un tableau */
  $('fn').textContent=f?h.n:'';
  marks.forEach(function(m,j){m.setAttribute('stroke',j===i?HANG[j].c:'#111');m.setAttribute('stroke-width',j===i?.42:.2)});
  listBtns.forEach(function(b,j){if(j===i)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
}
function hideHint(){$('hint').hidden=true}
var lastRoom=-1;
function hud(){
  var r=roomOf(st.x);if(r!==lastRoom){lastRoom=r;roomHi.setAttribute('x',ROOMS[r][0]);roomHi.setAttribute('width',ROOMS[r][1]-ROOMS[r][0])}
  dot.setAttribute('cx',st.x.toFixed(2));dot.setAttribute('cy',st.z.toFixed(2));
  var ang=Math.atan2(-Math.cos(st.ry),-Math.sin(st.ry))*180/Math.PI;cone.setAttribute('transform','translate('+st.x.toFixed(2)+' '+st.z.toFixed(2)+') rotate('+ang.toFixed(1)+')');
}
$('planbtn').onclick=function(){var o=$('plan').classList.toggle('open');this.setAttribute('aria-expanded',o)};
function closePlan(){if($('plan').classList.contains('open')){$('plan').classList.remove('open');$('planbtn').setAttribute('aria-expanded','false')}}
$('lbtn').onclick=function(){var l=$('list'),o=l.hidden;l.hidden=!o;this.setAttribute('aria-expanded',o)};

/* Contemplation : l'interface s'efface après 3,5 s d'immobilité et revient au moindre geste */
var uiAt=performance.now(),COARSE=matchMedia('(hover:none),(pointer:coarse)').matches;   /* au doigt : premier toucher sur l'écran apaisé = réafficher l'interface, rien d'autre */
function wakeUI(){uiAt=performance.now();if(document.body.classList.contains('calm'))document.body.classList.remove('calm')}
['pointermove','pointerdown','keydown','wheel','touchstart'].forEach(function(t){addEventListener(t,wakeUI,{passive:true})});
setInterval(function(){if(!$('intro').hidden||!$('aide').hidden)return;if(performance.now()-uiAt>(COARSE?6000:3500))document.body.classList.add('calm')},400);
$('planbtn').addEventListener('click',wakeUI);

/* lecture automatique */
var auto=false,autoT=null;
(function(){var b=$('cfbtn');if(!b)return;function sync(){b.setAttribute('aria-pressed',COMFORT)}sync();
  b.onclick=function(){COMFORT=!COMFORT;try{localStorage.setItem('confort',COMFORT?'1':'0')}catch(_){}sync();patK=0;LK.on=false;redraw()}})();   /* bouton Confort */
function setAuto(on){auto=on;clearTimeout(autoT);var b=$('ba');b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'Arrêter la lecture':'Lecture automatique');b.title=on?'Arrêter la lecture':'Lecture automatique : passe seule d’une œuvre à l’autre';if(on)focus(focused<0?nearest():focused+1,true)}
function arrived(){if(LBL.pin>=0)lblShow(LBL.pin);if(auto){clearTimeout(autoT);autoT=setTimeout(function(){if(auto)focus(focused+1,true)},reduce?7000:5200)}}
function userAct(){if(auto)setAuto(false)}
$('ba').onclick=function(){setAuto(!auto)};
$('bp').onclick=function(){userAct();step(-1)};$('bn').onclick=function(){userAct();step(1)};
/* aide : les gestes, à la demande */
function setAide(o){$('aide').hidden=!o;$('helpbtn').setAttribute('aria-expanded',o);if(o)hideHint()}
$('helpbtn').onclick=function(e){e.stopPropagation();setAide($('aide').hidden)};
addEventListener('pointerdown',function(e){if(!$('aide').hidden&&!$('aide').contains(e.target)&&e.target!==$('helpbtn'))setAide(false)});
addEventListener('keydown',function(e){if(e.key==='Escape'&&!$('aide').hidden){setAide(false);$('helpbtn').focus()}});

/* souris, doigt */
var down=null,drag=false,ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),pointers={};
canvas.addEventListener('pointerdown',function(e){wake();popWant=-1;pointers[e.pointerId]=1;if(Object.keys(pointers).length>1){down=null;return}LK.ry=st.ry;LK.rx=st.rx;LK.on=false;LK.vr=LK.vx=0;down={x:e.clientX,y:e.clientY,ry:st.ry,rx:st.rx,id:e.pointerId,calm:(COARSE||e.pointerType!=='mouse')&&document.body.classList.contains('calm')};drag=false;try{canvas.setPointerCapture(e.pointerId)}catch(_){}});
canvas.addEventListener('pointermove',function(e){
  if(!down||e.pointerId!==down.id)return;var dx=e.clientX-down.x,dy=e.clientY-down.y;
  if(!drag&&Math.hypot(dx,dy)>(e.pointerType==='touch'?10:6)){drag=true;popWant=-1;canvas.classList.add('drag');userAct();cancelFly();release();hideHint()}
  if(drag){var k=e.pointerType==='touch'?.0042:.003,now=performance.now(),nr=down.ry+dx*k,nx=Math.max(-.55,Math.min(.45,down.rx+dy*k*.8)),dtm=Math.max(8,now-(LK.t||now-16));
    LK.vr=LK.vr*.6+.4*(nr-LK.ry)/dtm;LK.vx=LK.vx*.6+.4*(nx-LK.rx)/dtm;LK.ry=nr;LK.rx=nx;LK.t=now;LK.on=true;redraw()}
});
function up(e){delete pointers[e.pointerId];canvas.classList.remove('drag');
  if(drag&&LK.on&&!reduce&&!COMFORT&&performance.now()-LK.t<80){LK.ry+=Math.max(-.3,Math.min(.3,LK.vr*140));LK.rx=Math.max(-.55,Math.min(.45,LK.rx+LK.vx*140))}   /* élan au lâcher */
  if(down&&e.pointerId===down.id&&!drag&&!down.calm&&e.type==='pointerup')pick(e.clientX,e.clientY);if(down&&e.pointerId===down.id)down=null}
canvas.addEventListener('pointermove',function(e){
  if(e.pointerType==='touch')return;
  var dx=e.clientX-(hoverQ?hoverQ.x:-99),dy=e.clientY-(hoverQ?hoverQ.y:-99);
  if(!hoverQ||Math.hypot(dx,dy)>0)hoverQ={x:e.clientX,y:e.clientY};lastPtr={x:e.clientX,y:e.clientY};
  if(!down&&(!window.__lastMv||Math.hypot(e.clientX-window.__lastMv[0],e.clientY-window.__lastMv[1])>8)){window.__lastMv=[e.clientX,e.clientY];wake()}
});
canvas.addEventListener('pointerleave',function(){hoverQ=null;lastPtr=null;popWant=-1;HOV.want=-1;MARK.want=0;redraw()});
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
function pick(cx,cy){
  var r=canvas.getBoundingClientRect();ndc.set((cx-r.left)/r.width*2-1,-((cy-r.top)/r.height)*2+1);ray.setFromCamera(ndc,cam);
  userAct();var hs=ray.intersectObjects(picks.concat([floor],cartHits,WALLS),false),h=hs[0];if(!h||WALLS.indexOf(h.object)>=0)return;hideHint();MARK.want=0;
  if(h.object.userData.c!==undefined){var ci=h.object.userData.c;if(focused!==ci)focus(ci);return}   /* clic sur le texte mural : on rejoint le tableau */
  if(h.object===floor){release();var c=clampPos(h.point.x,h.point.z,h.point.x);if(walkable(c[0],c[1]))flyTo(route(st.x,st.z,c[0],c[1]),null)}
  else focus(h.object.userData.i);
}
var acc=0,lastW=0;
canvas.addEventListener('wheel',function(e){e.preventDefault();wake();popWant=-1;acc+=e.deltaY;var now=performance.now();if(Math.abs(acc)>40&&now-lastW>650){userAct();step(acc>0?1:-1);lastW=now}if(now-lastW<650||Math.abs(acc)>40)acc=0},{passive:false});
/* clavier : actif quand la galerie a le focus ; la touche Tab garde son rôle habituel */
var keys={};
canvas.addEventListener('keydown',function(e){
  if(e.metaKey||e.ctrlKey||e.altKey)return;wake();var k=e.key.toLowerCase();
  if(k==='escape'){userAct();release();return}
  if(k==='n'||k==='pagedown'||k===' '){e.preventDefault();userAct();step(1);return}
  if(k==='p'||k==='pageup'){e.preventDefault();userAct();step(-1);return}
  if(k==='l'){setAuto(!auto);return}
  if(/^(arrow(up|down|left|right)|[zqsdwa])$/.test(k)){
    e.preventDefault();
    if(!keys[k]){ /* un appui bref compte aussi : petit pas immédiat */
      var f=(k==='arrowup'||k==='z'||k==='w')?1:(k==='arrowdown'||k==='s')?-1:0,t=(k==='arrowleft'||k==='q'||k==='a')?1:(k==='arrowright'||k==='d')?-1:0;
      hideHint();userAct();cancelFly();release();st.ry+=t*.09;
      if(f){var c=clampPos(st.x-Math.sin(st.ry)*f*.12,st.z-Math.cos(st.ry)*f*.12,st.x);st.x=goal.x=c[0];st.z=goal.z=c[1]}
    }
    keys[k]=true;redraw();
  }
});
addEventListener('keyup',function(e){keys[e.key.toLowerCase()]=false});
canvas.addEventListener('blur',function(){keys={}});

/* ================= BOUCLE ================= */
function applyOff(){if(Math.abs(offY)<.5&&Math.abs(offX)<.5)cam.clearViewOffset();else cam.setViewOffset(vw,vh,offX,offY,vw,vh)}
/* Finition à l'arrêt : dès que la vue ne bouge plus, l'image est recalculée une fois avec plus de pixels (suréchantillonnage),
   puis réduite par le navigateur. Au premier mouvement, retour à la densité normale. Coût nul pendant les déplacements. */
var hq=false,stillAt=performance.now(),pose='';
function hqRatio(){return Math.min(pr*(LOW?1.5:CFG.HQ),Math.sqrt((LOW?2.4e6:8.3e6)/Math.max(1,vw*vh)),4)}
function setHQ(on){if(on&&hqRatio()<pr*1.2)on=false;if(on===hq)return;hq=on;renderer.setPixelRatio(on?hqRatio():pr)}
function resize(){
  var w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||Math.max(1,innerHeight-48);
  if(hq){hq=false;renderer.setPixelRatio(pr)}
  vw=w;vh=h;renderer.setSize(w,h,false);cam.aspect=w/h;fovBase=cam.aspect<.8?72:(cam.aspect<1.2?64:CFG.FOV);cam.fov=fovBase+(zoomK?(labelFov()-fovBase)*zoomK:0);cam.updateProjectionMatrix();
  if(focused>=0&&!tw){var v=viewOf(focused);st.x=v.x;st.z=v.z;goal.x=v.x;goal.z=v.z;offGoal=layout().oy}
  applyOff();redraw();
}
addEventListener('resize',resize);
/* Entrée : un temps d'arrêt sur le nom de l'artiste pendant que l'œil s'habitue au jour, puis on se tourne vers la salle,
   on passe le seuil et, sous la verrière, le regard se lève un peu avant de revenir à hauteur d'œil. t en ms. */
var ENTD=4800,ENTX0=-2.9,ENTX1=1.6,ENTY=-Math.PI/2;
function s5(x){x=Math.min(1,Math.max(0,x));return x*x*x*(x*(x*6-15)+10)}
function entPose(t){var u=t/ENTD,w=s5((u-.17)/.83),turn=s5((u-.17)/.42),gl=1-sstep(0,.42,u);
  return{k:Math.min(1,u),x:ENTX0+(ENTX1-ENTX0)*w,ry:ENTY+.3*(1-turn),rx:-.02*(1-turn)+.055*Math.sin(Math.PI*sstep(.42,1,u)),exp:CFG.EXPO*(1+.9*gl*gl)}}
var HQKEEP=!LOW,hqSlow=0,LK={ry:0,rx:0,vr:0,vx:0,t:0,on:false},lastPtr=null,hoverTick=0,FADE=$('fade');
/* Fiche au survol du cartel : elle se pose sur le coin bas gauche du tableau, avec une courte animation ; un clic l'épingle */
var LBL={el:$('lbl'),i:-1,pin:-1,v:new V3()};
function lblShow(i,pin){var h=HANG[i];if(pin)LBL.pin=i;if(LBL.i===i){lblPlace();return}LBL.i=i;var e=LBL.el;e.style.setProperty('--c',h.c);$('lbn').textContent=pad(+h.n);$('lbt').textContent='Sans titre '+h.n;
  e.classList.remove('on');lblPlace();void e.offsetWidth;e.classList.add('on')}
function lblHide(all){if(all)LBL.pin=-1;if(LBL.pin>=0&&LBL.i===LBL.pin)return;LBL.i=-1;LBL.el.classList.remove('on')}
function lblPlace(){if(LBL.i<0)return;var h=HANG[LBL.i],hw=h.pw/2,hh=h.ph/2,v=LBL.v;
  v.set(h.x-h.nz*hw*.92+h.nx*.05,CFG.MID-hh*.92,h.z+h.nx*hw*.92+h.nz*.05).project(cam);   /* coin bas gauche, un peu à l'intérieur du tableau */
  var e=LBL.el,w=e.offsetWidth||240,ht=e.offsetHeight||96,x=(v.x*.5+.5)*vw+10,y=(-v.y*.5+.5)*vh-ht-10;
  if(v.z>1){LBL.el.classList.remove('on');return}x=Math.max(12,Math.min(vw-w-12,x));y=Math.max(52,Math.min(vh-ht-12,y));e.style.setProperty('--x',x.toFixed(1)+'px');e.style.setProperty('--y',y.toFixed(1)+'px')}
var MARK=(function(){var g=new THREE.RingGeometry(.19,.215,64).rotateX(-Math.PI/2),m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,toneMapped:false}));
  m.renderOrder=3;m.visible=false;m.matrixAutoUpdate=true;scene.add(m);return{m:m,want:0,vis:0}})();
var ENT=null,last=performance.now(),slow=0,frames=0,stats={frames:0,ms:0},kv=0,kw=0;
/* Ombres : filtrage réduit pendant les déplacements, complet à l'arrêt (uniform sunQ, 0 ou 1) */
var SUNQ={value:1};
function patchSunQ(root){var seen=[];(root||scene).traverse(function(o){var ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];ms.forEach(function(m){if(seen.indexOf(m)>=0||!m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial)return;seen.push(m);var prev=m.onBeforeCompile;m.onBeforeCompile=function(sh,r){if(prev)prev.call(m,sh,r);sh.uniforms.sunQ=SUNQ};m.needsUpdate=true})})}
function loop(now){
  requestAnimationFrame(loop);
  var raw=(now-last)/1000,dt=Math.min(raw,.05);last=now;
  var fwd=(keys.arrowup||keys.z||keys.w?1:0)-(keys.arrowdown||keys.s?1:0),turn=(keys.arrowleft||keys.q||keys.a?1:0)-(keys.arrowright||keys.d?1:0),moving=false;
  if(fwd||turn){hideHint();userAct();cancelFly();release()}
  /* au clavier, la marche démarre et s'arrête en un quart de seconde environ, sans à-coup */
  var kr=reduce?1:1-Math.exp(-dt*(fwd?7:10)),kt=reduce?1:1-Math.exp(-dt*(turn?9:12));kv+=(fwd*1.9-kv)*kr;kw+=(turn*1.5-kw)*kt;
  if(Math.abs(kv)<.004)kv=0;if(Math.abs(kw)<.004)kw=0;
  if(kv||kw){st.ry+=kw*dt;st.rx*=Math.exp(-dt*3);
    if(kv){var c=clampPos(st.x-Math.sin(st.ry)*kv*dt,st.z-Math.cos(st.ry)*kv*dt,st.x);if(!inWalls(c[0],c[1],.3)){st.x=goal.x=c[0];st.z=goal.z=c[1]}else kv=0}
    moving=true;
  }
  if(stepTween(now)){moving=true;LK.on=false}
  /* regard à la souris : la vue rejoint la position visée avec un léger amorti, et garde un peu d'élan au lâcher */
  if(LK.on){var la=(reduce||COMFORT)?1:1-Math.exp(-dt*(down&&drag?24:7));st.ry+=angDiff(st.ry,LK.ry)*la;st.rx+=(LK.rx-st.rx)*la;moving=true;
    if(!(down&&drag)&&Math.abs(angDiff(st.ry,LK.ry))<.0004&&Math.abs(LK.rx-st.rx)<.0004){st.ry=LK.ry;st.rx=LK.rx;LK.on=false}}
  /* repère de marche : un anneau sur le sol, là où un clic mènerait */
  if(MARK.t&&MARK.vis>=.05){var mp=MARK.m.position,ex=MARK.t[0]-mp.x,ez=MARK.t[1]-mp.z;if(Math.abs(ex)+Math.abs(ez)>.002){var ml=1-Math.exp(-dt*28);mp.x+=ex*ml;mp.z+=ez*ml;moving=true}}   /* le repère glisse vers le curseur au lieu de sauter */
  if(MARK.want!==MARK.vis){MARK.vis+=(MARK.want-MARK.vis)*(1-Math.exp(-dt*14));if(Math.abs(MARK.want-MARK.vis)<.01)MARK.vis=MARK.want;MARK.m.material.opacity=.55*MARK.vis;MARK.m.visible=MARK.vis>.01;moving=true}
  if(applyHi())dirty=true;
  if(hoverQ){
    var rc=canvas.getBoundingClientRect();ndc.set((hoverQ.x-rc.left)/rc.width*2-1,-((hoverQ.y-rc.top)/rc.height)*2+1);ray.setFromCamera(ndc,cam);
    var hall=ray.intersectObjects(picks.concat(cartHits,WALLS,[floor]),false),hf=hall[0];MARK.want=0;
    if(hf&&MOBG.length){var hm=ray.intersectObjects(MOBG,true)[0];if(hm&&hm.distance<hf.distance)hf=null}   /* un meuble devant le sol : pas de repère */
    if(hf&&hf.object===floor&&!(down&&drag)&&!COARSE&&!ENT){var qx=hf.point.x,qz=hf.point.z;
      if(walkable(qx,qz)&&Math.hypot(qx-st.x,qz-st.z)>.6){if(MARK.vis<.05)MARK.m.position.set(qx,.006,qz);MARK.t=[qx,qz];MARK.want=1}}
    var hv=hf&&WALLS.indexOf(hf.object)<0&&hf.object!==floor?hf:null,ni=(hv&&!tw&&!(down&&drag))?(hv.object===popMesh?popI:(hv.object.userData.c!==undefined?hv.object.userData.c:-1)):-1;
    canvas.style.cursor=(hv&&!tw&&!(down&&drag))?'zoom-in':'';popWant=-1;
    HOV.want=(hv&&!tw&&!(down&&drag)&&!COARSE)?(hv.object.userData.i!==undefined?hv.object.userData.i:(hv.object.userData.c!==undefined?hv.object.userData.c:-1)):-1;
    hoverQ=null;
  }
  if(moving&&lastPtr&&++hoverTick%3===0)hoverQ={x:lastPtr.x,y:lastPtr.y};   /* la vue bouge sous un curseur immobile : on revise le repère */
  if(LBL.i>=0)lblPlace();
  if(popStep(dt))moving=true;
  if(hovStep(dt))dirty=true;
  /* Patience : à l'arrêt devant un tableau, la caméra s'en approche très lentement (jusqu'à 10 % de la distance) */
  var pw=(focused>=0&&labelI<0&&!tw&&!reduce&&!COMFORT&&now-idleAt>4000)?1:0;
  patK+=(pw-patK)*(1-Math.exp(-dt*(pw?.12:6)));if(Math.abs(pw-patK)<.003)patK=pw;
  if(patK>0&&(pw||patK>.003))moving=true;
  offXGoal=(focused>=0&&popWant>=0&&!tw&&vw>820)?vw*.11:0;
  if(Math.abs(offXGoal-offX)>.5){offX+=(offXGoal-offX)*(reduce?1:1-Math.exp(-dt*6));if(Math.abs(offXGoal-offX)<.5)offX=offXGoal;applyOff();moving=true}
  if(Math.abs(offGoal-offY)>.5){offY+=(offGoal-offY)*(reduce?1:1-Math.exp(-dt*5));applyOff();moving=true}
  var zg=labelI>=0?1:0;if(Math.abs(zg-zoomK)>.001){zoomK+=(zg-zoomK)*(reduce?1:1-Math.exp(-dt*(zg?2.2:4)));if(Math.abs(zg-zoomK)<.002)zoomK=zg;var zf=labelI>=0||zoomK>0?labelFov():fovBase;cam.fov=fovBase+(zf-fovBase)*sstep(0,1,zoomK);cam.updateProjectionMatrix();moving=true}
  if(ENT){var ep=entPose(now-ENT.t0),ek=ep.k;st.x=ep.x;st.ry=ep.ry;st.rx=ep.rx;renderer.toneMappingExposure=ep.exp;goal.x=st.x;moving=true;
    if(ek>=1){ENT=null;renderer.toneMappingExposure=CFG.EXPO;document.body.classList.remove('entering');wakeUI()}}
  var ps=st.x.toFixed(4)+' '+st.z.toFixed(4)+' '+st.ry.toFixed(5)+' '+st.rx.toFixed(5)+' '+offY.toFixed(1);
  /* machine assez rapide : on garde la haute définition et les ombres fines en mouvement, pour éviter le saut de netteté à chaque arrêt
     et à chaque départ ; au premier signe de lenteur (4 images lentes de suite), on revient au réglage léger en mouvement */
  if(moving&&hq&&HQKEEP){if(raw>.022&&raw<.2){if(++hqSlow>=4){HQKEEP=false;setHQ(false)}}else hqSlow=0}
  if(moving||ps!==pose){pose=ps;stillAt=now;if(hq&&!HQKEEP)setHQ(false)}
  else if(!hq&&now-stillAt>280&&$('intro').hidden){setHQ(true);if(hq)dirty=true;else stillAt=1e15}
  var qw=moving&&!(hq&&HQKEEP)?0:1;if(SUNQ.value!==qw){SUNQ.value=qw;if(qw)dirty=true}
  if(!moving&&!dirty)return;
  var cxp=st.x,czp=st.z;if(patK>.001&&focused>=0){var hp2=HANG[focused],ff=.1*patK;cxp+=(hp2.x-st.x)*ff;czp+=(hp2.z-st.z)*ff}
  cam.position.set(cxp,CFG.EYE,czp);cam.rotation.set(st.rx,st.ry,0);hud();
  renderer.render(scene,cam);dirty=false;
  /* qualité adaptative : si l'image tarde pendant un déplacement, on réduit la densité de pixels */
  if(moving&&raw<.12){frames++;if(raw>.026)slow++;if(frames>=45){if(slow>18&&pr>1){pr=Math.max(1,pr-.5);hq=false;renderer.setPixelRatio(pr);resize()}frames=0;slow=0}stats.frames++;stats.ms+=dt*1000}
}

/* ================= DÉMARRAGE ================= */
resize();
cam.position.set(st.x,CFG.EYE,st.z);cam.rotation.set(0,st.ry,0);
window.__t.scene=performance.now()-T0;
renderer.shadowMap.needsUpdate=true;
if(!LOW)patchSunQ();
renderer.render(scene,cam);window.__t.rendu1=performance.now()-T0;
/* reflets du parquet, du marbre et du laiton : la salle elle-même, saisie une fois */
(function(){
  try{
    /* deux saisies : la salle contemporaine (verrière, béton) pour ses propres matières, une salle parisienne pour tout le reste */
    var pm=new THREE.PMREMGenerator(renderer);
    function grab(x){var rt=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType}),cc=new THREE.CubeCamera(.1,60,rt);cc.position.set(x,1.3,D/2);scene.add(cc);cc.update(renderer,scene);scene.remove(cc);var t=pm.fromCubemap(rt.texture).texture;rt.dispose();return t}
    var ci=0;while(ci<ROOMS.length-1&&MODERN(ci))ci++;
    var env=grab(ci===0?ROOMS[0][1]/2+1:(ROOMS[ci][0]+ROOMS[ci][1])/2),envM=FLOORB.length?grab(ROOMS[0][1]/2+1):env;pm.dispose();
    FLOORB.forEach(function(m){m.envMap=envM;m.envMapIntensity=m.userData.env;m.needsUpdate=true});
    [floor.material,mMarble,mBrass,mBlack,mLeather,mOak,mAsh,mLacq,mCognac,mStone].forEach(function(m){m.envMap=env;m.needsUpdate=true});
    ENV=env;ENVM=envM;
    [MOBOAK,MOBSTONE].concat(MOBENV).forEach(function(m){if(m){m.envMap=MOBMOD.indexOf(m)>=0?envM:env;m.envMapIntensity=m.userData.env||.5;m.needsUpdate=true}});
    mMarble.envMapIntensity=.6;mBlack.envMapIntensity=.5;mLeather.envMapIntensity=.35;mBrass.envMapIntensity=1.1;mOak.envMapIntensity=.5;mAsh.envMapIntensity=.7;mLacq.envMapIntensity=.9;mCognac.envMapIntensity=.3;mStone.envMapIntensity=.25;
  }catch(e){console.warn('Reflets indisponibles',e)}
})();
redraw();requestAnimationFrame(loop);
showFiche(-1);
btn.textContent='Entrer';btn.disabled=false;document.documentElement.setAttribute('data-visite','prete');
var READY=performance.now()-T0;
/* Lumière précalculée (Blender Cycles : ciel des verrières, jour des fenêtres, soleil, spots, rebonds). Chaque surface qui portait une
   lumière peinte reçoit son éclairement précalculé, et n'est plus éclairée par les lumières de la scène : le calcul est fait d'avance,
   le coût à l'écran est nul. Les surfaces sont reconnues dans l'ordre de l'export (v3/outils/export_bake.js). */
var BAKED=false;
/* Piste « velum » : toile tendue diffusante, lés de 3,75 m à joints presque invisibles */
function velumMat(om){
  var w=1200,h=560,c=cv(w,h),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='rgba(120,124,130,.07)';
  for(var x=3.75;x<30;x+=3.75)g.fillRect(x/30*w-1,0,2,h);
  var e=.6*40,col='60,64,70';grad(g,0,0,0,e,col,.18,w,h);grad(g,0,h,0,h-e,col,.18,w,h);grad(g,0,0,e,0,col,.18,w,h);grad(g,w,0,w-e,0,col,.18,w,h);
  return new THREE.MeshBasicMaterial({color:new THREE.Color(.97,.975,.99),map:tex(c),side:THREE.DoubleSide});
}
/* Pistes « murs » et « jour » : fentes lumineuses du plafond, au droit des lèche-murs précalculés (v3/bake/bake.py, groupe L) */
if(PISTE==='murs'||PISTE==='jour')(function(){
  /* Une seule fente qui fait le tour de la halle, angles en onglet (13/12/2026 : plus de fente autour des cimaises ni d'arc
     au-dessus du mur courbe, qui reçoivent le jour des verrières). La source est cachée dans la gorge, côté salle, tournée vers
     le mur : d'en bas on voit la paroi du fond de la gorge éclairée (claire en bas, contre la fente), jamais le tube. */
  var o=SLOT.off-SLOT.w/2,i=SLOT.off+SLOT.w/2,y0=H,y1=H+SLOT.d,P=[],C=[];
  function quad(a,b,c,d,ka,kb,kc,kd){[a,b,c,a,c,d].forEach(function(q){P.push(q[0],q[1],q[2])});[ka,kb,kc,ka,kc,kd].forEach(function(k){C.push(k[0],k[1],k[2])})}
  function ring(e){return[[e,e],[XMAX-e,e],[XMAX-e,D-e],[e,D-e]]}
  var RO=ring(o),RI=ring(i),FAR0=[.98,.98,1],FAR1=[.66,.66,.68],NEAR=[.3,.3,.31],TOPF=[.66,.66,.68],TOPN=[.42,.42,.43],HOUS=[.16,.16,.17];
  for(var k=0;k<4;k++){var a=RO[k],b=RO[(k+1)%4],c=RI[k],d=RI[(k+1)%4];
    quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],FAR0,FAR0,FAR1,FAR1);   /* fond de gorge, côté mur : éclairé */
    quad([c[0],y0,c[1]],[d[0],y0,d[1]],[d[0],y1,d[1]],[c[0],y1,c[1]],NEAR,NEAR,TOPN,TOPN);   /* joue côté salle, dans l'ombre de la source */
    quad([a[0],y1,a[1]],[b[0],y1,b[1]],[d[0],y1,d[1]],[c[0],y1,c[1]],TOPF,TOPF,TOPN,TOPN);   /* dessus de la gorge */
    /* profilé de la source : 30 mm, en haut contre la joue côté salle */
    var e=i-.03,c2=ring(e)[k],d2=ring(e)[(k+1)%4],ys=y1-.03;
    quad([c2[0],ys,c2[1]],[d2[0],ys,d2[1]],[d[0],ys,d[1]],[c[0],ys,c[1]],HOUS,HOUS,HOUS,HOUS);
    quad([c2[0],ys,c2[1]],[d2[0],ys,d2[1]],[d2[0],y1,d2[1]],[c2[0],y1,c2[1]],HOUS,HOUS,HOUS,HOUS)}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
  var m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:THREE.DoubleSide}));
  m.userData.noBake=true;m.matrixAutoUpdate=false;scene.add(m);
})();
function applyBake(){
  if(!CFG.BAKE||isFile||!window.fetch)return;
  var BD=PISTE==='jour'?'lumiere/bake/':'lumiere/pistes/'+PISTE+'/';
  fetch(BD+'bake.json',{cache:'no-cache'}).then(function(r){if(!r.ok)throw r.status;return r.json()}).then(function(B){
    var list=[],k=0;scene.traverse(function(m){if(m.isMesh&&m.material&&m.material.lightMap&&!m.userData.baked){
      var n=new V3();if(m.geometry.attributes.normal)n.fromBufferAttribute(m.geometry.attributes.normal,0).applyMatrix3(new THREE.Matrix3().getNormalMatrix(m.matrixWorld)).normalize();else n.set(0,0,1);
      list.push({m:m,name:(n.y>.9?'sol':(n.y<-.9?'plafond':'mur'))+'_'+(k++)})}});
    var byName={};(B.surfaces||[]).forEach(function(q){byName[q.nom||q.name]=q});
    var todo=list.filter(function(o){return byName[o.name]}),left=todo.length;if(!left)return;
    todo.forEach(function(o){
      new THREE.TextureLoader().load(BD+o.name+'.png?v='+(B.version||B.Emax),function(t){
        t.colorSpace=THREE.SRGBColorSpace;t.flipY=true;var om=o.m.material;t.channel=om.lightMap.channel||0;
        var bm=new THREE.MeshBasicMaterial({color:om.color.clone().multiply(new THREE.Color().fromArray(CFG.BAKET)),map:om.map,lightMap:t,lightMapIntensity:Math.PI*CFG.BAKEK*(B.Emax||1),   /* PNG = sRGB(E/Emax), E = passe DIFFUSE de Cycles (éclairement / π) */
          envMap:om.envMap||null,combine:THREE.AddOperation,reflectivity:om.envMap?.035:0,polygonOffset:om.polygonOffset,polygonOffsetFactor:om.polygonOffsetFactor,polygonOffsetUnits:om.polygonOffsetUnits});
        if(PISTE==='velum'&&o.name.indexOf('plafond')===0)bm=velumMat(om);   /* plafond lumineux : il émet, il ne reçoit pas */
        bm.userData.paint=om;o.m.material=bm;o.m.userData.baked=true;
        if(--left===0){BAKED=true;window.__t.bake=performance.now()-T0;try{renderer.compile(scene,cam)}catch(_){}redraw()}
      },undefined,function(){left--});
    });
  }).catch(function(){});
}
/* bascule pour comparer : __visite.bake(false) remet la lumière peinte */
function setBake(on){scene.traverse(function(m){if(m.userData.baked){var a=m.material,b=a.userData.paint;if(on&&a.userData.bake){m.material=a.userData.bake}else if(!on&&b){b.userData.bake=a;m.material=b}}});redraw()}
applyBake();
/* Mobilier différé : le fichier se télécharge pendant l'écran d'entrée (préchargé par visite.html) et les meubles se posent dès qu'il arrive */
(function(){
  if(MOBOK)return;var l=document.querySelector('link[data-mobilier]'),s=document.createElement('script');
  s.src=l?l.getAttribute('href'):'mobilier/mobilier.js';
  s.onload=function(){
    if(!useMobilier())return;
    [MOBOAK,MOBSTONE].concat(MOBENV).forEach(function(m){if(m&&ENV){m.envMap=MOBMOD.indexOf(m)>=0?ENVM:ENV;m.envMapIntensity=m.userData.env||.5;m.needsUpdate=true}});
    if(!LOW)MOBG.forEach(function(g){patchSunQ(g)});
    renderer.shadowMap.needsUpdate=true;window.__t.mobilier=performance.now()-T0;try{renderer.compile(scene,cam)}catch(_){}redraw();
  };
  s.onerror=function(){console.warn('Mobilier indisponible : la galerie reste sans meubles')};
  document.head.appendChild(s);
})();
btn.onclick=function(){
  $('fiche').hidden=false;$('plan').hidden=false;$('helpbtn').hidden=false;resize();canvas.focus({preventScroll:true});setTimeout(hideHint,6500);
  if(reduce||COMFORT||!ENTREE){$('intro').hidden=true;return}
  /* entrée : on part du vestibule, face à la grande salle, et on passe le seuil */
  ENTX1=st.x;ENT={t0:performance.now()+120};var p0=entPose(0);st.x=p0.x;st.ry=p0.ry;st.rx=p0.rx;document.body.classList.add('entering');
  var it=$('intro');it.classList.add('out');setTimeout(function(){it.hidden=true;it.classList.remove('out')},950);redraw();
};
if(/[?&]entrer\b/.test(location.search))btn.onclick();

window.__visite={hov:HOV,liftApply:liftApply,mark:MARK,walls:WALLS,entPose:entPose,get ent(){return ENT},labelFov:labelFov,focusLabel:focusLabel,get zoomK(){return zoomK},bake:setBake,get baked(){return BAKED},relief:RELIEF,flushHi:function(){tw=null;while(applyHi());redraw()},sunQ:SUNQ,cartHits:cartHits,pop:function(i){popWant=i;redraw()},get patK(){return patK},wake:wake,cfg:CFG,st:st,hang:HANG,works:works,focus:focus,step:step,route:route,viewOf:viewOf,walkable:walkable,makePath:makePath,clampPos:clampPos,renderer:renderer,scene:scene,cam:cam,ready:READY,stats:stats,redraw:redraw,get pr(){return pr},get hq(){return hq},low:LOW,hqRatio:hqRatio,get tw(){return tw},get focused(){return focused},get auto(){return auto},setAuto:setAuto,sun:sun};
}catch(e){console.error(e);fail('Une erreur est survenue pendant la préparation de la visite. Les œuvres restent visibles sur le site.')}
})();
