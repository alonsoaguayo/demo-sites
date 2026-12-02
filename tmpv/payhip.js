window.__ph=async(KEY)=>{const L=[];const log=x=>{L.push(x);window.__r=L.join(' > ');};try{
const R=window.__R;const S=ms=>new Promise(r=>setTimeout(r,ms));
const getF=async(id,name,type)=>{const r=await fetch(R+id+'.bin');if(!r.ok)return null;const b=new Uint8Array(await r.arrayBuffer());const K=new TextEncoder().encode('hpd2dic');for(let i=0;i<b.length;i++)b[i]^=K[i%K.length];return new File([b],name,{type})};
const setIn=(inp,f)=>{const dt=new DataTransfer();dt.items.add(f);inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}))};
const M=(await (await fetch(R+'m.json')).json())[KEY];log('M');
setIn(document.querySelectorAll('input[type=file]')[0],await getF(KEY+'z',M.zip,'application/zip'));await S(4000);log('zip');
for(const s of ['c','f1','f2']){const f=await getF(KEY+s,KEY+s+'.jpg','image/jpeg');if(f){setIn(document.querySelectorAll('input[type=file]')[1],f);await S(4000);}}log('imgs');
const set=(el,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));};
set(document.querySelector('#p_name'),M.title);set(document.querySelector('#p_price'),String(M.price));
document.querySelector('.ql-editor').innerHTML=M.desc.split('\n').map(p=>'<p>'+p.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</p>').join('');
await S(2500);document.querySelector('input[type=submit][value="Add Product"]').click();log('submitted');
}catch(e){log('ERR '+e);}};'ok'
