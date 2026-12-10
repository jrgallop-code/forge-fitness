export function returnToMyRoutines(planId,{navigate=false}={}){
 try{sessionStorage.setItem('level_up_open_my_routines_v1','1');}catch{}
 const landing=document.querySelector('.workout-live-landing');
 if(navigate||!landing){document.querySelector('.nav-btn[data-page="workout"]')?.click();}
 else{landing.dataset.workoutLibraryView='routines';document.dispatchEvent(new CustomEvent('levelup:routine-saved',{detail:{planId}}));}
 requestAnimationFrame(()=>requestAnimationFrame(()=>{const current=document.querySelector('.workout-live-landing');current?.querySelector('[data-workout-library-tab="routines"]')?.click();current?.querySelector('[data-workout-library-panel="routines"]')?.scrollIntoView({behavior:'instant',block:'start'});}));
}
