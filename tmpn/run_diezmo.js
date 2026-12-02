const C={"slug": "diezmo", "photos": ["dzp1", "dzp2"], "catq": "guides", "cat": "Guides", "title": "El Diezmo en la Biblia, Estudio Bíblico en Español PDF, 10 Textos Clave, Guía para Grupos y Células, Imprimible", "desc": "¿Hay que dar el diezmo? ¿Y si quien lo recibe es corrupto? Antes de opinar, lee lo que dice la Biblia completa.\nEsta guía de 10 páginas recorre los 10 textos clave sobre el diezmo, de Abraham a Pablo, en orden:\n• Qué dice cada texto y su contexto (Génesis 14 y 28, Levítico 27, Números 18, Deuteronomio 14, 2 Crónicas 31, Malaquías 3, Mateo 23, Lucas 18 y 2 Corintios 9)\n• Una pregunta para pensar en cada texto (ideal para grupos y células)\n• «¿Y si hay corrupción?»: lo que hizo Dios con los hijos de Elí, Nehemías, la ofrenda de la viuda y la transparencia de Pablo\n• Las 3 posturas actuales entre cristianos, explicadas sin imponer ninguna\nDe la colección Fe y Pensamiento Crítico. PDF para leer en pantalla o imprimir.\n\nDescarga digital: no se envía nada físico.", "price": "2.50", "etitle": "Tithing in the Bible Spanish Bible Study PDF, 10 Key Texts, Small Group Guide, Estudio Bíblico en Español, Printable", "edesc": "A 10-page Bible study IN SPANISH on tithing: the 10 key texts from Abraham to Paul, with context, a discussion question for each one, what to do about corruption, and the 3 current Christian views explained without imposing any. For small groups and Hispanic churches. Digital download: nothing will be shipped.", "tags": ["estudio biblico", "diezmo", "biblia español", "imprimible cristiano", "grupo pequeño", "celula iglesia", "ofrenda", "malaquias", "estudio pdf", "regalo pastor", "iglesia hispana", "devocional", "mayordomia"], "etags": ["bible study", "tithing", "spanish bible", "small group", "church study", "christian printable", "bible study pdf", "hispanic church", "stewardship", "giving study", "pastor gift", "spanish study", "malachi 3"], "files": [["dzf", "El diezmo en la Biblia - 10 textos clave.pdf"]], "save": true};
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
