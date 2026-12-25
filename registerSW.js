if ('serviceWorker' in navigator) {
 window.addEventListener('load', () => {
  navigator.serviceWorker.register('./sw.js', {scope:'./',updateViaCache:'none'}).catch(()=>{});
 });
}
try {const url=new URL(location.href);if(url.searchParams.has('gy-reload')){url.searchParams.delete('gy-reload');history.replaceState(history.state,'',url.href)}}catch{}
