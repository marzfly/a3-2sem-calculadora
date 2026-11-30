const visor = document.getElementById('visor');
const mensagem = document.getElementById('mensagem-calculadora');
let resultadoConcluido = false;

// Salva só os dez cálculos válidos mais recentes neste navegador.
const chaveHistorico = 'euler-historico-cientifica';
const nomesFuncoes = {
  sen: 'sen', cos: 'cos', tan: 'tan', raiz: '√', log: 'log', ln: 'ln',
  quadrado: 'x²', inverso: '1/x', sinal: '+/−', porcentagem: '%', fatorial: 'n!'
};
let historicoCalculos = [];
const avisoHistorico = document.getElementById('aviso-historico');

function itemHistoricoValido(item) {
  return item && typeof item.expressao === 'string' && item.expressao.length <= 300 &&
    item.expressao.trim() !== '' && typeof item.resultado === 'number' && Number.isFinite(item.resultado) &&
    ['graus', 'radianos'].includes(item.unidade) &&
    (item.funcao === null || (typeof item.funcao === 'string' && Object.hasOwn(nomesFuncoes, item.funcao)));
}

function salvarHistorico() {
  try {
    localStorage.setItem(chaveHistorico, JSON.stringify(historicoCalculos));
    avisoHistorico.textContent = '';
  } catch (erro) {
    avisoHistorico.textContent = 'O navegador não permitiu salvar. O histórico ficará disponível apenas nesta página.';
  }
}

function mostrarHistorico() {
  const lista = document.getElementById('lista-historico');
  lista.replaceChildren();
  document.getElementById('historico-vazio').hidden = historicoCalculos.length > 0;
  document.getElementById('limpar-historico').disabled = historicoCalculos.length === 0;
  for (const item of historicoCalculos) {
    const linha = document.createElement('li');
    const conta = document.createElement('p');
    const descricao = item.funcao ? item.expressao + ' → ' + nomesFuncoes[item.funcao] : item.expressao;
    const unidade = item.unidade === 'graus' ? 'DEG' : 'RAD';
    // textContent exibe o texto sem interpretar HTML vindo do armazenamento.
    conta.textContent = descricao + ' = ' + Matematica.formatar(item.resultado) + ' · ' + unidade;
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = 'Usar novamente';
    botao.addEventListener('click', () => {
      visor.value = item.expressao;
      document.getElementById('angulo').value = item.unidade;
      resultadoConcluido = false;
      mensagem.textContent = '';
      avisoHistorico.textContent = item.funcao
        ? 'Entrada recuperada. Para repetir, clique em ' + nomesFuncoes[item.funcao] + '.'
        : 'Expressão recuperada. Edite ou pressione igual para calcular.';
      visor.focus();
    });
    linha.append(conta, botao);
    lista.append(linha);
  }
}

function registrarCalculo(expressao, valor, funcao) {
  const item = { expressao, resultado: valor, funcao, unidade: document.getElementById('angulo').value };
  if (!itemHistoricoValido(item)) return;
  historicoCalculos.unshift(item);
  historicoCalculos = historicoCalculos.slice(0, 10);
  salvarHistorico();
  mostrarHistorico();
}

try {
  const salvo = JSON.parse(localStorage.getItem(chaveHistorico));
  if (Array.isArray(salvo)) historicoCalculos = salvo.filter(itemHistoricoValido).slice(0, 10);
} catch (erro) {
  // Histórico inválido ou indisponível não impede fazer cálculos.
}
mostrarHistorico();
document.getElementById('limpar-historico').addEventListener('click', () => {
  historicoCalculos = [];
  salvarHistorico();
  mostrarHistorico();
});

// O leitor de expressões fica em matematica.js e é compartilhado com Funções.
function avaliarExpressao(texto) {
  return Matematica.avaliar(texto, undefined, document.getElementById('angulo').value);
}
function addnumero(numero) {
  mensagem.textContent = '';
  if (resultadoConcluido) visor.value = '';
  resultadoConcluido = false;
  // Inclui a multiplicação em expressões como 2(3 + 4).
  if (numero === '(' && /[\d.)]$/.test(visor.value.trim())) visor.value += '*';
  visor.value += numero;
}

