const C={"slug": "plantillas-boda-espanol", "photos": ["e2boda_p0"], "catq": "wedding invitation", "cat": "Invitation", "title": "Spanish Wedding Template Bundle Editable · Invitación de Boda, Menu, Welcome Sign, Table Numbers · Sage Green PDF", "desc": "Complete wedding stationery IN SPANISH in one editable PDF: type your names, date and venue in free Adobe Acrobat Reader and print at home or at a print shop. Invitation, save the date, menu, welcome sign, table numbers 1-12, seating chart and thank-you cards. Elegant sage green and gold. US Letter (prints fine on A4).\n\nEN ESPAÑOL: Toda la papelería de tu boda en español y en un solo PDF editable: escribe vuestros nombres, fecha y lugar con Adobe Acrobat Reader (gratis) e imprime en casa o en la copistería. Incluye invitación, reserva la fecha, menú, cartel de bienvenida, números de mesa del 1 al 12, plano de mesas y tarjetas de agradecimiento. Estilo elegante verde salvia y dorado. Tamaño Carta (se imprime bien en A4). Producto digital: no se envía nada por correo.\n\nDigital download: nothing will be shipped. Personal use: print as many copies as you need.", "price": "6.99", "tags": ["spanish wedding", "wedding bundle", "editable invitation", "wedding template", "sage green wedding", "table numbers", "welcome sign", "wedding menu", "save the date", "invitacion de boda", "latina wedding", "bilingual wedding", "thank you card"], "files": [["e2boda_f0", "Kit boda en espanol - EDITABLE.pdf"], ["e2boda_f1", "Kit boda en espanol - ejemplo.pdf"]], "save": true};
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
const rows=[...document.querySelectorAll('.le-category-search li[role=option]')].filter(e=>e.offsetParent); const opt=rows.find(e=>e.innerText.includes(C.cat))||rows[0]; log.push('cat:'+(opt?opt.innerText.trim().split('\n')[0]:'NO')); opt&&opt.click(); await sleep(1500);
// tipo digital
let okType=false; {const sel=[...document.querySelectorAll('select')].find(x=>[...x.options].some(o=>/^Digital$/i.test(o.text.trim()))); if(sel){const o=[...sel.options].find(o=>/^Digital$/i.test(o.text.trim())); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(sel,o.value); sel.dispatchEvent(new Event('change',{bubbles:true})); okType=true; await sleep(2000);}}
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

await tags('#listing-tags-input',C.tags);
const ai=[...document.querySelectorAll('input[name=whatContent]')][1]; ai&&ai.click(); document.querySelectorAll('input[name=whoMade]')[0]?.click(); document.querySelectorAll('input[name=isSupply]')[0]?.click();
const fin=[...document.querySelectorAll('input[type=file]')].find(i=>!i.accept);
put(fin, await Promise.all(C.files.map(f=>get(f[0],f[1],f[1].endsWith('.xlsx')?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'application/pdf')))); await sleep(7000);
log.push('files:'+(q('#field-digitalFiles')?.innerText.match(/\.pdf/g)||[]).length, 'tags:'+(q('#listing-tags-input').closest('div').parentElement.parentElement.innerText.split('\n').length));
if(C.save){[...document.querySelectorAll('button')].find(b=>/save as draft/i.test(b.innerText)).click(); await sleep(6000); log.push('url:'+location.pathname);}
log.join(' | ')
