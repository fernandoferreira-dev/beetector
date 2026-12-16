> *Language / Idioma:* **English** | [Português](hive-flux-heuristic-model.pt.md)

# Heuristic Model for Hive Flux Estimation

## 1. Background and Problem Statement
The telemetry system records the total number of passages ($N$) detected at the hive entrance within a given time interval ($\Delta t$). Due to hardware constraints, the installed sensor is **non-directional**: it counts the gross volume of movement but does not discriminate the displacement vector (inbound vs. outbound).

Entrance traffic counters are the standard non-invasive metric for assessing colony strength and state without opening the hive (Struye et al., 1994). Single-barrier sensors (simple infrared or capacitive) only register the raw traffic volume ($N_t$), so a mathematical model is required to infer the net population vector (Bermig et al., 2020).

To infer whether the net variation of bees inside the hive ($\Delta \text{Hive}$) is positive, negative, or neutral, a **deterministic heuristic model based on hourly rules** was implemented.

> **Epistemic note.** Throughout this document, two kinds of statements are kept apart:
> - **Literature-supported facts:** the *qualitative* daily foraging curve and the behavioral mechanisms behind it.
> - **Engineering parameterization:** the *discrete numerical values* ($\tau = 5$, $|D| = 0.8$, and the boundaries `07:30`, `10:30`, `16:30`, `20:00`). These are **informative priors** chosen for a single-channel, non-directional sensor. They do **not** come directly from the cited papers.

---

## 2. Methodological Justification (Heuristic vs. Statistical)
A heuristic approach was explicitly chosen over an inferential statistical or machine learning model for the following reasons:

1. **Absence of Labeled Data (Ground Truth):** A statistical model (e.g., logistic regression, time series, or Markov models) requires a calibrated historical dataset with true directional counts to estimate empirical parameters, variance, and confidence intervals.
2. **Transparency and Academic Rigor:** Statistical models of foraging activity do exist, based on meteorological variables (Clarke & Robert, 2018) or continuous Gaussian-like activity curves (Danka & Beaman, 2007). However, without local directional ground truth, fitting such models would introduce false mathematical rigor (overfitting and unsupported confidence intervals). A deterministic heuristic is the most honest and transparent option: it serves as a baseline grounded in the circadian foraging rhythms documented for *Apis mellifera* (Moore et al., 1989; Abou-Shaara, 2014), with every assumption explicit and adjustable.

---

## 3. Mathematical Formulation of the Model

For each time window $t$ (by default, 15-minute blocks) with $N_t$ detected passages:

### 3.1. Noise Filtering
Residual movements on the flight board are discarded using a minimum threshold ($\tau$). Two behaviors produce such movements: worker bees stand stationary at the entrance to perform active ventilation (*fanning*) and thermoregulation (Peters et al., 2019), and guard bees patrol the landing board (Tu et al., 2016). These oscillatory movements repeatedly interrupt the sensor beam without any real displacement into or out of the hive.

$$N_t < \tau \implies \Delta \text{Hive}_t = 0$$

*(Default value: $\tau = 5$ passages per 15-minute block).*

> **Rigor note.** $\tau = 5$ is an **empirical hardware-calibration parameter**, not a value reported in the literature. It should be adjusted to the geometry of the entrance tunnel and the sensor placement.

### 3.2. Hourly Directionality Factor ($D$)
The dominant flow direction is modeled via a step function $D(h) \in [-1, 1]$, where $+1$ represents 100% outbound traffic and $-1$ represents 100% inbound traffic.

#### Biological evidence for the daily curve
Studies using directional counting by computer vision show empirically four distinct daily regimes in healthy colonies (Ngo et al., 2019; Bilik & Horak, 2022):

1. **Nighttime:** absence of flight activity (Spangler, 1972).
2. **Morning peak:** marked predominance of outbound traffic after sunrise and the rise in temperature (Moore et al., 1989; Ngo et al., 2019).
3. **Midday equilibrium:** continuous bidirectional flow in which inbound and outbound traffic are roughly equal (Abou-Shaara, 2014; Ngo et al., 2019).
4. **Evening return:** inversion of the flow (inbound > outbound) before solar and thermal decline (Ngo et al., 2019).

#### Mathematical choice of $|D| = 0.8$
The step function $D(h)$ is a **first-order discretization** of the empirical curves in Ngo et al. (2019). Choosing $|D| = 0.8$ is equivalent to assuming an asymmetric ratio of **90% in the dominant direction against 10% in the opposite direction**:

