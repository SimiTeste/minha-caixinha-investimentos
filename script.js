// --- BANCO DE DADOS LOCAL ---
let saldoCaixinha = parseFloat(localStorage.getItem('saldo_caixinha')) || 0.00;
let valorMeta = parseFloat(localStorage.getItem('valor_meta_caixinha')) || 1000.00;
let historicoMovimentacoes = JSON.parse(localStorage.getItem('historico_caixinha')) || [];
let nomeUsuario = localStorage.getItem('nome_usuario') || '';
let meuGrafico = null; // CORRIGIDO: Declarando a variável global do gráfico

// Elementos da página
const elSaldo = document.getElementById('saldo-caixinha');
const elSaudacao = document.getElementById('saudacao-usuario');
const inputCdi = document.getElementById('input-cdi');
const inputValor = document.getElementById('valor-movimentacao');
const inputDescricao = document.getElementById('descricao-movimentacao');
const btnGuardar = document.getElementById('btn-guardar');
const btnRetirar = document.getElementById('btn-retirar');
const containerHistorico = document.getElementById('lista-movimentacoes');

const btnSimular = document.getElementById('btn-simular');
const painelRendimento = document.getElementById('painel-detalhes-rendimento');

// Elementos da Tabela de Rendimentos de Longo Prazo
const elRend1m = document.getElementById('rend-1m');
const elTotal1m = document.getElementById('total-1m');
const elRend6m = document.getElementById('rend-6m');
const elTotal6m = document.getElementById('total-6m');
const elRend12m = document.getElementById('rend-12m');
const elTotal12m = document.getElementById('total-12m');

// Elementos da Meta e Conquistas
const inputMetaValor = document.getElementById('input-meta-valor');
const barraProgresso = document.getElementById('barra-progresso-preenchimento');
const textoPorcentagemMeta = document.getElementById('texto-porcentagem-meta');
const elFraseConquista = document.getElementById('frase-conquista');
const btnResetarApp = document.getElementById('btn-resetar-app');

const modalOnboarding = document.getElementById('modal-onboarding');
const inputNomeUsuario = document.getElementById('input-nome-usuario');
const btnSalvarNome = document.getElementById('btn-salvar-nome');

