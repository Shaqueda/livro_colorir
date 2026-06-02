// Estado da Aplicação
let currentPage = 0;
const totalPages = 4; // Capa (0) + 3 páginas de desenhos (1, 2, 3)

// Seletores DOM
const slides = document.querySelectorAll('.page-slide');
const dots = document.querySelectorAll('.indicator-dot');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const friendNameInput = document.getElementById('friend-name');
const mainTitle = document.getElementById('main-title');
const coverTitle = document.getElementById('cover-title');

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    updateNavigation();
    setupNameSync();
});

// Navegação por setas (Anterior / Próxima)
function navigatePage(direction) {
    const targetPage = currentPage + direction;
    if (targetPage >= 0 && targetPage < totalPages) {
        goToPage(targetPage);
    } else if (targetPage === totalPages) {
        // Se ultrapassar a última página, volta para o início (capa)
        goToPage(0);
    }
}

// Ir para uma página específica
function goToPage(pageIndex) {
    if (pageIndex === currentPage) return;
    
    currentPage = pageIndex;

    // Toca o som sintético de folhear papel
    playPageFlipSound();

    // Aplica as classes de animação nos slides
    slides.forEach((slide, idx) => {
        slide.classList.remove('active', 'flipped');
        
        if (idx === currentPage) {
            slide.classList.add('active');
        } else if (idx < currentPage) {
            // Efeito de página folheada para a esquerda
            slide.classList.add('flipped');
        }
    });

    // Atualiza os indicadores (bolinhas)
    dots.forEach((dot, idx) => {
        if (idx === currentPage) {
            dot.classList.add('active');
        } else {
            dot.classList.remove('active');
        }
    });

    updateNavigation();
}

// Atualiza o estado dos botões de navegação
function updateNavigation() {
    // Se estiver na capa
    if (currentPage === 0) {
        prevBtn.disabled = true;
        nextBtn.innerHTML = `
            Abrir Livro
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
        `;
    } else {
        prevBtn.disabled = false;
        
        // Se estiver no último slide (Página 2)
        if (currentPage === totalPages - 1) {
            nextBtn.innerHTML = `
                Início
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
            `;
        } else {
            nextBtn.innerHTML = `
                Próxima
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
            `;
        }
    }
}

// Sincroniza o nome digitado com o rodapé de impressão e capa
function setupNameSync() {
    const statsFriendName = document.getElementById('stats-friend-name');
    const updatePrintTexts = () => {
        const name = friendNameInput.value.trim() || "Letycia";
        
        // Atualiza dinamicamente o cabeçalho/capa se digitado algo
        if (friendNameInput.value.trim()) {
            mainTitle.textContent = `Livro da ${name}`;
            coverTitle.textContent = `Livro de Colorir da ${name}`;
            if (statsFriendName) statsFriendName.textContent = name;
        } else {
            mainTitle.textContent = "Um Dia no Limoeiro";
            coverTitle.textContent = "Livro de Colorir";
            if (statsFriendName) statsFriendName.textContent = "Letycia";
        }
    };

    // Chamada inicial
    updatePrintTexts();

    // Adiciona escuta de eventos para digitação
    friendNameInput.addEventListener('input', updatePrintTexts);
}

// Aciona a caixa de diálogo de impressão do navegador
function printCurrentPage() {
    window.print();
}

// ==========================================================================
// Sintetizador de Som de Folhear Papel (Web Audio API)
// ==========================================================================
function playPageFlipSound() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        
        // 0.35 segundos de duração do som do atrito
        const bufferSize = audioCtx.sampleRate * 0.35;
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        
        // Preenche o buffer com ruído branco (base do som do papel)
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        // Criar nó de fonte de áudio
        const noiseSource = audioCtx.createBufferSource();
        noiseSource.buffer = buffer;
        
        // Filtro Bandpass para simular a ressonância da folha de papel física
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 4.0; // Foco moderadamente nítido na banda central
        
        // Varia a frequência do filtro rapidamente imitando o deslizar e atrito da folha
        filter.frequency.setValueAtTime(550, audioCtx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(1500, audioCtx.currentTime + 0.12);
        filter.frequency.exponentialRampToValueAtTime(350, audioCtx.currentTime + 0.35);
        
        // Envelope de Ganho (Subida rápida no atrito e queda exponencial no folhear)
        const gainNode = audioCtx.createGain();
        gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.25, audioCtx.currentTime + 0.04);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
        
        // Conexões
        noiseSource.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        // Iniciar
        noiseSource.start();
        noiseSource.stop(audioCtx.currentTime + 0.35);
    } catch (e) {
        console.warn("Web Audio API bloqueada ou não suportada no navegador:", e);
    }
}
