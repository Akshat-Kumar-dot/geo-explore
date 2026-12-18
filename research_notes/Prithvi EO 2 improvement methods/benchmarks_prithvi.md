# Benchmark and comparison studies that evaluate Prithvi (EO-1.0 / EO-2.0) against other geospatial foundation models (GFMs) and supervised baselines

Scope: preprints and publications found up to 11 Dec 2026. "Unverified" means the detail came only from a search-engine snippet or secondary summary, or the fetched page did not state it. Numbers are quoted as reported. Metrics are mIoU (%) unless stated otherwise.

---

## Q1. Which benchmarks and comparison papers include Prithvi, and what did each report for Prithvi vs. other models?

### Takeaway
Prithvi appears in most major GFM benchmarks from 2024–2026:
- PANGAEA.
- GEO-Bench, through the Prithvi-EO-2.0 paper and later model papers.
- GEO-Bench-2.
- PhilEO Bench.
- The comparison suites in the TerraMind, Galileo, OlmoEarth and AlphaEarth papers.
- Two new suites from Nov 2026: Analemma ∞ and geo-eval-harness.

It is **not** in the reported results of Copernicus-Bench or FoMo-Bench.

Independent benchmarks place Prithvi in the middle or lower half overall:
- PANGAEA: Prithvi-1.0 average rank 11.0, against 4.89 for a from-scratch U-Net.
- Galileo: Prithvi-2.0 average rank 11.7, against 3.0 for Galileo-B.
- geo-eval-harness: Prithvi-2.0-300M ranks 27.8 of 85 on all-band tasks.
- Analemma: Prithvi-2.0-300M falls below a from-scratch model on almost every temporal task.

Its strongest results come from fine-tuning on 10–30 m, HLS/Sentinel-2 multispectral tasks: burn scars, floods, crops, and the "Multi-Spectral-Dependent" capability in GEO-Bench-2. The self-reported Prithvi-EO-2.0 paper puts it at the top of GEO-Bench. Overall, the ranking depends heavily on the evaluation protocol.

### Cited Findings

#### A. Dedicated benchmark suites that include Prithvi