function addoperador(operador) {
  mensagem.textContent = '';
  resultadoConcluido = false;
  const texto = visor.value.trim();
  // Permite um número negativo após uma multiplicação, divisão ou potência.
  if (operador === '-' && (texto === '' || /[*/^(]$/.test(texto))) {
    visor.value = texto + '-';
  } else {
    visor.value = texto.replace(/[+\-*/^]+$/, '') + operador;
  }
}

function inserirConstante(valor) {
  if (resultadoConcluido) visor.value = '';
  if (/[\d.)]$/.test(visor.value.trim())) visor.value += '*';
  addnumero(valor);
}

function limpar() {
  resultadoConcluido = false;
  visor.value = '';
  mensagem.textContent = '';
}

function apagar() {
  resultadoConcluido = false;
  visor.value = visor.value.slice(0, -1);
  mensagem.textContent = '';
}

// Centraliza as mensagens de erro e mantém o visor editável.
function executar(calculo, funcao = null) {
  mensagem.textContent = '';
  const expressao = visor.value.trim();
  try {
    const valor = calculo();
    if (!Number.isFinite(valor)) throw new Error('O resultado ultrapassou o limite numérico ou não é real.');
    visor.value = String(valor);
    resultadoConcluido = true;
    registrarCalculo(expressao, valor, funcao);
  } catch (erro) {
    mensagem.textContent = erro.message;
  }
}

function resultado() {
  executar(() => avaliarExpressao(visor.value));
}

// Aplica uma função científica ao resultado da expressão que está no visor.
function calcularFuncao(tipo, valor, unidade) {
  const radianos = unidade === 'graus' ? valor * Math.PI / 180 : valor;
  switch (tipo) {
    case 'sen': return Math.sin(radianos);
    case 'cos': return Math.cos(radianos);
    case 'tan':
      if (Math.abs(Math.cos(radianos)) < 1e-12) throw new Error('A tangente não está definida nesse ângulo.');
      return Math.tan(radianos);
    case 'raiz':
      if (valor < 0) throw new Error('A raiz de um número negativo não é real.');
      return Math.sqrt(valor);
    case 'log':
    case 'ln':
      if (valor <= 0) throw new Error('O logaritmo exige um número positivo.');
      return tipo === 'log' ? Math.log10(valor) : Math.log(valor);
    case 'quadrado': return valor * valor;
    case 'inverso':
      if (valor === 0) throw new Error('Não é possível dividir por zero.');
      return 1 / valor;
    case 'sinal': return -valor;
    case 'porcentagem': return valor / 100;
    case 'fatorial': {
      if (!Number.isInteger(valor) || valor < 0 || valor > 170) {
        throw new Error('Use um inteiro entre 0 e 170 para o fatorial.');
      }
      let total = 1;
      for (let i = 2; i <= valor; i++) total *= i;
      return total;
    }
    default: throw new Error('Função desconhecida.');
  }
}

function aplicarFuncao(tipo) {
  executar(() => calcularFuncao(tipo, avaliarExpressao(visor.value), document.getElementById('angulo').value), tipo);
}

visor.addEventListener('keydown', (evento) => {
  if (evento.key === 'Enter') {
    evento.preventDefault();
    resultado();
  }
  if (evento.key === 'Escape') limpar();
});

// A digitação física precisa seguir a mesma regra dos botões após o igual.
visor.addEventListener('beforeinput', evento => {
  if (resultadoConcluido && evento.inputType.startsWith('insert')) {
    const texto = evento.data || '';
    if (!/^[+\-*/^]/.test(texto)) visor.value = '';
    resultadoConcluido = false;
  }
});
visor.addEventListener('input', () => {
  resultadoConcluido = false;
  mensagem.textContent = '';
});
