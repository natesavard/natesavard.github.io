(()=>{
const b=document.querySelector('.still'),w=document.querySelector('.ww')
function pause(v){w.classList.toggle('paused',v);b.textContent=v?'▶':'Ⅱ';b.setAttribute('aria-label',v?'Play motion':'Pause motion')}
pause(matchMedia('(prefers-reduced-motion: reduce)').matches)
b.onclick=()=>pause(!w.classList.contains('paused'))
document.querySelectorAll('[data-gem]').forEach(el=>el.onclick=()=>{
document.querySelector('.atelier figure img').src=el.firstElementChild.src
document.querySelector('.atelier figcaption').textContent=el.getAttribute('aria-label')
document.querySelectorAll('[data-gem]').forEach(x=>x.setAttribute('aria-pressed',String(x===el)))
})
const lumi={id:'aisle-nine',title:'Aisle Nine, Unicorn Time!',description:'A squeaky wheel, a rainbow and a very fast trip for milk.',longDescription:'Read along with Sony, Love and Lumi. Follow the golden words.',video:'Aisle-Nine-Unicorn-Time.mp4',cover:'aisle.jpg'}
stories.unshift(lumi)
grid.insertAdjacentHTML('afterbegin','<article class="story-card"><div class="cover"><img src="aisle.jpg" alt="Sony and Love meet Lumi"><span class="episode-badge">Read along</span><span class="duration">6:30</span></div><div class="story-copy"><div><h3>'+lumi.title+'</h3><p>'+lumi.description+'</p></div><button class="play-card" data-play="aisle-nine" aria-label="Play Aisle Nine">▶</button></div></article>')
document.querySelector('#storyCount').textContent=stories.length+' stories'
})()
