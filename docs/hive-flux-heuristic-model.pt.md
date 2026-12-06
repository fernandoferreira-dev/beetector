> *Idioma / Language:* [English](hive-flux-heuristic-model.md) | **Português**

# Modelo Heurístico de Estimativa de Fluxo da Colmeia

## 1. Contextualização e Problema
O sistema de telemetria recolhe o número total de passagens ($N$) registadas na entrada da colmeia num determinado intervalo temporal ($\Delta t$). Devido a restrições de *hardware*, o sensor instalado é **não-direcional**: contabiliza o volume bruto de movimento, mas não discrimina o vetor de deslocação (entrada vs. saída).

Para inferir se a variação líquida de abelhas no interior da colmeia ($\Delta \text{Colmeia}$) é positiva, negativa ou neutra, implementou-se um **modelo heurístico determinístico baseado em regras horárias**.

---

## 2. Justificação Metodológica (Heurística vs. Estatística)
Optou-se explicitamente por uma abordagem heurística em detrimento de um modelo estatístico inferencial ou de aprendizagem automática pelos seguintes motivos:

1. **Ausência de Dados Rotulados (*Ground Truth*):** Um modelo estatístico (ex.: regressão logística, séries temporais ou modelos de Markov) exige uma amostra histórica calibrada com contagens direcionais reais para estimar parâmetros empíricos, variância e intervalos de confiança.
2. **Transparência e Rigor Académico:** Inferir probabilidades estatísticas sem dados empíricos de calibração introduziria um falso rigor matemático. A heurística assume o papel de *baseline* determinística fundamentada no conhecimento etológico da espécie *Apis mellifera*.

---

## 3. Formulação Matemática do Modelo

Para cada janela temporal $t$ (por omissão, blocos de 15 minutos) com $N_t$ passagens detetadas:

### 3.1. Filtragem de Ruído
Movimentos residuais na pista de voo (abelhas guardas ou ventilação) são descartados através de um limiar mínimo ($\tau$):

$$N_t < \tau \implies \Delta \text{Colmeia}_t = 0$$

*(Valor por omissão: $\tau = 5$ passagens por bloco de 15 minutos).*

### 3.2. Fator de Direcionalidade Horária ($D$)
A direção dominante do fluxo é modelada através de uma função em escada $D(h) \in [-1, 1]$, onde $+1$ representa 100% de saídas e $-1$ representa 100% de entradas, refletindo o ciclo circadiano de forrageamento:

| Período do Dia | Intervalo Horário ($h$) | Comportamento Etológico Dominante | Peso ($D$) | Saldo na Colmeia |
| :--- | :--- | :--- | :---: | :--- |
| **Período Noturno** | `20:00 – 07:30` | Ausência de voos; atividade estritamente interna. | $0.0$ | Neutro ($0$) |
| **Arranque Matinal** | `07:30 – 10:30` | Saída em massa para recolha de néctar, pólen e água. | $+0.8$ | Negativo ($< 0$) |
| **Equilíbrio Diurno** | `10:30 – 16:30` | Fluxo bidirecional contínuo (saídas $\approx$ entradas). | $0.0$ | Neutro ($\approx 0$) |
| **Regresso Vespertino** | `16:30 – 20:00` | Retorno à colmeia antes do declínio térmico e solar. | $-0.8$ | Positivo ($> 0$) |

### 3.3. Cálculo da Variação Líquida
As componentes de saída e entrada são estimadas proporcionalmente ao peso $D(h)$:

$$\text{Saídas}_t = N_t \times \frac{1 + D(h)}{2} \qquad \text{Entradas}_t = N_t \times \frac{1 - D(h)}{2}$$

A variação líquida de população no interior da colmeia no intervalo $t$ é dada por:

$$\Delta \text{Colmeia}_t = \text{Entradas}_t - \text{Saídas}_t = -(N_t \times D(h))$$

* **$\Delta \text{Colmeia}_t < 0$:** Saldo negativo (fluxo líquido de saída).
* **$\Delta \text{Colmeia}_t > 0$:** Saldo positivo (fluxo líquido de entrada).
* **$\Delta \text{Colmeia}_t = 0$:** Saldo neutro (estabilidade).

### 3.4. Condição de Fronteira (Reset Diário)
Para evitar a acumulação de erro de deriva (*drift*) ao longo de vários dias, o balanço acumulado é reiniciado diariamente às `00:00`, assumindo a premissa biológica de que a totalidade da colónia pernoita no interior da colmeia.

---

## 4. Limitações Conhecidas e Trabalho Futuro

### Limitações Atuais
* **Invariância Meteorológica:** O modelo atual não pondera variáveis exógenas (temperatura exterior, precipitação, velocidade do vento ou radiação solar), que alteram os horários reais de voo.
* **Eventos Anómalos:** Enxameações, pilhagem ou voos de orientação massivos de abelhas jovens geram picos atípicos que a tabela horária estática não distingue.
* **Ausência de Incerteza:** Sendo determinístico, o modelo produz uma estimativa pontual sem margem de erro associada.

### Evolução para Modelo Estatístico (Roadmap)
Numa iteração futura, este modelo heurístico servirá de referência para comparação assim que forem recolhidos dados rotulados (via sensores óticos duplos em quadratura ou visão computacional na entrada):
1. **Estimação Empírica:** Substituição dos pesos fixos $D(h)$ pelas proporções médias observadas $\hat{p}(h)$ e respetivos desvios-padrão.
2. **Modelação Probabilística:** Implementação de uma regressão logística multivariada $P(\text{Saída} \mid h, T_{\text{ext}}, \text{Luz})$ para calcular intervalos de confiança sobre o saldo estimado.
