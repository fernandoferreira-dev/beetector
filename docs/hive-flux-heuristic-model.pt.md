> *Idioma / Language:* [English](hive-flux-heuristic-model.md) | **Português**

# Modelo Heurístico de Estimativa de Fluxo da Colmeia

## 1. Contextualização e Problema
O sistema de telemetria recolhe o número total de passagens ($N$) registadas na entrada da colmeia num determinado intervalo temporal ($\Delta t$). Devido a restrições de *hardware*, o sensor instalado é **não-direcional**: contabiliza o volume bruto de movimento, mas não discrimina o vetor de deslocação (entrada vs. saída).

Os contadores de entrada são a métrica padrão, não invasiva, para avaliar a força e o estado da colónia sem inspecionar a colmeia (Struye et al., 1994). Os sensores de barreira única (infravermelhos ou capacitivos simples) registam apenas o volume bruto de tráfego ($N_t$), pelo que é necessária modelação matemática para inferir o vetor líquido de população (Bermig et al., 2020).

Para inferir se a variação líquida de abelhas no interior da colmeia ($\Delta \text{Colmeia}$) é positiva, negativa ou neutra, implementou-se um **modelo heurístico determinístico baseado em regras horárias**.

> **Nota epistemológica.** Ao longo deste documento separam-se dois tipos de afirmações:
> - **Factos suportados pela literatura:** a curva *qualitativa* diária de forrageamento e os mecanismos comportamentais que a explicam.
> - **Parametrização de engenharia:** os *valores numéricos discretos* ($\tau = 5$, $|D| = 0.8$ e as fronteiras `07:30`, `10:30`, `16:30`, `20:00`). São **priors informativos** escolhidos para um sensor não-direcional de canal único. **Não** provêm diretamente dos artigos citados.

---

## 2. Justificação Metodológica (Heurística vs. Estatística)
Optou-se explicitamente por uma abordagem heurística em detrimento de um modelo estatístico inferencial ou de aprendizagem automática pelos seguintes motivos:

1. **Ausência de Dados Rotulados (*Ground Truth*):** Um modelo estatístico (ex.: regressão logística, séries temporais ou modelos de Markov) exige uma amostra histórica calibrada com contagens direcionais reais para estimar parâmetros empíricos, variância e intervalos de confiança.
2. **Transparência e Rigor Académico:** Existem modelos estatísticos de atividade de forrageamento, baseados em variáveis meteorológicas (Clarke & Robert, 2018) ou em curvas contínuas de tipo gaussiano (Danka & Beaman, 2007). Contudo, sem *ground truth* direcional local, ajustar esses modelos introduziria um falso rigor matemático (sobreajuste e intervalos de confiança sem suporte). A heurística determinística é a opção mais honesta e transparente: serve de *baseline* fundamentada nos ritmos circadianos de forrageamento documentados para *Apis mellifera* (Moore et al., 1989; Abou-Shaara, 2014), com todos os pressupostos explícitos e ajustáveis.

---

## 3. Formulação Matemática do Modelo

Para cada janela temporal $t$ (por omissão, blocos de 15 minutos) com $N_t$ passagens detetadas:

### 3.1. Filtragem de Ruído
Os movimentos residuais na pista de voo são descartados através de um limiar mínimo ($\tau$). Dois comportamentos produzem estes movimentos: as operárias posicionam-se estacionárias na entrada para realizar ventilação ativa (*fanning*) e termorregulação (Peters et al., 2019), e as abelhas guardas patrulham a tábua de voo (Tu et al., 2016). Estes movimentos oscilatórios interrompem repetidamente o feixe do sensor sem haver deslocamento real para dentro ou fora da colmeia.

$$N_t < \tau \implies \Delta \text{Colmeia}_t = 0$$

*(Valor por omissão: $\tau = 5$ passagens por bloco de 15 minutos).*

> **Nota de rigor.** $\tau = 5$ é um **parâmetro empírico de calibração de *hardware***, não um valor reportado na literatura. Deve ser ajustado à geometria do túnel de entrada e à posição do sensor.

### 3.2. Fator de Direcionalidade Horária ($D$)
A direção dominante do fluxo é modelada através de uma função em escada $D(h) \in [-1, 1]$, onde $+1$ representa 100% de saídas e $-1$ representa 100% de entradas.

#### Evidência biológica da curva diária
Estudos com contagem direcional por visão computacional demonstram empiricamente quatro regimes diários distintos em colónias saudáveis (Ngo et al., 2019; Bilik & Horak, 2022):

