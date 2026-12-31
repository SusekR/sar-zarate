'use strict';
/* Botón para volver al inicio o pasar a otra pantalla. Lo usan campo/, coe/ y mapa/, siempre arriba a la izquierda.
   Va en un <button id="ir" data-aqui="campo|coe|mapa">. Los nombres son los de la página de entrada (index.html).
   Una pantalla puede definir window.avisoIr(): devuelve [texto, true si no se puede salir ahora]. */
(()=>{
  const b=document.getElementById('ir');if(!b)return;
  const CASA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11.500l9-8 9 8M6 10v10h12V10"/></svg>';
  const IR=[['inicio','Inicio','Elegir otra pantalla','../index.html'],['campo','Estoy en la zona','Marcar incidentes','../campo/index.html'],['coe','Estoy en el COE','Ver todo y mandar equipos','../coe/index.html'],['mapa','Mapa Zárate–Lima','Consultar','../mapa/index.html']];
  const estilo=document.createElement('style');estilo.textContent=`
#ir{flex:none;display:flex;align-items:center;gap:5px;min-height:44px;min-width:44px;padding:3px 7px 3px 4px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--accent);box-shadow:var(--reposo);cursor:pointer}
#ir[aria-expanded=true]{border-color:var(--accent)}#ir>svg{flex:none;width:22px;height:22px}#ir .logo{border-radius:6px}@media (max-width:820px),(max-height:540px){#ir .logo,:root[data-tema=oscuro] #ir .logo{width:34px;height:34px;padding:0;object-fit:cover;object-position:left}}@media (max-width:365px){#ir .logo{display:none}#ir{justify-content:center;padding:3px}}
#ir-menu{position:fixed;z-index:20;width:min(300px,calc(100vw - 16px));border-radius:14px;background:var(--panel);color:var(--ink);box-shadow:var(--flota);border:1px solid var(--line);overflow:hidden}
#ir-menu a{display:block;min-height:58px;padding:9px 16px;border-top:1px solid var(--line);color:inherit;text-decoration:none;font-size:17px;font-weight:600;line-height:1.25}#ir-menu a:first-child{border-top:0}
#ir-menu small{display:block;font-size:14px;font-weight:400;color:var(--muted)}#ir-menu a:not([href]){background:var(--bg)}#ir-menu a:focus-visible{outline-offset:-3px}
#ir-menu.corte a:not([aria-current]){opacity:.5}#ir-menu p{margin:0;padding:10px 16px;border-top:1px solid var(--line);font-size:14px;line-height:1.35;color:var(--ink);background:var(--bg)}`;
  document.head.append(estilo);b.insertAdjacentHTML('beforeend',CASA);b.type='button';b.setAttribute('aria-expanded','false');b.setAttribute('aria-label','Inicio y otras pantallas');b.title='Inicio y otras pantallas';
  const m=document.createElement('nav');m.id='ir-menu';m.hidden=true;m.setAttribute('aria-label','Pantallas');document.body.append(m);b.setAttribute('aria-controls','ir-menu');
  function cerrar(foco){if(m.hidden)return;m.hidden=true;b.setAttribute('aria-expanded','false');if(foco)b.focus({preventScroll:true})}
  b.onclick=()=>{if(!m.hidden)return cerrar();
    const[aviso,corta]=window.avisoIr?.()||[];m.textContent='';m.classList.toggle('corte',!!corta);
    for(const[k,n,d,u]of IR){const a=document.createElement('a'),s=document.createElement('small'),aqui=k===b.dataset.aqui;a.textContent=n;s.textContent=aqui?'Estás acá':d;a.append(s);if(aqui)a.setAttribute('aria-current','page');else if(corta)a.setAttribute('aria-disabled','true');else a.href=u;m.append(a)}
    if(aviso){const p=document.createElement('p');p.textContent=aviso;m.append(p)}
    const r=b.getBoundingClientRect();m.style.left=Math.max(8,r.left)+'px';m.style.top=r.bottom+6+'px';m.hidden=false;b.setAttribute('aria-expanded','true');m.querySelector('a[href]')?.focus({preventScroll:true})};
  addEventListener('pointerdown',e=>{if(!m.contains(e.target)&&!b.contains(e.target))cerrar()},true);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!m.hidden){e.stopPropagation();cerrar(true)}},true);
  addEventListener('resize',()=>cerrar());addEventListener('pageshow',()=>cerrar());
})();
