> *Idioma / Language:* **English** | [Português](hive-flux-heuristic-model.pt.md)

# Hive Flux Heuristic Estimation Model

## 1. Context and Problem Statement
The telemetry system records the total number of passages ($N$) detected at the hive entrance within a given time interval ($\Delta t$). Due to hardware constraints, the installed sensor is **non-directional**: it measures gross movement volume without discriminating the direction vector (incoming vs. outgoing).

To infer whether the net population change inside the hive ($\Delta \text{Hive}$) is positive, negative, or neutral, a **deterministic rule-based heuristic model** grounded in hourly foraging cycles was implemented.

---

## 2. Methodological Rationale (Heuristic vs. Statistical)
A heuristic approach was explicitly chosen over an inferential statistical or supervised machine learning model for the following reasons:

1. **Absence of Labeled Ground-Truth Data:** Fitting a statistical model (e.g., logistic regression, time-series forecasting, or Markov models) requires a calibrated historical dataset with true directional counts to estimate empirical parameters, variance, and confidence intervals.
2. **Transparency and Academic Rigor:** Inferring statistical probabilities without empirical calibration data would introduce false mathematical precision. This heuristic acts as a transparent, deterministic baseline derived from the ethological behavior of *Apis mellifera*.

---

## 3. Mathematical Formulation

For each time window $t$ (default: 15-minute bins) with $N_t$ detected passages:

### 3.1. Noise Filtering
Residual activity on the landing board (guard bees or fanning/ventilation) is discarded using a minimum passage threshold ($\tau$):

$$N_t < \tau \implies \Delta \text{Hive}_t = 0$$

*(Default threshold: $\tau = 5$ passages per 15-minute window).*

### 3.2. Hourly Directionality Factor ($D$)
Dominant traffic direction is modeled via a step function $D(h) \in [-1, 1]$, where $+1$ represents 100% outgoing traffic and $-1$ represents 100% incoming traffic, reflecting the circadian foraging cycle:

| Time of Day | Time Window ($h$) | Dominant Ethological Behavior | Weight ($D$) | Net Hive Balance |
| :--- | :--- | :--- | :---: | :--- |
| **Nighttime** | `20:00 – 07:30` | No flight activity; strictly internal movement. | $0.0$ | Neutral ($0$) |
| **Morning Departure** | `07:30 – 10:30` | Mass departure for nectar, pollen, and water foraging. | $+0.8$ | Negative ($< 0$) |
| **Midday Equilibrium** | `10:30 – 16:30` | Continuous bidirectional traffic (outgoing $\approx$ incoming). | $0.0$ | Neutral ($\approx 0$) |
| **Evening Return** | `16:30 – 20:00` | Return to the hive ahead of sunset and temperature drop. | $-0.8$ | Positive ($> 0$) |

### 3.3. Net Balance Calculation
Outgoing and incoming traffic components are estimated proportionally to the weight $D(h)$:

$$\text{Outgoing}_t = N_t \times \frac{1 + D(h)}{2} \qquad \text{Incoming}_t = N_t \times \frac{1 - D(h)}{2}$$

The net population delta inside the hive during interval $t$ is given by:

$$\Delta \text{Hive}_t = \text{Incoming}_t - \text{Outgoing}_t = -(N_t \times D(h))$$

* **$\Delta \text{Hive}_t < 0$:** Negative balance (net outflow).
* **$\Delta \text{Hive}_t > 0$:** Positive balance (net inflow).
* **$\Delta \text{Hive}_t = 0$:** Neutral balance (steady state).

### 3.4. Boundary Condition (Daily Reset)
To prevent cumulative drift error across multiple days, the running net balance is reset daily at `00:00`, under the biological assumption that the entire surviving colony overwinters/sleeps inside the hive.

---

## 4. Known Limitations and Future Work

### Current Limitations
* **Weather Invariance:** The current model does not incorporate exogenous meteorological variables (ambient temperature, precipitation, wind speed, or solar irradiance), which directly shift real flight windows.
* **Anomalous Events:** Swarming, robbing, or mass orientation flights by young bees create atypical traffic spikes not captured by static hourly weights.
* **Lack of Uncertainty Bounds:** Being deterministic, the model outputs point estimates without variance or confidence intervals.

### Evolution Toward a Statistical Model (Roadmap)
In a future iteration, this heuristic baseline will serve as a benchmark once labeled directional data is collected (via dual optical quadrature sensors or entrance computer vision):
1. **Empirical Calibration:** Replace static weights $D(h)$ with observed mean directional proportions $\hat{p}(h)$ and standard deviations.
2. **Probabilistic Modeling:** Implement a multivariate logistic regression $P(\text{Outgoing} \mid h, T_{\text{amb}}, \text{Lux})$ to provide confidence intervals around estimated hive balances.