1. **Período noturno:** ausência de atividade de voo (Spangler, 1972).
2. **Pico matinal:** predominância acentuada de saídas após o nascer do sol e a subida da temperatura (Moore et al., 1989; Ngo et al., 2019).
3. **Equilíbrio a meio do dia:** fluxo bidirecional contínuo em que entradas e saídas se equivalem (Abou-Shaara, 2014; Ngo et al., 2019).
4. **Retorno vespertino:** inversão do fluxo (entradas > saídas) antes do declínio solar e térmico (Ngo et al., 2019).

#### Escolha matemática de $|D| = 0.8$
A função em degrau $D(h)$ é uma **discretização de primeira ordem** das curvas empíricas de Ngo et al. (2019). Escolher $|D| = 0.8$ equivale a assumir uma razão assimétrica de **90% no sentido dominante contra 10% no sentido oposto**:

$$\frac{1 + 0.8}{2} = 0.90 \qquad \text{vs.} \qquad \frac{1 - 0.8}{2} = 0.10$$

Evita-se assim a irrealidade biológica de assumir 100% de fluxo unidirecional ($|D| = 1.0$). O valor 0.8 é um prior informativo, não uma grandeza estimada.

| Período do Dia | Intervalo Horário ($h$) | Comportamento Etológico Dominante | Peso ($D$) | Saldo na Colmeia |
| :--- | :--- | :--- | :---: | :--- |
| **Período Noturno** | `20:00 – 07:30` | Ausência de voos; atividade estritamente interna. | $0.0$ | Neutro ($0$) |
| **Arranque Matinal** | `07:30 – 10:30` | Saída em massa para recolha de néctar, pólen e água. | $+0.8$ | Negativo ($< 0$) |
| **Equilíbrio Diurno** | `10:30 – 16:30` | Fluxo bidirecional contínuo (saídas $\approx$ entradas). | $0.0$ | Neutro ($\approx 0$) |
| **Regresso Vespertino** | `16:30 – 20:00` | Retorno à colmeia antes do declínio térmico e solar. | $-0.8$ | Positivo ($> 0$) |

#### Estatuto epistemológico de cada elemento

| Elemento | Estatuto | Suporte |
| :--- | :--- | :--- |
| Existência de quatro regimes diários | Suportado pela literatura | Spangler (1972); Moore et al. (1989); Abou-Shaara (2014); Ngo et al. (2019) |
| Sentido do fluxo em cada regime | Suportado pela literatura | Ngo et al. (2019); Bilik & Horak (2022) |
| $\|D\| = 0.8$ (divisão 90/10) | Prior heurístico | Escolha de engenharia; sem fonte direta |
| Fronteiras `07:30`, `10:30`, `16:30`, `20:00` | Prior heurístico | Escolha de engenharia; os horários reais variam com o clima e a estação (Secção 4) |
| $\tau = 5$ por 15 min | Calibração de *hardware* | Escolha de engenharia; ajustável |

### 3.3. Cálculo da Variação Líquida
As componentes de saída e entrada são estimadas proporcionalmente ao peso $D(h)$:

$$\text{Saídas}_t = N_t \times \frac{1 + D(h)}{2} \qquad \text{Entradas}_t = N_t \times \frac{1 - D(h)}{2}$$

A variação líquida de população no interior da colmeia no intervalo $t$ é dada por:

$$\Delta \text{Colmeia}_t = \text{Entradas}_t - \text{Saídas}_t = -(N_t \times D(h))$$

- **$\Delta \text{Colmeia}_t < 0$:** Saldo negativo (fluxo líquido de saída).
- **$\Delta \text{Colmeia}_t > 0$:** Saldo positivo (fluxo líquido de entrada).
- **$\Delta \text{Colmeia}_t = 0$:** Saldo neutro (estabilidade).

### 3.4. Condição de Fronteira (Reset Diário)
Para evitar a acumulação de erro de deriva (*drift*) ao longo de vários dias, o balanço acumulado é reiniciado diariamente às `00:00`. Isto assenta no facto documentado de que *Apis mellifera* forrageia estritamente de dia e regressa à colmeia antes do anoitecer para manter a termorregulação coletiva do ninho (Seeley, 1995; Struye et al., 1994).

> **Exceção conhecida.** Segundo Seeley (1995), quedas súbitas de temperatura ou tempestades podem reter campeiras no exterior durante a noite. Isto introduz um erro residual no saldo desse dia, que o *reset* às `00:00` impede de se propagar aos dias seguintes.

---

## 4. Limitações Conhecidas e Trabalho Futuro

