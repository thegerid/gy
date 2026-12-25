/* GY: suppress accidental history navigation from side-edge touch gestures.
   Normal clicks, interior horizontal controls, pinch zoom and vertical scrolling
   are deliberately not globally disabled. */
(() => {
  const edge = 24;
  const isAppleTouch = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const controlSelector = 'a,button,input,select,textarea,label,summary,[role="button"],[contenteditable="true"],.grip,[draggable="true"]';
  let gesture = null;
  const verticalScroller = target => {
    for (let node = target; node && node !== document.body; node = node.parentElement) {
      if (/^(auto|scroll)$/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight) return node;
    }
    return document.scrollingElement;
  };
  window.addEventListener("touchstart", event => {
    gesture = null;
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    if (touch.clientX > edge && touch.clientX < innerWidth - edge) return;
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    // On iOS the browser can claim an edge swipe before touchmove. Cancel only
    // starts in the narrow non-interactive gutter, not taps on actual controls.
    const manual = isAppleTouch && !!target && !target.closest(controlSelector) && event.cancelable;
    gesture = {id:touch.identifier,x:touch.clientX,y:touch.clientY,lastY:touch.clientY,axis:null,manual,scroller:manual?verticalScroller(target):null};
    if (manual) event.preventDefault();
  }, {capture:true,passive:false});
  window.addEventListener("touchmove", event => {
    if (!gesture || event.touches.length !== 1) {gesture = null;return;}
    const touch = Array.from(event.touches).find(item => item.identifier === gesture.id);
    if (!touch) {gesture = null;return;}
    const dx = touch.clientX - gesture.x, dy = touch.clientY - gesture.y;
    if (!gesture.axis && Math.max(Math.abs(dx),Math.abs(dy)) >= 6) {
      if (Math.abs(dx) > Math.abs(dy)*1.15) gesture.axis = "x";
      else if (Math.abs(dy) > Math.abs(dx)*1.15) gesture.axis = "y";
    }
    if (gesture.axis === "x" || gesture.manual) {
      if (event.cancelable) event.preventDefault();
    }
    // Preserve vertical movement even when an iOS gutter start had to be
    // cancelled early to stop the browser navigation gesture.
    if (gesture.manual && gesture.axis === "y" && gesture.scroller) {
      gesture.scroller.scrollTop += gesture.lastY - touch.clientY;
    }
    gesture.lastY = touch.clientY;
  }, {capture:true,passive:false});
  const clear = () => {gesture = null;};
  window.addEventListener("touchend",clear,{capture:true,passive:true});
  window.addEventListener("touchcancel",clear,{capture:true,passive:true});

  // Installed GY is an app, not a series of browser pages. Keep its explicit
  // navigation in the current history entry. Regular Safari/Chrome tabs retain
  // their ordinary Back and Forward functionality.
  const standalone = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  const appRoot = new URL("./", location.href);
  const appURL = url => url.origin === appRoot.origin && (url.pathname === appRoot.pathname || url.pathname === appRoot.pathname+"index.html");
  let currentURL = location.href, currentState = history.state;
  const remember = () => {currentURL = location.href;currentState = history.state;};
  window.addEventListener("gy:route-url",remember);
  document.addEventListener("click",event=>{
    if(!standalone()||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    const link=event.target instanceof Element?event.target.closest("a[href]"):null;
    if(!link||link.hasAttribute("download")||link.target&&link.target!=="_self")return;
    const dest=new URL(link.href),here=new URL(location.href);
    if(!appURL(dest)||dest.hash||(!here.searchParams.has("library")&&!dest.searchParams.has("library")))return;
    if([...dest.searchParams.keys()].some(key=>key!=="library"))return;
    event.preventDefault();
    history.replaceState(history.state,"",dest);
    remember();
    window.dispatchEvent(new Event("gy:app-route"));
    window.scrollTo(0,0);
  });
  // Prior versions may have left same-document history entries. A browser
  // gesture can select one; keep the current app screen rather than treating
  // that old entry as an in-app command. Never push entries or loop history.go.
  window.addEventListener("popstate",()=>{
    if(!standalone()||!appURL(new URL(location.href))||!appURL(new URL(currentURL)))return;
    history.replaceState(currentState,"",currentURL);
  },true);
})();
