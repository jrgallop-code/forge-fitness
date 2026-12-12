// Shared, local-only image editor for program covers and creator avatars.
export async function editPhoto(file,{profile=false,accept}={}){
 if(!file || (file.type && !file.type.startsWith('image/')))throw Error('Choose an image');
 const url=URL.createObjectURL(file);
 try{
 const img=new Image();img.src=url;await img.decode();
 const W=profile?256:360,H=profile?256:270;
 return await new Promise((resolve,reject)=>{
 const d=document.createElement('dialog');d.setAttribute('aria-label',profile?'Edit profile photo':'Edit cover photo');
 d.style.cssText='position:fixed;inset:0;margin:auto;width:min(100%,540px);max-width:100%;max-height:100dvh;box-sizing:border-box;padding:calc(16px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom));border:0;border-radius:16px;background:var(--surface,#171717);color:var(--text,#fff);overflow:auto;overscroll-behavior:contain';
 d.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><button type="button" data-action="cancel">Cancel</button><strong>Edit '+(profile?'profile':'cover')+' photo</strong><button type="button" class="primary-btn" data-action="done">Done</button></div><div style="margin:18px auto;max-width:360px"><canvas aria-label="Photo crop preview" style="display:block;width:100%;height:auto;touch-action:none;background:#181818;'+(profile?'border-radius:50%;':'border-radius:8px;')+'"></canvas></div><p style="text-align:center;font-size:13px;color:var(--muted)">Drag to reposition · Pinch to zoom</p><div data-tools style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px"></div><label style="display:grid;gap:4px;margin:14px 0">Zoom<input type="range" data-zoom min="0.25" max="5" step=".01" value="1"></label><label style="display:grid;gap:4px;margin:14px 0">Straighten<input type="range" data-angle min="-45" max="45" step="1" value="0"></label><p data-status role="status" style="font-size:13px"></p>';
 const canvas=d.querySelector('canvas');canvas.width=W*2;canvas.height=H*2;
 const zoom=d.querySelector('[data-zoom]'),angle=d.querySelector('[data-angle]'),status=d.querySelector('[data-status]');
 let z=1,turn=0,tilt=0,flip=1,fit=!profile,x=0,y=0,output=null,settled=false;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function draw(c,grid=false){
 const ctx=c.getContext('2d'),w=c.width,h=c.height,a=(turn+tilt)*Math.PI/180,iw=img.naturalWidth,ih=img.naturalHeight,co=Math.abs(Math.cos(a)),si=Math.abs(Math.sin(a));
 const base=fit?Math.min(w/(iw*co+ih*si),h/(iw*si+ih*co)):Math.max((w*co+h*si)/iw,(w*si+h*co)/ih);
 ctx.fillStyle='#181818';ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(w*(.5+x),h*(.5+y));ctx.rotate(a);ctx.scale(flip,1);const s=base*z;ctx.drawImage(img,-iw*s/2,-ih*s/2,iw*s,ih*s);ctx.restore();
 if(grid&&!profile){ctx.strokeStyle='rgba(255,255,255,.32)';ctx.lineWidth=1;for(const k of [1/3,2/3]){ctx.beginPath();ctx.moveTo(w*k,0);ctx.lineTo(w*k,h);ctx.moveTo(0,h*k);ctx.lineTo(w,h*k);ctx.stroke();}}
 }
 function refresh(){zoom.value=String(z);angle.value=String(tilt);draw(canvas,true)}
 const tools=d.querySelector('[data-tools]');
 for(const [name,fn] of [['↶ Rotate left',()=>{turn-=90}],['↷ Rotate right',()=>{turn+=90}],['Flip',()=>{flip*=-1}],['Fit',()=>{fit=true;z=1;x=y=0}],['Fill',()=>{fit=false;z=1;x=y=0}],['Reset',()=>{z=1;turn=tilt=x=y=0;flip=1;fit=!profile}]]){
 const b=document.createElement('button');b.type='button';b.className='secondary-btn';b.textContent=name;b.style.cssText='min-height:44px;padding:6px;font-size:13px';b.onclick=()=>{fn();refresh()};tools.append(b)}
 zoom.oninput=()=>{z=Number(zoom.value);refresh()};angle.oninput=()=>{tilt=Number(angle.value);refresh()};
 const pointers=new Map();let prior=null;
 function gesture(){const p=[...pointers.values()];if(!p.length)return null;return p.length===1?{x:p[0].x,y:p[0].y,n:1}:{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,n:2,dist:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});prior=gesture()};
 canvas.onpointermove=e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const g=gesture(),r=canvas.getBoundingClientRect();if(prior&&g.n===prior.n){x=clamp(x+(g.x-prior.x)/r.width,-2,2);y=clamp(y+(g.y-prior.y)/r.height,-2,2);if(g.n===2&&prior.dist>0)z=clamp(z*g.dist/prior.dist,.25,5);refresh()}prior=g};
 function end(e){pointers.delete(e.pointerId);prior=gesture()}canvas.onpointerup=end;canvas.onpointercancel=end;canvas.onlostpointercapture=end;
 d.querySelector('[data-action=cancel]').onclick=()=>d.close();
 d.querySelector('[data-action=done]').onclick=()=>{try{const c=document.createElement('canvas');c.width=W;c.height=H;draw(c);for(const q of [.85,.75,.65,.5,.35,.2,.1]){const value=c.toDataURL('image/jpeg',q);if(accept?accept(value):value.length<=120000){output=value;d.close();return}}status.textContent='Image is too large. Try another photo.'}catch(e){status.textContent='Could not save photo.'}};
 d.addEventListener('close',()=>{d.remove();if(!settled){settled=true;resolve(output)}},{once:true});
 document.body.append(d);try{d.showModal();refresh()}catch(e){d.remove();settled=true;reject(e)}
 });
 }finally{URL.revokeObjectURL(url)}
}
