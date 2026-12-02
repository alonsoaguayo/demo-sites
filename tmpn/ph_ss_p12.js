const C={"slug": "ss_p12", "name": "Semana Santa y resurrección · Pack de 7 historias para niños · HB-P12 (PDF)", "price": "6.90", "desc": "<p>7 historias de la Biblia en un solo PDF, con 35 actividades para niños de 4 a 8 años.</p><p>Cada historia trae: un dibujo para colorear con la historia contada en palabras sencillas, un laberinto, una sopa de letras, un dibujo de unir los puntos y un versículo para trazar y copiar. Las actividades van de más fácil a más difícil. Incluye índice, todas las respuestas y un diploma.</p><p>Historias incluidas:</p><p>1. Jesús entra en Jerusalén (Mateo 21)</p><p>2. Jesús lava los pies (Juan 13)</p><p>3. La última cena (Lucas 22)</p><p>4. ¡Jesús está vivo! (Mateo 28)</p><p>5. El camino a Emaús (Lucas 24)</p><p>6. Desayuno en la playa (Juan 21)</p><p>7. Jesús sube al cielo (Hechos 1)</p><p>Ideal para la escuela dominical, la clase bíblica, homeschool, la casa o un trimestre entero de clases.</p><p>📄 Recibes: 1 PDF tamaño Carta (imprime bien en A4 con «Ajustar a la página»). Archivo digital: no se envía nada por correo.</p><p>✏️ Imprime cuantas veces quieras para tu familia, tu iglesia o tu clase.</p><p>Del canal Fe y Pensamiento Crítico. Código HB-P12.</p><p>¿Eres iglesia? Busca la «Licencia de iglesia» en esta tienda para fotocopiar sin límite.</p>", "files": [["ss_p12_f0", "HB-P12 Semana Santa y resurreccion.pdf"]], "imgs": ["ss_p12_i0", "ss_p12_i1", "ss_p12_i2"], "save": true};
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
