import { detailedBodyMarkup } from "../core/detailed-anatomy.js?v=body-test-2";
const RELEASE_VERSION = "1.0.8";
const RELEASE_DATE = "December 11, 2026";
const VIEW_KEY = "level_up_whats_new_seen_ios_" + RELEASE_VERSION + "_community";
const TRAINING_PREFERENCES_KEY = "level_up_training_preferences";
const MAX_VIEWS = 1;
const isIOS = () => window.Capacitor?.getPlatform?.() === "ios" && window.Capacitor?.isNativePlatform?.() === true;

const ICONS = {
  strength: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 17 6-6 4 4 8-9m-6 0h6v6"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/></svg>',
  health: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8c0 4.3-5.8 8.7-8.8 11.4C9 16.7 3.2 12.3 3.2 8A4.5 4.5 0 0 1 12 6.2 4.5 4.5 0 0 1 20.8 8Z"/></svg>',
  workout: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h3v6H3zM6 7h3v10H6zM9 11h6v2H9zM15 7h3v10h-3zM18 9h3v6h-3z"/></svg>',
  calculator: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8v3H8zM8 13h2m4 0h2m-8 4h2"/></svg>',
  polish: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3L12 2Z"/><path d="m19 2 .8 2.2L22 5l-2.2.8L19 8l-.8-2.2L16 5l2.2-.8L19 2Z"/></svg>'
};
const PREVIOUS_CHANGES = [
  ["strength", "New: Muscle Strength", "Track estimated strength progression by muscle group using comparable exercises over time."],
  ["polish", "Performance improvements", "Smoother Progress scrolling, fewer repeated calculations and a more responsive experience."],
  ["health", "Apple Health integration", "View your steps and sleep from Apple Health in Level Up."],
  ["quick", "Meet Quick Log", "Tap the + button to jump straight into logging workouts, food, and nutrition. Find Smart Build, manual workouts, imports, and photo logging in one place."],
  ["calculator", "Gym Tools", "Open the original visual Plate Calculator with bar options, convert kg and lb, plan warm-up sets, estimate 1RM, or use the lock-screen stopwatch."],
  ["workout", "Better active workouts", "Remove an exercise from your current session without changing your saved routine."],
  ["polish", "Refined navigation", "Clearer Arctic icons and smaller interface improvements across the app."]
];

const CHANGES = [
  ["library", "A bigger workout library", "Discover an expanded collection of programs for different goals, experience levels and lifestyles."],
  ["community", "Introducing Level Up Community", "Explore workouts shared by fellow lifters and find new ways to train."],
  ["publish", "Publish your own workouts", "Build your own programs, publish them to the community and share your training ideas with other lifters."],
  ["profile", "Create your creator profile", "Choose a username, personalize your public profile and showcase your published workout programs."],
  ["series", "Discover workout series", "Explore curated collections including Hybrid Athlete, busy-parent workouts, Reddit community routines and more."],
  ["review", "Rate and review programs", "Share your experience and help other members discover their next workout."],
  ["workout", "More ways to train", "Combine resistance training, cardio and circuit workouts in your training routine."],
  ["polish", "A refined workout experience", "Explore improved program discovery, navigation and workout presentation."]
];
Object.assign(ICONS, {
 library:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="18" rx="1"/><rect x="14" y="3" width="7" height="18" rx="1"/><path d="M6 7h1m10 0h1"/></svg>',
 community:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="7" r="3"/><path d="M2 21v-3a7 7 0 0 1 14 0v3M17 4a3 3 0 0 1 0 6m1 4a5 5 0 0 1 4 5v2"/></svg>',
 publish:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/></svg>',
 profile:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg>',
 series:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5"/></svg>',
 review:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/></svg>'
});

function alreadySeen() {
  try { return localStorage.getItem(VIEW_KEY) === "1"; }
  catch { return memorySeen; }
}
let memorySeen = false;
function markSeen() {
  memorySeen = true;
  try { localStorage.setItem(VIEW_KEY, "1"); } catch {}
}
function isOnboarded() {
  try {
    const preferences = JSON.parse(localStorage.getItem(TRAINING_PREFERENCES_KEY) || "null");
    return Boolean(preferences?.onboardingComplete || preferences?.onboardingSkipped);
  } catch { return false; }
}

function featureIcon(key) {
  return key === "quick"
    ? '<span class="whats-new-plus" aria-hidden="true">+</span>'
    : ICONS[key];
}

