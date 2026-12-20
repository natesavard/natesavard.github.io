// Add future stories here. Keep the MP4 and cover artwork in /storytime/assets.
const stories = [
  {id:'gator-river',label:'New episode',title:'Sony, Love and the Gator River Bandits',description:'The river has lost its song. Can four little Woms and a tiny dog bring back the beat?',longDescription:'Follow the boom-bap down Gator River with Sony, Love, Cherry-Bella, Boo and H.',duration:'7 min',video:'gator.mp4',cover:'gator-river.jpg'},
  {
    id: 'tokyo-safari-hd',
    label: 'Tokyo adventure',
    title: 'Tokyo Safari: Four Wiggle Woms',
    description: 'A glowing night-time journey through Tokyo with all four Wiggle Woms.',
    longDescription: 'Follow the four Wiggle Woms through a sparkling Tokyo night, where lanterns glow, cherry blossoms drift, and every new friend points toward a little more magic.',
    duration: '7 min',
    video: 'assets/wiggle-woms-tokyo-safari-hd.mp4',
    cover: 'assets/wiggle-woms-tokyo-safari-artwork.png'
  },
  {
    id: 'original-pilot',
    label: 'Original pilot',
    title: 'Tokyo Safari: The Lucky Little Cat',
    description: 'The first Wiggle Woms story — a gentle adventure with a very lucky cat.',
    longDescription: 'The original Wiggle Woms pilot. A lucky little cat leads the way as the friends explore a magical corner of Tokyo together.',
    duration: '7 min',
    video: 'assets/wiggle-woms-original-pilot.mp4',
    cover: 'assets/wiggle-woms-tokyo-safari-artwork.png'
  }
];

const grid = document.querySelector('#storyGrid');
const dialog = document.querySelector('#playerDialog');
const video = document.querySelector('#storyVideo');
const title = document.querySelector('#playerTitle');
const description = document.querySelector('#playerDescription');
const closeButton = document.querySelector('.close-player');
const fullscreenButton = document.querySelector('#fullscreenButton');

document.querySelector('#storyCount').textContent = `${stories.length} stories`;
grid.innerHTML = stories.map(story => `
  <article class="story-card">
    <div class="cover"><img src="${story.cover}" alt="Illustration for ${story.title}"><span class="episode-badge">${story.label}</span><span class="duration">${story.duration}</span></div>
    <div class="story-copy"><div><h3>${story.title}</h3><p>${story.description}</p></div><button class="play-card" type="button" data-play="${story.id}" aria-label="Play ${story.title}">▶</button></div>
  </article>`).join('');

function openStory(id) {
  const story = stories.find(item => item.id === id);
  if (!story) return;
  video.pause();
  video.replaceChildren();
if (id==='gator-river') video.append(Object.assign(document.createElement('track'),{kind:'captions',label:'English',srclang:'en',src:'gator.vtt'}));
video.src = story.video;
  video.poster = story.cover;
  title.textContent = story.title;
  description.textContent = story.longDescription;
  dialog.showModal();
  video.play().catch(() => {});
}
document.addEventListener('click', event => { const button = event.target.closest('[data-play]'); if (button) openStory(button.dataset.play); });
function closePlayer() { video.pause(); video.removeAttribute('src'); video.load(); dialog.close(); }
closeButton.addEventListener('click', closePlayer);
dialog.addEventListener('click', event => { if (event.target === dialog) closePlayer(); });
fullscreenButton.addEventListener('click', () => { if (video.requestFullscreen) video.requestFullscreen(); });