**A1. PANGAEA (the main independent benchmark that includes Prithvi-1.0)**
- **Citation:** Marsocci V., Jia Y., Le Bellier G., Kerekes D., Zeng L., Hafner S., Gerard S., Brune E., Yadav R., Shibli A., Fang H., Ban Y., Vergauwen M., Audebert N., Nascetti A. "PANGAEA: A Global and Inclusive Benchmark for Geospatial Foundation Models." arXiv:2412.04204; v1 5 Dec 2024, v2 30 Apr 2025. — [arXiv HTML v2](https://arxiv.org/html/2412.04204v2); [arXiv abs](https://arxiv.org/abs/2412.04204)
- **Venue/status:**
  - The repo news says "02/2026: Published in IEEE Geoscience and Remote Sensing Magazine". The GRSM DOI was not retrieved (unverified). — [GitHub pangaea-bench](https://github.com/VMarsocci/pangaea-bench)
  - The repo also says "12/2026: PANGAEA 2.0 adds models, datasets, object detection, cross-testing, and evaluation fixes". No PANGAEA 2.0 paper or results were found. — [GitHub](https://github.com/VMarsocci/pangaea-bench)
- **Models compared:**
  - GFMs: CROMA, DOFA, GFM-Swin, Prithvi, RemoteCLIP, SatlasNet, Scale-MAE, SpectralGPT, and SSL4EO-S12 (MoCo, DINO, MAE, Data2Vec).
  - Baselines: U-Net and ViT-B/16, both trained from scratch.
  - Prithvi's cost is listed as 125.7M total parameters, 39.34M trainable, and 64.85 GMacs. — [arXiv](https://arxiv.org/html/2412.04204v2)
  - TerraMind's copy of the table labels this model "Prithvi 1.0 100M". — [TerraMind arXiv](https://arxiv.org/html/2504.11171)
- **Tasks (11 datasets):**
  - HLS Burn Scars, MADOS, PASTIS-R, Sen1Floods11, xView2 (change detection), Five Billion Pixels (FBP; Gaofen-2), DynamicEarthNet (DEN; PlanetFusion), Crop Type Mapping-South Sudan (CTM-SS), SpaceNet 7 (change detection), AI4SmallFarms, BioMassters (regression). — [arXiv](https://arxiv.org/html/2412.04204v2)
- **Prithvi-1.0 vs U-Net vs best model, 100% labels** (frozen encoder + UPerNet; BioMassters is RMSE, lower is better) — [arXiv](https://arxiv.org/html/2412.04204v2):

  | Dataset | Prithvi | U-Net | Best (model) |
  |---|---|---|---|
  | HLS Burn Scars | 83.62 | 84.51 | U-Net 84.51 |
  | MADOS | 49.98 | 54.79 | CROMA 67.55 |
  | PASTIS-R | 33.93 | 31.60 | ViT 38.53 |
  | Sen1Floods11 | 90.37 | 91.42 | U-Net 91.42 |
  | xView2 | 49.35 | 58.68 | Scale-MAE 60.72 |
  | FBP | 46.81 | 60.47 | RemoteCLIP 69.19 |
  | DynamicEarthNet | 27.86 | 39.46 | U-Net 39.46 |
  | CTM-SS | 43.07 | 47.57 | S12-Data2Vec 54.03 |
  | SpaceNet 7 | 56.54 | 62.09 | Scale-MAE 62.96 |
  | AI4SmallFarms | 26.86 | 46.34 | U-Net 46.34 |
  | BioMassters (RMSE) | 39.99 | 35.67 | U-Net 35.67 |

- **Prithvi vs U-Net at 50% / 10% labels** (Prithvi values first) — [arXiv](https://arxiv.org/html/2412.04204v2):

  | Dataset | Prithvi 50% / 10% | U-Net 50% / 10% |
  |---|---|---|
  | Burn Scars | 80.89 / 77.73 | 82.39 / 79.46 |
  | MADOS | 40.79 / 21.24 | 43.87 / 24.30 |
  | PASTIS-R | 33.13 / 33.56 | 30.25 / 29.53 |
  | Sen1Floods11 | 89.69 / 86.28 | 90.91 / 88.55 |
  | xView2 | 45.79 / 35.08 | 56.58 / 46.77 |
  | FBP | 40.27 / 29.98 | 55.42 / 52.58 |
  | DEN | 33.43 / 32.28 | 35.14 / 35.59 |
  | CTM-SS | 42.51 / 27.71 | 36.30 / 13.88 |
  | SpaceNet 7 | 49.45 / 36.78 | 46.82 / 46.08 |
  | AI4SmallFarms | 29.27 / 35.04 | 45.02 / 34.84 |
  | BioMassters (RMSE) | 41.03 / 41.19 | 36.72 / 40.39 |

- **Rankings:**
  - "#Top2" count: Prithvi 1, U-Net 6. — [arXiv](https://arxiv.org/html/2412.04204v2)
  - TerraMind's 9-dataset aggregate excludes xView2 and BioMassters, which it says it "could not reproduce". On that aggregate (avg mIoU / avg rank): — [TerraMind](https://arxiv.org/html/2504.11171)

    | Model | Avg mIoU | Avg rank |
    |---|---|---|
    | TerraMind v1-L | 59.57 | 3.44 |
    | TerraMind v1-B | 58.35 | 3.94 |
    | U-Net | 57.58 | 4.89 |
    | CROMA | 55.29 | 6.61 |
    | ViT | 54.13 | 10.28 |
    | DOFA | 53.59 | 8.22 |
    | Prithvi 1.0 100M | 51.00 | 11.00 |

- **Headline conclusion:** GFMs "do not consistently outperform supervised models". CROMA does best in the limited-label setting. — [arXiv abs](https://arxiv.org/abs/2412.04204) (via search snippet)
- **Prithvi-specific statements and ablations** — [arXiv](https://arxiv.org/html/2412.04204v2):
  - It "performs strongly on HLS Burn Scars" (2nd best).
  - It "scored the lowest mIoU on DynamicEarthNet (27.86%)".
  - Uni-temporal models with L-TAE outperform Prithvi and SatlasNet on multi-temporal datasets.
  - Downsampling FBP to Prithvi's 30 m drops it from 46.81 to 30.99.
  - Cross-region FBP test: 46.81 → 16.75 (−64%).
  - End-to-end fine-tuning: Burn Scars 83.62 → 85.52; xView2 49.35 → 57.33 (+16%); DEN 27.86 → 29.21.
  - Without input normalization: Burn Scars 83.62 → 81.47; MADOS 49.98 → 40.31 (−19%); SpaceNet 7 56.54 → 56.80.
  - Temporal aggregation on PASTIS-R: linear 27.40 vs L-TAE 33.93.
- **Post-publication fixes:** The repo corrected swapped precision/recall and a batch-size-dependent regression MSE. It also fixed "Prithvi's patch embedding being re-initialised when used with Siamese decoders", which affects change detection, and notes that "some numbers differ from the paper". — [GitHub](https://github.com/VMarsocci/pangaea-bench)
- **Repo now supports:** Prithvi-EO-2.0 (100M, 300M, 600M), TerraMind, THOR, SkySense, Clay v1.5, Galileo, AnySat, MMEarth, DINOv3, RAMEN. Copernicus-FM is not listed. — [GitHub](https://github.com/VMarsocci/pangaea-bench)
- **Code:** https://github.com/VMarsocci/pangaea-bench

**A2. GEO-Bench (original) and Prithvi-EO-2.0's own GEO-Bench evaluation**
- **GEO-Bench citation:** Lacoste A., Lehmann N., Rodriguez P., Sherwin E.D., Kerner H., Lütjens B., Irvin J.A., Dao D., Alemohammad H., Drouin A., Gunturkun M., Huang G., Vazquez D., Newman D., Bengio Y., Ermon S., Zhu X.X. "GEO-Bench: Toward Foundation Models for Earth Monitoring." arXiv:2306.03831; 6 Jun 2023, v2 23 Dec 2023. — [arXiv](https://arxiv.org/html/2306.03831v2)
  - Venue: commonly cited as NeurIPS 2023 Datasets & Benchmarks, but the fetched page does not say so (unverified).
- **GEO-Bench content:**
  - 12 datasets (6 classification, 6 segmentation) and 20 baselines.
  - Baselines: ResNet18/50, ConvNeXt-B, ViT-T/S and SwinV2-T, with ImageNet, SeCo, MoCo-S2 or DINO-S2 pretraining; segmentation uses ResNet18/50/101 with U-Net or DeepLabV3.
  - **Prithvi is not included**; the paper predates Prithvi. — [arXiv](https://arxiv.org/html/2306.03831v2)
- **Prithvi-EO-2.0 paper citation:** Szwarcman, Roy, Fraccaro, Gíslason, … Moreno (41 authors; IBM Research, NASA MSFC, UAH, Jülich, Clark University and others). "Prithvi-EO-2.0: A Versatile Multi-Temporal Foundation Model for Earth Observation Applications." arXiv:2412.02732; v1 Dec 2024, v3 6 Mar 2026. — [arXiv v3](https://arxiv.org/html/2412.02732v3); [abs](https://arxiv.org/abs/2412.02732)
  - A ResearchGate record titled "…Multitemporal Foundation Model…" suggests a journal version; the venue is unverified. — [ResearchGate](https://www.researchgate.net/publication/398609009_Prithvi-EO-20_A_Versatile_Multitemporal_Foundation_Model_for_Earth_Observation_Applications)
- **GEO-Bench models compared:** MoCo, DINO, DeCUR (ResNet-50), Scale-MAE, DOFA, Satlas, and Prithvi-EO-1.0 (100M), against Prithvi-EO-2.0 100M/300M/600M, each with and without temporal-location (TL) embeddings. SatMAE, CROMA, SSL4EO and Clay are **not** in this comparison. — [arXiv v3](https://arxiv.org/html/2412.02732v3)
- **GEO-Bench results (self-reported)** — [arXiv v3](https://arxiv.org/html/2412.02732v3):
  - Classification: DOFA, 600M-TL and 600M are top, with DOFA leading.
  - Segmentation: 600M-TL and 600M lead "with a noticeable margin" over the DeCUR and DINO ResNets.
  - Combined: these two variants are best across all 12 datasets.
  - The text says 2.0-100M improves about 3% over 1.0-100M. The abstract claims +8% over the predecessor. The v2 abstract claims it "outperforms six other geospatial foundation models" at 0.1–15 m resolution. — [arXiv abs](https://arxiv.org/abs/2412.02732) (via search snippet)
  - Per-dataset numbers appear only in figures.
- **Non-GEO-Bench tasks vs supervised baselines (self-reported)** — [arXiv v3](https://arxiv.org/html/2412.02732v3):
  - **Sen1Floods11:** 600M-TL 90.3 mIoU vs 1.0-100M 88.3. Compared only with the predecessor.
  - **Burn scars:** 600M and 600M-TL 90.5 vs 1.0 86.9. The text says the gap is 5.6 points but the table gives 6.4 (internal inconsistency).
  - **Burn intensity:** U-Net 26.3; U-Net (ResNet-50) 28.8; Prithvi 300M 31.2; Prithvi 600M 31.1.
  - **Landslide4Sense, full data:** U-Net 70.4; Prithvi 300M 71.3; Prithvi 600M 70.4.
  - **Landslide4Sense, ~1% data:** U-Net 59.7; U-Net++ 55.5; Prithvi 300M 64.5; Prithvi 600M 67.0.
  - **US multi-temporal crop segmentation:** U-Net 42.6; 1.0-100M 42.7; 300M 48.6; 600M 50.7.
  - **Sen4Map land cover (weighted F1), full data:** ViViT 72.7 vs 600M 76.1.
  - **Sen4Map land cover, 6.25% labels:** ViViT 55.0 vs 600M 62.3.
  - **PASTIS, 10% / 100% labels:**

    | Model | 10% | 100% |
    |---|---|---|
    | U-TAE | 36.9 | 52.9 |
    | Prithvi 600M | 37.4 | 53.4 |
    | Prithvi 300M | 36.3 | 51.6 |
    | DOFA | 20.4 | 37.0 |
    | Satlas | 15.8 | 31.5 |
    | Presto | 20.1 | 28.1 |

  - **BioMassters AGB (RMSE, lower is better):** baseline 27.49; best Prithvi (300M, 12 S2 frames, LoRA) 33.40. **Prithvi is worse here.**
  - **GPP (R², test years 2018/2019/2020/2021):** Prithvi 600M-TL 0.88 / 0.80 / 0.83 / 0.74 vs ResNet18 0.76 / 0.81 / 0.73 / 0.70.
- **Code:** https://github.com/NASA-IMPACT/Prithvi-EO-2.0; https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0; https://github.com/IBM/terratorch — [arXiv v3](https://arxiv.org/html/2412.02732v3)

**A3. GEO-Bench-2 (successor to GEO-Bench)**
- **Citation:** Simumba N., Lehmann N., Fraccaro P., Alemohammad H., De Mel G., Khan S., Maskey M., Longepe N., Zhu X.X., Kerner H., Bernabe-Moreno J., Lacoste A. "GEO-Bench-2: From Performance to Capability, Rethinking Evaluation in Geospatial AI." arXiv:2511.15658; v1 Nov 2025, v2 2 Feb 2026. arXiv preprint; no venue stated. — [arXiv HTML v2](https://arxiv.org/html/2511.15658v2)
- **Models:**
  - General vision: ResNet-50 (ImageNet), ConvNeXt-L/XL, DINOv3-ViT-L-SAT, DINOv3-ConvNeXt-L-WEB.
  - EO-specific: ResNet-50 DeCUR, DOFA-ViT-300M, Clay-V1 ViT-B, Satlas-SwinB-S2, Satlas-NAIP, TerraMind-V1-B/L.
  - Prithvi: **Prithvi-EO-V2-300M-TL and -600M-TL**. Prithvi-1.0, Galileo, Copernicus-FM and AnySat are not in the visible text. — [arXiv](https://arxiv.org/html/2511.15658v2)
- **Datasets (19):** BEN V2, TreeSatAI, So2Sat, ForestNet, BioMassters, CaFFe, CloudSen12, NASA Burn Scars, DynamicEarthNet, FLAIR 2, FTW, KuroSiwo, PASTIS (semantic and panoptic), SpaceNet2, SpaceNet7, EverWatch, NZCattle, Substations. — [arXiv](https://arxiv.org/html/2511.15658v2)
- **Capability groups (9):** Core, Pixel-wise, Classification, Detection, Multi-Temporal, <10 m, ≥10 m, RGB/NIR, Multi-Spectral-Dependent. — [arXiv](https://arxiv.org/html/2511.15658v2)
- **Prithvi results:**
  - Prithvi-EO-2.0-600M is "taking the podium in the Multi-Spectral-Dependent capability", alongside TerraMind-V1-Large and Clay-V1 ViT-B.
  - "Even the 7B RGB-only model [DINOv3] could not surpass the 10× smaller Prithvi-EO-2.0 in crop classification."
  - TerraMind-V1-L leads the multi-spectral and multi-temporal capabilities.
  - ViT-based GeoFMs underperform on detection, possibly because the Faster R-CNN and Mask R-CNN heads have convolutional inductive biases. — [arXiv](https://arxiv.org/html/2511.15658v2)
- **Table 1 ranks** (from a search-engine reading of the PDF, **unverified**; tables are images in the HTML) — [arXiv PDF v2](https://arxiv.org/pdf/2511.15658v2):
  - Prithvi 600M-TL: 5th Core, 2nd Multi-Spectral.
  - Prithvi 300M-TL: 9th Core, 9th Multi-Spectral.
  - TerraMind-V1-L: 6th Core, 1st Multi-Temporal, 1st Multi-Spectral.
- **AI Alliance summary of the full fine-tuning results:** — [AI Alliance blog](https://thealliance.ai/blog/geo-bench-2-from-performance-to-capability-rethinking-evaluation-in-geospatial-ai)
  - Core: Clay V1 leads, followed by ConvNeXt models.
  - <10 m and RGB/NIR: DINOv3 and ConvNeXt are on top.
  - "TerraMind and Prithvi-EO-2.0 … lead in multispectral-dependent tasks."
- **Code/leaderboard:** Hugging Face leaderboard (full fine-tuning and frozen-encoder views); integrates with TerraTorch. Docs: https://geo-bench-2.readthedocs.io/ — [arXiv](https://arxiv.org/html/2511.15658v2); [docs](https://geo-bench-2.readthedocs.io/)

**A4. PhilEO Bench (ESA Φ-lab)**
- **Citation:** Fibaek C., Camilleri L., Luyts A., Dionelis N., Le Saux B. "PhilEO Bench: Evaluating Geo-Spatial Foundation Models." arXiv:2401.04464, 9 Jan 2024. — [arXiv HTML](https://arxiv.org/html/2401.04464v1)
  - Venue: IGARSS 2024 is often cited but is not stated on the fetched page (unverified). An EGU24 abstract exists. — [EGU24-17934](https://meetingorganizer.copernicus.org/EGU24/EGU24-17934.html)
- **Models:** Prithvi (1.0), SatMAE, SeCo, ResNet, in-house MAE ViTs, U-Nets (including a "GeoAware U-Net"), ViTCNN. All use a common U-Net-style decoder for segmentation and a linear head for classification; both linear probing and fine-tuning are run. — [arXiv](https://arxiv.org/html/2401.04464v1)
- **Tasks:** a global Sentinel-2 dataset of about 400 GB with three tasks: building density (regression), road segmentation, and land cover (ESA WorldCover, 11 classes). Experiments use n-shot settings. — [arXiv](https://arxiv.org/html/2401.04464v1); [search summary](https://arxiv.org/abs/2401.04464)
- **Prithvi findings** (no exact numbers in the text; figures only) — [arXiv](https://arxiv.org/html/2401.04464v1):
  - "the Prithvi-based models result in the lowest MSE scores" on building density.
  - However, U-Nets are "better at picking out finer details".
  - The authors say Prithvi models "are trained and evaluated on 30m resolution data, skewing the results in their favour".
  - The fine-tuned GeoAware U-Net gives the best overall land-cover performance.
  - The MAE ViT design "does not lend itself well to image-to-image downstream tasks"; "even a basic U-Net" outperforms SatMAE and Prithvi.
  - Prithvi-1.0 is described as trained on US data only and not global, with six bands at 30 m. The paper's implementation section says "8-band", which is an internal inconsistency.
- **Code/models:** [HF PhilEO-Bench](https://huggingface.co/PhilEO-community/PhilEO-Bench). The fetched paper page links no GitHub repo; the search summary mentions an ESA-PhiLab GitHub (unverified).

**A5. Analemma ∞: temporal benchmark (Nov 2026)**
- **Citation:** López-Cifuentes A., Martínez-Ferrer L., Bravo Pérez-Villar J.I. (Xoople). "Analemma ∞: A Temporal Benchmark for Geospatial Foundation Models." arXiv:2611.34240; v1 25 Nov 2026, v2 2 Dec 2026. arXiv preprint. — [arXiv abs](https://arxiv.org/abs/2611.34240); [HTML](https://arxiv.org/html/2611.34240)
- **Models:** TESSERA (v1, v1.1, v2-M), Presto, AlphaEarth, OlmoEarth v1.3-Base, OlmoEarth v1-Base, Galileo base, RAMEN base, DINOv3 (SAT), MOSAIKS, **Prithvi-EO 2.0 300M**, and from-scratch baselines. AnySat is excluded because its pretraining data includes PASTIS-HD. — [HTML](https://arxiv.org/html/2611.34240)
- **Datasets (6):** TreeSatAI-TS, Austrian Crop (classification and segmentation), PASTIS-R, Crop Type Mapping (South Sudan), BioMassters, Borneo CHM. — [HTML](https://arxiv.org/html/2611.34240)
- **Prithvi-EO 2.0 (low-label / high-label)** vs leaders — [HTML](https://arxiv.org/html/2611.34240):

  | Task | Prithvi-EO 2.0 | TESSERA v2-M | OlmoEarth v1.3-B | From scratch (monthly) |
  |---|---|---|---|---|
  | Austrian Crop cls, wF1 (1% / 30%) | 23.50 / 26.40 | 71.19 / 84.19 | 38.62 / 61.29 | 60.32 / 81.08 |
  | PASTIS-R mIoU | 12.29 / 31.28 | 28.86 / 66.67 | 24.73 / 59.47 | 22.14 / 62.60 |
  | Austrian Crop seg mIoU | 6.39 / 16.19 | 31.38 / 59.88 | 23.66 / 49.15 | 16.39 / 46.86 |
  | CTM mIoU (10% / all) | 18.15 / 43.80 | 37.43 / 60.85 | 42.00 / 58.73 | 41.33 / 61.49 |
  | BioMassters RMSE | 44.58 / 36.42 | 33.57 / 30.75 | 32.74 / 30.86 | 35.78 / 32.09 |
  | Borneo CHM RMSE | 35.27 / 17.92 | 35.19 / 13.08 | 31.44 / 13.76 | 35.65 / 14.85 |

  - PASTIS-R for other models: Galileo base 16.21 / 52.55; AlphaEarth 22.82 / 54.96; Presto 18.21 / 51.42.
  - TreeSatAI-TS is n/a for Prithvi because its 16×16-px token cannot tile the 6×6-px plots, so Prithvi gets no global score.
  - Prithvi-EO 2.0 is named among encoders that fall below the from-scratch model at the most permissive label ratio on at least four tasks.
- **Headline findings** — [abs](https://arxiv.org/abs/2611.34240):
  - TESSERA ranks first overall.
  - A from-scratch model on monthly composites beats every foundation model except OlmoEarth v1.3-Base.
- **Code:** "Data, harness and leaderboard will be publicly released soon" (not yet available). — [abs](https://arxiv.org/abs/2611.34240)

**A6. geo-eval-harness: 100-model controlled comparison (Nov 2026)**
- **Citation:** Lehmann N., Robinson C., Corley I., Marcus J., Becker-Reshef I., Lavista Ferres J.M., Kerner H. "geo-eval-harness: An Evaluation Harness for Geospatial Foundation Models." arXiv:2611.33990, 25 Nov 2026. arXiv preprint. — [arXiv abs](https://arxiv.org/abs/2611.33990); [HTML](https://arxiv.org/html/2611.33990)
- **Scope:** 100 GFMs and general vision models on 6 classification and 14 segmentation datasets.
  - Probes: kNN and linear probes; UPerNet on frozen or LoRA-adapted encoders.
  - Most datasets come from GEO-Bench-2, plus BRIGHT, HOTOSM, LoveDA, OpenEarthMap-SAR, Sen1Floods11 (S1 and S2), and EuroSAT with a spatial split. — [HTML](https://arxiv.org/html/2611.33990)
- **Prithvi results** — [HTML](https://arxiv.org/html/2611.33990):

  | Model | Linear-probe RGB rank (of 100) | kNN RGB rank (of 100) | All-band Mean4 | All-band Rank4 (of 85) |
  |---|---|---|---|---|
  | Prithvi-v2 600M | 48.0 | 88.7 | – | – |
  | Prithvi-v2 300M | – | – | 73.5 | 27.8 |
  | DOFA-L | 3.8 | 9.5 | 74.0 | 17.5 |
  | OlmoEarth v1.3 base | – | – | 78.4 | 3.8 |

  - Prithvi-v2 600M was run on 13 frozen segmentation datasets.
  - Prithvi's LoRA segmentation results were not visible in the fetched content.
- **Notes:**
  - Prithvi's authors reviewed the harness, and their feedback fixed preprocessing and feature-extraction problems.
  - The 600M model costs 630.4M parameters, 334.6 GFLOPs at 224 px, and 59 images/s. — [HTML](https://arxiv.org/html/2611.33990)
- **Key findings:**
  - General vision backbones are competitive on RGB classification and high-resolution segmentation; GFMs are better on multispectral tasks.
  - For any two top-10 classification models on a dataset, the 95% confidence intervals overlap 73% of the time. — [abs](https://arxiv.org/abs/2611.33990)
- **Code:** https://github.com/torchgeo/geo-eval-harness

#### B. Model papers whose benchmark tables include Prithvi

**B1. TerraMind (IBM / ESA Φ-lab / ETH)**
- **Citation:** Jakubik J., Yang F., Blumenstiel B., et al. "TerraMind: Large-Scale Generative Multimodality for Earth Observation." arXiv:2504.11171; v5 stamped 17 Jun 2026.
  - Venue: ICCV 2025 is often cited but is not stated on the fetched page (unverified). — [arXiv HTML](https://arxiv.org/html/2504.11171)
- **Results:**
  - PANGAEA (Table 6) reuses Prithvi 1.0 100M's PANGAEA numbers: average 51.00 mIoU, rank 11.00. TerraMind v1-B scores 58.35 / 3.94 and v1-L 59.57 / 3.44; U-Net scores 57.58 / 4.89. "TerraMindv1-B outperforms all other GeoFMs by at least 3pp avg. mIoU."
  - Prithvi-EO-2.0 300M appears only in Table 4 (fine-tuned water-body mapping, S2 input): IoU 80.97, vs a zero-shot TerraMind-B at 45.40. — [arXiv](https://arxiv.org/html/2504.11171)
- **Code:** https://github.com/ibm/terramind

**B2. Galileo (NASA Harvest / Ai2 / McGill and others)**
- **Citation:** Tseng G., Fuller A., Reil M., Herzog H., Beukema P., Bastani F., Green J.R., Shelhamer E., Kerner H., Rolnick D. "Galileo: Learning Global & Local Features of Many Remote Sensing Modalities." arXiv:2502.09356; v3 4 Jun 2025.
  - Venue: ICML 2025 is not confirmed on the fetched page (unverified). — [arXiv HTML](https://arxiv.org/html/2502.09356)
- **Models:** SatMAE, SatMAE++, CROMA, SoftCon, DOFA-v1, Satlas, MMEarth, DeCUR, **Prithvi 2.0 (ViT-L)**, Presto, AnySat, Galileo. — [arXiv](https://arxiv.org/html/2502.09356)
- **Prithvi 2.0 results (100% / 1% labels)** — [arXiv](https://arxiv.org/html/2502.09356):

  | Dataset | Metric | kNN | Fine-tuned | Linear probe |
  |---|---|---|---|---|
  | m-EuroSat | Top-1 acc. | 80.2 / 48.0 | 96.5 / 51.5 | – |
  | m-BigEarthNet | F1 | 49.4 / 28.8 | 69.0 / 37.1 | – |
  | m-So2Sat | Top-1 acc. | 29.5 / 26.1 | 54.6 / 31.0 | – |
  | m-Brick-Kiln | Top-1 acc. | 87.9 / 80.6 | 98.6 / 96.2 | – |
  | m-Cashew-Plant | mIoU | – | – | 26.7 / 23.2 |
  | m-SA-Crop-Type | mIoU | – | – | 22.9 / 15.7 |
  | MADOS | mIoU | – | – | 50.0 / 18.9 |
  | PASTIS | mIoU | – | – | 29.3 / 13.2 (garbled row; unverified) |

  - Sen1Floods11 is "N/A" because Prithvi 2.0 does not process SAR.
  - Prithvi 2.0's average image-task rank is **11.7**, vs **3.0** for Galileo-Base.
- **Code:** https://github.com/nasaharvest/galileo

**B3. OlmoEarth (Ai2)**
- **Citation:** Team OlmoEarth (Herzog H., Bastani F., Zhang Y., Tseng G., Redmon J., Kerner H., Shelhamer E., Farhadi A., Krishna R., Beukema P., et al.). "OlmoEarth: Stable Latent Image Modeling for Multimodal Earth Observation." arXiv:2511.13655, 17 Nov 2025. arXiv preprint. — [arXiv HTML](https://arxiv.org/html/2511.13655v1)
  - Later reports exist: OlmoEarth v1.2 ([arXiv 2605.20804](https://arxiv.org/pdf/2605.20804)) and v1.3 Embeddings ([arXiv 2610.32294](https://arxiv.org/pdf/2610.32294)). Their Prithvi content was not checked.
- **Models:** AnySat, Clay (ViT-L), CopernicusFM, CROMA, DINOv3 variants, Galileo, Panopticon, Presto, **Prithvi v2 (Large, Huge)**, Satlas, TerraMind, TESSERA. AlphaEarth appears only in an appendix. — [arXiv](https://arxiv.org/html/2511.13655v1)
- **Tasks:**
  - GEO-Bench subsets: m-bigearthnet, m-so2sat, m-brick-kiln, m-forestnet, m-eurosat, m-cashewplant, m-SA-crop-type.
  - Others: BreizhCrops, CropHarvest, PASTIS, MADOS, Sen1Floods11.
  - Partner tasks, including a "Forest Loss Driver" task that has a mining class. — [arXiv](https://arxiv.org/html/2511.13655v1)
- **Prithvi v2 results** (column alignment partly unverified) — [arXiv](https://arxiv.org/html/2511.13655v1):

  | Dataset | kNN/LP: Large / Huge | Full fine-tuning: Huge | Best listed |
  |---|---|---|---|
  | m-bigearthnet | 51.6 / 51.0 | 70.6 | Panopticon 64.9 (kNN/LP); TerraMind-L 74.0 (FT) |
  | m-so2sat | 34.7 / 34.0 | 64.7 | – |
  | m-eurosat | 82.2 / 81.2 | 96.8 | – |
  | m-brick-kiln | – | 98.2 | – |
  | m-cashewplant | – | 81.1 | – |

- **Headline (self-reported):** OlmoEarth is best in 15 of 24 kNN/LP tasks and 19 of 29 fine-tuning tasks, against 12 other foundation models. — [search summary of arXiv 2511.13655](https://arxiv.org/pdf/2511.13655)
- **Code:** github.com/allenai/olmoearth_pretrain; github.com/allenai/olmoearth_projects

**B4. AlphaEarth Foundations (Google DeepMind)**
- **Citation:** Brown C.F., Kazmierski M.R., Pasquarella V.J., et al. "AlphaEarth Foundations: An embedding field model for accurate and efficient global mapping from sparse label data." arXiv:2507.22291; v2 8 Sep 2025. arXiv preprint. — [arXiv HTML v2](https://arxiv.org/html/2507.22291v2)
- **Baselines:** Prithvi, SatCLIP, Clay, CCDC, MOSAIKS, composites, and an ImageNet ViT control. The Prithvi version is not stated in the visible text; the reference list cites "Prithvi-100M" (unverified which variant was run).
- **Tasks:** 15 evaluations from 11 datasets: LCMAP; LUCAS land cover (15 classes) and land use (40 classes); GLaNCE; Africa crop mask; Canada crops; Ethiopia crops; US trees; Descals oil palm; OpenET evapotranspiration; ASTER GED emissivity.
- **Protocol:** kNN or linear transfer at 1, 10, or max-trial labels per class.
- **Results:** AEF reduces error vs the next-best method by about 23.9% (max-trial), 10.4% (10-shot) and 4.18% (1-shot). Prithvi-specific numbers were not retrieved. — [arXiv](https://arxiv.org/html/2507.22291v2)
- **Secondary summary:** AEF "consistently outperforms all baselines… SatCLIP, Prithvi, and Clay". — [ArXivIQ summary](https://arxiviq.substack.com/p/alphaearth-foundations-an-embedding)

**B5. Foundation-model composition (GEO-Bench)**
- **Citation:** Man Duc Chuc. "Towards Scalable and Generalizable Earth Observation Data Mining via Foundation Model Composition." arXiv:2506.20174, 25–26 Jun 2025. — [arXiv](https://arxiv.org/abs/2506.20174)
- **Content:** Compares Prithvi, Hiera, DOFA and others on 11 GEO-Bench datasets. Feature-level ensembles of smaller models "can match or exceed" larger models. No Prithvi numbers were retrieved, and the Prithvi version is not stated.

#### C. Independent application-level comparisons that include Prithvi

**C1. Kaushik et al., flood inundation benchmark**
- **Citation:** Kaushik S., Maurya L., Tellman E., Zhang Z. "Assessing the value of Geo-Foundational Models for Flood Inundation Mapping: Benchmarking models for Sentinel-1, Sentinel-2, and Planetscope for end-users." arXiv:2511.01990; v1 3 Nov 2025, v2 6 Nov 2025, v3 16 Jan 2026. — [arXiv](https://arxiv.org/abs/2511.01990v2)
  - A University of Portsmouth portal entry suggests a published version; venue unverified. — [Portsmouth portal](https://researchportal.port.ac.uk/en/publications/assessing-geo-foundational-models-for-flood-inundation-mapping-be/)
- **Models:** Prithvi 2.0 (stated as 650M), Clay V1.5 (26M), DOFA (410M), UViT; baselines TransNorm, U-Net and Attention U-Net. Data: 19 sites in 5 regions; leave-one-region-out (LORO) cross-validation.
- **Results:**
  - LORO mIoU, mean (SD):

    | Model | PlanetScope | Sentinel-2 | Sentinel-1 |
    |---|---|---|---|
    | Clay | 0.72 (0.04) | 0.66 (0.07) | 0.51 (0.08) |
    | Prithvi | 0.70 (0.05) | 0.64 (0.09) | 0.49 (0.13) |
    | DOFA | 0.67 (0.07) | 0.64 (0.04) | 0.49 (0.09) |

  - Best single split for Prithvi: Sentinel-1, 0.57.
  - Few-shot with 5 PlanetScope images: Clay 0.64, DOFA 0.35, **Prithvi 0.24**.
  - Clay is about 3× faster than Prithvi, and about 4% better than U-Net across all 19 sites. No reasons are given for Prithvi's results. — [arXiv](https://arxiv.org/abs/2511.01990v2)

**C2. Farajpoor & Narimani, compact flood models**
- **Citation:** Farajpoor P., Narimani M. "Accuracy and efficiency of compact foundation models for surface-water mapping during floods." arXiv:2610.34904, 26 Oct 2026. — [arXiv](https://arxiv.org/abs/2610.34904)
- **Setup:** Prithvi-EO-2.0-Tiny (fine-tuned and frozen), a random-init version of the same architecture, a similar-size U-Net, and index thresholds. Data: Sen1Floods11, 446 hand-labeled S2 chips from 11 events.
- **Results:**
  - Official test with 252 training chips (water IoU): **U-Net 0.856 vs Prithvi-Tiny 0.833**.
  - Pretraining gain over random init: +0.046 IoU at 25 chips, +0.023 at 252 chips.
  - Event-exclusion mean IoU: Prithvi-Tiny 0.768 vs U-Net 0.777 (the paired interval includes zero).
  - Latency on GPU: 16.1 ms vs 30.6 ms.
  - Errors concentrate near water boundaries.
- **Code:** https://github.com/MohammadrezaNarimaniUCDavis/Prithvi_Tiny_Floodwater_GeoAI

**C3. Prithvi-CAFE (unverified; seen only in a search snippet)**
- **Citation:** arXiv:2601.02315. "Prithvi-Complimentary Adaptive Fusion Encoder (CAFE): unlocking full-potential for flood inundation mapping." — [arXiv HTML](https://arxiv.org/html/2601.02315v1)
- **Reported results:**
  - Hold-out site IoU: CAFE 81.37 vs U-Net 70.57 vs original Prithvi 72.42.
  - FloodPlanet: 64.70 vs U-Net 60.14.
- Not fetched; authors unverified.

**C4. EGU26-6586 (unverified; conference abstract seen only in a search snippet)**
- SAR flood mapping under out-of-distribution conditions: Prithvi 0.768 mIoU vs SegFormer 0.772 vs U-Net 0.712. — [EGU26-6586](https://meetingorganizer.copernicus.org/EGU26/EGU26-6586.html)

**C5. SmallMinesDS: artisanal gold mining (Ghana)**
- See Q4 for details. Prithvi-EO-2.0 300M scored IoU 0.7579, the best in the study. — [DLR elib](https://elib.dlr.de/221107/)

**C6. Kristen, Kulmer & Hirschmugl (2026), alpine habitat change detection at 0.5 m with LiDAR**
- **Citation:** "Benchmarking Geospatial Foundation Models Against a Supervised Baseline for Fine-Grained Alpine Habitat Change Detection with Very High-Resolution Imagery and LiDAR." *Remote Sensing* 18(22):3975, 19 Nov 2026. DOI 10.3390/rs18223975. — [MDPI](https://www.mdpi.com/2072-4292/18/22/3975)
- **Models:**
  - GFMs: Clay v1.0, Clay v1.5, Prithvi-EO-2.0 300M, DOFA, TerraMind.
  - Baselines: U-Net with an ImageNet MiT-B2 encoder, and U-Net with ResNet-50.
  - All encoders fully fine-tuned. Decoders: FCN for Clay and Prithvi; U-Net for DOFA and TerraMind.
- **Results, Prithvi vs MiT-B2 U-Net (mean of 3 seeds):**
  - Segmentation macro IoU: 0.216 vs 0.226.
  - Binary change: 0.394 vs 0.389.
  - Multi-class change: 0.204 vs 0.209.
  - None of these differences is robust under a seed-plus-tile bootstrap.
  - Prithvi is robustly **behind Clay v1.0** on all three metrics and robustly ahead of the ResNet-50 U-Net.
- **Stated possible reasons** (not isolated):
  - 30 m HLS pretraining vs the 0.5 m data.
  - ViT-L vs ViT-B.
  - Patch size 16 (8 m tokens) vs Clay's 8.
  - The HLS band interface: no height channel, so the nDSM input had to be newly initialised.
  - A different pretraining objective. — [MDPI](https://www.mdpi.com/2072-4292/18/22/3975)

**C7. Urban embeddings study (unverified; abstract and secondary summaries only)**
- **Citation:** arXiv:2604.03456 (Apr 2026), apparently titled "Earth Embeddings Reveal Diverse Urban Signals from Space". — [arXiv abs](https://arxiv.org/abs/2604.03456)
- **Comparison:** AlphaEarth vs Prithvi-EO-2.0-300M vs Clay-v1.5, predicting 14 neighborhood indicators in 6 US metros for 2020–2023.
- **Results:**
  - Ranking by R²: AlphaEarth > Prithvi > Clay in every domain.
  - Native 64-d AlphaEarth embeddings beat 64-d reductions of Prithvi and Clay.
  - Prithvi fluctuates more from year to year.

**C8. On-orbit GFM execution (unverified; search snippet only)**
- *Remote Sensing* 2026, 18(19):3371, DOI 10.3390/rs18193371. — [DOI](https://doi.org/10.3390/rs18193371)
- A roughly 16× smaller encoder distilled from Prithvi-EO-2.0-300M "can retain broadly comparable performance across five EO tasks", using frozen encoders with fine-tuned heads.

**C9. PEFT study (IBM / ETH)**
- **Citation:** Marti-Escofet F., Blumenstiel B., Scheibenreif L., Fraccaro P., Schindler K. "Fine-tune Smarter, Not Harder: Parameter-Efficient Fine-Tuning for Geospatial Foundation Models." arXiv:2504.17397; v1 24 Apr 2025, v2 13 Jun 2025. — [arXiv](https://arxiv.org/abs/2504.17397)
- **Findings:**
  - PEFT "match[es] or even exceed[s]" full fine-tuning.
  - PEFT improves generalization to unseen regions.
  - The authors recommend UNet decoders and fine-tuning without metadata.
- The specific models were not visible on the abs page; Prithvi-EO-2.0 and TerraMind are likely but unverified.
- **Code:** https://github.com/IBM/peft-geofm

#### D. Benchmarks checked that do **not** report Prithvi
- **Copernicus-Bench / Copernicus-FM:**
  - Citation: Wang Y., Xiong Z., Liu C., Stewart A.J., Dujardin T., Bountos N.I., Zavras A., Gerken F., Papoutsis I., Leal-Taixé L., Zhu X.X. "Towards a Unified Copernicus Foundation Model for Earth Vision." arXiv:2503.11849, v3 31 Jul 2025. ICCV 2025 (supplement on CVF open access).
  - Table 4 compares only Supervised, Random, SoftCon, CROMA, DOFA and Copernicus-FM. **No Prithvi**; Prithvi appears only in related work.
  - Code: https://github.com/zhu-xlab/Copernicus-FM
  - — [arXiv v3](https://arxiv.org/html/2503.11849v3); [ICCV supp](https://openaccess.thecvf.com/content/ICCV2025/supplemental/Wang_Towards_a_Unified_ICCV_2025_supplemental.pdf)
- **FoMo-Bench / FoMo-Net:**
  - Citation: Bountos N.I., Ouaknine A., Papoutsis I., Rolnick D. arXiv:2312.10114, v3 24 Feb 2025. AAAI-25.
  - Prithvi is never mentioned in the fetched main text. Appendix F, which compares other foundation models, was not visible (unverified).
  - Code: https://github.com/RolnickLab/FoMo-Bench
  - — [arXiv v3](https://arxiv.org/html/2312.10114v3); [AAAI](https://ojs.aaai.org/index.php/AAAI/article/view/35002)
- **GEO-Bench (2023):** no Prithvi (see A2). — [arXiv](https://arxiv.org/html/2306.03831v2)

### Inferences
- **The protocol decides Prithvi's rank more than the model does.** The clearest example is PASTIS:

  | Source | Protocol | Prithvi PASTIS result |
  |---|---|---|
  | Prithvi-EO-2.0 paper | Fine-tuned, self-tuned | 53.4 mIoU (beats U-TAE 52.9) |
  | PANGAEA | Frozen + UPerNet (Prithvi-1.0) | 33.93 |
  | Galileo | Linear probe | 29.3 |
  | Analemma | Frozen + U-Net head, quarterly composites | 31.28 (vs 66.67 for TESSERA) |

  Likewise, GEO-Bench rank is "best" in the self-reported study but 11.7 in Galileo's swept re-evaluation.
- **Where Prithvi is strongest:**
  - HLS/Sentinel-2 multispectral inputs at 10–30 m.
  - Tasks close to its pretraining domain (HLS Burn Scars, Sen1Floods11-S2, US crops, landslides).
  - End-to-end fine-tuning.
  - Very low-label landslide and land-cover settings in the self-reported results.
- **Where Prithvi is weakest:**
  - Frozen-feature probes (kNN rank 88.7 of 100 on RGB).
  - High-resolution RGB and change-detection tasks (FBP, xView2, SpaceNet 7).
  - SAR or extra modalities (cannot ingest them).
  - Monthly or dense time series.
  - Regression of saturating quantities (biomass).
- **By 2025–2026, independent comparisons consistently put Prithvi-EO-2.0 below:**
  - TerraMind (GEO-Bench-2 multispectral/multitemporal; PANGAEA aggregate).
  - Galileo (Galileo paper; Analemma).
  - OlmoEarth (OlmoEarth paper; Analemma; geo-eval-harness).
  - TESSERA and AlphaEarth (Analemma; AEF paper).
  - Clay in some applied studies (flood LORO and few-shot; alpine habitats).

  Prithvi beats Clay in the urban-embedding study (unverified) and ties or beats U-Net on mining (SmallMinesDS) and several crop tasks.
- **A well-tuned U-Net is the most persistent bar.** It ranked 4.89 on PANGAEA, ahead of every GFM except TerraMind. It also beats Prithvi-Tiny on the Sen1Floods11 official test and matches Prithvi on alpine segmentation. A new method claiming to improve on Prithvi should beat both Prithvi-EO-2.0 and a U-Net (from scratch and ImageNet-initialised) under an identical protocol.
- **Model size matters little:** 300M ≈ 600M on SmallMinesDS, OlmoEarth (L vs H), Landslide4Sense and Sen4Map.

### Gaps
- Exact GEO-Bench-2 per-capability scores and live Hugging Face leaderboard values for Prithvi could not be extracted. Tables and figures are images, and the PDF exceeded the fetch limit. The rank values quoted are unverified.
- PANGAEA 2.0 (Dec 2026) results for Prithvi-EO-2.0, and the DOI of the IEEE GRSM version, were not found. Corrected Prithvi change-detection numbers after the Siamese patch-embedding fix were not retrieved.
- AlphaEarth's per-task Prithvi numbers, and which Prithvi variant it used, were not retrieved; the relevant appendix section was truncated.
- OlmoEarth's full per-task Prithvi rows, and its Forest Loss Driver (mining class) results for Prithvi, were not retrieved.
- FoMo-Bench Appendix F was not checked for Prithvi.
- The Panopticon, AnySat, DOFA and Copernicus-FM papers were not checked for their own Prithvi comparisons.
- No SustainBench-style evaluation of Prithvi was found. SustainBench (2021) predates Prithvi, and no later re-evaluation was located.
- Prithvi-CAFE, EGU26-6586, the urban-embedding study and the on-orbit study were seen only via snippets (unverified).
- The journal venue of the Prithvi-EO-2.0 paper is unverified.

---

## Q2. What specific weaknesses do benchmarks attribute to Prithvi?

### Takeaway
The recurring, evidence-backed weaknesses are:
1. A fixed six-band HLS optical interface, with no SAR, DEM or height input.
2. 30 m pretraining, which hurts high-resolution and fine-detail tasks.
3. Large patch tokens (14 or 16 px), which cannot resolve small objects or plots.
4. Rigid temporal handling: about 4 frames, no temporal mask, and weaker than L-TAE or pixel time-series models.
5. Weak frozen features (kNN/linear probe), so it needs end-to-end fine-tuning.
6. Sensitivity to input normalization and preprocessing.
7. Poor transfer across regions or sensors.
8. Weakness on change detection and on saturating regression targets.

Label-scarcity results are mixed: some low-label wins and some large few-shot losses.

### Cited Findings
**Fixed six HLS bands, no SAR or other modalities**
- Galileo reports Sen1Floods11 as "N/A" for Prithvi 2.0 because it does not process SAR. It also notes that Prithvi 2.0's normalization statistics cover only a subset of Sentinel-2 bands. — [Galileo](https://arxiv.org/html/2502.09356)
- geo-eval-harness: Prithvi "expects six HLS bands (blue, green, red, narrow NIR, and two SWIR), as reflectance multiplied by 10,000, standardized with its own pretraining statistics". — [geo-eval-harness](https://arxiv.org/html/2611.33990)
- In the alpine habitat study, Prithvi "maps spectral inputs to its HLS band positions and has no height channel, so the nDSM input is newly initialised" (listed as a confounder). — [Kristen et al. 2026](https://www.mdpi.com/2072-4292/18/22/3975)
- SmallMinesDS provides 13 bands (10 S2, S1 VV/VH, DEM), but Prithvi was run only on "RGB+" (RGB, narrow NIR, 2 SWIR). The band configuration "was driven by the input data requirement of the pretrained and FMs". — [SmallMinesDS PDF](https://elib.dlr.de/221107/1/SmallMinesDS.pdf)
- PANGAEA zero-pads missing bands for all models. — [PANGAEA](https://arxiv.org/html/2412.04204v2)
- PhilEO describes Prithvi-1.0 as six bands at 30 m and trained on US data only. — [PhilEO](https://arxiv.org/html/2401.04464v1)

**30 m pretraining resolution vs high-resolution tasks**
- On PANGAEA FBP (4 m Gaofen-2), Prithvi scores 46.81 vs U-Net 60.47 and RemoteCLIP 69.19. Downsampling FBP to 30 m drops Prithvi to 30.99. — [PANGAEA](https://arxiv.org/html/2412.04204v2)
- PhilEO: Prithvi's low MSE is "skew[ed]… in their favour" by 30 m evaluation, and U-Nets are "better at picking out finer details". — [PhilEO](https://arxiv.org/html/2401.04464v1)
- In the alpine study (0.5 m), the "resolution mismatch" is a hypothesized factor and is not isolated. — [Kristen et al.](https://www.mdpi.com/2072-4292/18/22/3975)
- GEO-Bench-2: on the <10 m and RGB/NIR capabilities, DINOv3 and ConvNeXt lead, not EO models. — [AI Alliance](https://thealliance.ai/blog/geo-bench-2-from-performance-to-capability-rethinking-evaluation-in-geospatial-ai)
- geo-eval-harness: Prithvi-v2 600M ranks 48.0 (linear) and 88.7 (kNN) of 100 on RGB classification. — [geo-eval-harness](https://arxiv.org/html/2611.33990)
- **Counter-claim:** the Prithvi-EO-2.0 paper reports good high-resolution performance on GEO-Bench (0.1–15 m) despite 30 m pretraining. — [Prithvi-EO-2.0](https://arxiv.org/html/2412.02732v3)

**Patch size and tokenization (small objects, small plots)**
- The 600M model's 14×14 patches required bilinear interpolation for landslide output. The 15×15 Sen4Map crops had to be upscaled to 224×224. A "large patch size" is among the reasons cited for poor burn-severity class separation. — [Prithvi-EO-2.0](https://arxiv.org/html/2412.02732v3)
- Analemma: Prithvi's 16×16-px token "does not tile the 6×6 px TreeSatAI-TS plots", so it could not be evaluated there. — [Analemma](https://arxiv.org/html/2611.34240)
- Alpine study: patch 16 means 8 m tokens at 0.5 m, vs Clay's 8 px (4 m). — [Kristen et al.](https://www.mdpi.com/2072-4292/18/22/3975)
- Flood: Prithvi-Tiny's errors concentrate near water boundaries. — [Farajpoor & Narimani](https://arxiv.org/abs/2610.34904)
- PANGAEA repo: a bug re-initialised Prithvi's patch embedding with Siamese (change-detection) decoders; it has since been fixed. — [GitHub](https://github.com/VMarsocci/pangaea-bench)

**Multi-temporal handling**
- PANGAEA: Prithvi has the lowest DEN score (27.86). "Uni-temporal models with L-TAE outperform Prithvi and SatlasNet" on multi-temporal datasets. — [PANGAEA](https://arxiv.org/html/2412.04204v2)
- Prithvi-EO-2.0 was pretrained with 4 frames; sequence length and irregular timing are noted as trade-offs. — [Prithvi-EO-2.0](https://arxiv.org/html/2412.02732v3)
- Analemma: Prithvi gets four quarterly frames (means of monthly composites) with no temporal mask, so missing quarters enter as zeros. Its date-conditioned variant fell within seed spread. It is below TESSERA v2-M and OlmoEarth v1.3-Base on every task, and below a from-scratch monthly model on nearly all tasks. — [Analemma](https://arxiv.org/html/2611.34240)
- **Counter-evidence:**
  - Fine-tuned Prithvi-EO-2.0 600M beats U-TAE on PASTIS (53.4 vs 52.9). — [Prithvi-EO-2.0](https://arxiv.org/html/2412.02732v3)
  - GEO-Bench-2: DINOv3-7B "could not surpass the 10× smaller Prithvi-EO-2.0 in crop classification". — [GEO-Bench-2](https://arxiv.org/html/2511.15658v2)

**Normalization and preprocessing sensitivity**
- Without normalization, Prithvi drops 19% on MADOS (49.98 → 40.31) and 3% on Burn Scars. — [PANGAEA](https://arxiv.org/html/2412.04204v2)
- geo-eval-harness: Prithvi's authors' review "identified preprocessing and feature-extraction problems that were then addressed". — [geo-eval-harness](https://arxiv.org/html/2611.33990)

**Frozen features vs fine-tuning**
- Fine-tuning lifts Prithvi on xView2 from 49.35 to 57.33 (+16%). — [PANGAEA](https://arxiv.org/html/2412.04204v2)
- m-So2Sat: kNN 29.5 vs fine-tuned 54.6. m-BigEarthNet: kNN 49.4 vs fine-tuned 69.0. — [Galileo](https://arxiv.org/html/2502.09356)
- RGB kNN rank 88.7 of 100. — [geo-eval-harness](https://arxiv.org/html/2611.33990)

**Label scarcity: mixed evidence**
- Prithvi wins at low labels:
  - Landslide4Sense at ~1% data: Prithvi 600M 67.0 vs U-Net 59.7.
  - Sen4Map at 6.25%: 62.3 vs ViViT 55.0. — [Prithvi-EO-2.0](https://arxiv.org/html/2412.02732v3)
  - PANGAEA at 10%: Prithvi beats U-Net on PASTIS-R (33.56 vs 29.53), CTM-SS (27.71 vs 13.88) and AI4SmallFarms (35.04 vs 34.84). — [PANGAEA](https://arxiv.org/html/2412.04204v2)
- Prithvi losses at low labels:
  - PANGAEA at 10%: it trails U-Net on FBP (29.98 vs 52.58) and xView2 (35.08 vs 46.77). — [PANGAEA](https://arxiv.org/html/2412.04204v2)
  - With 5 PlanetScope images: Prithvi 0.24 vs Clay 0.64. — [Kaushik et al.](https://arxiv.org/abs/2511.01990v2)
  - Analemma: very low scores at 1% labels (Austrian Crop seg 6.39 mIoU). — [Analemma](https://arxiv.org/html/2611.34240)
- The pretraining gain over random init is larger with fewer labels: +0.046 IoU at 25 chips vs +0.023 at 252. — [Farajpoor & Narimani](https://arxiv.org/abs/2610.34904)

**Geographic and domain generalization**
- Cross-region FBP drops Prithvi by 64% (46.81 → 16.75). — [PANGAEA](https://arxiv.org/html/2412.04204v2)
- Prithvi-1.0 is US-only and not global. — [PhilEO](https://arxiv.org/html/2401.04464v1)
- Under leave-one-region-out, Prithvi is slightly below Clay on all three sensors. — [Kaushik et al.](https://arxiv.org/abs/2511.01990v2)

**Change detection, object detection and regression**
- Change detection: xView2 49.35 vs Scale-MAE 60.72; SpaceNet 7 56.54 vs 62.96. — [PANGAEA](https://arxiv.org/html/2412.04204v2)
- Object detection: ViT-based GeoFMs underperform, possibly due to the convolutional biases of the detection heads. — [GEO-Bench-2](https://arxiv.org/html/2511.15658v2)
- Biomass regression:
  - Optical data saturate at high biomass, and predictions are smoother than observations. Best Prithvi RMSE is 33.40 vs a 27.49 baseline. — [Prithvi-EO-2.0](https://arxiv.org/html/2412.02732v3)
  - PANGAEA BioMassters RMSE: Prithvi 39.99 vs U-Net 35.67. — [PANGAEA](https://arxiv.org/html/2412.04204v2)

**Compute and scaling**
- Prithvi (650M as stated) is about 3× slower than Clay (26M). — [Kaushik et al.](https://arxiv.org/abs/2511.01990v2)
- Prithvi-v2 600M: 334.6 GFLOPs at 224 px, 59 images/s. — [geo-eval-harness](https://arxiv.org/html/2611.33990)
- "No substantial difference" between 300M and 600M on mining. — [SmallMinesDS PDF](https://elib.dlr.de/221107/1/SmallMinesDS.pdf)
- Large vs Huge are similar on GEO-Bench kNN tasks. — [OlmoEarth](https://arxiv.org/html/2511.13655v1)

### Inferences
- Several "weaknesses" are interface and adaptation problems rather than representation problems:
  - Band forcing.
  - Zero-filled missing frames.
  - Normalization mismatch.
  - Generic per-timestamp averaging. GEO-Bench-2 encodes each timestamp separately and averages, which may not use Prithvi's native 3D temporal patching (unverified for Prithvi specifically). — [GEO-Bench-2](https://arxiv.org/html/2511.15658v2)

  A fair comparison must document Prithvi's adaptation, and improvement methods can target these interfaces: spectral/SAR adapters, smaller patches, temporal masks, and normalization.
- PANGAEA shows a non-monotonic DEN curve for Prithvi: 32.28 at 10%, 33.43 at 50%, 27.86 at 100%. That suggests instability in the frozen + UPerNet + temporal setup and argues for multiple seeds.
- The MAE objective, cited by PhilEO as ill-suited to image-to-image tasks, plus weak kNN results, suggest Prithvi's features are not linearly separable. Gains in frozen-probe settings are therefore the easiest place to show improvement, and fine-tuned comparisons are the harder test.

### Gaps
- No benchmark isolates single causes, such as resolution vs patch size vs bands, with controlled ablations on Prithvi. The alpine study explicitly says its comparison does not isolate factors.
- No systematic study of Prithvi on small-object detection was found beyond the GEO-Bench-2 detection capability, where Prithvi-specific numbers were not extracted.
- PANGAEA's seed count for its main tables was not stated in the fetched text.

---

## Q3. What protocols do the benchmarks use, and what do they recommend for fair comparison and reporting?

### Takeaway
Two protocol families dominate:
- **Frozen encoder + UPerNet**, with label fractions (PANGAEA, Copernicus-Bench, Analemma, geo-eval-harness).
- **Full fine-tuning with a bounded hyperparameter search**, multiple seeds and IQM/bootstrap aggregation (GEO-Bench, GEO-Bench-2, the Prithvi-EO-2.0 paper).

Newer work (Galileo, OlmoEarth, Corley et al., Analemma, geo-eval-harness) adds:
- Matching each model's pretraining resize and normalization.
- kNN and linear probes.
- 3–10 seeds with confidence intervals.
- Explicit spatial or held-out-region splits.
- Releasing splits, metric code and head scripts.

These matter because unstated choices can shift scores by more than the gaps between models.

### Cited Findings
**Protocol by benchmark**

| Benchmark | Encoder | Decoder/head | Label fractions | Seeds/repeats | Other key settings | Source |
|---|---|---|---|---|---|---|
| GEO-Bench (2023) | Fine-tuning preferred; frozen allowed | — | official subsets 1, 2, 5, 10, 20, 50, 100% | ≥10 seeds | ≤16 HPO trials; IQM of normalized scores; stratified bootstrap (1000); flips/90° rotations only; publish per-seed CSV | [GEO-Bench](https://arxiv.org/html/2306.03831v2) |
| Prithvi-EO-2.0 on GEO-Bench | Fine-tuned | linear head (cls); U-Net (ResNets) / UPerNet (ViTs) | — | 10 seeds | 10 Bayesian HPO trials (Optuna, TerraTorch-iterate: LR, decoder depth, weight decay); resize to 224; each model's pretrained bands only | [Prithvi-EO-2.0](https://arxiv.org/html/2412.02732v3) |
| PANGAEA | **Frozen** (fine-tuning as ablation) | **UPerNet** on 4 feature levels; L-TAE or linear temporal aggregation for non-temporal models | 10/50/100% (stratified) | not stated | 80 epochs, Adam, LR 1e-4, batch 8, wd 0.05; zero-pad missing bands; per-dataset band mean/std; crop or resize plus sliding-window inference; identical decoder hyperparameters for all models | [PANGAEA](https://arxiv.org/html/2412.04204v2); [GitHub](https://github.com/VMarsocci/pangaea-bench) |
| GEO-Bench-2 | **Full fine-tuning** (main); separate frozen leaderboard | UNet (seg/reg; learned feature interpolation for ViTs); linear (cls); Faster/Mask R-CNN + FPN (det) | — | **5 repeats** | Optuna 16 trials (10 for detection); LR 1e-6–1e-3; batch {8,16,32}; AdamW wd 0.01; 50 epochs; early stopping; per-band z-score; min-max normalized scores, IQM, stratified bootstrap (100) | [GEO-Bench-2](https://arxiv.org/html/2511.15658v2) |
| Copernicus-Bench | Frozen | linear probe (cls); UPerNet (seg/reg/change) | not specified | 3 runs (mean ± sd) | 50 epochs; LR grid; supervised baselines from scratch for 80 epochs | [Copernicus-FM](https://arxiv.org/html/2503.11849v3) |
| Galileo | Frozen (kNN k=20; linear probe) + fine-tuning | linear | 100/20/5/1% | 5 linear-probe runs | LR sweeps; resize to each model's pretraining size; patch size 4 where variable; normalization-statistics sweeps (cites Corley et al.) | [Galileo](https://arxiv.org/html/2502.09356) |
| OlmoEarth | kNN (k=20) / linear probe (50 epochs) + full fine-tuning (encoder frozen for the first 20% of epochs) | linear | — | not stated | LR sweep {1e-4, 5e-4, 1e-3}; pooling and normalization sweeps; recommended patch sizes and resizing per Corley et al. | [OlmoEarth](https://arxiv.org/html/2511.13655v1) |
| Analemma ∞ | Frozen (precomputed embeddings) | MLP (cls); U-Net decoder (seg/reg); identical heads per dataset | 1/30/100% (task-specific grids) | 3 seeds, mean ± sample sd | weighted F1 / mIoU / RMSE; best epoch on validation | [Analemma](https://arxiv.org/html/2611.34240) |
| geo-eval-harness | Frozen + LoRA (rank 8); full fine-tuning only in a sensitivity analysis | kNN (k=5) and L-BFGS logistic regression (40 C values) for cls; UPerNet for seg | — | 3 seeds (seg); 95% bootstrap CIs, 200 resamples (cls) | AdamW, batch 16, decoder LR 1e-3, 30 epochs cosine; bands selected by name; model-specific pretraining units and statistics where needed; compute reported | [geo-eval-harness](https://arxiv.org/html/2611.33990) |
| FoMo-Bench | Fine-tuning (FoMo-Net); linear probe (PolyNet) | small decoder; Faster R-CNN | — | 3 seeds | — | [FoMo](https://arxiv.org/html/2312.10114v3) |
| PhilEO Bench | Linear probe and fine-tuning | common U-Net-style decoder; linear head | n-shot per region; fixed saved subsets | — | — | [PhilEO](https://arxiv.org/html/2401.04464v1) |

**Explicit recommendations**

GEO-Bench-2 — [GEO-Bench-2](https://arxiv.org/html/2511.15658v2):
- Follow mandatory guidelines and document the adaptation protocol with the provided template.
- Use a uniform search space; methods must be valid on at least 4 datasets.
- Cap HPO at 16 trials and select only on validation data.
- Repeat the best configuration 5 times.
- Keep preprocessing independent of the test set.
- Use the provided normalization and aggregation code.
- Submit at least one baseline-protocol entry for each new GeoFM; over-engineered per-dataset settings can lead to rejection.
- The authors recommend fine-tuning.

GEO-Bench — [GEO-Bench](https://arxiv.org/html/2306.03831v2):
- At least 10 seeds.
- IQM with bootstrap confidence intervals.
- Normalized scores.
- Release per-seed results.

PANGAEA — [GitHub](https://github.com/VMarsocci/pangaea-bench):
- "Hyperparameters should not be changed when benchmarking."

Analemma — [Analemma](https://arxiv.org/html/2611.34240):
- Release a footprint and acquisition date per sample.
- Release splits as index files, not prose.
- Release the complete training script for every head.
- Release the metric as code, including how it is aggregated (pooled vs per-sample mIoU).
- Supply raw inputs under a contract that fixes band order, units and resolution.
- Report every result with its spread and experimental axes (label ratio, temporal extent, benchmark-run vs user-submitted).
- Size of the effect: three unstated choices shift TESSERA v1 by 7.6–18.6 mIoU, against top-two gaps of 0.6–2.8.
  - The split rule (parcel vs strip) inflates scores by up to 23.5 mIoU.
  - The mIoU definition diverges by up to 15.6.
  - Head configuration (class weighting, embedding standardization) changes results by −0.2 to +12.4.

geo-eval-harness — [geo-eval-harness](https://arxiv.org/html/2611.33990):
- Report confidence intervals and inference compute alongside accuracy.
- Publish the full configuration with each score.
- Run new models through the same pipeline.
- Use 3 training seeds for segmentation.
- For classification, run both probes plus the regularization search.
- Fix and state normalization, pooling, probe type, regularization and input size.
- Don't treat small gaps as meaningful without paired comparisons.
- Size of the effect: CIs of top-10 pairs overlap 73% of the time, and a 0.9 mIoU gain on SpaceNet2 can cost 5.9× compute.

Corley et al. (CVPRW 2024, PBVS) — [arXiv](https://arxiv.org/abs/2305.13456); [CVF](https://openaccess.thecvf.com/content/CVPR2024W/PBVS/html/Corley_Revisiting_Pre-trained_Remote_Sensing_Model_Benchmarks_Resizing_and_Normalization_Matters_CVPRW_2024_paper.html):
- Match each model's pretraining resizing and normalization. On EuroSAT, this alone took accuracy from 0.66 to 0.91.
- Always include simple baselines: an ImageNet model, random convolutional features, and image statistics.
- Prefer kNN and linear probes for judging representation quality.

PEFT study — [arXiv](https://arxiv.org/abs/2504.17397):
- PEFT (e.g., LoRA) matches or exceeds full fine-tuning and generalizes better to unseen regions.
- Use UNet decoders.
- Fine-tune without metadata.

**Geographic and held-out splits used in practice**
- PANGAEA: a cross-region test (Prithvi −64% on FBP). — [PANGAEA](https://arxiv.org/html/2412.04204v2)
- Leave-one-region-out cross-validation over 5 regions. — [Kaushik et al.](https://arxiv.org/abs/2511.01990v2)
- Event-exclusion evaluation with paired intervals. — [Farajpoor & Narimani](https://arxiv.org/abs/2610.34904)
- geo-eval-harness: TorchGeo spatial split for EuroSAT. — [geo-eval-harness](https://arxiv.org/html/2611.33990)
- Analemma: a strip split instead of a parcel split for segmentation. — [Analemma](https://arxiv.org/html/2611.34240)
- Alpine study: seed-plus-tile bootstrap over 3 seeds. — [Kristen et al.](https://www.mdpi.com/2072-4292/18/22/3975)
- SmallMinesDS: 70:30 split via histogram binning to balance mining vs non-mining (not geographic). — [SmallMinesDS PDF](https://elib.dlr.de/221107/1/SmallMinesDS.pdf)

**Reproducibility caveats specific to Prithvi**
- TerraMind excluded xView2 and BioMassters from its PANGAEA comparison because it "could not reproduce the reported performances". — [TerraMind](https://arxiv.org/html/2504.11171)
- The PANGAEA repo fixed bugs that affect Prithvi in change detection after publication. — [GitHub](https://github.com/VMarsocci/pangaea-bench)

### Inferences
Suggested minimal protocol for positioning a new Prithvi-improvement method, synthesized from the sources above:
1. **Report both regimes:**
   - PANGAEA-style frozen encoder + UPerNet at 10/50/100% labels, using the latest repo with bug fixes.
   - GEO-Bench-2-style full fine-tuning (or LoRA) with ≤16 HPO trials and 5 seeds, scored with IQM and bootstrap CIs.

   Prithvi's rank changes substantially between these regimes.
2. **Baselines:**
   - Prithvi-EO-2.0 300M and 600M (TL), loaded via TerraTorch with its six HLS bands, ×10,000 reflectance scaling and pretraining statistics.
   - Prithvi-1.0 for continuity with PANGAEA.
   - U-Net from scratch and an ImageNet ResNet-50 U-Net.
   - At least one current leader: TerraMind, OlmoEarth, Galileo or Clay.
   - Document band mapping, temporal frames and any masking for every model.
3. **Splits:** use spatially or regionally held-out splits (leave-one-region-out, strip or spatial splits) in addition to official splits. Release split index files and metric code, and state pooled vs per-sample mIoU.
4. **Label scarcity:** include 1% and 5–10% or few-shot settings, since Prithvi's relative standing flips most there.
5. **Compute:** report parameters, GFLOPs and latency. Clay and Prithvi-Tiny show accuracy-per-compute trade-offs that reviewers now expect (geo-eval-harness).

### Gaps
- PANGAEA's number of seeds per run was not found in the fetched text.
- No benchmark prescribes a geographic split protocol for GEO-Bench datasets; GEO-Bench uses default partitions.
- How exactly GEO-Bench-2 maps Prithvi's bands for RGB-only datasets was not found. The general rule is "use all compatible bands and match the closest wavelength" (per the fetch summary).

---

## Q4. Do any benchmarks or comparisons include mining, quarries, "mineral extraction sites", industrial land use, or bare-soil classes?

### Takeaway
Only one peer-reviewed study benchmarks Prithvi directly on mining: **SmallMinesDS** (artisanal gold mining, Ghana; IEEE GRSL 2025). There, Prithvi-EO-2.0 300M was the best model (IoU 0.7579), essentially tied with an ImageNet-pretrained U-Net (0.7539) but with much higher recall.

Several standard benchmark tasks on which Prithvi has been evaluated contain relevant classes, but only aggregate metrics are reported:
- **GEO-Bench m-forestnet**: its 12 fine-grained classes include "Mining".
- **m-bigearthnet** (43-class CORINE nomenclature): includes "Mineral extraction sites".
- **m-so2sat**: local climate zone (LCZ) classes include industry and bare-surface types.
- **m-eurosat**: has an "Industrial" class.
- **m-brick-kiln**: industrial sites.
- **PANGAEA FBP**: has "industrial area".

### Cited Findings
**Direct mining benchmark with Prithvi: SmallMinesDS**
- **Citation:** Ofori-Ampofo S., Zappacosta A., Kuzu R.S., Schauer P., Willberg M., Zhu X.X. "SmallMinesDS: A Multimodal Dataset for Mapping Artisanal and Small-Scale Gold Mines." *IEEE Geoscience and Remote Sensing Letters* 22 (2025), article 2502705. DOI 10.1109/LGRS.2025.3566356. — [DLR elib](https://elib.dlr.de/221107/); [IEEE](https://ieeexplore.ieee.org/abstract/document/10982207)
- **Data:**
  - 5 districts in SW Ghana, about 3,200 km², dry-season composites for 2016 and 2022.
  - 128×128 patches with 13 bands: S2 L2A (10 bands), S1 VV/VH, Copernicus DEM.
  - Binary mining vs non-mining labels; 4,270 patches. License CC-BY-SA-4.0. — [HF dataset card](https://huggingface.co/datasets/ellaampy/SmallMinesDS); [PDF](https://elib.dlr.de/221107/1/SmallMinesDS.pdf)
- **Models and setup:**
  - Random forest (300 trees).
  - U-Net with a ResNet-50 encoder, ImageNet-initialised or from scratch.
  - SAM-2 (hiera-small).
  - **Prithvi-EO-2.0 300M and 600M via TerraTorch** (LR 1e-3, weight decay 0.05).
  - Shared training: BCE loss with 0.9:0.1 class weights, AdamW, 70:30 split. — [PDF](https://elib.dlr.de/221107/1/SmallMinesDS.pdf) (read from page images of the PDF)
- **Table I** (mining class only; independent validation set; RGB+ = RGB + narrow NIR + 2 SWIR) — [PDF](https://elib.dlr.de/221107/1/SmallMinesDS.pdf):

  | Model | Bands | IoU | Precision | Recall | SDC/F1 | Trainable / total params |
  |---|---|---|---|---|---|---|
  | Random forest | RGB | 0.4109 | 0.9238 | 0.4253 | 0.5825 | – |
  | SAM-2* | RGB | 0.4261 | 0.7416 | 0.5004 | 0.5976 | 46M / 46M |
  | U-Net* (ImageNet) | RGB | 0.7539 | 0.9278 | 0.8009 | 0.8597 | 9M / 33M |
  | Random forest | RGB+ | 0.5027 | 0.9531 | 0.5155 | 0.6691 | – |
  | U-Net (scratch) | RGB+ | 0.6513 | **0.9642** | 0.6675 | 0.7889 | 9M / 33M |
  | **Prithvi-EO-2.0* 300M** | RGB+ | **0.7579** | 0.8558 | 0.8689 | **0.8623** | 15M / 300M |
  | Prithvi-EO-2.0* 600M | RGB+ | 0.7560 | 0.8457 | **0.8769** | 0.8610 | 19M / 600M |

- **Authors' interpretation** — [PDF](https://elib.dlr.de/221107/1/SmallMinesDS.pdf):
  - Prithvi reached "an IoU of 75% similar to a pretrained U-Net but with better predictability of mining sites (87% against 80%)".
  - "No substantial difference was observed between the 300M and 600M Prithvi models."
  - "Prithvi produces a better discrimination of mining segments with precise boundaries". Near settlements (tile 0121), U-Net and random forest exaggerated mine footprints "however, the Prithvi model deciphered them better".
  - The gain of U-Net* is attributed mainly to pretrained weights rather than extra bands.
  - Limitations: highly imbalanced labels; tiny mining spots of a few pixels; vegetation islands and polluted water inside mines may be labelled as mining.

**Benchmark tasks with mining, industrial or bare classes on which Prithvi has been evaluated (aggregate metrics only)**
- **GEO-Bench m-forestnet (Landsat-8, 15 m):**
  - GEO-Bench lists it with **12 classes**. — [GEO-Bench Table 1](https://arxiv.org/html/2306.03831v2)
  - ForestNet's 12 fine-grained driver classes are: oil palm, timber, other large-scale plantations; small-scale agriculture, small-scale mixed plantation, small-scale oil palm; grassland/shrubland; and **Mining**, fish pond, logging road, secondary forest, other. — [ForestNet (Irvin et al.)](https://ar5iv.labs.arxiv.org/html/2011.05479)
  - Prithvi-EO-2.0 is evaluated on all 12 GEO-Bench datasets, which include m-forestnet. — [Prithvi-EO-2.0](https://arxiv.org/html/2412.02732v3)
  - ForestNet is also in GEO-Bench-2 ([GEO-Bench-2](https://arxiv.org/html/2511.15658v2)), geo-eval-harness ([geo-eval-harness](https://arxiv.org/html/2611.33990)), and OlmoEarth's m-forestnet task ([OlmoEarth](https://arxiv.org/html/2511.13655v1)).
- **OlmoEarth "Forest Loss Driver" partner task:** includes a mining class; Prithvi v2 is among the compared models, but per-task Prithvi results were not retrieved. — [OlmoEarth](https://arxiv.org/html/2511.13655v1)
- **GEO-Bench m-bigearthnet:**
  - Listed with **43 classes**. — [GEO-Bench](https://arxiv.org/html/2306.03831v2)
  - The 43-class CORINE Level-3 nomenclature includes "Mineral extraction sites" (CLC 131). It was **removed** in the 19-class BigEarthNet nomenclature, along with dump and construction sites. — [BigEarthNet label docs](https://kai-tub.github.io/ben-docs/labels.html)
  - Prithvi 2.0 m-BigEarthNet: fine-tuned F1 69.0 ([Galileo](https://arxiv.org/html/2502.09356)); fine-tuned Huge 70.6 ([OlmoEarth](https://arxiv.org/html/2511.13655v1)).
  - GEO-Bench-2 and geo-eval-harness use **BEN V2** instead. That it uses the 19-class nomenclature without mineral extraction is unverified.
- **GEO-Bench m-so2sat:**
  - 17 LCZ classes: 10 built and 7 natural. — [So2Sat LCZ42](https://arxiv.org/pdf/1912.12171) (via search snippet)
  - OlmoEarth notes "industrial" as an LCZ class. — [OlmoEarth](https://arxiv.org/html/2511.13655v1)
  - The exact class names "heavy industry", "bare rock or paved" and "bare soil or sand" are standard LCZ names but were not confirmed in fetched text (unverified).
  - Prithvi 2.0 m-So2Sat: fine-tuned 54.6 ([Galileo](https://arxiv.org/html/2502.09356)) or 64.7 ([OlmoEarth](https://arxiv.org/html/2511.13655v1)); kNN 29.5–34.7.
- **GEO-Bench m-eurosat:**
  - 10 classes. — [GEO-Bench](https://arxiv.org/html/2306.03831v2)
  - EuroSAT's class list includes "Industrial"; the list was not fetched (unverified).
  - Prithvi 2.0 fine-tuned: 96.5 ([Galileo](https://arxiv.org/html/2502.09356)) and 96.8 ([OlmoEarth](https://arxiv.org/html/2511.13655v1)).
- **GEO-Bench m-brick-kiln** (industrial brick kilns, 2 classes):
  - Prithvi 2.0 fine-tuned 98.6 ([Galileo](https://arxiv.org/html/2502.09356)) and 98.2 ([OlmoEarth](https://arxiv.org/html/2511.13655v1)).
  - geo-eval-harness excluded Brick Kiln because most models scored above 95%. — [geo-eval-harness](https://arxiv.org/html/2611.33990)
- **PANGAEA Five Billion Pixels** (Gaofen-2, 4 m, China):
  - A 24-class system including **"industrial area"**. — [FBP project page](https://x-ytong.github.io/project/Five-Billion-Pixels.html); [arXiv 2209.00727](https://arxiv.org/abs/2209.00727)
  - A "bareland" class is plausible but was not confirmed by the snippet (unverified).
  - Prithvi-1.0 scores 46.81 here, vs U-Net 60.47 and RemoteCLIP 69.19, and is weak under cross-region transfer (16.75). — [PANGAEA](https://arxiv.org/html/2412.04204v2)
- **PANGAEA DynamicEarthNet:** the class list (reportedly including "soil") was not verified. Prithvi has its lowest score here (27.86). — [PANGAEA](https://arxiv.org/html/2412.04204v2)
- **PhilEO Bench land cover:** ESA WorldCover, 11 classes ("e.g. tree cover and built-up"). A bare/sparse-vegetation class is not confirmed in the fetched text (unverified). — [PhilEO](https://arxiv.org/html/2401.04464v1)
- **AlphaEarth:** LUCAS land cover (15 classes) and land use (40 classes), LCMAP land use. The class lists were not enumerated, so mining or bare classes are unverified. — [AEF](https://arxiv.org/html/2507.22291v2)
- **Alpine study:** includes rock, gravel bank/shoal, erosion area/gully and debris-covered classes, but no bare-soil or industrial class. Prithvi ≈ U-Net there. — [Kristen et al.](https://www.mdpi.com/2072-4292/18/22/3975)

**Relevant benchmarks without Prithvi results**
- **Copernicus-Bench** includes EuroSAT-S1/S2, BigEarthNet-S1/S2, DFC2020 and LC100 (23 classes). Its class names were not given in the fetched text, and it has **no Prithvi**. — [Copernicus-FM](https://arxiv.org/html/2503.11849v3)
- **GEO-Bench-2** has no mining dataset; the closest is Substations (power infrastructure). — [GEO-Bench-2](https://arxiv.org/html/2511.15658v2)
- **Analemma** has no mining, bare-soil or industrial classes. Its limitations note that urban land use, water and disturbance are not represented. — [Analemma](https://arxiv.org/html/2611.34240)
- **LAMES** (Kahl M., Chen Z., Saha S., Kochupillai M., Kondmann L., Zhu X.X.; arXiv:2605.07740, 8 May 2026) is a new mining segmentation dataset: 150 large-scale mining sites with metadata, plus 870 km² of artisanal mining annotations. No model benchmarks, including Prithvi, appear in the abstract. — [arXiv](https://arxiv.org/abs/2605.07740)
- A TerraMind/BLIP-2 captioning study uses SmallMinesDS rather than Prithvi (search snippet; unverified). — [Helmholtz AI PDF](https://elib.dlr.de/215040/1/Helmholtz_AI__Karlsruhe_2025_r.pdf)

### Inferences
- For a mining-focused Prithvi improvement, **SmallMinesDS is the only direct published Prithvi baseline** (IoU 0.7579 for 300M, 0.7560 for 600M; frozen-looking setup).
- The trainable-parameter counts imply mostly frozen encoders: 15M of 300M and 19M of 600M trainable, and 9M of 33M for the U-Net. That reading is inferred from Table I and not stated. Fine-tuned or PEFT Prithvi on SmallMinesDS is therefore an open comparison point.
- Prithvi has never been fed SmallMinesDS's S1 and DEM channels. This is an obvious "improvement" axis (spectral/SAR/DEM adapters), consistent with the band-interface weakness in Q2.
- Mining and industrial classes inside general benchmarks are minority classes with aggregate-only reporting. A new method should report **per-class IoU/F1** for:
  - "Mining" (m-forestnet / ForestNet).
  - "Mineral extraction sites" (43-class BigEarthNet).
  - LCZ industry and bare classes (So2Sat).
  - "Industrial area" (FBP).

  Note that FBP is 4 m Gaofen-2 imagery, where Prithvi is weak.
- LAMES (2026) is a natural next benchmark for mining-specific GFM comparison, but no Prithvi numbers exist yet.

### Gaps
- No benchmark reports Prithvi's **per-class** performance on mining or mineral-extraction classes inside m-forestnet or m-bigearthnet.
- No study was found on quarries, open-pit mine change detection or bare-soil mapping with Prithvi, beyond SmallMinesDS.
- The class lists of DynamicEarthNet, FBP (bareland), DFC2020, LC100, LoveDA and OpenEarthMap were not verified.
- Whether GEO-Bench-2's BEN V2 retains "Mineral extraction sites" was not verified.
- SmallMinesDS's fine-tuning regime (frozen vs full) is not explicitly stated; it is inferred from the parameter counts.

### Search and source log
**Search queries (WebSearch):**
1. "PANGAEA benchmark geospatial foundation models Prithvi UNet results"
2. "GEO-Bench-2 geospatial foundation models capability benchmark"
3. "PhilEO Bench evaluating geo-spatial foundation models Prithvi SatMAE"
4. "Prithvi-EO-2.0 GEO-Bench comparison foundation models arXiv 2412.02732"
5. "Copernicus-Bench Copernicus-FM benchmark Prithvi baseline"
6. "SmallMinesDS artisanal mining dataset Prithvi-EO-2.0"
7. "flood mapping geospatial foundation models comparison Prithvi Clay DOFA U-Net"
8. "FoMo-Bench forest monitoring benchmark foundation models Prithvi"
9. "OlmoEarth foundation model evaluation Prithvi TerraMind Galileo comparison arXiv"
10. "SmallMinesDS Ghana gold mining Prithvi fine-tuned IoU arXiv"
11. "PANGAEA 2.0 benchmark geospatial foundation models IEEE Geoscience Remote Sensing Magazine 2026"
12. "AlphaEarth Foundations embedding evaluation compared Prithvi Clay SatCLIP baselines"
13. "ForestNet deforestation drivers classes mining GEO-Bench m-forestnet 12 classes"
14. "AlphaEarth Prithvi-EO-2.0-300M Clay-v1.5 embeddings neighborhood urban six metro areas"
15. "GEO-Bench-2 leaderboard Hugging Face Prithvi-EO-2.0 TerraMind ranking results"
16. "Revisiting pre-trained remote sensing model benchmarks resizing and normalization matters Corley"
17. "new benchmark geospatial foundation models 2026 Prithvi-EO-2.0 evaluated frozen encoder" (extended mode)
18. "So2Sat LCZ42 17 classes heavy industry 'bare soil or sand' 'bare rock or paved'"
19. "BigEarthNet 43 classes 'Mineral extraction sites' CORINE nomenclature 19 classes removed"
20. "Five Billion Pixels dataset 24 classes industrial area bareland; DynamicEarthNet classes soil impervious"

**Pages fetched (WebFetch):**
- arXiv HTML: PANGAEA 2412.04204v2; GEO-Bench-2 2511.15658v2 (PDF fetch failed: over the size limit); Prithvi-EO-2.0 2412.02732v3; PhilEO 2401.04464v1; Copernicus-FM 2503.11849v3; FoMo 2312.10114v3; TerraMind 2504.11171; Galileo 2502.09356; OlmoEarth 2511.13655v1; AlphaEarth 2507.22291v2; Analemma 2611.34240; geo-eval-harness 2611.33990; GEO-Bench 2306.03831v2.
- arXiv abs: Kaushik et al. 2511.01990v2; LAMES 2605.07740; Analemma 2611.34240; geo-eval-harness 2611.33990; Farajpoor & Narimani 2610.34904; PEFT 2504.17397; FM composition 2506.20174; GEO-Bench 2306.03831.
- ForestNet (ar5iv 2011.05479).
- GitHub VMarsocci/pangaea-bench README.
- GEO-Bench-2 ForestNet docs page.
- AI Alliance GEO-Bench-2 blog.
- MDPI Remote Sensing 18(22):3975.
- SmallMinesDS: DLR elib record, HF dataset card, and the publisher PDF. The PDF had no extractable text, so pages were rendered to images locally and Table I and Section III were read directly.

**Seen only via search snippets (marked unverified in the notes):** Prithvi-CAFE (arXiv 2601.02315); EGU26-6586; urban embeddings (arXiv 2604.03456); on-orbit GFM (Remote Sensing 18(19):3371); GEO-Bench-2 Table 1 ranks; So2Sat LCZ class names; FBP class list; OlmoEarth v1.2/v1.3 reports; Helmholtz AI SmallMinesDS captioning.
