const C={"slug": "trivia", "name": "Trivia bíblica · 120 preguntas en 3 niveles · Juego imprimible (PDF)", "price": "4.50", "desc": "<p>¡Noche de juegos con la Biblia! 120 tarjetas de preguntas en 3 niveles: 40 fáciles (niños), 40 medias (familia) y 40 difíciles (expertos). Cada tarjeta trae 3 opciones y la respuesta al pie. Incluye 4 formas de jugar (clásico, por equipos, escalera y escuela dominical) y hoja de puntos. PDF A4, español, descarga inmediata. Ideal para casa, grupos de jóvenes, campamentos, células y escuela dominical.</p><p>¿Eres iglesia? Busca la «Licencia de iglesia» en esta tienda para fotocopiar sin límite.</p>", "files": [["trivia_f0", "Trivia biblica - 120 preguntas.pdf"]], "imgs": ["trivia_i0", "trivia_i1", "trivia_i2"], "save": true};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const set=(el,v)=>{const p=Object.getPrototypeOf(el);Object.getOwnPropertyDescriptor(p,'value').set.call(el,v);['input','change','keyup','blur'].forEach(t=>el.dispatchEvent(new Event(t,{bubbles:true})));};
const get=async(id,name,type)=>{const r=await fetch(`https://raw.githubusercontent.com/alonsoaguayo/demo-sites/claude/project-thread-tfhh90/tmpn/${id}.bin`);if(!r.ok)throw new Error('fetch '+id+' '+r.status);const b=new Uint8Array(await r.arrayBuffer());const K=new TextEncoder().encode("noche2dic-k7");for(let i=0;i<b.length;i++)b[i]^=K[i%K.length];return new File([b],name,{type});};
const put=(input,files)=>{const dt=new DataTransfer();files.forEach(f=>dt.items.add(f));input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));};
const log=[];
for(let i=0;i<40&&!document.querySelector('input[name=p_name]');i++) await sleep(250);
const fins=[...document.querySelectorAll('input[type=file]')];
put(fins[0], await Promise.all(C.files.map(f=>get(f[0],f[1],'application/pdf'))));
await sleep(1500);
put(fins[1], await Promise.all(C.imgs.map((f,k)=>get(f,`${C.slug}-${k+1}.jpg`,'image/jpeg'))));
set(document.querySelector('input[name=p_name]'),C.name);
set(document.querySelector('input[name=p_price]'),C.price);
const ed=document.querySelector('.ql-editor'); ed.innerHTML=C.desc; ed.dispatchEvent(new Event('input',{bubbles:true}));
// wait uploads
let ok=false;
for(let i=0;i<90;i++){await sleep(1000); const t=document.body.innerText; const nf=C.files.filter(f=>t.includes(f[1])).length; const busy=/\d+%/.test([...document.querySelectorAll('.progress,.progress-bar,[class*=progress]')].filter(e=>e.offsetParent).map(e=>e.innerText).join(' ')); if(nf===C.files.length&&!busy&&i>6){ok=true;break;}}
log.push('files:'+ok, 'imgs:'+document.querySelectorAll('img[src*="payhip"], .product-image img, [class*=image] img').length);
if(C.save&&ok){[...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='Add Product').click(); await sleep(5000); log.push('url:'+location.href);}
log.join(' | ')
