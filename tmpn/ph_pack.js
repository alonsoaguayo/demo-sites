const C={"slug": "pack-ss-iglesias", "name": "Semana Santa completa para iglesias 2027 · Sermones, niños, familias y certificados (4 en 1, PDF)", "price": "12.90", "desc": "<p>Todo lo que tu iglesia necesita para Semana Santa 2027 en un solo pack, listo para imprimir:</p><p>• 12 bosquejos de sermones del Domingo de Ramos a Tomás (tema, texto, idea central, 3 puntos, aplicación)</p><p>• 7 historias para la escuela dominical con 35 actividades (42 págs.): Jesús entra en Jerusalén, lava los pies, la última cena, ¡Jesús está vivo!, Emaús, el desayuno en la playa y Jesús sube al cielo</p><p>• Devocional «40 días hacia la Pascua» para las familias (del 15 de febrero al Viernes Santo)</p><p>• 6 certificados editables: bautismo, presentación de niños, matrimonio, membresía, escuela dominical y reconocimiento al servicio</p><p>• Guía con plan semana a semana (15 feb → 9 may) y cómo repartir el material</p><p>Licencia de iglesia: fotocopias ilimitadas dentro de tu congregación. Por separado cuesta 23,60 €. Descarga inmediata, nada físico.</p>", "files": [["pk_f0", "00 Guia del pack - Semana Santa completa para iglesias.pdf"], ["pk_f1", "01 Sermones - Biblioteca del Predicador Semana Santa y Pascua.pdf"], ["pk_f2", "02 Ninos - Semana Santa y resurreccion 7 historias.pdf"], ["pk_f3", "03 Familias - 40 dias hacia la Pascua.pdf"], ["pk_f4", "04 Certificados iglesia - editables.pdf"]], "imgs": ["pk_i0", "pk_i1", "pk_i2"], "save": true};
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
if(C.save&&ok){document.querySelector('input[type=submit][value="Add Product"]').click(); await sleep(5000); log.push('url:'+location.href);}
log.join(' | ')
