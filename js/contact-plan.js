/* pricing buttons on /services open the form with the plan already chosen (?plan=landing|website|saas) */
(function(){var P={landing:['Landing Page & CRO','Under $500'],website:['Website Design','$500 – $1,500'],saas:['SaaS Product Design','$1,500 – $5,000']};
var k=new URLSearchParams(location.search).get('plan'),v=P[k];if(!v)return;
function pick(name,text){var sel=document.querySelector('select[name="'+name+'"]');if(!sel)return;for(var i=0;i<sel.options.length;i++){if(sel.options[i].text===text){sel.selectedIndex=i;sel.dispatchEvent(new Event('change',{bubbles:true}));break}}}
pick('service',v[0]);pick('budget',v[1]);})();
