const C={"slug": "certificados-iglesia", "photos": ["c1", "c2"], "catq": "certificate", "cat": "Design Templates", "title": "Certificados para iglesia en español · Bautismo, presentación de niños, matrimonio, membresía · PDF editable", "desc": "6 certificados elegantes en azul y dorado para tu iglesia, cada uno con su versículo:\n• Bautismo\n• Presentación del niño\n• Matrimonio\n• Membresía\n• Diploma de escuela dominical\n• Reconocimiento al servicio\n\nEscribe el nombre, la iglesia y la fecha directamente en el PDF (con Adobe Reader gratis) o imprímelos en blanco y rellénalos a mano. Incluye las dos versiones.\nTamaño carta horizontal (imprime bien en A4). Uso ilimitado en tu iglesia. Descarga inmediata.\n\nEste es un producto digital: no se envía nada por correo.", "price": "5.90", "etitle": "Spanish Church Certificates Editable PDF · Baptism, Baby Dedication, Marriage, Membership · Certificado de Bautismo en Español", "edesc": "6 elegant navy and gold church certificates IN SPANISH: Baptism, Child Dedication, Marriage, Membership, Sunday School Diploma, Service Recognition. Fillable PDF (name, church, date) plus blank versions to handwrite. US Letter landscape. Unlimited use in your church. Digital download: nothing will be shipped.", "tags": ["certificado bautismo", "certificado iglesia", "presentacion niños", "certificado boda", "membresia iglesia", "diploma escuela", "pdf editable", "iglesia hispana", "material pastoral", "certificados", "documentos iglesia", "ministerio", "secretaria iglesia"], "etags": ["baptism certificate", "spanish certificate", "church certificate", "baby dedication", "marriage certificate", "editable pdf", "church membership", "sunday school", "hispanic church", "church printable", "certificate template", "christian certificate", "church secretary"], "files": [["cp", "Certificados iglesia - EDITABLES.pdf"], ["cq", "Certificados iglesia - para escribir a mano.pdf"]], "save": true, "skipPhotos": true};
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
