(function(){
  /* ======================================================================
     DEFAULT SETTINGS: where to plug in an exported setup
       1. Open the controls, adjust, press "Export JSON".
       2. EITHER paste the JSON between the backticks of INLINE_SETTINGS,
          OR save it as a file next to this page and set SETTINGS_URL,
          e.g.  var SETTINGS_URL = "turing-settings.json";
     When either is used, the floating controls are hidden and only the
     "Background settings" link in the footer opens them.
     ====================================================================== */
  var INLINE_SETTINGS = ``;   // <- paste exported JSON here
  var SETTINGS_URL = 'turing-settings.json';    // <- or the path of the exported JSON file
  /* ====================================================================== */

  var cfg={feed:.037,kill:.06,dv:.5,speed:6,brush:10,power:1.3,field:1,scroll:1,elem:1.2,contrast:1.3,intensity:.85};
  var defs=[
    ['feed','Feed rate',.01,.07,.0005],['kill','Kill rate',.04,.07,.0005],['dv','Diffusion ratio',.3,.6,.01],
    ['speed','Simulation speed',1,12,1],['brush','Pointer radius',2,60,1],['power','Pointer strength',.1,3,.05],['field','Pointer wake',-3,3,.1],
    ['scroll','Scroll influence',0,3,.05],['elem','Element influence',0,4,.05],['contrast','Contrast',.6,3,.05],['intensity','Pattern opacity',.15,1,.05]
  ];
  var presets={Spots:[.035,.065],Worms:[.078,.061],Maze:[.029,.057],Coral:[.055,.062]};

  var cv=document.getElementById('bg'),ctx=cv.getContext('2d');
  var W=288,H,U,V,U2,V2,Fm,img,px;
  var mq=window.matchMedia('(prefers-color-scheme: dark)');
  var flip=false;
  /* the canvas is pinned to the large viewport, so mobile toolbars showing/hiding never resize or shift it */
  function vh(){return cv.clientHeight||innerHeight}
  function vw(){return cv.clientWidth||innerWidth}
  function aspectH(){return Math.max(120,Math.min(420,Math.round(W*vh()/Math.max(1,vw()))))}
  function alloc(){
    H=aspectH();cv.width=W;cv.height=H;
    U=new Float32Array(W*H);V=new Float32Array(W*H);U2=new Float32Array(W*H);V2=new Float32Array(W*H);Fm=new Float32Array(W*H);
    img=ctx.createImageData(W,H);px=new Uint32Array(img.data.buffer);seed();
  }
  function seed(){
    U.fill(1);V.fill(0);Fm.fill(0);
    for(var n=0;n<26;n++)blob(Math.random()*W,Math.random()*H,3+Math.random()*5,1);
  }
  function blob(cx,cy,r,s){
    var r2=r*r,x0=Math.floor(cx-r),x1=Math.ceil(cx+r),y0=Math.floor(cy-r),y1=Math.ceil(cy+r);
    for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){
      var dx=x-cx,dy=y-cy,d=dx*dx+dy*dy;if(d>r2)continue;
      var f=(1-d/r2)*s,i=((y+H)%H)*W+((x+W)%W);
      U[i]=Math.min(U[i],1-.5*Math.min(1,f*1.6));V[i]=Math.max(V[i],.25*Math.min(1,f*1.6));
    }
  }
  function field(cx,cy,r,s){
    var r2=r*r,x0=Math.floor(cx-r),x1=Math.ceil(cx+r),y0=Math.floor(cy-r),y1=Math.ceil(cy+r);
    for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){
      var dx=x-cx,dy=y-cy,d=dx*dx+dy*dy;if(d>r2)continue;
      var i=((y+H)%H)*W+((x+W)%W),f=Fm[i]+s*.003*(1-d/r2);
      Fm[i]=f>.02?.02:f<-.02?-.02:f;
    }
  }
  /* page elements act as pointers while scrolling: their leading edge stamps the pattern */
  var els=[].slice.call(document.querySelectorAll('h1,h2,h3,.lead,.card,.panel,.cta'));
  function stampElements(ev,dir){
    var kx=W/vw(),ky=H/vh(),rad=Math.max(2,cfg.brush*.3),s=cfg.elem*ev*cfg.power*.7;
    for(var e=0;e<els.length;e++){
      var r=els[e].getBoundingClientRect();
      if(r.width===0||r.bottom<0||r.top>vh())continue;
      var y=(dir>0?r.top:r.bottom)*ky;if(y<-rad||y>H+rad)continue;
      var x0=Math.max(r.left,0)*kx,x1=Math.min(r.right,innerWidth)*kx,n=Math.max(1,Math.ceil((x1-x0)/(rad*.9)));
      for(var j=0;j<=n;j++){var x=x0+(x1-x0)*j/n;blob(x,y,rad,s);if(j%3===0)field(x,y,rad*2.2,cfg.field*ev)}
    }
  }
  function step(F,k,Dv){
    for(var y=0;y<H;y++){
      var ym=(y?y-1:H-1)*W,y0=y*W,yp=((y+1)%H)*W;
      for(var x=0;x<W;x++){
        var xm=x?x-1:W-1,xp=x+1<W?x+1:0,i=y0+x,u=U[i],v=V[i];
        var lu=.2*(U[y0+xm]+U[y0+xp]+U[ym+x]+U[yp+x])+.05*(U[ym+xm]+U[ym+xp]+U[yp+xm]+U[yp+xp])-u;
        var lv=.2*(V[y0+xm]+V[y0+xp]+V[ym+x]+V[yp+x])+.05*(V[ym+xm]+V[ym+xp]+V[yp+xm]+V[yp+xp])-v;
        var r=u*v*v;
        var f=F+Fm[i];if(f<0)f=0;
        U2[i]=u+lu-r+f*(1-u);
        V2[i]=v+Dv*lv+r-(f+k)*v;
      }
    }
    var t=U;U=U2;U2=t;t=V;V=V2;V2=t;
  }
  function draw(){
    var c=cfg.contrast*3.4*255,invert=mq.matches?flip:!flip;
    for(var i=0;i<V.length;i++){
      var g=V[i]*c;g=g>255?255:g<0?0:g|0;if(invert)g=255-g;
      px[i]=0xff000000|(g<<16)|(g<<8)|g;
    }
    ctx.putImageData(img,0,0);
  }

  /* input: pointer and scroll */
  var mx=-1,my=-1,mspeed=0;
  addEventListener('pointermove',function(e){
    var gx=e.clientX/vw()*W,gy=e.clientY/vh()*H;
    if(mx<0){mx=gx;my=gy}
    var dx=gx-mx,dy=gy-my,dist=Math.sqrt(dx*dx+dy*dy);
    mspeed=Math.min(1,dist/14);
    var rad=cfg.brush*.55,n=Math.max(1,Math.ceil(dist/Math.max(2,rad*.5))),s=cfg.power*(.45+.55*mspeed);
    for(var j=1;j<=n;j++){
      var bx=mx+dx*j/n,by=my+dy*j/n;
      blob(bx,by,rad,s);field(bx,by,rad*2.2,cfg.field*(.4+.6*mspeed));
    }
    mx=gx;my=gy;
  },{passive:true});
  addEventListener('pointerleave',function(){mx=-1});
  addEventListener('pointerdown',function(e){blob(e.clientX/vw()*W,e.clientY/vh()*H,cfg.brush*1.2,1)});
  var lastY=scrollY,svel=0,prevY=scrollY,evel=0;
  addEventListener('scroll',function(){var d=scrollY-lastY;lastY=scrollY;svel+=d*.35},{passive:true});
  function progress(){var m=document.documentElement.scrollHeight-innerHeight;return m>0?scrollY/m:0}

  /* UI */
  var sl=document.getElementById('sliders'),outs={},ins={};
  defs.forEach(function(d){
    var row=document.createElement('div');row.className='row';
    var id='s_'+d[0];
    row.innerHTML='<label for="'+id+'">'+d[1]+'</label><output id="o_'+id+'"></output><input id="'+id+'" type="range" min="'+d[2]+'" max="'+d[3]+'" step="'+d[4]+'">';
    sl.appendChild(row);
    var inp=row.querySelector('input'),out=row.querySelector('output');
    ins[d[0]]=inp;outs[d[0]]=out;
    inp.addEventListener('input',function(){cfg[d[0]]=parseFloat(inp.value);sync()});
  });
  function sync(){defs.forEach(function(d){var v=cfg[d[0]];ins[d[0]].value=v;outs[d[0]].textContent=(d[4]<.01?v.toFixed(4):d[4]<1?v.toFixed(2):v)})}
  var pb=document.getElementById('presets');
  Object.keys(presets).forEach(function(n){
    var b=document.createElement('button');b.textContent=n;
    b.onclick=function(){cfg.feed=presets[n][0];cfg.kill=presets[n][1];sync();seed()};
    pb.appendChild(b);
  });
  var dock=document.getElementById('dock'),tog=document.getElementById('tog'),flink=document.getElementById('flink'),locked=false;
  function openControls(){dock.hidden=false;dock.classList.add('open');tog.setAttribute('aria-expanded','true')}
  tog.onclick=function(){var o=dock.classList.toggle('open');tog.setAttribute('aria-expanded',o);if(locked&&!o)dock.hidden=true};
  document.getElementById('cta').onclick=openControls;
  flink.onclick=function(e){e.preventDefault();openControls()};
  document.getElementById('reseed').onclick=seed;
  document.getElementById('clear').onclick=function(){U.fill(1);V.fill(0);Fm.fill(0)};
  document.getElementById('inv').onclick=function(){flip=!flip};

  /* block pinch-zoom on touch screens so the fixed background stays put (page text still scrolls) */
  ['gesturestart','gesturechange','gestureend'].forEach(function(n){document.addEventListener(n,function(e){e.preventDefault()})});
  document.addEventListener('touchmove',function(e){if(e.touches&&e.touches.length>1)e.preventDefault()},{passive:false});

  /* background "screenshot": exports ONE seamless tile of the pattern as PNG.
     The simulation wraps around at its edges (a torus), so the tile repeats without visible seams.
     Upscaled 4x with wrap-aware bilinear sampling; full contrast, without the page-opacity setting. */
  function saveBlob(name,blob){
    var viaLink=function(){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove()};
    if(window.claude&&claude.use){claude.use('downloads').then(function(d){if(d)d.save({filename:name,data:blob}).catch(function(){});else viaLink()},viaLink)}else viaLink();
  }
  document.getElementById('shot').onclick=function(){
    var b=this,S=4,tw=W*S,th=H*S,out=document.createElement('canvas');out.width=tw;out.height=th;
    var o=out.getContext('2d'),im=o.createImageData(tw,th),p=new Uint32Array(im.data.buffer);
    var c=cfg.contrast*3.4*255,inv=mq.matches?flip:!flip,xa=new Int32Array(tw),xb=new Int32Array(tw),tx=new Float32Array(tw);
    for(var x=0;x<tw;x++){var fx=(x+.5)/S-.5,x0=Math.floor(fx);tx[x]=fx-x0;xa[x]=((x0%W)+W)%W;xb[x]=(((x0+1)%W)+W)%W}
    for(var y=0;y<th;y++){
      var fy=(y+.5)/S-.5,y0=Math.floor(fy),ty=fy-y0,ra=(((y0%H)+H)%H)*W,rb=((((y0+1)%H)+H)%H)*W;
      for(var x2=0;x2<tw;x2++){
        var t=tx[x2],v=(V[ra+xa[x2]]*(1-t)+V[ra+xb[x2]]*t)*(1-ty)+(V[rb+xa[x2]]*(1-t)+V[rb+xb[x2]]*t)*ty;
        var g=v*c;g=g>255?255:g<0?0:g|0;if(inv)g=255-g;
        p[y*tw+x2]=0xff000000|(g<<16)|(g<<8)|g;
      }
    }
    o.putImageData(im,0,0);
    out.toBlob(function(blob){if(!blob)return;saveBlob('turing-background-tile.png',blob);b.textContent='Saved';setTimeout(function(){b.textContent='Save background'},1500)},'image/png');
  };

  /* settings export / import */
  function settingsObj(){var o={};defs.forEach(function(d){o[d[0]]=+cfg[d[0]].toFixed(4)});return{version:1,settings:o,flipTones:flip}}
  function applySettings(j){
    if(!j||typeof j!=='object')return;
    var s=j.settings||j;
    defs.forEach(function(d){var v=s[d[0]];if(typeof v==='number'&&isFinite(v))cfg[d[0]]=Math.min(d[3],Math.max(d[2],v))});
    if(typeof j.flipTones==='boolean')flip=j.flipTones;
    sync();
  }
  /* once defaults are supplied, hide the floating controls; the footer link reopens them */
  function lock(){locked=true;document.body.classList.add('locked');dock.classList.remove('open');dock.hidden=true;flink.hidden=false}
  var exp=document.getElementById('exp'),box=document.getElementById('json');
  document.getElementById('export').onclick=function(){box.value=JSON.stringify(settingsObj(),null,2);exp.classList.add('show');box.focus();box.select()};
  document.getElementById('copy').onclick=function(){
    var b=this,done=function(){b.textContent='Copied';setTimeout(function(){b.textContent='Copy'},1500)};
    box.select();
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(box.value).then(done,function(){try{document.execCommand('copy');done()}catch(e){}});
    else{try{document.execCommand('copy');done()}catch(e){}}
  };
  document.getElementById('dl').onclick=function(){
    var txt=box.value,name='turing-settings.json';
    var viaBlob=function(){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();a.remove()};
    if(window.claude&&claude.use){claude.use('downloads').then(function(d){if(d)d.save({filename:name,data:txt}).catch(function(){});else viaBlob()},viaBlob)}else viaBlob();
  };
  var live=document.getElementById('live');
  if(INLINE_SETTINGS&&INLINE_SETTINGS.trim()){try{applySettings(JSON.parse(INLINE_SETTINGS));lock()}catch(e){console.warn('INLINE_SETTINGS is not valid JSON',e)}}
  if(SETTINGS_URL){dock.hidden=true;fetch(SETTINGS_URL).then(function(r){return r.json()}).then(function(j){applySettings(j);lock()}).catch(function(e){console.warn('Could not load '+SETTINGS_URL,e);if(!locked)dock.hidden=false})}
  sync();alloc();

  var rs;addEventListener('resize',function(){clearTimeout(rs);rs=setTimeout(function(){if(Math.abs(aspectH()-H)>12)alloc()},200)});
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* loop */
  var t0=performance.now(),fr=0;
  function loop(now){
    svel*=.92;mspeed*=.9;
    var fdy=scrollY-prevY;prevY=scrollY;evel=evel*.85+fdy;
    var ev=Math.min(Math.abs(evel),50)/50;
    if(cfg.elem>0&&ev>.04)stampElements(ev,evel>0?1:-1);
    for(var q=0;q<Fm.length;q++)Fm[q]*=.985;
    var av=Math.min(Math.abs(svel),60)/60,s=cfg.scroll;
    var k=cfg.kill+s*(progress()-.5)*.008+.0006*Math.sin(now/4000);
    var F=cfg.feed+s*av*.01;
    if(s>0&&av>.04){var n=Math.round(av*s*3);for(var j=0;j<n;j++)blob(Math.random()*W,Math.random()*H,2+Math.random()*3,.9)}
    var steps=reduce?Math.min(2,cfg.speed):cfg.speed;
    for(var i=0;i<steps;i++)step(F,k,cfg.dv);
    draw();
    cv.style.opacity=cfg.intensity;
    if(++fr%10===0)live.textContent='Effective feed '+F.toFixed(4)+', kill '+k.toFixed(4)+'. Scroll speed '+Math.round(av*100)+'%, scroll position '+Math.round(progress()*100)+'%.';
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
