'use strict';
/* Volver al inicio y volver un paso atrás. Lo usan campo/, coe/ y mapa/.

   Botón "Inicio": siempre arriba a la izquierda, en un <button id="ir" data-aqui="campo|coe|mapa">. Va directo a la página de entrada (index.html).
   Una pantalla puede definir window.avisoIr(): devuelve [texto, true si no se puede salir ahora]. Si hay texto, antes de salir se abre un menú que lo muestra. */
let MENU_IR=null;
/* "Atrás" del teléfono: cierra primero lo que está abierto. Sin esto salía de la pantalla entera.
   Cada pantalla dice cuántos pasos tiene abiertos encima del mapa (nivel) y cómo volver uno (volver). El historial del navegador se mantiene
   con la misma cantidad de entradas: se suman al abrir y se descuentan al cerrar con un botón. Sin nada abierto, "atrás" sale como siempre.
   Se suman al abrir, que siempre sale de un toque, y nunca al volver: Chrome saltea las que se agregan sin un toque.
   Quien cambie lo que está abierto tiene que llamar a ATRAS.ver(); llamarla de más no molesta. */
window.ATRAS=(()=>{
  let P=null, paso=history.state?.paso||0, meta=null, reloj=0, cita=0;
  const nivel=()=>P.nivel()+(MENU_IR?.abierto()?1:0), volver=()=>MENU_IR?.abierto()?MENU_IR.cerrar():P.volver();
  function igualar(){cita=0;if(!P||meta!==null)return;const n=nivel();
    if(n>paso)try{while(paso<n){history.pushState({paso:paso+1},'');paso++}}catch(e){}/* algún navegador limita cuántas por minuto */
    else if(n<paso){meta=n;history.go(n-paso);reloj=setTimeout(()=>{meta=null;paso=history.state?.paso||0},1500)}}
  addEventListener('popstate',e=>{const n=e.state?.paso||0,propio=meta!==null&&n>=meta;meta=null;clearTimeout(reloj);paso=n;if(!P)return;
    if(!propio)for(let i=0;nivel()>n&&i<30;i++)volver();
    igualar()});
  return{usar(p){P=p;igualar()},ver(){cita=cita||setTimeout(igualar)}}
})();
(()=>{
  const b=document.getElementById('ir');if(!b)return;
  const FLECHA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5M11 5.500L4.500 12l6.500 6.500"/></svg>';
  const IR=[['inicio','Inicio','Elegir otra pantalla','../index.html'],['campo','Estoy en la zona','Marcar incidentes','../campo/index.html'],['coe','Estoy en el COE','Ver todo y mandar equipos','../coe/index.html'],['mapa','Mapa Zárate–Lima','Consultar','../mapa/index.html']];
  const estilo=document.createElement('style');estilo.textContent=`
#ir{flex:none;display:flex;align-items:center;gap:5px;min-height:44px;min-width:44px;padding:3px 10px 3px 6px;font-size:15px;font-weight:700;line-height:1;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--accent);box-shadow:var(--reposo);cursor:pointer}
#ir[aria-expanded=true]{border-color:var(--accent)}#ir>svg{flex:none;width:20px;height:20px}#ir .logo{border-radius:6px;margin-right:4px}@media (max-width:820px),(max-height:540px){#ir .logo{display:none}}@media (max-width:365px){#ir{gap:3px;padding:3px 7px 3px 4px;font-size:14px}#ir>svg{width:17px;height:17px}}
#ir-menu{position:fixed;z-index:20;width:min(300px,calc(100vw - 16px));border-radius:14px;background:var(--panel);color:var(--ink);box-shadow:var(--flota);border:1px solid var(--line);overflow:hidden}
#ir-menu a{display:block;min-height:58px;padding:9px 16px;border-top:1px solid var(--line);color:inherit;text-decoration:none;font-size:17px;font-weight:600;line-height:1.25}#ir-menu a:first-child{border-top:0}
#ir-menu small{display:block;font-size:14px;font-weight:400;color:var(--muted)}#ir-menu a:not([href]){background:var(--bg)}#ir-menu a:focus-visible{outline-offset:-3px}
#ir-menu.corte a:not([aria-current]){opacity:.5}#ir-menu p{margin:0;padding:10px 16px;border-top:1px solid var(--line);font-size:14px;line-height:1.35;color:var(--ink);background:var(--bg)}`;
  document.head.append(estilo);b.insertAdjacentHTML('beforeend',FLECHA+'<span>Inicio</span>');b.type='button';b.setAttribute('aria-expanded','false');b.setAttribute('aria-label','Volver al inicio');b.title='Volver al inicio';
  const m=document.createElement('nav');m.id='ir-menu';m.hidden=true;m.setAttribute('aria-label','Pantallas');document.body.append(m);b.setAttribute('aria-controls','ir-menu');
  function cerrar(foco){if(m.hidden)return;m.hidden=true;b.setAttribute('aria-expanded','false');if(foco)b.focus({preventScroll:true});window.ATRAS.ver()}
  b.onclick=()=>{if(!m.hidden)return cerrar();
    const[aviso,corta]=window.avisoIr?.()||[];if(!aviso)return location.assign(IR[0][3]);m.textContent='';m.classList.toggle('corte',!!corta);
    for(const[k,n,d,u]of IR){const a=document.createElement('a'),s=document.createElement('small'),aqui=k===b.dataset.aqui;a.textContent=n;s.textContent=aqui?'Estás acá':d;a.append(s);if(aqui)a.setAttribute('aria-current','page');else if(corta)a.setAttribute('aria-disabled','true');else a.href=u;m.append(a)}
    if(aviso){const p=document.createElement('p');p.textContent=aviso;m.append(p)}
    const r=b.getBoundingClientRect();m.style.left=Math.max(8,r.left)+'px';m.style.top=r.bottom+6+'px';m.hidden=false;b.setAttribute('aria-expanded','true');m.querySelector('a[href]')?.focus({preventScroll:true});window.ATRAS.ver()};
  addEventListener('pointerdown',e=>{if(!m.contains(e.target)&&!b.contains(e.target))cerrar()},true);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!m.hidden){e.stopPropagation();cerrar(true)}},true);
  addEventListener('resize',()=>cerrar());addEventListener('pageshow',()=>cerrar());
  MENU_IR={abierto:()=>!m.hidden,cerrar:()=>cerrar(true)};
})();
