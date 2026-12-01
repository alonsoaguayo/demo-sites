(async()=>{const B='https://raw.githubusercontent.com/alonsoaguayo/demo-sites/claude/project-thread-aww2m7/tmpg/';
const K=[0x5a,0xc3,0xe1,0x9b,0x2f,0x47,0xd8,0xa1];const sl=ms=>new Promise(r=>setTimeout(r,ms));
const getF=async(enc,name,type)=>{const b=new Uint8Array(await (await fetch(B+enc)).arrayBuffer());for(let i=0;i<b.length;i++)b[i]^=K[i%8];return new File([b],name,{type});};
const E=await (await fetch(B+'e.json')).json();const p=E[window.__I];const log=[];
const setv=(el,v)=>{const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));el.dispatchEvent(new Event('blur',{bubbles:true}));};
const btns=t=>[...document.querySelectorAll('button')].filter(b=>((b.getAttribute('aria-label')||b.innerText||'').trim())===t);
// photos
const da=btns('Delete all');if(da[0]){da[0].click();await sl(800);const c=[...document.querySelectorAll('button')].find(b=>/^(Delete|Yes|Confirm)/i.test(b.innerText.trim())&&b.offsetParent&&b!==da[0]);log.push('confirm:'+(c?c.innerText.trim():'none'));if(c)c.click();await sl(800);}
const mi=document.querySelector('input[name=listing-media-upload]');const dt=new DataTransfer();for(let k=0;k<p.photos.length;k++)dt.items.add(await getF(p.photos[k],`${p.code}-FOTO-${k+1}.jpg`,'image/jpeg'));mi.files=dt.files;mi.dispatchEvent(new Event('change',{bubbles:true}));
// digital file
const rm=btns('Remove');rm.forEach(b=>b.click());await sl(800);
const fi=[...document.querySelectorAll('input[type=file]')].find(i=>i.name!=='listing-media-upload');const dt2=new DataTransfer();dt2.items.add(await getF(p.pdf,p.fname,'application/pdf'));fi.files=dt2.files;fi.dispatchEvent(new Event('change',{bubbles:true}));
// text
setv(document.getElementById('listing-title-input'),p.title);
setv(document.getElementById('listing-description-textarea'),p.desc);
setv(document.getElementById('listing-price-input'),p.price);
const tEN=document.getElementById('field-translations-0.title-input');if(tEN)setv(tEN,p.en_title);
const dEN=document.getElementById('listing-en-US-translation-description-textarea');if(dEN)setv(dEN,p.en_desc);
// tags
const addTags=async(inputId,tags,delIdx)=>{const d=btns('Delete all')[delIdx];if(d){d.click();await sl(500);}const inp=document.getElementById(inputId);for(const t of tags){inp.focus();setv(inp,t);await sl(80);inp.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',keyCode:13,bubbles:true}));await sl(150);}};
await addTags('listing-tags-input',p.tags,btns('Delete all').length>2?1:0);
await addTags('listing-translations.0.tags-input',p.en_tags,btns('Delete all').length-1);
log.push('tagsES:'+[...document.querySelectorAll('button')].filter(b=>/^Delete tag /.test(b.getAttribute('aria-label')||'')).length);
window.__LOG=log;window.__DONE=p.code;})();
