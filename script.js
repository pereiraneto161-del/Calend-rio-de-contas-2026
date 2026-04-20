// ================= CONFIGURAÇÕES =================
// ANO FIXO: 2026
const ANO_ATUAL = 2026;

// Dias de vencimento
const DIAS_VENCIMENTO = {
    "Água": 10,
    "Gás": 12,
    "Luz": 15,
    "TV Sal": 5,
    "TV Quart": 5,
    "IPTU": 20,
    "Acordo": 30
};

// Meses do ano (Abril a Dezembro)
const MESES = ["Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

// Mapeamento de meses para números (Abril = 4)
const MESES_NUMERO = {
    "Abril": 4,
    "Maio": 5,
    "Junho": 6,
    "Julho": 7,
    "Agosto": 8,
    "Setembro": 9,
    "Outubro": 10,
    "Novembro": 11,
    "Dezembro": 12
};

// Valores padrão para Abril/2026
const VALORES_PADRAO = {
    "Água": 0,
    "Gás": 0,
    "Luz": 0,
    "TV Sal": 29.99,
    "TV Quart": 29.99,
    "IPTU": 73.53,
    "Acordo": 178.96
};

// Contas que exigem valor personalizado no pagamento
const CONTAS_COM_VARIAVEL = ["Água", "Gás", "Luz"];

// Estrutura principal
let contasData = {};
let relatorios = {};

// ================= PERSISTÊNCIA COM localStorage =================
function salvarDados() {
    const dados = {
        contasData: contasData,
        relatorios: relatorios,
        ano: ANO_ATUAL
    };
    localStorage.setItem("contasData2026", JSON.stringify(dados));
    console.log("Dados salvos com sucesso!");
}

function carregarDados() {
    const dadosSalvos = localStorage.getItem("contasData2026");
    if (dadosSalvos) {
        const dados = JSON.parse(dadosSalvos);
        // Verificar se os dados são do ano correto
        if (dados.ano === ANO_ATUAL) {
            contasData = dados.contasData;
            relatorios = dados.relatorios;
            console.log("Dados carregados com sucesso!");
            return true;
        }
    }
    return false;
}

// Obter data de vencimento como objeto Date
function getDataVencimentoObj(mes, nomeConta) {
    let dia = DIAS_VENCIMENTO[nomeConta];
    let mesNumero = MESES_NUMERO[mes];
    return new Date(ANO_ATUAL, mesNumero - 1, dia);
}

// Obter data de vencimento formatada
function getDataVencimentoFormatada(mes, nomeConta) {
    let data = getDataVencimentoObj(mes, nomeConta);
    return data.toLocaleDateString('pt-BR');
}

// Atualizar status baseado na data atual
function atualizarStatusPorData() {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    for (let mes of MESES) {
        for (let nome of Object.keys(DIAS_VENCIMENTO)) {
            let conta = contasData[mes][nome];
            
            // Se já está paga, mantém paga
            if (conta.status === "paga") continue;
            
            let dataVenc = getDataVencimentoObj(mes, nome);
            dataVenc.setHours(0, 0, 0, 0);
            
            // Lógica correta para 2026:
            // dataVencimento >= dataHoje = "em aberto"
            // dataVencimento < dataHoje = "em atraso"
            if (dataVenc >= hoje) {
                conta.status = "em aberto";
            } else {
                conta.status = "em atraso";
            }
        }
    }
}

// Inicializar dados (se não houver salvos)
function inicializarDados() {
    if (carregarDados()) {
        // Dados já carregados, apenas atualizar status
        atualizarStatusPorData();
        return;
    }
    
    // Criar estrutura nova para 2026
    for (let mes of MESES) {
        contasData[mes] = {};
        relatorios[mes] = [];
        for (let nome of Object.keys(DIAS_VENCIMENTO)) {
            let valorInicial = (mes === "Abril") ? (VALORES_PADRAO[nome] || 0) : 0;
            contasData[mes][nome] = {
                valor: valorInicial,
                status: "em aberta",
                dataPagamento: null,
                valorPago: null
            };
        }
    }
    atualizarStatusPorData();
    salvarDados();
}

// Variáveis para controle do pagamento
let pagamentoPendente = {
    mes: null,
    nomeConta: null,
    valorPadrao: null
};

// Abrir modal de pagamento
function abrirModalPagamento(mes, nomeConta, valorPadrao) {
    pagamentoPendente = { mes, nomeConta, valorPadrao };
    const modal = document.getElementById("modalPagamento");
    const titulo = document.getElementById("modalPagamentoTitulo");
    const input = document.getElementById("valorPago");
    
    titulo.innerHTML = `💰 Pagar ${nomeConta} - ${mes} ${ANO_ATUAL}`;
    input.value = valorPadrao > 0 ? valorPadrao : "";
    input.placeholder = valorPadrao > 0 ? `Valor sugerido: R$ ${valorPadrao.toFixed(2)}` : "Digite o valor pago (R$)";
    
    modal.style.display = "flex";
    input.focus();
}

// Confirmar pagamento
function confirmarPagamento() {
    const input = document.getElementById("valorPago");
    let valorPago = parseFloat(input.value);
    
    if (isNaN(valorPago) || valorPago <= 0) {
        alert("Por favor, digite um valor válido!");
        return;
    }
    
    const { mes, nomeConta, valorPadrao } = pagamentoPendente;
    const conta = contasData[mes][nomeConta];
    
    if (conta.status === "paga") {
        alert("Esta conta já foi paga!");
        fecharModalPagamento();
        return;
    }
    
    // Registrar pagamento
    const agora = new Date();
    const dataPagamento = agora.toLocaleDateString('pt-BR') + " às " + agora.toLocaleTimeString('pt-BR');
    
    conta.status = "paga";
    conta.dataPagamento = dataPagamento;
    conta.valorPago = valorPago;
    
    // Adicionar ao relatório
    relatorios[mes].push({
        nome: nomeConta,
        valorEsperado: valorPadrao,
        valorPago: valorPago,
        dataPagamento: dataPagamento,
        diaVencimento: DIAS_VENCIMENTO[nomeConta]
    });
    
    // Salvar automaticamente
    salvarDados();
    
    // Re-renderizar
    if (mesSelecionado === mes) {
        renderizarDetalhesMes(mes);
    }
    renderizarMeses();
    
    fecharModalPagamento();
    alert(`✅ ${nomeConta} paga com sucesso! Valor: R$ ${valorPago.toFixed(2)}`);
}

function fecharModalPagamento() {
    document.getElementById("modalPagamento").style.display = "none";
    pagamentoPendente = { mes: null, nomeConta: null, valorPadrao: null };
}

// Renderizar grade de meses
function renderizarMeses() {
    const grid = document.getElementById("mesesGrid");
    if (!grid) return;
    
    let html = "";
    for (let mes of MESES) {
        let contas = contasData[mes];
        let pagas = 0, abertas = 0, atraso = 0;
        
        for (let nome of Object.keys(contas)) {
            let status = contas[nome].status;
            if (status === "paga") pagas++;
            else if (status === "em atraso") atraso++;
            else abertas++;
        }
        
        let classeSelecionado = (mesSelecionado === mes) ? "selecionado" : "";
        html += `
            <div class="mes-card ${classeSelecionado}" data-mes="${mes}">
                <div class="mes-nome">${mes}</div>
                <div class="mes-resumo">
                    ✅ ${pagas} pagas | 🟡 ${abertas} | 🔴 ${atraso}
                </div>
            </div>
        `;
    }
    grid.innerHTML = html;
    
    document.querySelectorAll(".mes-card").forEach(card => {
        card.addEventListener("click", () => {
            let mes = card.dataset.mes;
            selecionarMes(mes);
        });
    });
}

let mesSelecionado = null;

function selecionarMes(mes) {
    mesSelecionado = mes;
    renderizarMeses();
    renderizarDetalhesMes(mes);
}

function renderizarDetalhesMes(mes) {
    const area = document.getElementById("detalhesArea");
    if (!area) return;
    
    atualizarStatusPorData();
    let contasDoMes = contasData[mes];
    let contasLista = Object.keys(contasDoMes);
    
    let totalGasto = 0;
    let html = `
        <div class="detalhes-header">
            <span class="detalhes-titulo">📆 ${mes} ${ANO_ATUAL}</span>
            <button class="btn-fechar" id="btnFecharDetalhes">✕ Fechar</button>
        </div>
        <div class="contas-lista">
    `;
    
    for (let nome of contasLista) {
        let conta = contasDoMes[nome];
        let valor = conta.valor;
        let status = conta.status;
        let diaVenc = DIAS_VENCIMENTO[nome];
        let dataFormatada = getDataVencimentoFormatada(mes, nome);
        
        let statusClass = "";
        let badgeClass = "";
        if (status === "paga") {
            statusClass = "status-paga";
            badgeClass = "badge-paga";
        } else if (status === "em atraso") {
            statusClass = "status-atraso";
            badgeClass = "badge-atraso";
        } else {
            statusClass = "status-emaberta";
            badgeClass = "badge-aberta";
        }
        
        let statusTexto = status === "paga" ? "Paga" : (status === "em atraso" ? "Em atraso" : "Em aberto");
        let valorExib = valor > 0 ? `R$ ${valor.toFixed(2)}` : "—";
        
        if (valor > 0 && status !== "paga") {
            totalGasto += valor;
        }
        
        // Botão de pagar
        let botoesHtml = "";
        if (status !== "paga") {
            if (CONTAS_COM_VARIAVEL.includes(nome)) {
                botoesHtml = `<button class="btn-pagar" data-nome="${nome}" data-variavel="true">✅ Pagar (informar valor)</button>`;
            } else {
                botoesHtml = `<button class="btn-pagar" data-nome="${nome}" data-variavel="false">✅ Pagar (R$ ${valor.toFixed(2)})</button>`;
            }
        } else {
            let valorPagoExib = conta.valorPago ? `R$ ${conta.valorPago.toFixed(2)}` : "—";
            botoesHtml = `<button class="btn-pagar" disabled>✔️ Paga em ${conta.dataPagamento || '—'} (${valorPagoExib})</button>`;
        }
        
        html += `
            <div class="conta-item ${statusClass}">
                <div class="conta-info">
                    <div class="conta-nome">${nome}</div>
                    <div class="conta-detalhes">
                        <span class="conta-valor">💰 ${valorExib}</span>
                        <span class="conta-data">📅 Vence: dia ${diaVenc} (${dataFormatada})</span>
                        <span class="status-badge ${badgeClass}">${statusTexto}</span>
                    </div>
                </div>
                <div class="conta-acao">
                    ${botoesHtml}
                </div>
            </div>
        `;
    }
    
    let totalExib = totalGasto > 0 ? `R$ ${totalGasto.toFixed(2)}` : "R$ 0,00";
    html += `
        </div>
        <div class="total-mes">
            💰 Total em aberto/atraso: ${totalExib}
        </div>
    `;
    
    area.style.display = "block";
    area.innerHTML = html;
    
    document.getElementById("btnFecharDetalhes")?.addEventListener("click", () => {
        area.style.display = "none";
        mesSelecionado = null;
        renderizarMeses();
    });
    
    document.querySelectorAll(".btn-pagar[data-nome]").forEach(btn => {
        btn.addEventListener("click", () => {
            let nomeConta = btn.dataset.nome;
            let isVariavel = btn.dataset.variavel === "true";
            let conta = contasDoMes[nomeConta];
            let valorPadrao = conta.valor;
            
            if (isVariavel) {
                abrirModalPagamento(mes, nomeConta, valorPadrao);
            } else {
                // Pagamento direto com valor fixo
                const agora = new Date();
                const dataPagamento = agora.toLocaleDateString('pt-BR') + " às " + agora.toLocaleTimeString('pt-BR');
                
                conta.status = "paga";
                conta.dataPagamento = dataPagamento;
                conta.valorPago = valorPadrao;
                
                relatorios[mes].push({
                    nome: nomeConta,
                    valorEsperado: valorPadrao,
                    valorPago: valorPadrao,
                    dataPagamento: dataPagamento,
                    diaVencimento: DIAS_VENCIMENTO[nomeConta]
                });
                
                salvarDados();
                renderizarDetalhesMes(mes);
                renderizarMeses();
                alert(`✅ ${nomeConta} paga com sucesso! Valor: R$ ${valorPadrao.toFixed(2)}`);
            }
        });
    });
}

// Renderizar relatórios
function renderizarRelatorios() {
    const container = document.getElementById("conteudoRelatorios");
    if (!container) return;
    
    let html = "";
    
    for (let mes of MESES) {
        let pagamentos = relatorios[mes];
        
        if (pagamentos.length === 0) {
            html += `
                <div class="relatorio-mes">
                    <div class="relatorio-mes-titulo">📆 ${mes} ${ANO_ATUAL}</div>
                    <div class="sem-pagamentos">Nenhuma conta paga neste mês ainda.</div>
                </div>
            `;
        } else {
            html += `
                <div class="relatorio-mes">
                    <div class="relatorio-mes-titulo">📆 ${mes} ${ANO_ATUAL}</div>
            `;
            
            for (let pagamento of pagamentos) {
                html += `
                    <div class="relatorio-item">
                        <strong>${pagamento.nome}</strong> — 
                        Valor pago: R$ ${pagamento.valorPago.toFixed(2)} — 
                        💳 Paga em: ${pagamento.dataPagamento}
                    </div>
                `;
            }
            html += `</div>`;
        }
    }
    
    container.innerHTML = html;
}

function abrirRelatorios() {
    renderizarRelatorios();
    document.getElementById("modalRelatorios").style.display = "flex";
}

function fecharModal() {
    document.getElementById("modalRelatorios").style.display = "none";
}

// Eventos
document.getElementById("btnRelatorios")?.addEventListener("click", abrirRelatorios);
document.getElementById("fecharModal")?.addEventListener("click", fecharModal);
document.getElementById("confirmarPagamento")?.addEventListener("click", confirmarPagamento);
document.getElementById("cancelarPagamento")?.addEventListener("click", fecharModalPagamento);

window.addEventListener("click", (e) => {
    if (e.target === document.getElementById("modalRelatorios")) {
        fecharModal();
    }
    if (e.target === document.getElementById("modalPagamento")) {
        fecharModalPagamento();
    }
});

// Inicializar
inicializarDados();
renderizarMeses();

// Exibir ano atual no console para debug
console.log("Ano atual do sistema:", ANO_ATUAL);
console.log("Data de hoje:", new Date().toLocaleDateString('pt-BR'));
