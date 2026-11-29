const artwork = [
  {bg:'linear-gradient(135deg,#596958,#17221e)',symbol:'01',color:'#e5f7c1',tilt:'-13deg'},
  {bg:'linear-gradient(135deg,#78648a,#312643)',symbol:'✳',color:'#f1e3ff',tilt:'16deg'},
  {bg:'linear-gradient(135deg,#bc775d,#5d3330)',symbol:'II',color:'#ffe3ba',tilt:'-20deg'},
  {bg:'linear-gradient(135deg,#486b80,#1c3543)',symbol:'✧',color:'#c5edff',tilt:'10deg'},
  {bg:'linear-gradient(135deg,#9b8551,#423522)',symbol:'V',color:'#fff0b3',tilt:'-8deg'},
  {bg:'linear-gradient(135deg,#777d93,#353640)',symbol:'◌',color:'#e0e3ff',tilt:'20deg'},
  {bg:'linear-gradient(135deg,#756f45,#33341f)',symbol:'VII',color:'#e9f09b',tilt:'-15deg'},
  {bg:'linear-gradient(135deg,#8b6377,#3b2936)',symbol:'∞',color:'#ffd5e4',tilt:'11deg'}
];
const albums = [
  {name:'Album 1', description:'Your first collection.', mood:'chill', label:'ALBUM 01', mark:'01'},
  {name:'Album 2', description:'Your second collection.', mood:'chill', label:'ALBUM 02', mark:'02'},
  {name:'Album 3', description:'Your third collection.', mood:'chill', label:'ALBUM 03', mark:'03'},
  {name:'Album 4', description:'Your fourth collection.', mood:'energy', label:'ALBUM 04', mark:'04'},
  {name:'Album 5', description:'Your fifth collection.', mood:'energy', label:'ALBUM 05', mark:'05'},
  {name:'Album 6', description:'Your sixth collection.', mood:'focus', label:'ALBUM 06', mark:'06'},
  {name:'Album 7', description:'Your seventh collection.', mood:'focus', label:'ALBUM 07', mark:'07'},
  {name:'Album 8', description:'Your eighth collection.', mood:'energy', label:'ALBUM 08', mark:'08'}
];

const audio = new Audio();
audio.preload = 'metadata';
let sourceTracks = [];
let queue = [];
let albumIndex = -1;
let trackIndex = -1;
let shuffleOn = false;
let repeatOn = false;
let seeking = false;

const $ = selector => document.querySelector(selector);
const songList = $('#songList');
const albumGrid = $('#albumGrid');
const seekbar = $('#seekbar');
const themeToggle = $('#themeToggle');

function setTheme(theme) {
  const light = theme === 'light';
  document.body.classList.toggle('light-theme', light);
  document.documentElement.dataset.theme = theme;
  themeToggle.innerHTML = `<i class="fa-solid ${light ? 'fa-moon' : 'fa-sun'}" aria-hidden="true"></i><span>${light ? 'Dark' : 'Light'}</span>`;
  const label = `Switch to ${light ? 'dark' : 'light'} theme`;
  themeToggle.setAttribute('aria-label', label);
  themeToggle.title = label;
}

let savedTheme = 'dark';
try { savedTheme = localStorage.getItem('sonicspace-theme') || 'dark'; } catch (_) {}
setTheme(savedTheme);
themeToggle.addEventListener('click', () => {
  const nextTheme = document.body.classList.contains('light-theme') ? 'dark' : 'light';
  setTheme(nextTheme);
  try { localStorage.setItem('sonicspace-theme', nextTheme); } catch (_) {}
});

function parseTrack(file) {
  const clean = file.replace(/\.mp3$/i, '');
  const split = clean.lastIndexOf(' - ');
  return {file, title:split > 0 ? clean.slice(0, split) : clean, artist:split > 0 ? clean.slice(split + 3).replaceAll('_',' ') : 'Sonic Space Sessions'};
}

