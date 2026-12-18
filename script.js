console.log("spotify clone running");

// ================= STATE =================
let songs = [];
let currentAudio = new Audio();
let currentIndex = -1;
let songItems = [];

let currentAlbumIndex = 0;
let albumCards = [];

let isShuffle = false;
let isRepeat = false;

// ================= ELEMENTS =================
let playBtn = document.querySelector(".PlayI");
let seekbar = document.querySelector(".seekbar");
let circle = document.querySelector(".circle");
let songInfo = document.querySelector(".songinfo");
let songTime = document.querySelector(".songtime");
let cover = document.getElementById("cover");

let shuffleBtn = document.getElementById("shuffle");
let repeatBtn = document.getElementById("repeat");

let volumeSlider = document.getElementById("volumeSlider");
let volumeIcon = document.getElementById("volumeIcon");

let sidebar = document.querySelector(".left");
let hamburger = document.querySelector(".hamburger");
let closeBtn = document.querySelector(".closeSidebar");

// ================= HELPERS =================
function getSongName(url) {
    return decodeURIComponent(url.split("/").pop());
}

function formatTime(sec) {
    if (isNaN(sec)) return "00:00";
    let m = Math.floor(sec / 60);
    let s = Math.floor(sec % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

// ================= RESET =================
function resetPlayerUI() {
    currentAudio.pause();
    currentAudio.currentTime = 0;

    currentIndex = -1;

    updatePlaybar(false);

    songInfo.innerHTML = `
        <div class="title">No song</div>
        <div class="artist">Unknown</div>
    `;

    circle.style.left = "0%";
    songTime.innerText = "";
}

// ================= ICONS =================
function setIcons(index, isPlaying) {

    songItems.forEach((item, i) => {

        // reset all icons FORCEFULLY
        item.icon.className = "fa-solid fa-circle-play playIcon";

        // active song
        if (i === index && isPlaying) {
            item.icon.className = "fa-solid fa-circle-pause playIcon";
        }
    });
}

function updatePlaybar(isPlaying) {
    playBtn.classList.toggle("fa-circle-play", !isPlaying);
    playBtn.classList.toggle("fa-circle-pause", isPlaying);
}

function updateAlbumIcons(activeIndex, isPlaying) {
    albumCards.forEach((obj, i) => {
        obj.icon.classList.remove("fa-pause");
        obj.icon.classList.add("fa-play");

        if (i === activeIndex && isPlaying) {
            obj.icon.classList.remove("fa-play");
            obj.icon.classList.add("fa-pause");
        }
    });
}

// ================= PLAY =================
function playSong(index) {
    if (!songs[index]) return;

    currentIndex = index;
    currentAudio.src = songs[index];
    currentAudio.play();

    songInfo.innerHTML = `
        <div class="title">${getSongName(songs[index])}</div>
        <div class="artist">Unknown Artist</div>
    `;

    cover.src = "bac.jpg";

    setIcons(currentIndex, true); // 🔥 FIX
    updatePlaybar(true);
    updateAlbumIcons(currentAlbumIndex, true);
}

// ================= TOGGLE PLAY =================
function togglePlay() {
    if (currentIndex === -1) return;

    if (currentAudio.paused) {
        currentAudio.play();
        setIcons(currentIndex, true);
        updatePlaybar(true);
        updateAlbumIcons(currentAlbumIndex, true);
    } else {
        currentAudio.pause();
        setIcons(currentIndex, false);
        updatePlaybar(false);
        updateAlbumIcons(currentAlbumIndex, false);
    }
}

async function loadSongs(folder, autoplayFirst = false) {

    //  fetch songs.json
    let res = await fetch(folder + "songs.json");
    let files = await res.json();

    songs = [];
    songItems = [];

    let songUL = document.querySelector(".songlist ul");
    songUL.innerHTML = "";

    currentAudio.pause();
    currentIndex = -1;

    // convert to full paths (SAME AS BEFORE)
    for (let file of files) {
        songs.push(folder + file);
    }

    songs.forEach((song, index) => {
        let li = document.createElement("li");

        li.innerHTML = `
            <i class="fa fa-music"></i>
            <div class="info">
                <div>${getSongName(song)}</div>
                <div>Unknown Artist</div>
            </div>
            <div class="playnow">
                <i class="fa-solid fa-circle-play playIcon"></i>
            </div>
        `;

        let icon = li.querySelector(".playIcon");
        songItems.push({ li, icon });

        li.addEventListener("click", (e) => {
            e.stopPropagation();

            if (currentIndex === index) {
                togglePlay();
            } else {
                playSong(index);
            }
        });

        songUL.appendChild(li);
    });

    resetPlayerUI();

    if (autoplayFirst && songs.length > 0) {
        playSong(0);
    } else {
        setIcons(-1, false);
        updatePlaybar(false);
        updateAlbumIcons(currentAlbumIndex, false);
    }
}

// ================= SHOW ALBUMS =================
function showAlbums() {

    let albums = ["album-1", "album-2", "album-3"];
    let albumNames = ["After Hours", "Quiet Corners", "Open Roads"];
    let albumDescriptions = ["Warm sounds for the slow evenings.", "A softer place to land and unwind.", "Good company for wherever you go."];
    let container = document.querySelector(".cartContainer");

    container.innerHTML = "";
    albumCards = [];

    albums.forEach((album, index) => {

        let path = `songs/${album}/`;


        let card = document.createElement("div");
        card.classList.add("cart");
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        card.setAttribute("aria-label", `Play ${albumNames[index]}`);

        card.innerHTML = `
            <div class="play-btn">
                <i class="fa-solid fa-play albumIcon"></i>
            </div>
            <img src="${path}cover.jpg" onerror="this.src='bac.jpg'">
            <h2>${albumNames[index]}</h2>
            <p class="desCription">${albumDescriptions[index]}</p>
        `;

        let icon = card.querySelector(".albumIcon");
        albumCards.push({ card, icon });

        card.addEventListener("click", () => {

            if (currentAlbumIndex !== index) {
                currentAlbumIndex = index;
                resetPlayerUI();
                loadSongs(path, true);
            } else {
                if (currentIndex === -1) {
                    playSong(0);
                } else {
                    togglePlay();
                }
            }
        });
        card.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                card.click();
            }
        });

        container.appendChild(card);
    });

    let firstPath = `songs/${albums[0]}/`;
    loadSongs(firstPath, false);
    updateAlbumIcons(0, false);
}

