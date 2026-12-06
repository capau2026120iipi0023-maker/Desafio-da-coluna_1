
const LINHAS = 10;
const COLUNAS = 6;

const cores = [
    "rosa",
    "azul",
    "verde",
    "amarelo",
    "roxo",
    "laranja"
];

const CHAVE_RANKING = "desafioColunasRanking";

let tabuleiro = [];
let blocoAtual = null;

let pontuacao = 0;
let velocidade = 1;
let nivel = 1;

let intervalo = null;
let jogoAtivo = false;
let jogoPausado = false;
let pontuacaoSalva = false;

let nomeJogador = "";
let origemRanking = "inicio";

const elementoTabuleiro = document.getElementById("tabuleiro");
const elementoPontuacao = document.getElementById("pontuacao");
const elementoVelocidade = document.getElementById("velocidade");
const elementoNivel = document.getElementById("nivel");

const telaInicial = document.getElementById("tela-inicial");
const telaPausa = document.getElementById("tela-pausa");
const telaFim = document.getElementById("tela-fim");
const telaRanking = document.getElementById("tela-ranking");

const botaoPausa = document.getElementById("botao-pausa");

const campoNome = document.getElementById("nome-jogador");
const erroNome = document.getElementById("erro-nome");

const elementoNomeExibido = document.getElementById("nome-exibido");

// Cria o tabuleiro vazio
function criarTabuleiro() {
    tabuleiro = [];

    for (let linha = 0; linha < LINHAS; linha++) {
        tabuleiro.push(Array(COLUNAS).fill(null));
    }
}

// Sorteia uma cor
function sortearCor() {
    const indice = Math.floor(Math.random() * cores.length);
    return cores[indice];
}

// Cria um bloco em uma coluna disponível
function criarBloco() {

    // Descobre quais colunas ainda possuem espaço na entrada
    const colunasDisponiveis = [];

    for (let coluna = 0; coluna < COLUNAS; coluna++) {
        if (tabuleiro[0][coluna] === null) {
            colunasDisponiveis.push(coluna);
        }
    }

    // Se nenhuma coluna estiver livre, termina o jogo
    if (colunasDisponiveis.length === 0) {
        encerrarJogo();
        return;
    }

    // Escolhe aleatoriamente uma das colunas disponíveis
    const indice = Math.floor(
        Math.random() * colunasDisponiveis.length
    );

    const colunaEscolhida = colunasDisponiveis[indice];

    blocoAtual = {
        x: colunaEscolhida,
        y: 0,
        cor: sortearCor()
    };

    desenharTabuleiro();
}

// Desenha o tabuleiro
function desenharTabuleiro() {

    elementoTabuleiro.innerHTML = "";

    for (let linha = 0; linha < LINHAS; linha++) {

        for (let coluna = 0; coluna < COLUNAS; coluna++) {

            const celula = document.createElement("div");
            celula.classList.add("celula");

            let cor = tabuleiro[linha][coluna];

            if (
                blocoAtual &&
                blocoAtual.x === coluna &&
                blocoAtual.y === linha
            ) {
                cor = blocoAtual.cor;
            }

            if (cor) {
                const bloco = document.createElement("div");
                bloco.className = `bloco ${cor}`;

                celula.appendChild(bloco);
            }

            elementoTabuleiro.appendChild(celula);
        }
    }
}

// Verifica se o bloco pode ocupar uma posição
function podeMover(x, y) {

    if (x < 0 || x >= COLUNAS) return false;
    if (y >= LINHAS) return false;

    if (y >= 0 && tabuleiro[y][x] !== null) {
        return false;
    }

    return true;
}

// Movimenta o bloco para os lados
function moverBloco(direcao) {

    if (!jogoAtivo || jogoPausado || !blocoAtual) return;

    const novaColuna = blocoAtual.x + direcao;

    if (podeMover(novaColuna, blocoAtual.y)) {

        blocoAtual.x = novaColuna;

        desenharTabuleiro();
    }
}

// Faz o bloco descer
function descerBloco() {

    if (!jogoAtivo || jogoPausado || !blocoAtual) return;

    if (podeMover(blocoAtual.x, blocoAtual.y + 1)) {

        blocoAtual.y++;

        desenharTabuleiro();

    } else {

        fixarBloco();
    }
}

// Fixa o bloco no tabuleiro
function fixarBloco() {

    if (!blocoAtual) return;

    tabuleiro[blocoAtual.y][blocoAtual.x] = blocoAtual.cor;

    blocoAtual = null;

    verificarCombinacoes();

    if (jogoAtivo) {
        criarBloco();
    }
}

