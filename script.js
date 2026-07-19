/* ==========================================================================
   ESTADO GLOBAL
   ========================================================================== */
let zIndex = 100;
let currentWindow = null;
let offsetX = 0;
let offsetY = 0;

let isPlaying = false;
let currentTrack = 0;

const audioPlayer = document.getElementById('audioPlayer'); // ainda não existe no HTML (ver observações)
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

const tracks = [
    { title: 'Esperanza - Hermanos Gutierrez', src: 'assets/music/music.mpeg' },
    { title: 'Take My Soul - Thievery Corporation', src: 'assets/music/music2.mp3' },
    { title: 'Time is The Enemy - Quantic', src: 'assets/music/music3.mp3' }
];

// O HTML usa nomes de janela que não batem 1:1 com os IDs das divs.
// Ex: o ícone "Redes Sociais" chama openWindow('social'), mas a div é id="contact".
// Este mapa resolve esses casos sem precisar mexer no HTML.
const ID_ALIASES = {
    social: 'contact'
};

/* ==========================================================================
   BOOT SCREEN
   ========================================================================== */
function initBootScreen() {
    const bootScreen = document.querySelector('.boot-screen');
    const loadingProgress = document.querySelector('.loading-progress');
    if (!bootScreen) return;

    if (loadingProgress) {
        loadingProgress.style.width = '0%';
        requestAnimationFrame(() => {
            loadingProgress.style.transition = 'width 1.8s ease-in-out';
            loadingProgress.style.width = '100%';
        });
    }

    setTimeout(() => {
        bootScreen.style.transition = 'opacity 0.5s ease';
        bootScreen.style.opacity = '0';
        setTimeout(() => {
            bootScreen.style.display = 'none';
        }, 500);
    }, 2200);
}

/* ==========================================================================
   SONS (efeitos sonoros via Web Audio API)
   ========================================================================== */
function playTone(freqStart, freqEnd, duration, volume = 0.2) {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.setValueAtTime(freqStart, audioContext.currentTime);
    if (freqEnd !== freqStart) {
        oscillator.frequency.exponentialRampToValueAtTime(freqEnd, audioContext.currentTime + duration);
    }
    gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
}

function playClickSound() {
    playTone(800, 800, 0.1, 0.3);
}

function playOpenSound() {
    playTone(400, 800, 0.2);
}

function playCloseSound() {
    playTone(800, 200, 0.15);
}

/* ==========================================================================
   RELÓGIO
   ========================================================================== */
function updateClock() {
    const clockEl = document.getElementById('clock');
    if (!clockEl) return;
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    clockEl.textContent = `${hours}:${minutes}`;
}

/* ==========================================================================
   JANELAS (abrir, fechar, arrastar, trazer para frente)
   ========================================================================== */

// Resolve o id chamado pelo HTML (ex: 'about', 'social') para o elemento real,
// testando tanto o padrão "window-<id>" quanto o id puro, e aplicando o alias.
function resolveWindowElement(id) {
    const realId = ID_ALIASES[id] || id;
    return document.getElementById(`window-${realId}`) || document.getElementById(realId);
}

function openWindow(id) {
    const windowEl = resolveWindowElement(id);
    if (!windowEl) {
        console.warn(`[openWindow] Janela "${id}" não encontrada no HTML.`);
        return;
    }
    playOpenSound();
    windowEl.classList.remove('closing');
    windowEl.classList.add('active');
    bringToFront(windowEl);
}

function closeWindow(id) {
    const windowEl = resolveWindowElement(id);
    if (!windowEl) {
        console.warn(`[closeWindow] Janela "${id}" não encontrada no HTML.`);
        return;
    }
    playCloseSound();
    windowEl.classList.add('closing');
    setTimeout(() => {
        windowEl.classList.remove('active', 'closing');
    }, 300);
}

// Usado pelos itens do menu Iniciar: abre a janela e fecha o menu.
function openWindowFromMenu(id) {
    openWindow(id);
    const menu = document.getElementById('start-menu');
    if (menu) menu.classList.remove('active');
}

function bringToFront(windowEl) {
    windowEl.style.zIndex = ++zIndex;
}

function initWindowDragging() {
    document.querySelectorAll('.title-bar').forEach(titleBar => {
        titleBar.addEventListener('mousedown', function (e) {
            // Não arrasta se o clique foi em um botão (fechar, etc.)
            if (e.target.tagName === 'BUTTON') return;

            currentWindow = this.closest('.window');
            if (!currentWindow) return;

            currentWindow.style.position = 'absolute';
            const rect = currentWindow.getBoundingClientRect();
            offsetX = e.clientX - rect.left;
            offsetY = e.clientY - rect.top;

            bringToFront(currentWindow);
        });
    });

    document.addEventListener('mousemove', function (e) {
        if (currentWindow) {
            currentWindow.style.left = (e.clientX - offsetX) + 'px';
            currentWindow.style.top = (e.clientY - offsetY) + 'px';
        }
    });

    document.addEventListener('mouseup', function () {
        currentWindow = null;
    });
}