function makeAlbums() {
  albumGrid.innerHTML = '';
  albums.forEach((album, index) => {
    const art = artwork[index];
    const card = document.createElement('article');
    card.className = 'album-card';
    card.style.animationDelay = `${index * 55}ms`;
    card.dataset.mood = album.mood;
    card.dataset.search = `${album.name} ${album.description} ${album.mood}`.toLowerCase();
    card.innerHTML = `<div class="album-art" style="--art:${art.bg};--symbol:${art.color};--tilt:${art.tilt}">
      <span class="cover-edition">${album.label}</span><span class="cover-symbol">${art.symbol}</span><span class="cover-stamp">SONIC SPACE · ${album.mark}</span>
      <button class="album-play" aria-label="Play ${album.name}"><i class="fa-solid fa-play"></i></button></div>
      <div class="album-meta"><h3>${album.name}</h3><span class="album-number">${album.mark}</span></div>
      <p class="album-description">${album.description}</p><div class="album-count"><i class="fa-solid fa-music"></i><span>Personal mix · local tracks</span></div>`;
    card.addEventListener('click', () => selectAlbum(index, true));
    card.querySelector('.album-play').addEventListener('click', event => { event.stopPropagation(); selectAlbum(index, true); });
    albumGrid.appendChild(card);
  });
}

function renderQueue() {
  songList.innerHTML = '';
  if (!queue.length) {
    songList.innerHTML = '<li class="empty-queue">Choose an album to see its tracks.</li>';
    return;
  }
  queue.forEach((track, index) => {
    const li = document.createElement('li');
    li.dataset.index = index;
    li.innerHTML = `<span class="track-index">${String(index + 1).padStart(2,'0')}</span><span class="track-copy"><span class="track-name"></span><span class="track-artist"></span></span><i class="fa-solid fa-play track-action"></i>`;
    li.querySelector('.track-name').textContent = track.title;
    li.querySelector('.track-artist').textContent = track.artist;
    li.addEventListener('click', () => playTrack(index));
    songList.appendChild(li);
  });
  updateQueueUI();
}

function selectAlbum(index, shouldPlay) {
  albumIndex = index;
  // The supplied project includes eight distinct local recordings. Each mood
  // collection curates those recordings in a different order; nothing is
  // presented as an unprovided commercial song.
  const offset = index % sourceTracks.length;
  queue = sourceTracks.map((_, i) => sourceTracks[(i + offset) % sourceTracks.length]);
  renderQueue();
  if (shouldPlay && queue.length) playTrack(0);
  if (window.innerWidth <= 760) closeSidebar();
}

function updateQueueUI() {
  [...songList.children].forEach((item, i) => {
    const current = i === trackIndex;
    item.classList.toggle('is-current', current);
    const icon = item.querySelector('.track-action');
    if (icon) icon.className = `fa-solid ${current && !audio.paused ? 'fa-volume-high' : 'fa-play'} track-action`;
  });
}

function playTrack(index) {
  const track = queue[index];
  if (!track) return;
  trackIndex = index;
  audio.src = `songs/album-1/${encodeURIComponent(track.file)}`;
  audio.play().then(() => setPlayState(true)).catch(() => {
    $('#playerTitle').textContent = 'Unable to play this track';
    $('#playerArtist').textContent = 'Open this page through a local web server';
    setPlayState(false);
  });
  $('#playerTitle').textContent = track.title;
  $('#playerArtist').textContent = track.artist;
  $('#cover').src = `songs/album-1/cover.jpg`;
  updateQueueUI();
}

