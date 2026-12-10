> *Language / Idioma:* **English** | [Português](hive-flux-heuristic-model.pt.md)

# Heuristic Model for Hive Flux Estimation

## 1. Background and Problem Statement
The telemetry system records the total number of passages ($N$) detected at the hive entrance within a given time interval ($\Delta t$). Due to hardware constraints, the installed sensor is **non-directional**: it counts the gross volume of movement but does not discriminate the displacement vector (inbound vs. outbound).

To infer whether the net variation of bees inside the hive ($\Delta \text{Hive}$) is positive, negative, or neutral, a **deterministic heuristic model based on hourly rules** was implemented.

---

## 2. Methodological Justification (Heuristic vs. Statistical)
A heuristic approach was explicitly chosen over an inferential statistical or machine learning model for the following reasons:

1. **Absence of Labeled Data (Ground Truth):** A statistical model (e.g., logistic regression, time series, or Markov models) requires a calibrated historical dataset with true directional counts to estimate empirical parameters, variance, and confidence intervals.
2. **Transparency and Academic Rigor:** Inferring statistical probabilities without empirical calibration data would introduce false mathematical rigor. The heuristic serves as a deterministic baseline grounded in the ethological knowledge and circadian rhythms documented for *Apis mellifera* (Moore et al., 1989; Abou-Shaara, 2014).

---

## 3. Mathematical Formulation of the Model

For each time window $t$ (by default, 15-minute blocks) with $N_t$ detected passages:

### 3.1. Noise Filtering
Residual movements on the flight board—such as guard bees or fanning/ventilation behavior at the entrance (Tu et al., 2016)—are discarded using a minimum threshold ($\tau$):

$$N_t < \tau \implies \Delta \text{Hive}_t = 0$$

*(Default value: $\tau = 5$ passages per 15-minute block).*

### 3.2. Hourly Directionality Factor ($D$)
The dominant flow direction is modeled via a step function $D(h) \in [-1, 1]$, where $+1$ represents 100% outbound traffic and $-1$ represents 100% inbound traffic, reflecting the circadian foraging cycle of the species (Abou-Shaara, 2014):

| Time of Day | Time Interval ($h$) | Dominant Ethological Behavior | Weight ($D$) | Net Hive Balance |
| :--- | :--- | :--- | :---: | :--- |
| **Nighttime Period** | `20:00 – 07:30` | Absence of flights; strictly internal activity. | $0.0$ | Neutral ($0$) |
| **Morning Departure** | `07:30 – 10:30` | Mass departure to forage for nectar, pollen, and water. | $+0.8$ | Negative ($< 0$) |
| **Daytime Equilibrium** | `10:30 – 16:30` | Continuous bidirectional flow (outbound $\approx$ inbound). | $0.0$ | Neutral ($\approx 0$) |
| **Evening Return** | `16:30 – 20:00` | Return to the hive prior to thermal and solar decline. | $-0.8$ | Positive ($> 0$) |

### 3.3. Net Variation Calculation
Outbound and inbound components are estimated proportionally to the weight $D(h)$:

$$\text{Outbound}_t = N_t \times \frac{1 + D(h)}{2} \qquad \text{Inbound}_t = N_t \times \frac{1 - D(h)}{2}$$

The net population variation inside the hive during interval $t$ is given by:

$$\Delta \text{Hive}_t = \text{Inbound}_t - \text{Outbound}_t = -(N_t \times D(h))$$

- **$\Delta \text{Hive}_t < 0$:** Negative balance (net outbound flow).
- **$\Delta \text{Hive}_t > 0$:** Positive balance (net inbound flow).
- **$\Delta \text{Hive}_t = 0$:** Neutral balance (stability).

### 3.4. Boundary Condition (Daily Reset)
To prevent cumulative drift error over multiple days, the accumulated balance is reset daily at `00:00`, under the biological premise that the entire colony overnights inside the hive.

---

## 4. Known Limitations and Future Work

### Current Limitations
- **Meteorological Invariance:** The current model does not account for exogenous variables (ambient temperature, precipitation, wind speed, or solar radiation), which alter actual flight schedules.
- **Anomalous Events:** Swarming, robbing, or mass orientation flights of young bees generate atypical spikes that a static hourly lookup table cannot distinguish.
- **Absence of Uncertainty:** Being deterministic, the model produces a point estimate with no associated margin of error.

### Evolution Toward a Statistical Model (Roadmap)
In a future iteration, this heuristic model will serve as a benchmark once labeled data is collected (via dual optical sensors in quadrature or computer vision at the entrance):
1. **Empirical Estimation:** Replacing fixed weights $D(h)$ with observed mean proportions $\hat{p}(h)$ and their respective standard deviations.
2. **Probabilistic Modeling:** Implementing a multivariate logistic regression $P(\text{Outbound} \mid h, T_{\text{ext}}, \text{Light})$ to compute confidence intervals for the estimated net balance.

---

## 5. References

* **Abou-Shaara, H. F. (2014).** *The foraging behaviour of honey bees, Apis mellifera: a review*. Veterinarni Medicina, 59(1), 1–10. [Access full text](https://vetmed.agriculturejournals.cz/pdfs/vet/2014/01/01.pdf)
* **Moore, D., Siegfried, D., Wilson, R., & Rankin, M. A. (1989).** *The Influence of Time of Day on the Foraging Behavior of the Honeybee, Apis mellifera*. Journal of Biological Rhythms, 4(3), 305–325. [DOI: 10.1177/074873048900400301](https://doi.org/10.1177/074873048900400301)
* **Tu, G. J., Hansen, M. K., Kryger, P., & Ahrendt, P. (2016).** *Automatic behaviour analysis system for honeybees using computer vision*. Computers and Electronics in Agriculture, 122, 10–18. [DOI: 10.1016/j.compag.2016.01.011](https://doi.org/10.1016/j.compag.2016.01.011)
