/* Arena board: reorganiza o DOM existente na anatomia Arena.
   Avatar central, fases à direita, mão dock, campo contínuo. */
(function(){
 function montar(){
  if(document.querySelector('.arena-hero')) return;
  var field=document.getElementById('field'), rail=document.querySelector('.rail');
  var steps=document.getElementById('steps'), legend=document.getElementById('legend');
  var life=document.querySelector('.my-life'), powers=document.querySelector('.powers');
  var piles=document.getElementById('piles'), bottom=document.querySelector('.bottom');
  if(!field||!rail||!steps||!legend||!bottom) return;
  document.body.classList.add('arena-board');
  var titulo=document.createElement('h3'); titulo.className='arena-fases-titulo';
  titulo.textContent='FASES'; rail.prepend(titulo);
  var fases=document.createElement('div'); fases.className='arena-fases';
  fases.appendChild(steps); titulo.after(fases);
  var hero=document.createElement('div'); hero.className='arena-hero';
  hero.setAttribute('aria-label','Teu historiador, fora de campo');
  hero.appendChild(legend); if(life)hero.appendChild(life); if(powers)hero.appendChild(powers);
  bottom.before(hero);
  if(piles) bottom.prepend(piles);
  var h3=rail.querySelector('h3:not(.arena-fases-titulo)'); if(h3)h3.remove();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',montar);
 else montar();
 window.AcervoArenaBoard={montar:montar};
})();