function setPlayState(playing) {
  $('#play').innerHTML = `<i class="fa-solid ${playing ? 'fa-pause' : 'fa-play'}"></i>`;
  $('#play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
  updateQueueUI();
}

function togglePlayback() {
  if (!queue.length) {
    if (!sourceTracks.length) return;
    selectAlbum(0, true);
  } else if (trackIndex < 0) playTrack(0);
  else if (audio.paused) audio.play().then(() => setPlayState(true)).catch(() => {});
  else audio.pause();
}

function nextTrack() {
  if (!queue.length) return;
  const next = shuffleOn ? Math.floor(Math.random() * queue.length) : (trackIndex + 1) % queue.length;
  playTrack(next);
}

function previousTrack() {
  if (!queue.length) return;
  if (audio.currentTime > 3) { audio.currentTime = 0; return; }
  playTrack((trackIndex - 1 + queue.length) % queue.length);
}

function formatTime(time) {
  if (!Number.isFinite(time)) return '0:00';
  return `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2,'0')}`;
}

function closeSidebar() {
  $('#sidebar').classList.remove('open');
  $('#sidebarScrim').classList.remove('visible');
}

makeAlbums();
fetch('songs/album-1/songs.json').then(response => {
  if (!response.ok) throw new Error('Song list unavailable');
  return response.json();
}).then(files => {
  sourceTracks = files.map(parseTrack);
  if (sourceTracks.length) selectAlbum(0, false);
}).catch(() => {
  songList.innerHTML = '<li class="empty-queue">Audio files are ready when you run this site from a local web server.</li>';
});

$('#play').addEventListener('click', togglePlayback);
$('#next').addEventListener('click', nextTrack);
$('#previous').addEventListener('click', previousTrack);
$('#shuffle').addEventListener('click', event => { shuffleOn = !shuffleOn; event.currentTarget.classList.toggle('active', shuffleOn); });
$('#repeat').addEventListener('click', event => { repeatOn = !repeatOn; event.currentTarget.classList.toggle('active', repeatOn); });
$('#volumeSlider').addEventListener('input', event => {
  audio.volume = Number(event.target.value) / 100;
  $('#volumeIcon').innerHTML = `<i class="fa-solid ${audio.volume === 0 ? 'fa-volume-xmark' : audio.volume < .5 ? 'fa-volume-low' : 'fa-volume-high'}"></i>`;
});
audio.volume = .75;
$('#volumeIcon').addEventListener('click', () => { audio.muted = !audio.muted; $('#volumeIcon').innerHTML = `<i class="fa-solid ${audio.muted ? 'fa-volume-xmark' : 'fa-volume-high'}"></i>`; });
audio.addEventListener('play', () => setPlayState(true));
audio.addEventListener('pause', () => setPlayState(false));
audio.addEventListener('ended', () => repeatOn ? playTrack(trackIndex) : nextTrack());
audio.addEventListener('timeupdate', () => {
  if (seeking) return;
  seekbar.value = audio.duration ? Math.round(audio.currentTime / audio.duration * 1000) : 0;
  $('.current-time').textContent = formatTime(audio.currentTime);
  $('.duration').textContent = formatTime(audio.duration);
});
seekbar.addEventListener('input', () => { seeking = true; if (audio.duration) audio.currentTime = Number(seekbar.value) / 1000 * audio.duration; });
seekbar.addEventListener('change', () => { seeking = false; });
$('#likeButton').addEventListener('click', event => {
  const button = event.currentTarget;
  button.classList.toggle('liked');
  button.innerHTML = `<i class="fa-${button.classList.contains('liked') ? 'solid' : 'regular'} fa-heart"></i>`;
});

function filterAlbums() {
  const term = $('#searchInput').value.trim().toLowerCase();
  const mood = document.querySelector('.filter-chip.active')?.dataset.filter || 'all';
  document.querySelectorAll('.album-card').forEach(card => {
    const matchesMood = mood === 'all' || card.dataset.mood === mood;
    const matchesText = !term || card.dataset.search.includes(term) || sourceTracks.some(track => `${track.title} ${track.artist}`.toLowerCase().includes(term));
    card.hidden = !(matchesMood && matchesText);
  });
  const anyVisible = [...document.querySelectorAll('.album-card')].some(card => !card.hidden);
  const existing = albumGrid.querySelector('.no-results');
  if (!anyVisible && !existing) albumGrid.insertAdjacentHTML('beforeend', '<div class="no-results">No albums match that search. Try another mood or title.</div>');
  if (anyVisible && existing) existing.remove();
}
$('#searchInput').addEventListener('input', filterAlbums);
document.querySelectorAll('.filter-chip').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.filter-chip').forEach(chip => chip.classList.toggle('active', chip === button));
  filterAlbums();
}));

function showSidebar() { $('#sidebar').classList.add('open'); $('#sidebarScrim').classList.add('visible'); }
$('#menuButton').addEventListener('click', showSidebar);
$('#sidebarScrim').addEventListener('click', closeSidebar);
$('#openLibrary').addEventListener('click', () => { showSidebar(); songList.scrollTop = 0; });
$('#queueToggle').addEventListener('click', showSidebar);
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); $('#searchInput').focus(); }
  if (event.code === 'Space' && !['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) { event.preventDefault(); togglePlayback(); }
  if (event.key === 'Escape') closeSidebar();
});