### Limitações Atuais
- **Invariância Meteorológica:** O modelo atual não pondera variáveis exógenas. Clarke & Robert (2018) demonstraram que a temperatura ambiente (limiar $\approx 12\text{--}14\,^\circ\text{C}$) e a radiação solar explicam a maior parte da variância no início e no fim da atividade de voo, deslocando os horários reais face a uma tabela horária estática.
- **Eventos Anómalos:** Enxameações, pilhagem ou voos de orientação massivos de abelhas jovens geram picos atípicos (Struye et al., 1994) que a tabela horária estática não distingue.
- **Ausência de Incerteza:** Sendo determinístico, o modelo produz uma estimativa pontual sem margem de erro associada.
- **Priors Não Validados:** $|D|$, as fronteiras horárias e $\tau$ não foram validados contra *ground truth* direcional local.

### Evolução para Modelo Estatístico (Roadmap)
Numa iteração futura, este modelo heurístico servirá de referência para comparação assim que forem recolhidos dados rotulados (via sensores óticos duplos em quadratura ou visão computacional na entrada):
1. **Estimação Empírica:** Substituição dos pesos fixos $D(h)$ pelas proporções médias observadas $\hat{p}(h)$ e respetivos desvios-padrão.
2. **Curvas Contínuas:** Substituição da função em degrau por curvas gaussianas assimétricas deslocadas no tempo, conforme validado por Danka & Beaman (2007) e Bermig et al. (2020).
3. **Modelação Probabilística:** Implementação de uma regressão logística multivariada $P(\text{Saída} \mid h, T_{\text{ext}}, \text{Luz})$ para calcular intervalos de confiança sobre o saldo estimado.

---

## 5. Referências Bibliográficas

* **Abou-Shaara, H. F. (2014).** *The foraging behaviour of honey bees, Apis mellifera: a review*. Veterinarni Medicina, 59(1), 1–10. https://doi.org/10.17221/7240-VETMED
* **Bermig, S., Odemer, R., Gombert, A., Frommberger, M., Rosenkranz, P., & Pistorius, J. (2020).** *Experimental validation of an optical bee counter for the detection of foraging activity in honey bee colonies*. Apidologie, 51, 998–1011. https://doi.org/10.1007/s13592-020-00777-8
* **Bilik, S., & Horak, K. (2022).** *Automated honeybee hive entrance monitoring using computer vision*. Computers and Electronics in Agriculture, 198, 107043.
* **Clarke, D., & Robert, D. (2018).** *Predictive modelling of honey bee foraging activity using local weather conditions*. Apidologie, 49(3), 386–396. https://doi.org/10.1007/s13592-018-0565-3
* **Danka, R. G., & Beaman, L. D. (2007).** *Flight activity of USDA-ARS Russian honey bees (Hymenoptera: Apidae) during pollination of lowbush blueberries in Maine*. Journal of Economic Entomology, 100(2), 267–272. https://doi.org/10.1093/jee/100.2.267
* **Moore, D., Siegfried, D., Wilson, R., & Rankin, M. A. (1989).** *The influence of time of day on the foraging behavior of the honeybee, Apis mellifera*. Journal of Biological Rhythms, 4(3), 305–325. https://doi.org/10.1177/074873048900400301
* **Ngo, T. N., Wu, K. C., Yang, E. C., & Lin, T. T. (2019).** *A real-time imaging system for multiple honey bee tracking and activity monitoring*. Computers and Electronics in Agriculture, 163, 104841. https://doi.org/10.1016/j.compag.2019.05.050
* **Peters, J. M., Peleg, O., & Mahadevan, L. (2019).** *Collective ventilation in honeybee nests*. Journal of the Royal Society Interface, 16(150), 20180561. https://doi.org/10.1098/rsif.2018.0561
* **Seeley, T. D. (1995).** *The Wisdom of the Hive: The Social Physiology of Honey Bee Colonies*. Harvard University Press.
* **Spangler, H. G. (1972).** *Daily activity rhythms of individual worker and drone honey bees*. Annals of the Entomological Society of America, 65(5), 1073–1076. https://doi.org/10.1093/aesa/65.5.1073
* **Struye, M. H., Mortier, H. J., Arnold, G., Miniggio, C., & Borneck, R. (1994).** *Microprocessor-controlled monitoring of honeybee flight activity at the hive entrance*. Apidologie, 25(4), 384–395. https://doi.org/10.1051/apido:19940405
* **Tu, G. J., Hansen, M. K., Kryger, P., & Ahrendt, P. (2016).** *Automatic behaviour analysis system for honeybees using computer vision*. Computers and Electronics in Agriculture, 122, 10–18. https://doi.org/10.1016/j.compag.2016.01.011