// Procura grupos de três ou mais blocos conectados
function encontrarGrupos() {

    const visitados = new Set();
    const grupos = [];

    for (let linha = 0; linha < LINHAS; linha++) {

        for (let coluna = 0; coluna < COLUNAS; coluna++) {

            const cor = tabuleiro[linha][coluna];
            const inicio = `${linha},${coluna}`;

            if (!cor || visitados.has(inicio)) continue;

            const grupo = [];
            const fila = [[linha, coluna]];

            visitados.add(inicio);

            while (fila.length > 0) {

                const [l, c] = fila.shift();

                grupo.push([l, c]);

                const vizinhos = [
                    [l - 1, c],
                    [l + 1, c],
                    [l, c - 1],
                    [l, c + 1]
                ];

                for (const [nl, nc] of vizinhos) {

                    if (
                        nl < 0 || nl >= LINHAS ||
                        nc < 0 || nc >= COLUNAS
                    ) {
                        continue;
                    }

                    const chave = `${nl},${nc}`;

                    if (
                        !visitados.has(chave) &&
                        tabuleiro[nl][nc] === cor
                    ) {
                        visitados.add(chave);
                        fila.push([nl, nc]);
                    }
                }
            }

            if (grupo.length >= 3) {
                grupos.push(...grupo);
            }
        }
    }

    return grupos;
}

// Faz os blocos descerem para preencher os espaços
function aplicarGravidade() {

    for (let coluna = 0; coluna < COLUNAS; coluna++) {

        const blocos = [];

        for (let linha = LINHAS - 1; linha >= 0; linha--) {

            if (tabuleiro[linha][coluna] !== null) {
                blocos.push(tabuleiro[linha][coluna]);
            }
        }

        for (let linha = LINHAS - 1; linha >= 0; linha--) {

            tabuleiro[linha][coluna] =
                blocos[LINHAS - 1 - linha] || null;
        }
    }
}

// Verifica e elimina as combinações
function verificarCombinacoes() {

    let grupos = encontrarGrupos();

    while (grupos.length > 0) {

        for (const [linha, coluna] of grupos) {
            tabuleiro[linha][coluna] = null;
        }

        pontuacao += grupos.length * 10;

        aplicarGravidade();

        // Verifica se novas combinações apareceram
        grupos = encontrarGrupos();
    }

    atualizarInformacoes();
    desenharTabuleiro();
}

// Atualiza pontuação, nível e velocidade
function atualizarInformacoes() {

    elementoPontuacao.textContent = pontuacao;

    const novoNivel = 1 + Math.floor(pontuacao / 100);
    const novaVelocidade = 1 + Math.floor(pontuacao / 60);

    const velocidadeMudou = novaVelocidade !== velocidade;

    nivel = novoNivel;
    velocidade = novaVelocidade;

    elementoNivel.textContent = nivel;
    elementoVelocidade.textContent = velocidade;

    if (velocidadeMudou && jogoAtivo && !jogoPausado) {
        iniciarIntervalo();
    }
}

// Inicia a queda automática
function iniciarIntervalo() {

    clearInterval(intervalo);

    if (!jogoAtivo || jogoPausado) return;

    const tempo = Math.max(
        180,
        800 - (velocidade - 1) * 80
    );

    intervalo = setInterval(descerBloco, tempo);
}

// Inicia uma partida
function iniciarJogo() {

    // Obtém o nome digitado
    const nomeDigitado = campoNome.value.trim();

    if (!nomeJogador) {
        if (nomeDigitado.length === 0) {
            erroNome.textContent = "Digite seu nome para começar.";
            campoNome.focus();
            return;
        }

        nomeJogador = nomeDigitado.slice(0, 18);
    }

    clearInterval(intervalo);

    pontuacao = 0;
    velocidade = 1;
    nivel = 1;

    jogoAtivo = true;
    jogoPausado = false;
    pontuacaoSalva = false;

    blocoAtual = null;

    criarTabuleiro();

    elementoPontuacao.textContent = 0;
    elementoVelocidade.textContent = 1;
    elementoNivel.textContent = 1;

    elementoNomeExibido.textContent = nomeJogador;

    telaInicial.classList.add("escondido");
    telaPausa.classList.add("escondido");
    telaFim.classList.add("escondido");
    telaRanking.classList.add("escondido");

    botaoPausa.disabled = false;
    botaoPausa.textContent = "Ⅱ  Pausar jogo";

    criarBloco();
    iniciarIntervalo();
}

// Recupera o ranking salvo no navegador
function obterRanking() {

    try {
        const dados = localStorage.getItem(CHAVE_RANKING);

        return dados ? JSON.parse(dados) : [];

    } catch (erro) {

        console.error("Não foi possível ler o ranking:", erro);
        return [];
    }
}

// Salva a pontuação uma única vez por partida
function salvarPontuacao() {

    if (pontuacaoSalva) return;

    pontuacaoSalva = true;

    const ranking = obterRanking();

    ranking.push({
        nome: nomeJogador,
        pontuacao: pontuacao,
        nivel: nivel,
        data: new Date().toISOString()
    });

    ranking.sort((a, b) => b.pontuacao - a.pontuacao);

    const melhoresResultados = ranking.slice(0, 10);

    try {
        localStorage.setItem(
            CHAVE_RANKING,
            JSON.stringify(melhoresResultados)
        );

    } catch (erro) {

        console.error("Não foi possível salvar o ranking:", erro);
    }
}