// ================= MAIN =================
function main() {

    // Restore the visitor's preferred appearance and keep it across visits.
    const themeToggle = document.getElementById("themeToggle");
    const themeIcon = themeToggle.querySelector("i");
    const savedTheme = localStorage.getItem("sonicspace-theme");
    const applyTheme = (theme) => {
        document.documentElement.dataset.theme = theme;
        const light = theme === "light";
        themeIcon.className = `fa-solid ${light ? "fa-moon" : "fa-sun"}`;
        themeToggle.setAttribute("aria-label", `Switch to ${light ? "dark" : "light"} theme`);
        document.querySelector('meta[name="theme-color"]').content = light ? "#f2f2ef" : "#09090b";
    };
    applyTheme(savedTheme || "dark");
    themeToggle.addEventListener("click", () => {
        const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        localStorage.setItem("sonicspace-theme", nextTheme);
        applyTheme(nextTheme);
    });

    showAlbums();

    playBtn.addEventListener("click", togglePlay);
    // ================= HEADER BUTTONS =================

// HOME BUTTON
let homeBtn = document.querySelector(".homeBtn");

if (homeBtn) {
    homeBtn.addEventListener("click", () => {
        currentAlbumIndex = 0;

        loadSongs("songs/album-1/", false);
        updateAlbumIcons(0, false);

        // close sidebar on mobile (optional UX improvement)
        if (window.innerWidth <= 1050) closeSidebar();

        window.scrollTo({ top: 0, behavior: "smooth" });
    });
}

// LIBRARY BUTTON
let libraryBtn = document.getElementById("libraryBtn");

if (libraryBtn) {
    libraryBtn.addEventListener("click", () => {
        if (sidebar.classList.contains("active")) {
            closeSidebar();
            return;
        }
        openSidebar();
    });
}

    document.getElementById("next").addEventListener("click", () => {
        if (songs.length === 0) return;

        if (isShuffle) {
            playSong(Math.floor(Math.random() * songs.length));
        } else if (currentIndex < songs.length - 1) {
            playSong(currentIndex + 1);
        } else {
            playSong(0);
        }
    });

    document.getElementById("previous").addEventListener("click", () => {
        if (currentIndex > 0) {
            playSong(currentIndex - 1);
        }
    });

    // SHUFFLE
    shuffleBtn.addEventListener("click", () => {
        isShuffle = !isShuffle;
        shuffleBtn.style.color = isShuffle ? "#1fdf64" : "white";
    });

    // REPEAT
    repeatBtn.addEventListener("click", () => {
        isRepeat = !isRepeat;
        repeatBtn.style.color = isRepeat ? "#1fdf64" : "white";
    });

    // SONG END
    currentAudio.addEventListener("ended", () => {
        if (isRepeat) {
            playSong(currentIndex);
        } else {
            document.getElementById("next").click();
        }
    });

    // VOLUME ICON
    volumeSlider.addEventListener("input", (e) => {
        let vol = e.target.value / 100;
        currentAudio.volume = vol;

        volumeIcon.className = "fa-solid";

        if (vol === 0) {
            volumeIcon.classList.add("fa-volume-xmark");
        } else if (vol < 0.5) {
            volumeIcon.classList.add("fa-volume-low");
        } else {
            volumeIcon.classList.add("fa-volume-high");
        }
    });

    // SEEKBAR
    let isDragging = false;

    function updateSeek(e) {
        let rect = seekbar.getBoundingClientRect();
        let clientX = e.touches ? e.touches[0].clientX : e.clientX;

        let percent = ((clientX - rect.left) / rect.width) * 100;
        percent = Math.max(0, Math.min(100, percent));

        circle.style.left = percent + "%";
        seekbar.style.setProperty("--progress", percent + "%");

        if (currentAudio.duration) {
            currentAudio.currentTime = (percent * currentAudio.duration) / 100;
        }
    }

    seekbar.addEventListener("mousedown", (e) => {
        isDragging = true;
        updateSeek(e);
    });

    document.addEventListener("mousemove", (e) => {
        if (isDragging) updateSeek(e);
    });

    document.addEventListener("mouseup", () => {
        isDragging = false;
    });

    // TIME UPDATE
    currentAudio.addEventListener("timeupdate", () => {
        if (!currentAudio.duration) return;

        let percent = (currentAudio.currentTime / currentAudio.duration) * 100;
        circle.style.left = percent + "%";
        seekbar.style.setProperty("--progress", percent + "%");

        songTime.innerText =
            `${formatTime(currentAudio.currentTime)} / ${formatTime(currentAudio.duration)}`;
    });

    // SIDEBAR
    const openSidebar = () => {
        sidebar.classList.remove("closed");
        sidebar.classList.add("active");
        document.body.style.overflow = window.innerWidth <= 1050 ? "hidden" : "";
        hamburger.setAttribute("aria-expanded", "true");
        libraryBtn?.setAttribute("aria-expanded", "true");
    };
    const closeSidebar = () => {
        sidebar.classList.remove("active");
        sidebar.classList.add("closed");
        document.body.style.overflow = "";
        hamburger.setAttribute("aria-expanded", "false");
        libraryBtn?.setAttribute("aria-expanded", "false");
    };

    if (window.innerWidth > 1050) sidebar.classList.add("active");

    hamburger.addEventListener("click", openSidebar);
    closeBtn.addEventListener("click", closeSidebar);
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") closeSidebar();
    });
}

main();