function formatarReal(valor) {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function aplicarMascaraMoeda(e) {
    let valor = e.target.value.replace(/\D/g, "");
    if (valor.length > 9) valor = valor.slice(0, 9);
    valor = (valor / 100).toFixed(2) + "";
    valor = valor.replace(".", ",").replace(/(\d)(?=(\d{3})+(?!\d))/g, "$1.");
    e.target.value = "R$ " + valor;
}

function converterParaNumero(valorTexto) {
    let limpo = valorTexto.replace("R$", "").replace(/\./g, "").replace(",", ".").trim();
    return parseFloat(limpo) || 0;
}

// Atualiza a barra e injeta o sistema de conquistas por metas
function atualizarBarraMeta() {
    let porcentagem = (saldoCaixinha / valorMeta) * 100;
    if (porcentagem > 100) porcentagem = 100;
    if (porcentagem < 0 || isNaN(porcentagem)) porcentagem = 0;

    barraProgresso.style.width = `${porcentagem}%`;
    textoPorcentagemMeta.textContent = `${porcentagem.toFixed(0)}% alcançado da meta de ${formatarReal(valorMeta)}`;
    
    // Sistema de Conquistas Dinâmico (Gamificação)
    if (saldoCaixinha === 0) {
        elFraseConquista.textContent = "Sua caixinha está vazia. Que tal dar o primeiro passo? 🎯";
        elFraseConquista.style.color = "#64748b";
        barraProgresso.style.backgroundColor = "#10b981";
    } else if (porcentagem < 20) {
        elFraseConquista.textContent = "Excelente começo! O importante é a constância. 🌱";
        elFraseConquista.style.color = "#0284c7";
        barraProgresso.style.backgroundColor = "#10b981";
    } else if (porcentagem >= 20 && porcentagem < 50) {
        elFraseConquista.textContent = "Olha só! Seu patrimônio já está ganhando corpo. 📈";
        elFraseConquista.style.color = "#0284c7";
        barraProgresso.style.backgroundColor = "#10b981";
    } else if (porcentagem >= 50 && porcentagem < 80) {
        elFraseConquista.textContent = "Metade já foi! Você está muito perto do seu alvo! 🚀";
        elFraseConquista.style.color = "#0f766e"; 
        barraProgresso.style.backgroundColor = "#0d9488";
    } else if (porcentagem >= 80 && porcentagem < 100) {
        elFraseConquista.textContent = "Falta muito pouco! Reta final para a vitória! 🏆";
        elFraseConquista.style.color = "#b45309";
        barraProgresso.style.backgroundColor = "#f59e0b";
    } else if (porcentagem >= 100) {
        elFraseConquista.textContent = "Parabéns! Meta 100% alcançada! Você é fera! 🎉👑";
        elFraseConquista.style.color = "#047857";
        barraProgresso.style.backgroundColor = "#059669"; 
    }
}

function verificarPrimeiroAcesso() {
    if (!nomeUsuario) {
        modalOnboarding.classList.remove('escondido');
    } else {
        elSaudacao.textContent = `Olá, ${nomeUsuario}!`;
    }
}

btnSalvarNome.addEventListener('click', () => {
    const nomeDigitado = inputNomeUsuario.value.trim();
    if (nomeDigitado === '') {
        alert('Por favor, insira seu nome para continuar!');
        return;
    }
    nomeUsuario = nomeDigitado;
    localStorage.setItem('nome_usuario', nomeUsuario);
    elSaudacao.textContent = `Olá, ${nomeUsuario}!`;
    modalOnboarding.classList.add('escondido');
});

// Função que calcula juros compostos para múltiplos prazos com IR regressivo
function calcularRendimentoLongoPrazo() {
    let porcentagemCDI = parseFloat(inputCdi.value);
    if (isNaN(porcentagemCDI) || porcentagemCDI <= 0) porcentagemCDI = 100;

    const taxaBaseCDIMensal = 0.0085; 
    const taxaAjustadaMensal = taxaBaseCDIMensal * (porcentagemCDI / 100);

    function simularPrazo(meses, aliquotaIR) {
        const montanteBruto = saldoCaixinha * Math.pow((1 + taxaAjustadaMensal), meses);
        const rendimentoBruto = montanteBruto - saldoCaixinha;
        const impostoDeRenda = rendimentoBruto * aliquotaIR;
        const rendimentoLiquido = rendimentoBruto - impostoDeRenda;
        const montanteLiquido = saldoCaixinha + rendimentoLiquido;

        return {
            rendimento: rendimentoLiquido,
            total: montanteLiquido
        };
    }

    const resultado1m = simularPrazo(1, 0.225);
    const resultado6m = simularPrazo(6, 0.20);
    const resultado12m = simularPrazo(12, 0.175);

    elRend1m.textContent = formatarReal(resultado1m.rendimento);
    elTotal1m.textContent = formatarReal(resultado1m.total);

    elRend6m.textContent = formatarReal(resultado6m.rendimento);
    elTotal6m.textContent = formatarReal(resultado6m.total);

    elRend12m.textContent = formatarReal(resultado12m.rendimento);
    elTotal12m.textContent = formatarReal(resultado12m.total);
}

function atualizarPainel() {
    elSaldo.textContent = formatarReal(saldoCaixinha);
    calcularRendimentoLongoPrazo();
    atualizarBarraMeta();
    atualizarGraficoGastos(); // CORRIGIDO: Atualiza o gráfico sempre que houver alteração de saldo ou novos gastos
    
    localStorage.setItem('saldo_caixinha', saldoCaixinha);
    localStorage.setItem('valor_meta_caixinha', valorMeta);
    localStorage.setItem('historico_caixinha', JSON.stringify(historicoMovimentacoes));
    
    inputValor.value = 'R$ 0,00';
    inputDescricao.value = '';
}

function adicionarCardNaTela(mov) {
    const listaVazia = containerHistorico.querySelector('.lista-vazia');
    if (listaVazia) listaVazia.remove();

    const card = document.createElement('div');
    card.classList.add('card-movimentacao', mov.tipo);

    card.innerHTML = `
        <div class="info-mov">
            <span class="desc">${mov.descricao}</span>
            <span class="tipo-tag">${mov.tipo === 'investimento' ? 'Investimento / Entrada' : 'Retirada / Gasto'}</span>
        </div>
        <span class="valor-mov ${mov.tipo === 'investimento' ? 'positivo' : 'negativo'}">
            ${mov.tipo === 'investimento' ? '+' : '-'} ${formatarReal(mov.valor)}
        </span>
    `;

    containerHistorico.insertBefore(card, containerHistorico.firstChild);
}

inputValor.addEventListener('input', aplicarMascaraMoeda);
inputMetaValor.addEventListener('input', aplicarMascaraMoeda);

inputMetaValor.addEventListener('blur', () => {
    valorMeta = converterParaNumero(inputMetaValor.value);
    if(valorMeta <= 0) valorMeta = 1.00;
    atualizarPainel();
    inputMetaValor.value = formatarReal(valorMeta);
});

inputCdi.addEventListener('input', () => {
    calcularRendimentoLongoPrazo();
});

btnSimular.addEventListener('click', () => {
    painelRendimento.classList.toggle('escondido');
    btnSimular.textContent = painelRendimento.classList.contains('escondido') 
        ? "📊 Ver Projeções de Rendimento Líquido" 
        : "🔼 Ocultar Projeções";
});

btnGuardar.addEventListener('click', () => {
    const valor = converterParaNumero(inputValor.value);
    const descricao = inputDescricao.value.trim() || 'Aporte';

    if (valor <= 0) {
        alert('Digite um valor válido.');
        return;
    }

    saldoCaixinha += valor;
    const novaMov = { tipo: 'investimento', valor: valor, descricao: descricao };
    historicoMovimentacoes.push(novaMov);
    adicionarCardNaTela(novaMov);
    atualizarPainel();
});

btnRetirar.addEventListener('click', () => {
    const valor = converterParaNumero(inputValor.value);
    const descricao = inputDescricao.value.trim() || 'Gasto';

    if (valor <= 0) {
        alert('Digite um valor válido.');
        return;
    }

    if (valor > saldoCaixinha) {
        alert('Saldo insuficiente na caixinha!');
        return;
    }

    saldoCaixinha -= valor;
    const novaMov = { tipo: 'gasto', valor: valor, descricao: descricao };
    historicoMovimentacoes.push(novaMov);
    adicionarCardNaTela(novaMov);
    atualizarPainel();
});

btnResetarApp.addEventListener('click', () => {
    if(confirm("Tem certeza que deseja apagar todo o seu histórico, saldo e nome cadastrado? Essa ação não pode ser desfeita.")) {
        localStorage.clear();
        window.location.reload();
    }
});

// Lógica de Renderização do Gráfico Chart.js
function atualizarGraficoGastos() {
    const container = document.querySelector('.canvas-container');
    if (!container) return; // Proteção caso o HTML não tenha o container ainda
    
    const gastos = historicoMovimentacoes.filter(mov => mov.tipo === 'gasto');
    
    if (gastos.length === 0) {
        const pGrafico = document.querySelector('.grafico-section');
        if (pGrafico) pGrafico.style.display = 'none';
        if (meuGrafico) {
            meuGrafico.destroy();
            meuGrafico = null;
        }
        return;
    }

    const pGrafico = document.querySelector('.grafico-section');
    if (pGrafico) pGrafico.style.display = 'block';

    const resumoGastos = {};
    gastos.forEach(g => {
        const desc = g.descricao.trim() || 'Outros';
        resumoGastos[desc] = (resumoGastos[desc] || 0) + g.valor;
    });

    const labels = Object.keys(resumoGastos);
    const dados = Object.values(resumoGastos);

    container.innerHTML = '<canvas id="graficoGastos"></canvas>';
    const ctx = document.getElementById('graficoGastos').getContext('2d');

    meuGrafico = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: dados,
                backgroundColor: [
                    '#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6'
                ],
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        boxWidth: 12,
                        font: { size: 11 }
                    }
                }
            }
        }
    });
}

// --- INICIALIZAÇÃO DA PÁGINA ---
elSaldo.textContent = formatarReal(saldoCaixinha);
inputMetaValor.value = formatarReal(valorMeta);
calcularRendimentoLongoPrazo();
atualizarBarraMeta();
historicoMovimentacoes.forEach(mov => adicionarCardNaTela(mov));
atualizarGraficoGastos(); // CORRIGIDO: Renderiza o gráfico com dados do localStorage no carregamento inicial
verificarPrimeiroAcesso();