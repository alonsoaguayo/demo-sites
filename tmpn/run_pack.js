const C={"slug": "pack-ss-iglesias", "photos": ["pk_i1", "pk_i2", "pk_i0"], "catq": "religion", "cat": "Religion & Spirituality Books", "title": "Semana Santa para Iglesias 2027, Pack PDF en Español, 12 Bosquejos de Sermones, Escuela Dominical, Devocional Cuaresma, Certificados", "desc": "Todo lo que tu iglesia necesita para Semana Santa 2027 en un solo pack, listo para imprimir:\n• 12 bosquejos de sermones del Domingo de Ramos a Tomás (tema, texto, idea central, 3 puntos, aplicación)\n• 7 historias para la escuela dominical con 35 actividades (42 págs.): Jesús entra en Jerusalén, lava los pies, la última cena, ¡Jesús está vivo!, Emaús, el desayuno en la playa y Jesús sube al cielo\n• Devocional «40 días hacia la Pascua» para las familias (del 15 de febrero al Viernes Santo)\n• 6 certificados editables: bautismo, presentación de niños, matrimonio, membresía, escuela dominical y reconocimiento al servicio\n• Guía con plan semana a semana (15 feb → 9 may) y cómo repartir el material\nLicencia de iglesia: fotocopias ilimitadas dentro de tu congregación. Por separado cuesta 23,60 €. Descarga inmediata, nada físico.\n\nDescarga digital: no se envía nada físico.", "price": "11.90", "etitle": "Holy Week Church Pack 2027 in Spanish, 12 Sermon Outlines, 7 Kids Bible Lessons, 40 Day Lent Devotional, 6 Church Certificates, PDF", "edesc": "Complete Easter 2027 pack IN SPANISH for Hispanic churches: 12 sermon outlines (Palm Sunday to Thomas), 7 Sunday school lessons with 35 activities, a 40-day family Lent devotional, 6 editable church certificates (baptism, baby dedication, marriage, membership, Sunday school, service) and a week-by-week plan. Unlimited copies within your congregation. Digital download, nothing will be shipped.", "tags": ["semana santa", "pascua", "iglesia hispana", "bosquejos sermones", "escuela dominical", "cuaresma", "devocional familia", "certificado bautismo", "material pastoral", "pastor", "domingo de ramos", "resurreccion", "niños biblia"], "etags": ["spanish easter", "holy week", "hispanic church", "sermon outlines", "sunday school", "lent devotional", "baptism certificate", "pastor gift", "palm sunday", "resurrection", "spanish bible", "church bundle", "iglesia"], "files": [["pk_f0", "00 Guia del pack - Semana Santa completa para iglesias.pdf"], ["pk_f1", "01 Sermones - Biblioteca del Predicador Semana Santa y Pascua.pdf"], ["pk_f2", "02 Ninos - Semana Santa y resurreccion 7 historias.pdf"], ["pk_f3", "03 Familias - 40 dias hacia la Pascua.pdf"], ["pk_f4", "04 Certificados iglesia - editables.pdf"]], "save": true};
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
