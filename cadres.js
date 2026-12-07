/* Cadres de la visite. FICHIER GÉNÉRÉ par cadres/outils/convertir.py à partir de cadres/exports/*.json
   (coupes modélisées dans Blender, cadres/scripts/). Ne pas modifier à la main.
   Script classique, sans dépendance : définit window.CADRES = { types, build }.
   Chaque type stocke la coupe visible de ses pièces : polyligne [u, z, occlusion], u vers l'extérieur depuis le bord
   de la face peinte, z depuis le mur (mètres). build() balaie cette coupe sur les quatre côtés, coupe d'onglet,
   chanfreine les coupes (joint visible) et rend un jeu de triangles par matière, à la dimension exacte du tableau.
   La toile (pièce « tour ») tourne autour des angles au lieu d'être coupée d'onglet. Détails posés ensuite :
   pli de coin en portefeuille, semences, clés d'onglet, vis à tête fraisée. */
(function(){
'use strict';
var TYPES={"chene":{"zc":0.012,"ext":0.022,"zF":0.049,"cotes_mm":{"face":12.0,"jour":8.0,"retrait_toile":5.0,"fond":10.0,"quart_de_rond":4.0,"feuillure":2.0,"profondeur":47.0,"saillie":49.0},"pieces":[{"nom":"caisse","mat":"chene","joint":0.0003,"uv":[0.7812,12.5],"sens":1,"bois":true,"teinte":1,"ombre":0.3,"P":[[0.022,0.002,0.49],[0.022,0.0192,0.82],[0.022,0.045,1.0],[0.0217,0.04653,1.0],[0.02083,0.04783,1.0],[0.01953,0.0487,1.0],[0.018,0.049,1.0],[0.0103,0.049,0.99],[0.01,0.0487,0.75],[0.01,0.04408,0.46],[0.01,0.041,0.36],[0.0083,0.041,0.51],[0.008,0.0407,0.41],[0.008,0.03439,0.11],[0.008,0.012,0.06],[0.00254,0.012,0.1],[0.0017,0.012,0.25],[0.001,0.012,0.28],[-0.02,0.012,0.51]]},{"nom":"toile","mat":"toile","joint":0,"uv":[400.0,400.0],"sens":1,"bois":false,"teinte":1,"tour":1,"P":[[0.002,0.012,0.06],[0.002,0.0354,0.1],[0.002,0.042,0.21],[0.00185,0.04277,0.36],[0.00141,0.04341,0.59],[0.00077,0.04385,0.82],[0.0,0.044,0.92]]}],"pli":{"L":0.03,"t":0.0005,"w":0.0009,"rb":0.0,"m":0.002,"d":0.0}},"frene":{"zc":0.012,"ext":0.03,"zF":0.05,"cotes_mm":{"face":18.0,"jour":10.0,"retrait_toile":6.0,"fond":10.0,"depouille":9.0,"chanfrein":2.5,"gradin":4.0,"profondeur":48.0,"saillie":50.0},"pieces":[{"nom":"caisse","mat":"frene","joint":0.0003,"uv":[0.7812,12.5],"sens":1,"bois":true,"teinte":1,"ombre":0.3,"P":[[0.021,0.002,0.39],[0.02438,0.02002,0.76],[0.02944,0.04704,1.0],[0.02699,0.05,1.0],[0.0123,0.05,1.0],[0.012,0.0497,0.76],[0.012,0.044,0.45],[0.0083,0.044,0.78],[0.008,0.0437,0.61],[0.008,0.03673,0.15],[0.008,0.03102,0.09],[0.008,0.012,0.06],[0.00254,0.012,0.1],[0.0017,0.012,0.25],[0.001,0.012,0.28],[-0.02,0.012,0.51]]},{"nom":"toile","mat":"toile","joint":0,"uv":[400.0,400.0],"sens":1,"bois":false,"teinte":1,"tour":1,"P":[[0.002,0.012,0.06],[0.002,0.042,0.21],[0.00185,0.04277,0.36],[0.00141,0.04341,0.59],[0.00077,0.04385,0.82],[0.0,0.044,0.93]]}],"pli":{"L":0.03,"t":0.0005,"w":0.0009,"rb":0.0,"m":0.002,"d":0.0}},"laque":{"zc":0.01,"ext":0.044,"zF":0.066,"cotes_mm":{"largeur":44.0,"listel":5.0,"gorge":17.0,"carre":2.5,"plat":22.0,"hauteur_sur_toile":24.0,"saillie":66.0},"pieces":[{"nom":"baguette","mat":"laque","joint":0,"uv":[1.0,1.0],"sens":1,"bois":false,"teinte":1,"P":[[0.038,0.002,0.26],[0.044,0.014,0.63],[0.044,0.0344,0.98],[0.044,0.065,1.0],[0.04387,0.0655,1.0],[0.0435,0.06587,1.0],[0.043,0.066,1.0],[0.0223,0.066,1.0],[0.022,0.0657,0.91],[0.022,0.0635,0.59],[0.02079,0.0635,0.82],[0.02049,0.06321,0.91],[0.02041,0.06165,0.81],[0.02014,0.05983,0.82],[0.0197,0.05805,0.83],[0.01908,0.05634,0.85],[0.01831,0.05472,0.85],[0.01738,0.05321,0.86],[0.01631,0.05183,0.85],[0.01512,0.0506,0.85],[0.01381,0.04953,0.83],[0.0124,0.04863,0.81],[0.01092,0.04793,0.79],[0.00938,0.04741,0.72],[0.0078,0.0471,0.65],[0.0062,0.047,0.49],[0.005,0.047,0.22],[0.005,0.0496,0.23],[0.00488,0.04988,0.53],[0.0046,0.05,0.83],[0.0004,0.05,0.99],[0.00012,0.04988,0.92],[0.0,0.0496,0.71],[0,0.0432,0.48]]}]},"etage":{"zc":0.01,"ext":0.04,"zF":0.066,"cotes_mm":{"largeur":40.0,"listel":14.0,"plat":26.0,"hauteur_listel":24.0,"hauteur_plat":4.0,"grain_d_orge":3.0,"saillie":66.0},"pieces":[{"nom":"plat","mat":"chene","joint":0.0003,"uv":[0.7812,12.5],"sens":1,"bois":true,"teinte":1,"ombre":0.3,"P":[[0.04,0.002,0.49],[0.04,0.01928,0.82],[0.04,0.0452,1.0],[0.0392,0.046,1.0],[0.02624,0.046,0.8],[0.0176,0.046,0.35],[0.0161,0.0445,0.06],[0.0161,0.0415,0.06],[0.0135,0.0415,0.1]]},{"nom":"listel","mat":"chene","joint":0.0003,"uv":[0.7812,12.5],"sens":1,"bois":true,"teinte":1,"ombre":0.3,"P":[[0.0155,0.0395,0.25],[0.0155,0.0445,0.26],[0.014,0.046,0.51],[0.014,0.05368,0.66],[0.014,0.0652,0.96],[0.0132,0.066,1.0],[0.0008,0.066,1.0],[0.0,0.0652,0.95],[0,0.0432,0.48]]}]},"laiton":{"zc":0.005,"ext":0.011,"zF":0.04,"cotes_mm":{"face":3.0,"jour":6.0,"retrait_toile":3.0,"profondeur":38.0,"saillie":40.0},"pieces":[{"nom":"corniere","mat":"laiton","joint":0.0002,"uv":[3.3333,50.0],"sens":1,"bois":false,"teinte":0.84,"ombre":0.3,"P":[[0.011,0.002,0.49],[0.011,0.01708,0.79],[0.011,0.0397,1.0],[0.0107,0.04,1.0],[0.0083,0.04,0.98],[0.008,0.0397,0.71],[0.008,0.03207,0.21],[0.008,0.02582,0.1],[0.008,0.005,0.06],[0.00254,0.005,0.09],[0.0017,0.005,0.25],[0.001,0.005,0.28],[-0.02,0.005,0.51]]},{"nom":"toile","mat":"toile","joint":0,"uv":[400.0,400.0],"sens":1,"bois":false,"teinte":1,"tour":1,"P":[[0.002,0.005,0.06],[0.002,0.0284,0.09],[0.002,0.035,0.2],[0.00185,0.03577,0.37],[0.00141,0.03641,0.61],[0.00077,0.03685,0.85],[0.0,0.037,0.96]]}],"pli":{"L":0.03,"t":0.0005,"w":0.0009,"rb":0.0,"m":0.002,"d":0.0},"vis":{"noir":"frene","u":0.011,"z":0.021,"r":0.0026,"bord":0.12,"milieu":0.9,"uv":[50.0,3.3333333333333335]}},"nue":{"zc":0.005,"ext":0.002,"zF":0.037,"cotes_mm":{"chassis":32.0,"retour_de_toile":2.0,"jour_au_mur":5.0,"semences_tous_les":65.0,"saillie":37.0},"pieces":[{"nom":"toile","mat":"toile","joint":0,"uv":[400.0,400.0],"sens":1,"bois":false,"teinte":1,"tour":2,"P":[[-0.014,0.005,0.06],[0.0005,0.005,0.07],[0.00156,0.00544,0.22],[0.002,0.0065,0.49],[0.002,0.035,1.0],[0.00185,0.03577,1.0],[0.00141,0.03641,1.0],[0.00077,0.03685,1.0],[0.0,0.037,1.0]]}],"pli":{"L":0.0285,"t":0.0005,"w":0.0009,"rb":0.0015,"m":0.002,"d":0.0},"semences":{"mat":"laiton","pas":0.065,"r":0.0023,"h":0.00045,"z":0.022,"m":0.002,"bord":0.045},"debord":[0.00045,0.00045]}};
var TH=.032,COS=Math.cos(50*Math.PI/180);
function hash(i,j){var n=Math.sin(i*127.1+j*311.7)*43758.5453;return n-Math.floor(n)}
/* normales de la coupe : par segment, puis aux sommets (lissées sous 50 degrés, pondérées par la longueur : les plats restent plats) */
function prep(pc){
  if(pc._s)return pc;var P=pc.P,n=P.length,i,sn=[],len=[],cum=[0],sg=pc.sens||1;
  for(i=0;i<n-1;i++){var du=P[i+1][0]-P[i][0],dz=P[i+1][1]-P[i][1],l=Math.hypot(du,dz)||1e-9;sn.push([sg*dz/l,-sg*du/l]);len.push(l);cum.push(cum[i]+l)}
  function mix(a,b,wa,wb){var x=a[0]*wa+b[0]*wb,y=a[1]*wa+b[1]*wb,l=Math.hypot(x,y)||1;return[x/l,y/l]}
  var nA=[],nB=[],off=[];
  for(i=0;i<n-1;i++){
    var p=sn[i-1],q=sn[i+1],s=sn[i];
    nA.push(p&&p[0]*s[0]+p[1]*s[1]>COS?mix(p,s,len[i-1],len[i]):s);
    nB.push(q&&q[0]*s[0]+q[1]*s[1]>COS?mix(s,q,len[i],len[i+1]):s);
  }
  for(i=0;i<n;i++){var a=sn[i-1]||sn[i],b=sn[i]||sn[i-1],m=mix(a,b,1,1),k=1/Math.sqrt(Math.max(.3,(1+a[0]*b[0]+a[1]*b[1])/2));off.push([m[0]*Math.min(k,2),m[1]*Math.min(k,2)])}
  pc._s=sn;pc._a=nA;pc._b=nB;pc._c=cum;pc._o=off;return pc;
}
function Part(){this.P=[];this.N=[];this.U=[];this.C=[]}
function build(type,pw,ph,seed){
  var T=TYPES[type];if(!T)return null;
  var parts={},tris=0,k,q,i;seed=seed||0;
  function part(m){return parts[m]||(parts[m]=new Part())}
  /* un sommet : repère du côté k (x le long, y = distance au centre, z) tourné de k quarts de tour */
  function vert(B,k,x,y,z,nx,ny,nz,u,v,c){
    var cs=k===0?1:k===2?-1:0,sn=k===1?1:k===3?-1:0;
    B.P.push(x*cs-y*sn,x*sn+y*cs,z);B.N.push(nx*cs-ny*sn,nx*sn+ny*cs,nz);B.U.push(u,v);var g=Math.max(0,Math.min(255,Math.round(255*c)));B.C.push(g,g,g);
  }
  function tri(B,k,a,b,c,flat,geo){ /* sommets [x,y,z,nx,ny,nz,u,v,c] ; sens choisi d'après la normale voulue */
    var e1x=b[0]-a[0],e1y=b[1]-a[1],e1z=b[2]-a[2],e2x=c[0]-a[0],e2y=c[1]-a[1],e2z=c[2]-a[2];
    var gx=e1y*e2z-e1z*e2y,gy=e1z*e2x-e1x*e2z,gz=e1x*e2y-e1y*e2x,l=Math.hypot(gx,gy,gz);if(l<1e-13)return;
    var w=flat||a,d=gx*w[3]+gy*w[4]+gz*w[5];if(d<0){var t=b;b=c;c=t;gx=-gx;gy=-gy;gz=-gz}
    [a,b,c].forEach(function(p){if(geo)vert(B,k,p[0],p[1],p[2],gx/l,gy/l,gz/l,p[6],p[7],p[8]);else vert(B,k,p[0],p[1],p[2],p[3],p[4],p[5],p[6],p[7],p[8])});tris++;
  }
  function quad(B,k,a,b,c,d,geo){tri(B,k,a,b,c,geo?a:0,geo);tri(B,k,a,c,d,geo?a:0,geo)}
  function dims(k){return(k&1)?[ph/2,pw/2]:[pw/2,ph/2]}
  T.pieces.forEach(function(pc,pi){
    prep(pc);var B=part(pc.mat),P=pc.P,n=P.length,j=pc.joint||0,nc=pc.tour||0,om=pc.ombre||.42;
    for(k=0;k<4;k++){
      var half=dims(k)[0],oth=dims(k)[1];
      var uo=pc.bois?hash(seed*4+k,31+pi)*9:0,vo=pc.bois?hash(seed*4+k,32+pi)*9:0,tint=(pc.bois?.9+.1*hash(seed*4+k,33+pi*7):1)*(pc.teinte||1);
      /* anneaux le long de la barre : [signe, angle autour du coin, retrait le long de la barre, décalage vers l'intérieur de la matière, assombrissement] */
      var R=[];
      if(nc){for(q=nc;q>=0;q--)R.push([-1,q*Math.PI/4/nc,0,0,1]);for(q=0;q<=nc;q++)R.push([1,q*Math.PI/4/nc,0,0,1])}
      else R=j?[[-1,0,0,j,om],[-1,0,j,0,1],[1,0,j,0,1],[1,0,0,j,om]]:[[-1,0,0,0,1],[1,0,0,0,1]];
      var ring=R.map(function(r){var o=[],sa=Math.sin(r[1]),ca=Math.cos(r[1]);for(i=0;i<n;i++){
        var u=P[i][0]-pc._o[i][0]*r[3],z=P[i][1]-pc._o[i][1]*r[3],x,y,xu;
        if(nc){if(u>0){x=r[0]*(half+u*sa);y=oth+u*ca}else{x=r[0]*(half+u);y=oth+u}xu=r[0]*(half+P[n>>1][0]*r[1])}
        else{x=r[0]*(half+u-r[2]);y=oth+u;xu=x}
        o.push([x,y,z,xu*pc.uv[0]+uo,pc._c[i]*pc.uv[1]+vo,P[i][2]*tint*r[4],r[0]*sa,ca])}return o});
      for(q=0;q<ring.length-1;q++){
        var r0=ring[q],r1=ring[q+1],body=nc||!j||q===1;
        for(i=0;i<n-1;i++){
          var a=pc._a[i],b=pc._b[i],s=pc._s[i];
          var A=[r0[i][0],r0[i][1],r0[i][2],a[0]*r0[i][6],a[0]*r0[i][7],a[1],r0[i][3],r0[i][4],r0[i][5]],Bv=[r0[i+1][0],r0[i+1][1],r0[i+1][2],b[0]*r0[i][6],b[0]*r0[i][7],b[1],r0[i+1][3],r0[i+1][4],r0[i+1][5]];
          var Cv=[r1[i+1][0],r1[i+1][1],r1[i+1][2],b[0]*r1[i][6],b[0]*r1[i][7],b[1],r1[i+1][3],r1[i+1][4],r1[i+1][5]],D=[r1[i][0],r1[i][1],r1[i][2],a[0]*r1[i][6],a[0]*r1[i][7],a[1],r1[i][3],r1[i][4],r1[i][5]];
          if(body){tri(B,k,A,Bv,Cv,[0,0,0,0,s[0],s[1]]);tri(B,k,A,Cv,D,[0,0,0,0,s[0],s[1]])}
          else{var f=[0,0,0,r0[0][0]+r1[0][0]<0?-1:1,s[0]*.5,s[1]*.5];tri(B,k,A,Bv,Cv,f,1);tri(B,k,A,Cv,D,f,1)} /* chanfrein de coupe : il regarde vers le bout de la barre */
        }
      }
    }
  });
  var tp=T.pieces.filter(function(p){return p.nom==='toile'})[0];
  /* occlusion du chant de la toile à la profondeur z (pour ce qui est posé dessus) */
  function aoT(z){var c=1,P=tp?tp.P:[];for(var i=0;i<P.length-1;i++){var a=P[i],b=P[i+1];if(b[1]>a[1]&&z>=a[1]-1e-6&&z<=b[1]+1e-6)c=a[2]+(b[2]-a[2])*(z-a[1])/(b[1]-a[1])}return c}
  /* pli de coin en portefeuille : rabat triangulaire de toile sur les chants du haut et du bas, pli à 45 degrés biseauté */
  if(T.pli){
    var L=T.pli,Bt=part('toile');
    [0,2].forEach(function(k){[-1,1].forEach(function(sg){
      var y0=ph/2+L.m,yt=y0+L.t,yb=y0-.0005,z0=T.zc+L.rb,z1=T.zc+TH-L.m,D=z1-z0,hy=Math.hypot(1/L.L,1/D),qq=1-L.w*hy,xc=sg*(pw/2+L.d),zt=z0+D*qq,sc=L.L*qq;
      function V(s,z,y,c,nx,ny,nz){var x=xc-sg*s;return[x,y,z,nx,ny,nz,x*400,z*400,c*aoT(z)]}
      tri(Bt,k,V(0,zt,yt,.93,0,1,0),V(0,z0,yt,.93,0,1,0),V(sc,z0,yt,.93,0,1,0));
      var hx=-sg/L.L/hy,hz=1/D/hy,hl=Math.hypot(L.t,L.w),bx=hx*L.t/hl,by=L.w/hl,bz=hz*L.t/hl;
      var f=[0,0,0,bx,by,bz];tri(Bt,k,V(0,z1,y0,.55,bx,by,bz),V(L.L,z0,y0,.55,bx,by,bz),V(sc,z0,yt,.93,0,1,0),f);tri(Bt,k,V(0,z1,y0,.55,bx,by,bz),V(sc,z0,yt,.93,0,1,0),V(0,zt,yt,.93,0,1,0),f);
      quad(Bt,k,V(0,z1,yb,.8,sg,0,0),V(0,z0,yb,.8,sg,0,0),V(0,z0,yt,1,sg,0,0),V(0,zt,yt,1,sg,0,0));
      if(L.rb)quad(Bt,k,V(0,z0,yb,.7,0,0,-1),V(L.L,z0,y0,.7,0,0,-1),V(sc,z0,yt,.8,0,0,-1),V(0,z0,yt,.8,0,0,-1));
    })});
  }
  /* semences : têtes de clous bombées sur les chants de la toile nue */
  if(T.semences){
    var S=T.semences,Bs=part(S.mat);
    for(k=0;k<4;k++){
      var hf=dims(k)[0],y1=dims(k)[1]+S.m,len=2*hf-2*S.bord,nb=Math.max(2,Math.round(len/S.pas));
      for(i=0;i<nb;i++){
        var x=-len/2+len*(i+.5)/nb+(hash(seed*7+k,i)-.5)*S.pas*.25,z=T.zc+S.z+(hash(seed*7+k,i+50)-.5)*.003,p0=hash(k+seed,i+7)*6.283,uu=hash(seed+k,i+9)*5,vv=hash(seed+k,i+19)*5,ao=aoT(z);
        var c=[x,y1+S.h,z,0,1,0,uu,vv,ao],pv=0;
        for(q=0;q<=8;q++){var an=p0+q*Math.PI/4,cx=Math.cos(an),cz=Math.sin(an),p=[x+cx*S.r,y1+.0001,z+cz*S.r,cx*.75,.6614,cz*.75,uu,vv,.4*ao];if(q)tri(Bs,k,c,pv,p);pv=p}
      }
    }
  }
  /* clés d'onglet : lames de bois sombre en travers de la coupe, vues sur les deux chants de chaque angle */
  if(T.cles){
    var K=T.cles,Bk=part(K.mat);
    for(k=0;k<4;k++){
      var hk=dims(k)[0],yk=dims(k)[1]+K.u+K.off;
      K.z.forEach(function(zk,zi){[-1,1].forEach(function(sg){
        var xa=sg*(hk+K.u+K.off),xb=sg*(hk+K.u-K.l),za=zk-K.e/2,zb=zk+K.e/2,uo=hash(seed+k,zi+3)*7;
        function V(x,z,c){return[x,yk,z,0,1,0,z*K.uv[0]+uo,x*K.uv[1],c]}
        quad(Bk,k,V(xa,za,.8),V(xb,za,1),V(xb,zb,1),V(xa,zb,.8));
      })});
    }
  }
  /* vis à tête fraisée fendue sur le chant : fraisure sombre, tête, fente */
  if(T.vis){
    var W=T.vis,Bl=part('laiton'),Bn=part(W.noir);
    for(k=0;k<4;k++){
      var hv=dims(k)[0],yv=dims(k)[1]+W.u,xs=[-(hv-W.bord),hv-W.bord];if(2*hv>W.milieu)xs.push(0);
      xs.forEach(function(x,xi){
        var z=T.zc?W.z:0,an=hash(seed*3+k,xi)*3.1416,ca=Math.cos(an),sa=Math.sin(an),o;
        function fan(B,r,y,cc,cr,sw){var c=[x,y,z,0,1,0,sw?z*W.uv[0]:.5,sw?x*W.uv[1]:.5,cc],pv=0;
          for(o=0;o<=16;o++){var a=o*Math.PI/8+.2,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,p=[px,y,pz,0,1,0,sw?pz*W.uv[0]:.5,sw?px*W.uv[1]:.5,cr];if(o)tri(B,k,c,pv,p);pv=p}}
        fan(Bn,W.r*1.07,yv+.0001,.5,.5,0);fan(Bl,W.r,yv+.0002,.95,.8,1);
        var l=W.r*.96,w=W.r*.15;function V(a,b){return[x+a*ca-b*sa,yv+.0003,z+a*sa+b*ca,0,1,0,.5,.5,.3]}
        quad(Bn,k,V(-l,-w),V(l,-w),V(l,w),V(-l,w));
      });
    }
  }
  var out={type:type,zc:T.zc,ext:T.ext,zF:T.zF,tris:tris,parts:{}};
  for(k in parts)out.parts[k]={position:new Float32Array(parts[k].P),normal:new Float32Array(parts[k].N),uv:new Float32Array(parts[k].U),color:new Uint8Array(parts[k].C)};
  return out;
}
window.CADRES={version:'202612061121',types:TYPES,build:build};
})();