function initWindowFocus() {
    document.querySelectorAll('.window').forEach(win => {
        win.addEventListener('mousedown', function () {
            bringToFront(this);
        });
    });
}

function initIconSounds() {
    // Os ícones já abrem a janela via onclick no HTML; aqui só adicionamos o som de clique.
    document.querySelectorAll('.icon').forEach(icon => {
        icon.addEventListener('click', function () {
            playClickSound();
        });
    });
}

/* ==========================================================================
   MENU INICIAR
   ========================================================================== */
function toggleStartMenu() {
    playClickSound();
    const menu = document.getElementById('start-menu');
    if (menu) menu.classList.toggle('active');
}

function initStartMenuOutsideClick() {
    document.addEventListener('click', function (e) {
        const startMenu = document.getElementById('start-menu');
        const startButton = document.querySelector('.start-button');
        if (!startMenu || !startButton) return;

        if (!startMenu.contains(e.target) && !startButton.contains(e.target)) {
            startMenu.classList.remove('active');
        }
    });
}

/* ==========================================================================
   LINKS SOCIAIS
   ========================================================================== */
function openLink(url) {
    playClickSound();
    window.open(url, '_blank');
}

/* ==========================================================================
   ABAS (TABS) — usado na janela de Habilidades
   ========================================================================== */
function switchTab(tabId, evt) {
    playClickSound();
    const e = evt || window.event; // suporta o onclick="switchTab('id')" sem passar o event

    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });

    if (e && e.target) e.target.classList.add('active');
    const tabEl = document.getElementById(tabId);
    if (tabEl) tabEl.classList.add('active');
}

/* ==========================================================================
   PLAYER DE MÚSICA
   (a janela do player ainda não existe neste HTML — funções prontas para
   quando a janela "window-music" com os elementos abaixo for adicionada)
   ========================================================================== */
function isPlayable(src) {
    const ext = src.split('.').pop().toLowerCase();
    const a = document.createElement('audio');
    if (ext === 'mp3') return !!a.canPlayType('audio/mpeg');
    if (ext === 'ogg' || ext === 'oga') return !!a.canPlayType('audio/ogg; codecs="vorbis"');
    if (ext === 'wav') return !!a.canPlayType('audio/wav; codecs="1"');
    return true;
}

function loadTrack(index) {
    if (!audioPlayer) return;
    currentTrack = ((index % tracks.length) + tracks.length) % tracks.length;
    const t = tracks[currentTrack];
    const titleEl = document.getElementById('track-title');
    if (titleEl) titleEl.textContent = `♫ ${t.title} ♫`;
    audioPlayer.src = t.src;
    audioPlayer.load();
}

function togglePlay() {
    if (!audioPlayer) return;
    playClickSound();
    const playBtn = document.getElementById('play-btn');
    const equalizer = document.getElementById('equalizer');

    if (audioPlayer.paused) {
        audioPlayer.play();
        isPlaying = true;
        if (playBtn) playBtn.textContent = '⏸';
        if (equalizer) equalizer.classList.remove('paused');
    } else {
        audioPlayer.pause();
        isPlaying = false;
        if (playBtn) playBtn.textContent = '▶';
        if (equalizer) equalizer.classList.add('paused');
    }
}

function nextTrack() {
    if (!audioPlayer) return;
    playClickSound();
    loadTrack(currentTrack + 1);
    if (!audioPlayer.paused) audioPlayer.play();
}

function previousTrack() {
    if (!audioPlayer) return;
    playClickSound();
    loadTrack(currentTrack - 1);
    if (!audioPlayer.paused) audioPlayer.play();
}

function initAudioPlayer() {
    if (!audioPlayer) return; // janela de música ainda não existe no HTML

    audioPlayer.volume = 0.7;
    audioPlayer.addEventListener('ended', nextTrack);

    const volSlider = document.getElementById('volume');
    if (volSlider) {
        audioPlayer.volume = volSlider.value / 100;
        volSlider.addEventListener('input', function (e) {
            audioPlayer.volume = e.target.value / 100;
        });
    }

    loadTrack(0);
}

/* ==========================================================================
   INICIALIZAÇÃO
   ========================================================================== */
function init() {
    initBootScreen();

    updateClock();
    setInterval(updateClock, 1000);

    initWindowDragging();
    initWindowFocus();
    initIconSounds();
    initStartMenuOutsideClick();
    initAudioPlayer();
}

document.addEventListener('DOMContentLoaded', init);