$$\frac{1 + 0.8}{2} = 0.90 \qquad \text{vs.} \qquad \frac{1 - 0.8}{2} = 0.10$$

This avoids the biological unrealism of assuming 100% unidirectional flow ($|D| = 1.0$). The value 0.8 is an informative prior, not an estimated quantity.

| Time of Day | Time Interval ($h$) | Dominant Ethological Behavior | Weight ($D$) | Net Hive Balance |
| :--- | :--- | :--- | :---: | :--- |
| **Nighttime Period** | `20:00 – 07:30` | Absence of flights; strictly internal activity. | $0.0$ | Neutral ($0$) |
| **Morning Departure** | `07:30 – 10:30` | Mass departure to forage for nectar, pollen, and water. | $+0.8$ | Negative ($< 0$) |
| **Daytime Equilibrium** | `10:30 – 16:30` | Continuous bidirectional flow (outbound $\approx$ inbound). | $0.0$ | Neutral ($\approx 0$) |
| **Evening Return** | `16:30 – 20:00` | Return to the hive prior to thermal and solar decline. | $-0.8$ | Positive ($> 0$) |

#### Epistemic status of each element

| Element | Status | Support |
| :--- | :--- | :--- |
| Existence of four daily regimes | Literature-supported | Spangler (1972); Moore et al. (1989); Abou-Shaara (2014); Ngo et al. (2019) |
| Direction of the flow in each regime | Literature-supported | Ngo et al. (2019); Bilik & Horak (2022) |
| $\|D\| = 0.8$ (90/10 split) | Heuristic prior | Engineering choice; no direct source |
| Boundaries `07:30`, `10:30`, `16:30`, `20:00` | Heuristic prior | Engineering choice; real times shift with weather and season (Section 4) |
| $\tau = 5$ per 15 min | Hardware calibration | Engineering choice; adjustable |

### 3.3. Net Variation Calculation
Outbound and inbound components are estimated proportionally to the weight $D(h)$:

$$\text{Outbound}_t = N_t \times \frac{1 + D(h)}{2} \qquad \text{Inbound}_t = N_t \times \frac{1 - D(h)}{2}$$

The net population variation inside the hive during interval $t$ is given by:

$$\Delta \text{Hive}_t = \text{Inbound}_t - \text{Outbound}_t = -(N_t \times D(h))$$

- **$\Delta \text{Hive}_t < 0$:** Negative balance (net outbound flow).
- **$\Delta \text{Hive}_t > 0$:** Positive balance (net inbound flow).
- **$\Delta \text{Hive}_t = 0$:** Neutral balance (stability).

### 3.4. Boundary Condition (Daily Reset)
To prevent cumulative drift error over multiple days, the accumulated balance is reset daily at `00:00`. This rests on the documented fact that *Apis mellifera* forages strictly during the day and returns to the hive before nightfall to maintain collective thermoregulation of the nest (Seeley, 1995; Struye et al., 1994).

> **Known exception.** According to Seeley (1995), sudden temperature drops or storms can leave foragers outside overnight. This introduces a residual error in that day's balance, which the reset at `00:00` prevents from propagating to the following days.

---

## 4. Known Limitations and Future Work

### Current Limitations
- **Meteorological Invariance:** The current model does not account for exogenous variables. Clarke & Robert (2018) showed that ambient temperature (threshold $\approx 12\text{--}14\,^\circ\text{C}$) and solar radiation explain most of the variance in the start and end of flight activity, shifting actual flight times relative to a static hourly table.
- **Anomalous Events:** Swarming, robbing, or mass orientation flights of young bees generate atypical spikes (Struye et al., 1994) that a static hourly lookup table cannot distinguish.
- **Absence of Uncertainty:** Being deterministic, the model produces a point estimate with no associated margin of error.
- **Unvalidated Priors:** $|D|$, the time boundaries, and $\tau$ have not been validated against local directional ground truth.

### Evolution Toward a Statistical Model (Roadmap)
In a future iteration, this heuristic model will serve as a benchmark once labeled data is collected (via dual optical sensors in quadrature or computer vision at the entrance):
1. **Empirical Estimation:** Replacing fixed weights $D(h)$ with observed mean proportions $\hat{p}(h)$ and their respective standard deviations.
2. **Continuous Curves:** Replacing the step function with time-shifted asymmetric Gaussian curves, as validated by Danka & Beaman (2007) and Bermig et al. (2020).
3. **Probabilistic Modeling:** Implementing a multivariate logistic regression $P(\text{Outbound} \mid h, T_{\text{ext}}, \text{Light})$ to compute confidence intervals for the estimated net balance.

---

## 5. References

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
