const C={"slug": "trivia-biblica", "photos": ["t1", "t2", "t3"], "catq": "party games", "cat": "Party Games", "title": "Trivia bíblica imprimible · 120 preguntas en español · Juego para familias, jóvenes y escuela dominical", "desc": "¡Noche de juegos con la Biblia! 120 tarjetas de preguntas en 3 niveles:\n• 40 fáciles (niños)\n• 40 medias (familia)\n• 40 difíciles (expertos)\n\nCada tarjeta trae 3 opciones y la respuesta al pie. Incluye 4 formas de jugar (clásico, por equipos, escalera y escuela dominical) y hoja de puntos.\n\nPDF A4 de 19 páginas, en español, descarga inmediata. Ideal para casa, grupos de jóvenes, campamentos, células y escuela dominical.\n\nEste es un producto digital: no se envía nada por correo.", "price": "4.50", "etitle": "Spanish Bible Trivia Game · 120 Printable Question Cards · Juego Bíblico en Español · Family, Youth, Sunday School", "edesc": "120 Bible trivia cards IN SPANISH in 3 levels (easy, medium, hard), each with 3 options and the answer. 4 ways to play plus scoresheet. 19-page printable PDF (A4) for Hispanic families, youth groups and Spanish Sunday school. Digital download: nothing will be shipped.", "tags": ["trivia biblica", "juego biblico", "preguntas biblia", "escuela dominical", "juego cristiano", "imprimible cristiano", "grupo de jovenes", "juego familiar", "biblia para niños", "actividades biblicas", "material iglesia", "campamento cristiano", "noche de juegos"], "etags": ["bible trivia", "spanish bible game", "bible game", "trivia cards", "youth group game", "sunday school", "christian game", "family game night", "church games", "bible quiz", "spanish printable", "hispanic church", "bible questions"], "files": [["tp", "Trivia biblica - 120 preguntas.pdf"]], "save": true};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const set=(el,v)=>{const p=Object.getPrototypeOf(el);Object.getOwnPropertyDescriptor(p,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));el.dispatchEvent(new Event('blur',{bubbles:true}));};
const get=async(id,name,type)=>{const r=await fetch(`https://raw.githubusercontent.com/alonsoaguayo/demo-sites/claude/project-thread-tfhh90/tmpn/${id}.bin`);const b=new Uint8Array(await r.arrayBuffer());const K=new TextEncoder().encode("noche2dic-k7");for(let i=0;i<b.length;i++)b[i]^=K[i%K.length];return new File([b],name,{type});};
const put=(input,files)=>{const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));};
const tags=async(sel,t)=>{const el=document.querySelector(sel);set(el,t.join(','));await sleep(300);const b=[...el.closest('div').parentElement.querySelectorAll('button')].find(b=>/^add$/i.test(b.innerText.trim()));b&&b.click();await sleep(500);};
const log=[];
for(let i=0;i<40&&!document.querySelector('input[type=file]');i++) await sleep(250);
// fotos
const fins=[...document.querySelectorAll('input[type=file]')]; const pin=fins.find(i=>/Add photos/.test(i.parentElement.innerText))||fins[0];
if(!C.skipPhotos) put(pin, await Promise.all(C.photos.map((p,k)=>get(p,`${C.slug}-${k+1}.jpg`,'image/jpeg')))); await sleep(5000);
// categoría
const cat=document.querySelector('#listing-editor_category-search-typeahead'); cat.focus(); set(cat,C.catq); await sleep(2000);
const opt=[...document.querySelectorAll('[role=option], li')].filter(e=>e.offsetParent).find(e=>e.innerText.trim().startsWith(C.cat)); log.push('cat:'+(opt?opt.innerText.trim().slice(0,30):'NO')); opt&&opt.click(); await sleep(1500);
// tipo digital
let okType=false;
for(let tr=0;tr<12&&!okType;tr++){
  const tb=[...document.querySelectorAll('button,[role=combobox],[role=button]')].filter(e=>e.offsetParent).find(e=>/^(Physical|Digital)$/.test(e.innerText.trim()));
  if(!tb){await sleep(700);continue;}
  if(tb.innerText.trim()==='Digital'){okType=true;break;}
  tb.click();await sleep(700);
  const d=[...document.querySelectorAll('[role=option],li,[role=menuitem],[role=menuitemradio]')].filter(e=>e.offsetParent).find(e=>e.innerText.trim()==='Digital')||[...document.querySelectorAll('div,span,p')].filter(e=>e.offsetParent&&e.children.length===0).find(e=>e.innerText.trim()==='Digital');
  if(d){d.click();await sleep(1200);}
}
for(let i=0;i<20&&![...document.querySelectorAll('input[type=file]')].find(i=>!i.accept);i++) await sleep(500);
log.push('type:'+okType+'/'+!![...document.querySelectorAll('input[type=file]')].find(i=>!i.accept));
const q=s=>document.querySelector(s);
set(q('textarea[name=title]'),C.title); set(q('textarea[name=description]'),C.desc);
set(q('input[name="variations.configuration.price"]'),C.price); const qn=q('input[name=quantity]'); if(qn&&!qn.value) set(qn,'999');
set(q('textarea[name="translations.0.title"]'),C.etitle); set(q('textarea[name="translations.0.description"]'),C.edesc);
await tags('#listing-tags-input',C.tags); await tags('[id="listing-translations.0.tags-input"]',C.etags);
const ai=[...document.querySelectorAll('input[name=whatContent]')][1]; ai&&ai.click();
const fin=[...document.querySelectorAll('input[type=file]')].find(i=>!i.accept);
put(fin, await Promise.all(C.files.map(f=>get(f[0],f[1],'application/pdf')))); await sleep(7000);
log.push('files:'+(q('#field-digitalFiles')?.innerText.match(/\.pdf/g)||[]).length, 'tags:'+(q('#listing-tags-input').closest('div').parentElement.parentElement.innerText.split('\n').length));
if(C.save){[...document.querySelectorAll('button')].find(b=>/save as draft/i.test(b.innerText)).click(); await sleep(6000); log.push('url:'+location.pathname);}
log.join(' | ')
