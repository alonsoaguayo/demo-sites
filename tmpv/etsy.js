window.__etsy=async(KEY)=>{const L=[];const log=x=>{L.push(x);window.__r=L.join(' > ');};try{
const R=window.__R;const S=ms=>new Promise(r=>setTimeout(r,ms));
const getF=async(id,name,type)=>{const r=await fetch(R+id+'.bin');if(!r.ok)return null;const b=new Uint8Array(await r.arrayBuffer());const K=new TextEncoder().encode('hpd2dic');for(let i=0;i<b.length;i++)b[i]^=K[i%K.length];return new File([b],name,{type})};
const san=n=>n.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9._-]+/g,'-').replace(/-+/g,'-');
const set=(el,v)=>{const p=el.tagName=='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(p,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));el.dispatchEvent(new Event('blur',{bubbles:true}));};
const mb=()=>[...document.querySelectorAll('main button')];
const confirmBtn=async t=>{await S(1000);const c=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&!b.closest('main')&&b.innerText.trim()==t);if(c){c.click();await S(1200);}return !!c;};
const nImg=()=>{const m=document.querySelector('main').innerText.match(/Add photos\s*(\d+) remaining/);return m?20-+m[1]:(/Drag and drop files or/.test(document.querySelector('main').innerText)?0:-1)};
for(let k=0;k<(window.__skipcat?3:60);k++){if(document.querySelector('textarea[name=title]')?.value&&nImg()>=0&&document.getElementById('listing-tags-input'))break;await S(1000);}await S(1500);
const M=(await (await fetch(R+'e.json?'+Date.now())).json())[KEY];log('M');
// photos delete all
if(nImg()>0&&!window.__skipphotos){mb().find(b=>b.innerText.trim()=='Delete all').click();await confirmBtn('Delete all');}log('photos'+nImg());if(nImg()>0&&!window.__skipphotos){log('ABORT photos not deleted');return;}
// tags delete all
if(mb().some(b=>(b.getAttribute('aria-label')||'').startsWith('Delete tag'))){mb().filter(b=>b.innerText.trim()=='Delete all').pop().click();await confirmBtn('Delete all');}
const nt=mb().filter(b=>(b.getAttribute('aria-label')||'').startsWith('Delete tag')).length;log('tags'+nt);if(nt>0){log('ABORT tags');return;}
// files remove
const F=()=>document.getElementById('field-digitalFiles');
// category
const cur=(document.querySelector('main').innerText.match(/Category\s+([^\n]+)/)||[])[1]||'';log('cat:'+cur);
if(!cur.startsWith(M.cat)&&!window.__skipcat){const ch=[...document.querySelectorAll('main span.wt-btn')].find(e=>e.innerText.trim()=='Change');if(ch){ch.click();await S(1500);}
 const inp=document.getElementById('listing-editor_category-search-typeahead');inp.focus();set(inp,M.cat.toLowerCase());await S(2500);
 const lb=document.getElementById(inp.getAttribute('aria-controls'));const o=lb.querySelector('[role=option]')||lb.querySelector('li');log('opt:'+o.innerText.split('\n')[0]);o.click();await S(2500);}
// type digital
const tx=document.querySelector('main').innerText;if(/What type of item is it\?\s*\*?\s*\n\s*Physical/.test(tx)){const trg=[...document.querySelectorAll('main button')].find(e=>e.offsetParent&&e.innerText.trim()=='Physical');trg.click();await S(1500);const d=[...document.querySelectorAll('li[role=option]')].find(e=>e.offsetParent&&e.innerText.trim().startsWith('Digital'));d.click();await S(2000);log('digital');}
for(let k=0;k<5;k++){const r=F()?.querySelector('[data-testid=digital_file_action_remove]');if(!r)break;r.click();await S(900);}
// photos
if(!window.__skipphotos){const ph=document.querySelector('[data-testid=empty-photo-thumbnail] input[type=file]')||[...document.querySelectorAll('input[name=listing-media-upload]')].pop()||[...document.querySelectorAll('input[type=file]')].find(i=>!i.closest('#field-digitalFiles'));
const dt=new DataTransfer();for(const s of ['c','f1','f2']){const f=await getF(KEY+s,KEY+s+'.jpg','image/jpeg');if(f)dt.items.add(f);}
window.__want=dt.files.length;ph.files=dt.files;ph.dispatchEvent(new Event('change',{bubbles:true}));await S(8000);log('img'+nImg());}
// file
const fi=F().querySelector('input[type=file]');const dz=new DataTransfer();dz.items.add(await getF(KEY+'z',san(M.zip),'application/zip'));fi.files=dz.files;fi.dispatchEvent(new Event('change',{bubbles:true}));await S(7000);log('file:'+(F().innerText.match(/\S+\.zip/)||['NONE'])[0]);
set(document.querySelector('textarea[name=title]'),M.title);set(document.querySelector('textarea[name=description]'),M.desc);
const ti=document.getElementById('listing-tags-input');const ab=document.getElementById('listing-tags-button');
const ntag=()=>mb().filter(b=>(b.getAttribute('aria-label')||'').startsWith('Delete tag')).map(b=>b.getAttribute('aria-label').slice(11).toLowerCase());
for(const t of M.tags){for(let a=0;a<4&&!ntag().includes(t.toLowerCase());a++){set(ti,t);await S(300);ab.click();for(let w=0;w<10&&!ntag().includes(t.toLowerCase());w++)await S(300);}}
if(ntag().length<M.tags.length){log('ABORT tags '+ntag().length);return;}
log('tags'+mb().filter(b=>(b.getAttribute('aria-label')||'').startsWith('Delete tag')).length);
set(document.getElementById('listing-price-input'),String(M.price));await S(1500);
const errs=[...document.querySelectorAll('main .wt-validation__message')].map(e=>e.innerText.trim()).filter(x=>x);
const pub=document.querySelector('button[data-testid=publish]');log('errs:'+errs.join('/')+' pubDisabled:'+pub.disabled);
const want=window.__want;if(!window.__skipphotos&&nImg()!=want){log('ABORT img '+nImg()+'!='+want);return;}
if(!pub.disabled&&!errs.length&&!window.__nopub){pub.click();await S(2500);const p=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&b.innerText.trim()=='Publish'&&!b.closest('main'));if(p){p.click();await S(8000);}log('URL '+location.pathname);}
}catch(e){log('ERR '+e);}};'loaded'