function quickLogPreview() {
  return '<div class="whats-new-quick-preview" aria-label="Quick Log shortcuts preview">' +
    '<div class="whats-new-preview-top"><span class="whats-new-preview-handle"></span><b>Quick Log</b></div>' +
    '<div class="whats-new-preview-row"><span>▣</span> Workout <small>Smart Build · Manual · Import</small></div>' +
    '<div class="whats-new-preview-row"><span>◉</span> Nutrition <small>Food · Barcode · Photo</small></div>' +
    '<span class="whats-new-preview-action" aria-hidden="true">+</span>' +
    '</div>';
}

function strengthPreview() {
  const features = [
    ["strength","See muscle-group strength trends"],
    ["search","Use the searchable muscle selector"],
    ["workout","View progression graphs and exercise contributions"],
    ["info","Strength reflects performance trends, not direct muscle growth"]
  ];
  return '<div class="whats-new-strength-preview" aria-label="Illustrative Muscle Strength preview">' +
     '<div class="whats-new-strength-bodies">'+["front","back"].map(side=>detailedBodyMarkup("male",side,"whats-new-body",side+" muscle anatomy",()=>null)).join("")+'</div>'  +
    '<div class="whats-new-strength-chart"><b>Muscle Strength</b><small>Illustrative trend</small><svg viewBox="0 0 160 90" role="img" aria-label="Example upward strength trend"><g stroke="currentColor" opacity=".18"><path d="M5 15h150M5 40h150M5 65h150M5 85h150"/></g><path d="M5 80L25 73 43 76 65 56 87 60 110 36 130 39 155 15V85H5Z" fill="currentColor" opacity=".10"/><path d="M5 80L25 73 43 76 65 56 87 60 110 36 130 39 155 15" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg></div></div>' +
    '<div class="whats-new-strength-features">' + features.map(([icon,label])=>'<div>'+ICONS[icon]+'<span>'+label+'</span></div>').join("") + '</div>';
}

function renderCard([key, heading, description]) {
  return '<article class="whats-new-card' + (["quick","strength"].includes(key) ? ' whats-new-featured' : '') + '">' +
    '<span class="whats-new-card-icon">' + featureIcon(key) + '</span>' +
    '<div class="whats-new-card-copy"><h3>' + heading + '</h3><p>' + description + '</p></div>' +
    (key === "strength" ? strengthPreview() : key === "quick" ? quickLogPreview() : '') + '</article>';
}

const SLIDES = [
 ["library","A bigger workout library","Explore more programs, more training styles and more ways to train. Find a routine that fits your goals and lifestyle.",["library"]],
 ["series","Discover workout series","Explore curated collections, from Hybrid Athlete to Parenthood Strength and community-inspired Reddit routines.",["series"]],
 ["workout","Know your program before you start","Explore workout details, weekly set distribution and muscle target maps. Find the right training plan for you.",["details","map"]],
 ["review","Ratings & reviews","Discover feedback from fellow lifters, rate public routines and find similar programs to keep your training fresh.",["reviews"]],
 ["profile","Create your creator profile","Choose a username, build your profile, publish your own workouts and share your training programs with the Level Up community.",["profile"]],
 ["community","Ready to explore?","Discover community programs, build a routine or publish your own. One community. Endless ways to train.",["library","series"]]
];
function renderSlide([icon,title,copy,shots],i){
 const visual=shots.map(name=>'<div class="wn-phone"><img src="assets/release-108/'+name+'.webp" alt="'+({library:'Workout library',series:'Program series',details:'Program details',map:'Muscle target map',reviews:'Ratings and reviews',profile:'Creator profile'}[name])+'" decoding="async"></div>').join("");
 return '<article class="wn-slide" data-wn-slide="'+i+'" aria-label="Feature '+(i+1)+' of '+SLIDES.length+'"><span class="whats-new-card-icon">'+featureIcon(icon)+'</span><h3>'+title+'</h3><p>'+copy+'</p><div class="wn-visual '+(shots.length>1?'wn-pair':'')+'">'+visual+'</div></article>';
}
function renderCarousel(){
 return '<div class="wn-carousel"><div class="wn-track" tabindex="0" aria-label="Swipe to explore new features">'+SLIDES.map(renderSlide).join("")+'</div><div class="wn-controls"><button type="button" data-whats-new-close class="wn-skip">Skip</button><div class="wn-dots" aria-label="Feature pages">'+SLIDES.map((_,i)=>'<button type="button" data-wn-dot="'+i+'" aria-label="Feature '+(i+1)+'"></button>').join("")+'</div><button type="button" class="wn-next" data-wn-next>Next →</button></div><p class="wn-hint">Swipe to explore · <span data-wn-count>1 of '+SLIDES.length+'</span></p></div>';
}

