// Reveal actual onboarding content once it reaches the scroll viewport.
export function createOnboardingReveal(root){
 const reduced=()=>globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches===true;
 const reveal=element=>{if(!reduced())element.classList.add("ob-reveal-in-view");};
 const observer=typeof IntersectionObserver==="function"&&!reduced()?new IntersectionObserver(entries=>{
  entries.forEach(entry=>{if(entry.isIntersecting){reveal(entry.target);observer.unobserve(entry.target);}});
 },{root,threshold:.035}):null;
 return {observe(elements){for(const element of elements){if(observer)observer.observe(element);else reveal(element);}},disconnect(){observer?.disconnect();}};
}
export function replayChoiceMotion(button){
 if(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)return;
 const art=button.querySelector(".ob-choice-art,.ob-equipment-art");
 if(!art||typeof art.animate!=="function")return;
 art.getAnimations?.().filter(animation=>animation.id==="ob-choice-tap").forEach(animation=>animation.cancel());
 const animation=art.animate([{transform:"scale(1) rotate(0deg)"},{transform:"scale(1.12) rotate(-5deg)",offset:.44},{transform:"scale(.97) rotate(2deg)",offset:.72},{transform:"scale(1) rotate(0deg)"}],{duration:560,easing:"cubic-bezier(.2,.8,.25,1)"});
 animation.id="ob-choice-tap";
}
