const C={"slug": "diezmo", "name": "El diezmo en la Biblia: 10 textos clave (PDF)", "price": "2", "desc": "<p>¿Hay que dar el diezmo? ¿Y si quien lo recibe es corrupto? Antes de opinar, lee lo que dice la Biblia completa.</p><p>Esta guía de 10 páginas recorre los 10 textos clave sobre el diezmo, de Abraham a Pablo, en orden:</p><p>• Qué dice cada texto y su contexto (Génesis 14 y 28, Levítico 27, Números 18, Deuteronomio 14, 2 Crónicas 31, Malaquías 3, Mateo 23, Lucas 18 y 2 Corintios 9)</p><p>• Una pregunta para pensar en cada texto (ideal para grupos y células)</p><p>• «¿Y si hay corrupción?»: lo que hizo Dios con los hijos de Elí, Nehemías, la ofrenda de la viuda y la transparencia de Pablo</p><p>• Las 3 posturas actuales entre cristianos, explicadas sin imponer ninguna</p><p>De la colección Fe y Pensamiento Crítico. PDF para leer en pantalla o imprimir.</p>", "files": [["dz_f0", "El diezmo en la Biblia - 10 textos clave.pdf"]], "imgs": ["dz_i0"], "save": true};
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
