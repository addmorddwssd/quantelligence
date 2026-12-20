(()=>{const base95=new URL('../',document.currentScript.src);
'use strict';
(() => {
  function route(){
    if (location.hash === '#ethereum') location.replace(new URL('ethereum/index.html',base95).href);
    if (location.hash === '#solana') location.replace(new URL('solana/index.html',base95).href);
  }
  route();
  addEventListener('hashchange', route);
})();

})();