export function openWhatsNew({ force = false } = {}) {
  if (!isIOS()) return false;
  if (document.querySelector(".whats-new-overlay")) return true;
  if (!force && (!isOnboarded() || alreadySeen())) return false;

  const overlay = document.createElement("section");
  overlay.className = "whats-new-overlay whats-new-ios";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "whats-new-title");
  overlay.innerHTML = '<div class="whats-new-shell">' +
    '<header class="whats-new-hero">' +
    '<span class="whats-new-brand"><img class="whats-new-logo" src="assets/home-icons/elevate-gradient.png" alt="Level Up"></span>' +
    '<button type="button" class="whats-new-close" data-whats-new-close aria-label="Close What\'s New">×</button>' +
    '<div class="whats-new-eyebrow">NEW IN LEVEL UP</div>' +
    '<h2 id="whats-new-title">What\'s New</h2>' +
    '<span class="whats-new-version">Version ' + RELEASE_VERSION + '</span>' +
    '<p><strong>One community. Endless ways to train.</strong><br>Discover, create, share and train. Welcome to the next evolution of Level Up.</p>' +
    '</header>' +
    '<div class="whats-new-release-date">' + RELEASE_DATE + '</div>' +
    renderCarousel() +
    '<section class="whats-new-history"><h3>Previous updates</h3><details><summary>Version 1.0.7 <small>Previous release</small></summary><div class="whats-new-grid">' + PREVIOUS_CHANGES.map(renderCard).join("") + '</div></details></section>' +
    '<div class="whats-new-free-note">Level Up is free for everyone.</div>' +
    '<footer class="whats-new-footer"><button class="whats-new-done" type="button" data-whats-new-close>Continue to Level Up</button></footer>' +
    '</div>';

  const previousOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  document.body.appendChild(overlay);
  markSeen();
  const previouslyFocused = document.activeElement;
  const close = () => {
    if (!overlay.isConnected) return;
    document.removeEventListener("keydown", onKeydown);
    overlay.remove();
    document.body.style.overflow = previousOverflow;
    markSeen();
    previouslyFocused?.focus?.();
    window.dispatchEvent(new CustomEvent("levelup:whats-new-dismissed"));
  };
  const onKeydown = event => { if (event.key === "Escape") close(); };
  document.addEventListener("keydown", onKeydown);
  overlay.querySelectorAll("[data-whats-new-close]").forEach(button => button.addEventListener("click", close));
  const track = overlay.querySelector(".wn-track");
  const slides = [...track.querySelectorAll(".wn-slide")];
  const dots = [...overlay.querySelectorAll("[data-wn-dot]")];
  const next = overlay.querySelector("[data-wn-next]");
  let active = 0;
  const sync = index => {
    active = Math.max(0,Math.min(slides.length-1,index));
    dots.forEach((dot,i)=>dot.setAttribute("aria-current",i===active?"true":"false"));
    next.textContent = active===slides.length-1?"Explore Programs →":"Next →";
    overlay.querySelector("[data-wn-count]").textContent=(active+1)+" of "+slides.length;
  };
  const go = i => {sync(i);track.scrollTo({left:slides[active].offsetLeft-track.offsetLeft,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});};
  track.addEventListener("scroll",()=>{const center=track.scrollLeft+track.clientWidth/2;let best=0;slides.forEach((slide,i)=>{if(Math.abs(slide.offsetLeft-track.offsetLeft+slide.offsetWidth/2-center)<Math.abs(slides[best].offsetLeft-track.offsetLeft+slides[best].offsetWidth/2-center))best=i;});sync(best);},{passive:true});
  dots.forEach((dot,i)=>dot.addEventListener("click",()=>go(i)));
  next.addEventListener("click",()=>{if(active<slides.length-1){go(active+1);return;}close();document.querySelector('.nav-btn[data-page="workout"]')?.click();});
  track.addEventListener("keydown",event=>{if(event.key==="ArrowRight"||event.key==="ArrowLeft"){event.preventDefault();go(active+(event.key==="ArrowRight"?1:-1));}});
  sync(0);
  requestAnimationFrame(() => overlay.querySelector(".whats-new-close")?.focus({preventScroll:true}));
  return true;
}
export function showWhatsNewIfEligible() { return openWhatsNew(); }
export { VIEW_KEY, MAX_VIEWS, RELEASE_VERSION };
