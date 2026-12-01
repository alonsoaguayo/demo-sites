const C={"slug": "cuaresma-familia-2027", "photos": ["u1", "u2", "u3"], "catq": "worksheets", "cat": "Worksheets", "title": "Devocional de Cuaresma en familia 2027 · 40 días hacia la Pascua · Imprimible cristiano en español para niños", "desc": "Un devocional de 10 minutos al día para toda la familia, del 15 de febrero al Domingo de Pascua 2027.\n\nCada día:\n• Una lectura corta del Evangelio (de Jesús en el desierto a la tumba vacía)\n• Una pregunta para hablar en familia\n• Una acción sencilla para hacer juntos\n• Espacio para la oración del día\n\nIncluye calendario de 40 días para colorear y un plan para celebrar el Domingo de Pascua. Para niños de 4 a 12 años y sus padres. También sirve como «40 días con Jesús» en cualquier época del año.\n\nPDF de 25 páginas en español, descarga inmediata. Sin imágenes de cruces.\n\nEste es un producto digital: no se envía nada por correo.", "price": "3.90", "etitle": "Spanish Lent Family Devotional 2027 · 40 Days to Easter · Printable Christian Activity for Kids · Cuaresma", "edesc": "A 10-minute-a-day family devotional IN SPANISH from February 15 to Easter Sunday 2027: a short Gospel reading, a question to talk about and a simple family action each day, plus a 40-day coloring calendar and an Easter Sunday celebration plan. Ages 4-12. 25-page PDF. Digital download: nothing will be shipped.", "tags": ["cuaresma 2027", "cuaresma niños", "devocional familiar", "pascua niños", "semana santa niños", "devocional niños", "imprimible cristiano", "escuela dominical", "biblia para niños", "catequesis", "calendario cuaresma", "actividades biblicas", "regalo cristiano"], "etags": ["lent devotional", "lent 2027", "spanish lent", "family devotional", "easter kids", "kids bible study", "lent calendar", "christian printable", "sunday school", "spanish bible", "hispanic family", "easter countdown", "lent for kids"], "files": [["up", "40 dias hacia la Pascua - devocional en familia.pdf"]], "save": true};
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
