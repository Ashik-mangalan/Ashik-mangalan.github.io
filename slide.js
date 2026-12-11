/* Global slide transitions: decides direction (forward = slide left, back = slide right). Loaded in <head> on every page. */
(function(){
  function dir(a){
    if(!a||!a.navigationType)return null;
    var t=a.navigationType;
    if(t==='reload')return null;
    if(t==='replace')return 'back'; /* site uses location.replace('index.html') for Home / back-to-parent */
    if(t==='traverse'){try{return (a.from&&a.entry&&a.from.index>a.entry.index)?'back':'fwd'}catch(e){return 'back'}}
    return 'fwd'; /* push */
  }
  function same(a){try{return a&&a.from&&a.entry&&new URL(a.from.url).href===new URL(a.entry.url).href}catch(e){return false}}
  window.addEventListener('pageswap',function(e){
    try{
      if(!e.viewTransition)return;
      var d=dir(e.activation);
      if(!d||same(e.activation)){e.viewTransition.skipTransition();return}
      e.viewTransition.types.add('slide-'+d);
    }catch(x){}
  });
  window.addEventListener('pagereveal',function(e){
    try{
      if(!e.viewTransition)return;
      var a=window.navigation&&navigation.activation,d=dir(a);
      if(!d||same(a)){e.viewTransition.skipTransition();return}
      e.viewTransition.types.add('slide-'+d);
    }catch(x){}
  });
  /* in-page screens (used by NEXORA): NX_SLIDE(updateFn,'fwd'|'back') */
  window.NX_SLIDE=function(fn,d,el){
    var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(!document.startViewTransition||rm||!el){return fn()}
    try{
      el.style.viewTransitionName='nx-main';
      var t=document.startViewTransition({update:fn,types:['nx-'+d]});
      t.finished.then(function(){el.style.viewTransitionName=''},function(){el.style.viewTransitionName=''});
      return t;
    }catch(x){el.style.viewTransitionName='';return fn()}
  };
})();
