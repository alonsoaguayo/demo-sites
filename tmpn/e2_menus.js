const C={"slug": "planificador-menus-espanol", "photos": ["e2menus_p0", "e2menus_p1"], "catq": "meal planner", "cat": "Meal", "title": "Spanish Meal Planner Printable · Weekly Menu and Grocery List in Spanish · 4 Ready Meal Plans · Letter and A4", "desc": "Weekly meal planner fully IN SPANISH: blank weekly menu, grocery list by aisle, pantry and freezer inventory, recipe cards, monthly food budget, 4 ready-made weekly meal plans (classic, budget, light and Latin flavors) and 30 quick dinner ideas. 12 pages, US Letter and A4.\n\nEN ESPAÑOL: Organiza las comidas de la semana en 15 minutos y gasta menos. Incluye menú semanal, lista de la compra por pasillos, inventario de despensa y congelador, fichas de recetas, presupuesto de comida del mes, 4 semanas de menús ya hechos (clásicos de casa, económica, ligera y sabores latinos) y 30 ideas de cenas rápidas. Tamaño Carta (EE. UU.) y A4. 12 páginas. Producto digital: no se envía nada por correo.\n\nDigital download: nothing will be shipped. Personal use: print as many copies as you need.", "price": "3.99", "tags": ["spanish meal planner", "meal planner", "grocery list", "weekly menu", "spanish printable", "meal plan", "food budget", "recipe cards", "pantry inventory", "latino recipes", "hispanic family", "kitchen planner", "menu planner"], "files": [["e2menus_f0", "Planificador de menus semanal - A4.pdf"], ["e2menus_f1", "Planificador de menus semanal - Carta EEUU.pdf"]], "save": true};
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