// Mostra o ranking na tela
function atualizarRanking() {

    const lista = document.getElementById("lista-ranking");

    lista.innerHTML = "";

    const ranking = obterRanking();

    if (ranking.length === 0) {

        const vazio = document.createElement("p");
        vazio.className = "ranking-vazio";
        vazio.textContent = "Ainda não existem pontuações. Seja o primeiro!";

        lista.appendChild(vazio);
        return;
    }

    ranking.forEach((jogador, indice) => {

        const item = document.createElement("div");
        item.className = "item-ranking";

        const posicao = document.createElement("span");
        posicao.className = "posicao-ranking";
        posicao.textContent = `${indice + 1}º`;

        const nome = document.createElement("span");
        nome.className = "nome-ranking";
        nome.textContent = jogador.nome;

        const pontos = document.createElement("span");
        pontos.className = "pontos-ranking";
        pontos.textContent = jogador.pontuacao;

        item.appendChild(posicao);
        item.appendChild(nome);
        item.appendChild(pontos);

        lista.appendChild(item);
    });
}

// Abre o ranking
function mostrarRanking(origem) {

    origemRanking = origem;

    telaInicial.classList.add("escondido");
    telaFim.classList.add("escondido");

    atualizarRanking();

    telaRanking.classList.remove("escondido");
}

// Fecha o ranking
function fecharRanking() {

    telaRanking.classList.add("escondido");

    if (origemRanking === "fim") {
        telaFim.classList.remove("escondido");
    } else {
        telaInicial.classList.remove("escondido");
    }
}

// Encerra a partida
function encerrarJogo() {

    if (!jogoAtivo) return;

    jogoAtivo = false;
    jogoPausado = false;

    clearInterval(intervalo);

    salvarPontuacao();

    document.getElementById("pontuacao-final").textContent = pontuacao;
    document.getElementById("nome-final").textContent = nomeJogador;

    botaoPausa.disabled = true;

    telaPausa.classList.add("escondido");
    telaFim.classList.remove("escondido");
}

// Pausa ou continua a partida
function alternarPausa() {

    if (!jogoAtivo) return;

    jogoPausado = !jogoPausado;

    if (jogoPausado) {

        clearInterval(intervalo);

        telaPausa.classList.remove("escondido");
        botaoPausa.textContent = "▶  Continuar";

    } else {

        telaPausa.classList.add("escondido");
        botaoPausa.textContent = "Ⅱ  Pausar jogo";

        iniciarIntervalo();
    }
}

// CONTROLES DO TECLADO
document.addEventListener("keydown", function(evento) {

    if (evento.key === "Enter" && !telaInicial.classList.contains("escondido")) {
        evento.preventDefault();
        iniciarJogo();
        return;
    }

    if (!jogoAtivo || jogoPausado) return;

    if (
        ["ArrowLeft", "ArrowRight", "ArrowDown"].includes(evento.key)
    ) {
        evento.preventDefault();
    }

    if (evento.key === "ArrowLeft") {
        moverBloco(-1);
    }

    if (evento.key === "ArrowRight") {
        moverBloco(1);
    }

    if (evento.key === "ArrowDown") {
        descerBloco();
    }
});

// CONTROLES DOS BOTÕES
document.getElementById("esquerda").addEventListener("click", () => {
    moverBloco(-1);
});

document.getElementById("direita").addEventListener("click", () => {
    moverBloco(1);
});

document.getElementById("baixo").addEventListener("click", () => {
    descerBloco();
});

// BOTÕES DE INÍCIO E REINÍCIO
document.getElementById("botao-iniciar").addEventListener("click", () => {

    nomeJogador = "";
    iniciarJogo();
});

document.getElementById("botao-reiniciar").addEventListener("click", () => {

    iniciarJogo();
});

// BOTÕES DE PAUSA
botaoPausa.addEventListener("click", alternarPausa);

document.getElementById("botao-continuar")
    .addEventListener("click", alternarPausa);

// BOTÕES DO RANKING
document.getElementById("botao-ranking-inicial")
    .addEventListener("click", () => {
        mostrarRanking("inicio");
    });

document.getElementById("botao-ranking-final")
    .addEventListener("click", () => {
        mostrarRanking("fim");
    });

document.getElementById("botao-fechar-ranking")
    .addEventListener("click", fecharRanking);

// LIMPA A MENSAGEM DE ERRO AO DIGITAR
campoNome.addEventListener("input", () => {
    erroNome.textContent = "";
});

// PREPARA O JOGO
criarTabuleiro();
desenharTabuleiro();
