// Services page: "Which plan fits me?" finder and process step examples.
(function(){
  // ---- plan finder
  var box=document.getElementById('fit');
  if(box){
    var PLANS={landing:{name:'Landing page',price:'Only $99 USD',key:'landing'},website:{name:'Website design',price:'From $599 USD',key:'website'},saas:{name:'Product & SaaS',price:'From $1,499 USD',key:'saas'}};
    var Q=[
      {q:'What are you designing?',o:[['One landing page','landing',2],['A website','website',2],['An app, SaaS or dashboard','saas',2],['Not sure yet','',0]]},
      {q:'How many pages or screens do you need?',o:[['Just one','landing',1],['2 to 7','website',1],['8 or more','saas',1],['Not sure','',0]]},
      {q:'Do you need a design system or a clickable prototype?',o:[['Yes','saas',1],['No','',0],['Not sure','',0]]}
    ];
    var step=0,ans=[];
    var qEl=box.querySelector('.fit__q'),opts=box.querySelector('.fit__opts'),bar=box.querySelector('.fit__bar i'),num=box.querySelector('.fit__num'),back=box.querySelector('.fit__back'),res=box.querySelector('.fit__res');
    function render(){
      var item=Q[step];qEl.textContent=item.q;num.textContent='QUESTION '+(step+1)+' OF '+Q.length;
      bar.style.width=((step+1)/Q.length*100)+'%';back.hidden=step===0;
      opts.innerHTML='';
      item.o.forEach(function(o,i){var b=document.createElement('button');b.type='button';b.textContent=o[0];b.setAttribute('aria-pressed',ans[step]===i?'true':'false');
        b.addEventListener('click',function(){ans[step]=i;if(step<Q.length-1){step++;render();var f=opts.querySelector('button');if(f)f.focus();}else{finish();}});opts.appendChild(b);});
    }
    function finish(){
      var s={landing:0,website:0,saas:0};
      ans.forEach(function(a,i){var o=Q[i].o[a];if(o&&o[1])s[o[1]]+=o[2];});
      var first=Q[0].o[ans[0]]&&Q[0].o[ans[0]][1];
      var best=first||'website';Object.keys(s).forEach(function(k){if(s[k]>s[best])best=k;});
      var p=PLANS[best];
      res.querySelector('b').textContent=p.name;res.querySelector('.fit__price').textContent=p.price;
      res.querySelector('.fit__go').setAttribute('href','contact?plan='+p.key);
      res.hidden=false;bar.style.width='100%';
      opts.querySelectorAll('button').forEach(function(b,i){b.setAttribute('aria-pressed',ans[step]===i?'true':'false');});
      if(window.uxTrack)window.uxTrack('plan_finder_result',{plan:p.key});
    }
    back.addEventListener('click',function(){if(step>0){step--;res.hidden=true;render();}});
    box.querySelector('.fit__again').addEventListener('click',function(){step=0;ans=[];res.hidden=true;render();var f=opts.querySelector('button');if(f)f.focus();});
    render();
  }
  // ---- process examples (start closed on smaller screens so the grid stays even)
  if(window.innerWidth>600&&window.innerWidth<1024){document.querySelectorAll('.s4__btn[aria-expanded="true"]').forEach(function(b){b.setAttribute('aria-expanded','false');b.querySelector('span').textContent='See example';var x=document.getElementById(b.getAttribute('aria-controls'));if(x)x.hidden=true;});}
  document.querySelectorAll('.s4__btn').forEach(function(b){
    b.addEventListener('click',function(){
      var x=document.getElementById(b.getAttribute('aria-controls'));var open=b.getAttribute('aria-expanded')==='true';
      b.setAttribute('aria-expanded',open?'false':'true');x.hidden=open;
      b.querySelector('span').textContent=open?'See example':'Hide example';
      if(window.ScrollTrigger)window.ScrollTrigger.refresh();
    });
  });
})();
