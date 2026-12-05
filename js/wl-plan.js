/* partnership cards pre-fill the partner form */
document.addEventListener('click',function(e){var a=e.target.closest('.wlmodels .pc__cta[data-plan]');if(!a)return;
var M={overflow:['Overflow design support','Under 20 hours'],retainer:['Ongoing white-label partnership','40–80 hours'],project:['One-off client project','Not sure yet']}[a.dataset.plan];if(!M)return;
function pick(n,t){var s=document.querySelector('select[name="'+n+'"]');if(!s||!t)return;for(var i=0;i<s.options.length;i++){if(s.options[i].text===t){s.selectedIndex=i;s.dispatchEvent(new Event('change',{bubbles:true}));break}}}
pick('need',M[0]);pick('hours',M[1]);});
