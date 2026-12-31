'use strict';
/* Conexión con la base (Firestore por HTTP, sin bibliotecas). La usan site/campo y site/coe.
   Cada registro es un documento con su mismo id, así reenviarlo nunca lo duplica. La hora de recepción la pone el servidor.
   ETAPA DE PRUEBA: sin contraseñas (ver firestore.rules). */
const NUBE=(()=>{
  const DOCS='projects/sar-campo-zarate/databases/(default)/documents', API='https://firestore.googleapis.com/v1/', COL=DOCS+'/pruebas/general/eventos';
  const EQUIPOS=['Alfa','Bravo','Charlie','Delta','Echo','Foxtrot','Golf','Hotel','India','Juliett'];
  const LISTAS={clase:['incidente','estado','nota','cuadro','llegada','sin_novedad','salida','anula','vista','contacto','entrega','reinicio','zona','apoyo','ingreso','punto'],
    tipo:['peligro','medica','evacuacion','desaparecida','fallecida','riesgo','camino','otro'],prioridad:['alta','media','baja'],
    estado:['nueva','vista','asignada','camino','curso','resuelta','cerrada','descartada'],atencion:['ninos','mayores','movilidad'],area:[...'ABCDEFGHIJK']};
  /* VISTA PREVIA: la base es de mentira y vive en este navegador. Nada sale a la base compartida */
  async function pedir(url,cuerpo){const L=JSON.parse(localStorage.getItem('previa')||'[]'),r=j=>({ok:true,json:async()=>j});
    if(url.endsWith(':commit')){const u=cuerpo.writes[0].update,t=new Date().toISOString();if(!L.some(d=>d.name===u.name)){L.push({name:u.name,json:u.fields.json.stringValue,t});localStorage.setItem('previa',JSON.stringify(L))}return r({writeResults:[{transformResults:[{timestampValue:t}]}]})}
    if(url.endsWith(':runQuery')){const d=cuerpo.structuredQuery.where?.fieldFilter.value.timestampValue||'',readTime=new Date().toISOString(),h=L.filter(x=>x.t>d).map(x=>({document:{name:x.name,fields:{json:{stringValue:x.json},recibido:{timestampValue:x.t}}},readTime}));return r(h.length?h:[{readTime}])}
    return{ok:false,status:404,json:async()=>({})}}
  /* el área es abierta: nada de lo que llega se usa sin revisar, porque termina dibujado en la pantalla del COE */
  const txt=(x,n)=>typeof x==='string'?x.slice(0,n):'', ID=/^[\w-]{1,60}$/, num=x=>typeof x==='number'&&isFinite(x);
  const lugar=l=>l&&num(l.lat)&&num(l.lon)&&Math.abs(l.lat)<=90&&Math.abs(l.lon)<=180?{lat:l.lat,lon:l.lon,...(num(l.precision)?{precision:Math.round(l.precision)}:{}),...(['gps','mapa','ejemplo'].includes(l.fuente)?{fuente:l.fuente}:{})}:null;
  function limpiar(o,id,recibido){
    const en=k=>LISTAS[k].includes(o?.[k]), coe=o?.equipo==='COE';
    if(!o||!ID.test(id)||!en('clase')||!num(o.t)||!(coe||EQUIPOS.includes(o.equipo)&&en('area')))return null;
    /* si el reloj del teléfono está adelantado, vale la hora de recepción */
    const e={id,v:2,clase:o.clase,t:Math.min(o.t,recibido),recibido,equipo:o.equipo,operador:txt(o.operador,40),area:coe?null:o.area,pos:lugar(o.pos),prueba:true};
    if(typeof o.nota==='string')e.nota=txt(o.nota,1000);
    if(['estado','nota','anula','vista','entrega','apoyo'].includes(e.clase)){if(!ID.test(o.ref||''))return null;e.ref=o.ref}
    if(['vista','contacto','reinicio','zona','punto'].includes(e.clase)&&!coe||e.clase==='apoyo'&&coe)return null;
    if(e.clase==='estado'){if(!en('estado'))return null;e.estado=o.estado}
    if(o.para!=null){if(!EQUIPOS.includes(o.para))return null;e.para=o.para}
    if(e.clase==='zona'){if(!e.para||!LISTAS.area.includes(o.zona))return null;e.zona=o.zona}
    if(e.clase==='apoyo')e.pide=!!o.pide;
    /* un punto del mapa con otro nombre o en otro lugar. Sin nombre ni lugar, vuelve al original */
    if(e.clase==='punto'){if(!ID.test(o.ref||''))return null;e.ref=o.ref;const n=txt(o.nombre,60).replace(/\s+/g,' ').trim();if(n)e.nombre=n;if(o.lugar!=null){e.lugar=lugar(o.lugar);if(!e.lugar)return null}}
    if(e.clase==='ingreso'){if(coe||!num(o.desde))return null;e.desde=Math.min(o.desde,recibido)}
    if(coe&&e.para&&ID.test(o.atiende||''))e.atiende=o.atiende;
    if(e.clase==='cuadro'){if(!/^-?\d{1,4}_-?\d{1,4}$/.test(o.cuadro))return null;e.cuadro=o.cuadro;e.revisado=!!o.revisado}
    if(e.clase==='incidente'){e.lugar=lugar(o.lugar);if(coe||!e.lugar||!en('tipo')||!en('prioridad'))return null;e.tipo=o.tipo;e.prioridad=o.prioridad;
      e.personas=num(o.personas)?Math.max(0,Math.min(9999,Math.round(o.personas))):null;e.atencion=Array.isArray(o.atencion)?LISTAS.atencion.filter(a=>o.atencion.includes(a)):[];e.nota=e.nota||''}
    return e}
  const leerDoc=d=>{const r=d.fields?.recibido?.timestampValue;let o=null;try{o=JSON.parse(d.fields.json.stringValue)}catch(x){}return{r,e:r?limpiar(o,d.name.split('/').pop(),Date.parse(r)):null}};
  /* devuelve la hora de recepción. Si ya estaba (se cortó la señal antes de la respuesta), también cuenta como recibido */
  async function enviar(e){const{enviado,recibido,entregado,...o}=e,name=COL+'/'+e.id;
    const r=await pedir(DOCS+':commit',{writes:[{update:{name,fields:{json:{stringValue:JSON.stringify(o)}}},updateTransforms:[{fieldPath:'recibido',setToServerValue:'REQUEST_TIME'}],currentDocument:{exists:false}}]});
    if(r.ok)return Date.parse((await r.json()).writeResults[0].transformResults[0].timestampValue);
    const g=await pedir(name);if(g.ok)return Date.parse((await g.json()).fields.recibido.timestampValue);
    const x=new Error('rechazado '+r.status);x.rechazado=r.status===400||r.status===403;throw x}
  /* "hora" es la del servidor, para no depender del reloj del teléfono */
  /* trae lo nuevo desde "cursor". Si lo último es muy reciente, vuelve a mirar 5 segundos antes por si algo se cruzó */
  async function traer(cursor){const eventos=[];let hora=null;
    for(let desde=cursor&&Date.now()-Date.parse(cursor)<60000?new Date(Date.parse(cursor)-5000).toISOString():cursor;;){
      const q={from:[{collectionId:'eventos'}],orderBy:[{field:{fieldPath:'recibido'}}],limit:300};
      if(desde)q.where={fieldFilter:{field:{fieldPath:'recibido'},op:'GREATER_THAN',value:{timestampValue:desde}}};
      const r=await pedir(DOCS+'/pruebas/general:runQuery',{structuredQuery:q});if(!r.ok)throw new Error('lectura '+r.status);
      const js=await r.json();hora=Date.parse(js[js.length-1]?.readTime)||hora;const ds=js.filter(x=>x.document).map(x=>leerDoc(x.document));for(const d of ds){if(d.e)eventos.push(d.e);if(d.r)desde=cursor=d.r}
      if(ds.length<300)return{eventos,cursor,hora}}}
  /* ---------- cómo va un incidente: el mismo cálculo en el teléfono y en el COE ----------
     El estado lo pone el equipo en el campo. El que reporta ya está en el lugar. El COE solo suma equipos y ve.
     i.eqs: cada equipo con su propio estado (asignada, camino, curso, resuelta). i.apoyo: pedido de apoyo sin atender.
     Si un equipo marca "resuelta", el incidente se cierra. Lo reabren ese mismo equipo, el COE o un pedido de apoyo. */
  const nuevo=e=>({...e,estado:'curso',hist:[],visto:false,apoyo:null,fin:null,eqs:new Map([[e.equipo,{estado:'curso',t:e.t}]])});
  function aplicar(i,e){
    const coe=e.equipo==='COE';i.hist.push(e);if(coe)i.visto=true;
    if(e.clase==='apoyo'){if(e.pide){i.apoyo=e;i.estado='curso';i.fin=null;if(i.eqs.get(e.equipo)?.estado!=='curso')i.eqs.set(e.equipo,{estado:'curso',t:e.t})}else if(i.apoyo?.equipo===e.equipo)i.apoyo=null}
    if(e.clase!=='estado')return;
    if(coe&&e.para){i.eqs.set(e.para,{estado:'asignada',t:e.t,e});if(e.atiende&&i.apoyo?.id===e.atiende)i.apoyo=null}
    else if(coe){if(e.estado==='vista'&&i.estado!=='curso')for(const[n,x]of i.eqs)if(x.estado==='resuelta')i.eqs.set(n,{estado:'asignada',t:e.t,e}); /* reabierto: vuelve a esperar respuesta */
      i.estado=e.estado==='vista'?'curso':e.estado;i.fin=null}
    else{i.eqs.set(e.equipo,{estado:e.estado,t:e.t});
      if(e.estado==='resuelta'){if(i.estado==='curso'){i.estado='resuelta';i.fin=e.equipo}}
      else if(i.estado==='resuelta'&&i.fin===e.equipo){i.estado='curso';i.fin=null}}
    if(i.estado!=='curso')i.apoyo=null}
  /* ---------- en qué zona está cada equipo: el mismo cálculo en el teléfono y en el COE ----------
     Vale lo último entre la orden del COE y la zona que alguien del equipo eligió al entrar ("ingreso").
     Se ordena por la hora del servidor, no por la del teléfono. Lo que todavía no se envió va al final. */
  const momento=e=>e.clase==='ingreso'?e.desde:e.enviado||(e.v===2?Infinity:e.recibido);
  const enOrden=L=>[...L].sort((a,b)=>momento(a)-momento(b)||a.t-b.t);
  function equipos(L){const M=new Map(),de=n=>M.get(n)||M.set(n,{zona:null,area:null,llego:false,fuera:false,gente:new Map()}).get(n);
    for(const e of enOrden(L)){
      if(e.equipo==='COE'){if(e.clase==='zona'){const q=de(e.para);q.zona=e.zona;q.llego=q.fuera=false;for(const n of q.gente.keys())q.gente.set(n,e.zona)}continue}
      const q=de(e.equipo),suya=!q.zona||e.area===q.zona;q.area=e.area;
      if(e.clase==='ingreso'){if(e.area!==q.zona)q.llego=false;q.zona=e.area;q.fuera=false;q.gente.set(e.operador,e.area)}
      else{if(!q.gente.has(e.operador))q.gente.set(e.operador,e.area);
        if(suya&&e.clase==='llegada'){q.llego=true;q.fuera=false}
        if(suya&&e.clase==='salida'){q.llego=false;q.fuera=true}}}
    return M}
  /* en qué zona cae un punto del mapa. Devuelve {z}: null si está fuera de todas, y entonces "cerca" es la más cercana y "m" a cuántos metros.
     El borde cuenta como adentro; en un borde compartido vale la primera letra */
  function zonaEn([x,y],polis,um){let cerca=null,m=Infinity;
    for(const[z,ps]of Object.entries(polis))for(const p of ps){let d=false,l=Infinity;
      for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[c,e]=p[j],u=c-a,v=e-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));
        if(b>y!==e>y&&x<u*(y-b)/v+a)d=!d;l=Math.min(l,Math.hypot(a+u*t-x,b+v*t-y)*um)}
      if(d||l<=1)return{z};if(l<m){m=l;cerca=z}}
    return{z:null,cerca,m}}
  /* ---------- puntos del mapa que el COE puede renombrar o mover: igual en el teléfono y en el COE ----------
     El id sale del nombre original, el de REFS o el de capas-coe.json: si ese nombre cambia en el archivo, se pierde el cambio que hizo el COE.
     Se llama de nuevo, con el mismo M, cuando termina de bajar D.
     La base solo deja agregar, así que cada cambio es un registro entero y vale el último. "Empezar de cero" no los borra. */
  const idPunto=(t,n)=>(t+'-'+n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')).slice(0,60);
  function puntosDe(REFS,D,M=new Map()){const suma=(t,o,n,p,poner)=>{const id=idPunto(t,n);if(M.has(id))return;o.pt=id;M.set(id,{id,t,n,p,poner,e:null})};
    for(const r of REFS)if(!r.pt)suma('ref',r,r[2],r[1],(n,p)=>{r[1]=p;r[2]=n});
    for(const t of['pasos','espera','salud','refugio','barrios'])for(const o of D?.[t]||[])suma(t,o,o.n,o.p,(n,p)=>{o.n=n;o.p=p});
    return M}
  /* pone en cada punto lo último que decidió el COE. "ubicar" pasa de lat y lon al mapa, y da null si queda afuera. Devuelve true si algo cambió */
  function corregir(M,L,ubicar){const nulos=new Set(L.filter(e=>e.clase==='anula'&&e.equipo==='COE').map(e=>e.ref)),U=new Map();let hubo=false;
    for(const e of enOrden(L.filter(e=>e.clase==='punto'&&!nulos.has(e.id))))U.set(e.ref,e);
    for(const c of M.values()){const e=U.get(c.id),n=e?.nombre||c.n,p=e?.lugar&&ubicar(e.lugar)||c.p,firma=n+'|'+p;c.e=n!==c.n||p!==c.p?e:null;c.movido=p!==c.p;
      if((c.firma??=c.n+'|'+c.p)!==firma){c.firma=firma;c.poner(n,p);hubo=true}}
    return hubo}
  return{EQUIPOS,zonaEn,enviar,traer,limpiar,nuevo,aplicar,enOrden,equipos,puntosDe,corregir};
})();
