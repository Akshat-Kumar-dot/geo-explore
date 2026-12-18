# Prithvi-EO-2.0: catalogue of works that use, fine-tune, modify or improve it (Dec 2024 – Dec 2026)

Scope and method (read first). The candidate list came from three sources. (1) The arXiv API (`all:Prithvi` gave 168 records, filtered to Dec 2024 onward; `all:TerraTorch` gave 3). (2) OpenAlex: works citing the Prithvi-EO-2.0 record W4417248811 (448 retrievable), plus an OpenAlex full-text search for "Prithvi-EO-2.0" (473 retrievable). Together that is 574 unique records; about 193 abstracts were screened and 58 name Prithvi in the title or abstract. (3) Targeted full-text reads with WebFetch (the original paper, TerraTorch, the PEFT paper, GEO-Bench-2, TerraMind, the landslide paper and the on-orbit paper) and Hugging Face (HF) model cards. The Semantic Scholar API returned HTTP 429 on every try, and Google Scholar was not reachable. Labels used below:
- "abstract-level": numbers come only from the abstract (arXiv API or OpenAlex).
- "full text (automated extraction)": a WebFetch model read the paper and summarised it.
- "unverified": not confirmed against the source.
Weather models (Prithvi-WxC family) are excluded but listed in 2E.

## 1. What does the original Prithvi-EO-2.0 paper report about fine-tuning strategies, decoders, frozen vs full fine-tuning, temporal/location embeddings and benchmark results, and what limitations do the authors state?

### Takeaway
Prithvi-EO-2.0 is a ViT masked-autoencoder (MAE) family pretrained on 4.2M HLS time series (4 timestamps, 6 bands, 30 m):
- Sizes: 300M (ViT-L) and 600M (ViT-H, patch 14), each with and without "-TL" (temporal and location metadata).
- Identifiers: arXiv 2412.02732; IEEE TGRS, DOI 10.1109/TGRS.2025.3642610.
- Headline claims: it beats Prithvi-EO-1.0 by 8% on GEO-Bench and outperforms six other geospatial foundation models (GFMs) overall.
- Default recipe: UPerNet decoders plus hyperparameter search in TerraTorch-iterate. The paper uses LoRA for some heavy tasks (PASTIS, BioMassters, burn intensity) and a frozen encoder for GPP.
- TL embeddings give small, mixed gains.
- Weaknesses the authors state: small objects relative to the large patch size, optical saturation for biomass, no good way to add extra data (e.g. SAR) at fine-tuning, and domain gaps from resampling.

### Cited Findings
#### Identity, versions, availability
- arXiv:2412.02732 has 36 authors on v3: D. Szwarcman, S. Roy, P. Fraccaro, Þ. E. Gíslason, B. Blumenstiel, R. Ghosal, P. H. de Oliveira, J. L. de Sousa Almeida, R. Sedona, Y. Kang, S. Chakraborty, S. Wang, C. Gomes, A. Kumar, M. Truong, D. Godwin, H. Lee, C.-Y. Hsu, R. Lal, A. Akbari Asanjan, B. Mujeci, D. Shidham, T. Keenan, P. Arevalo, W. Li, H. Alemohammad, P. Olofsson, C. Hain, R. Kennedy, B. Zadrozny, D. Bell, G. Cavallaro, C. Watson, M. Maskey, R. Ramachandran and J. Bernabe Moreno. v1 is dated 2024-12-03 and v3 was updated 2026-03-06. — [arXiv](https://arxiv.org/abs/2412.02732)
- Peer-reviewed version: IEEE Transactions on Geoscience and Remote Sensing, titled "Prithvi-EO-2.0: A Versatile Multitemporal Foundation Model for Earth Observation Applications". OpenAlex gives publication date 2025-12-11, open access (CC-BY), and 461 citations at query time. — [OpenAlex W4417248811](https://openalex.org/W4417248811); [DOI](https://doi.org/10.1109/TGRS.2025.3642610)
- The abstract claims:
  - 4.2M global time-series samples from HLS at 30 m, with temporal and location embeddings;
  - "outperforms the previous Prithvi-EO model by 8% across a range of tasks" on GEO-Bench;
  - outperforms six other GFMs on tasks at resolutions from 0.1 m to 15 m;
  - open-source on Hugging Face and IBM TerraTorch.
  — [arXiv abstract](https://arxiv.org/abs/2412.02732)
- Release links: weights at huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0; code at github.com/NASA-IMPACT/Prithvi-EO-2.0; tooling in IBM TerraTorch and terratorch-iterate (hyperparameter search). — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)

#### Architecture and pretraining (full text, automated extraction)
- Sizes: 300M (ViT-L) and 600M (ViT-H), each with and without "-TL". — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)
- Pretraining data: 4.2M training and 46k validation samples. Each sample has 4 timestamps 1–6 months apart. Six bands (Blue, Green, Red, NIR, SWIR1, SWIR2) from HLS 2014–2023. 3,028 training tiles and 163 validation tiles. Samples with >1% missing pixels or >20% cloud (Fmask) were filtered out. — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)
- Embeddings: a 3D patch embedding with temporal patch size t=1 (because revisits are irregular) and 3D sin/cos positional encoding. In TL models, latitude/longitude and year/day-of-year are sin/cos-encoded and added through learned weighted sums, as a bias rather than as input channels. Metadata dropout with p=0.1 lets the model work without metadata. — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)
- Training: MAE for 400 epochs on A100 40GB GPUs (JUWELS Booster).
  - 300M: 80 GPUs, about 21,000 GPU-hours.
  - 600M: 240 GPUs, about 58,000 GPU-hours.
  - Global batch 3,840; peak learning rate 5e-4 with cosine schedule and 40-epoch warmup; 4×224×224 crops.
  — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)

#### GEO-Bench protocol and results
- Protocol:
  - 12 GEO-Bench datasets (6 classification, 6 segmentation).
  - 10 Bayesian hyperparameter trials (Optuna via TerraTorch-iterate) over learning rate, decoder depth and weight decay, then 10 repeated seeds.
  - Decoders: a linear layer for classification, U-Net for ResNets, UPerNet for transformers.
  - Comparators: MoCo, DINO, DeCUR (ResNet-50), Scale-MAE, DOFA, Satlas, Prithvi-EO-1.0-100M.
  - Whether GEO-Bench used frozen or full fine-tuning was not explicit in the extracted text.
  — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)
- Rankings as stated:
  - Classification top: DOFA, Prithvi-600M-TL, Prithvi-600M.
  - Segmentation: 600M-TL and 600M lead, ahead of DeCUR and DINO ResNets.
  - Overall best across all 12 datasets: 600M-TL and 600M.
  — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)
- Per-dataset means (Appendix A), Prithvi-EO-2.0 vs Prithvi-EO-1.0:

  | Dataset (metric) | Prithvi-EO-2.0 | Prithvi-EO-1.0 |
  |---|---|---|
  | m-eurosat (accuracy) | 95.48 (600M) | 92.07 |
  | m-bigearthnet (F1) | 70.93 (600M-TL) | 66.82 |
  | m-forestnet (accuracy) | 54.53 | 47.89 |
  | m-SA-crop-type (mIoU) | 41.70 | 32.50 |
  | m-chesapeake (mIoU) | 69.19 | 60.18 |
  | m-cashew-plant (mIoU) | 86.30 | 71.52 |

  Prithvi trails DOFA-ViT-300M on m-so2sat (61.26 vs 59.54) and trails Satlas-Swin-100M on m-eurosat (96.28) and m-pv4ger (98.19). — [arXiv HTML v3, second half](https://arxiv.org/html/2412.02732v3)
- Internal inconsistency flagged by the automated extraction (not independently checked): the abstract and conclusion say "8%" ("improved up-to 8% its predecessor"), while the results text gives a 3% overall gain in the same-architecture 100M comparison. It also flagged smaller mismatches: a wildfire IoU gap given as 5.6 in the text vs 6.4 from the table, and a biomass dataset size of 11,462 vs 3,400 images. — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)

#### In-paper downstream applications: adaptation and results per task
| Task (data) | Decoder / adaptation | Prithvi-EO-2.0 result | Baseline result | TL effect |
|---|---|---|---|---|
| Flood (Sen1Floods11) | UPerNet | 600M-TL: mIoU 90.3, water IoU 83.1 | Prithvi-EO-1.0-100M: 88.3 / 79.6 | mIoU 300M 89.7→90.0; 600M 89.9→90.3 |
| Wildfire scar (HLS, 805 images) | UPerNet | 600M: mIoU 90.5, burn IoU 83.2 | Prithvi-EO-1.0: 86.9 / 76.8 | 300M 88.6→89.3; none at 600M |
| Burn intensity (BAER 0–4, 5,692 images) | UPerNet + LoRA | mIoU 31.2 (300M), 31.1 (600M) | U-Net 26.3; U-Net-ResNet50 28.8 | – |
| Landslide4Sense, full data | custom deconvolution decoder | 300M (Lovász loss): mIoU 71.3, F1 60.7 | U-Net: 70.4 / 59.7 | – |
| Landslide4Sense, 1% data | same | 600M: 67.0 / 49.7 | U-Net: 59.7 / 35.0 | – |
| US crop segmentation (13 classes) | simple conv/upsampling decoder | 600M: mIoU 50.7, mAcc 68.8 | Prithvi-EO-1.0 42.7; U-Net 42.6 | – |
| Sen4Map land cover / crop type (weighted F1) | – | 600M: 76.1 / 84.6 | ViViT: 72.7 / 81.5 | – |
| PASTIS, 100% labels | UPerNet + LTAE, LoRA | 600M: 53.4 mIoU | U-TAE 52.9 | – |
| PASTIS, 10% labels | same | 37.4 | 36.9 | – |
| BioMassters biomass (RMSE, lower is better) | FCN + regression head, LoRA | best: 300M, S2, 12 frames: 33.40 | non-FM baseline 27.49 (best) | – |
| GPP, 37 flux sites (R², leave-one-year-out 2018–2021) | frozen encoder + MLP + MERRA-2 branch | 600M-TL: 0.88 / 0.80 / 0.83 / 0.74 | random forest: 0.68 / 0.78 / 0.70 / 0.64 | helped at 600M (0.75→0.88 in 2018); hurt 300M in some years |

GPP details: Prithvi's average R² was 0.81 vs 0.75 for ResNet, but ResNet18 was higher in 2019 (0.81 vs 0.80). — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)

#### TL embeddings, frozen vs full, model size
- TL models did better overall on GEO-Bench, even though not every dataset has metadata. Downstream effects were mixed: small mIoU gains on floods and wildfire, and a size-dependent effect on GPP. — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)
- The frozen encoder appears only for GPP. LoRA was used for burn intensity, PASTIS and BioMassters. Larger models generally did better (600M > 300M on several tasks); only 300M was tested for biomass. — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)

#### Author-stated limitations and future work
- Burn intensity: smoke noise in "during" images and discontinuous severity labels. Large patch sizes struggle with small high-severity regions. — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)
- Biomass: optical saturation, and AGB above about 400 is underestimated. Adding SAR as extra bands did not help; fusing a separate SAR encoder is proposed as future work. — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)
- Resampling gaps: the 600M model's 14×14 patches need bilinear interpolation to match landslide inputs. Sen4Map's 15×15 patches upscaled to 224×224 create a domain gap. The m-cashew class-0 issue makes scores fluctuate. — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)
- Future work: compare against multimodal GFMs, and address "the limitations of incorporating additional data into Prithvi at the fine-tuning stage". — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)

### Inferences
- The paper does not run a controlled study of adaptation methods. The recipe varies by task, so "how best to adapt" was left open. IBM's later PEFT paper (2A, A2) fills this gap.
- TL gains are small (at most about 0.7 mIoU in the flood and wildfire tables). This matches the later PEFT finding of +0.18 pp, and the recommendation to fine-tune without metadata.
- The weaknesses the authors name all trace to the design: 16/14-pixel patches at 30 m, optical-only six-band input, and a fixed band interface. These are exactly where later papers intervene: CNN side branches and decoders (CAFE, GL-FCR), band adapters, SAR fusion, and smaller or pruned models.

### Gaps
- I could not confirm from the extracted text whether GEO-Bench runs used full fine-tuning or frozen encoders, or the TGRS volume and pages. Differences between the TGRS and arXiv v3 versions were not checked.
- 100M variants are mentioned as appearing in the paper's tables (automated extraction), but this is unverified.

## 2. Which later papers (2025–2026) fine-tune Prithvi-EO-2.0, and what did each change?

### Takeaway
About 75 works through Dec 2026 directly fine-tune, probe or modify Prithvi-EO-2.0. Most are 2026 application papers comparing it with U-Net, TerraMind, Clay or DOFA. The method contributions fall into recurring groups:
- PEFT: LoRA, ViT-Adapter, VPT, hybrid partial unfreezing.
- CNN side branches and new decoders: CAFE, GL-FCR, topology-preserving heads.
- Input and band adapters: 1×1 or U-Net band projection, Band-Routed Embedding, RGB or SAR inputs.
- Training recipes: losses, class weights, Latin hypercube sampling, encoder learning rate.
- Continued domain pretraining: AWARE (water).
- Compression: distillation, tiny models, layer and structural pruning, on-orbit deployment.
- Fusion: mixture-of-experts, ensembles, SAR/meteorological/covariate fusion, embedding fusion.
- Frozen-embedding uses: diffusion conditioning, retrieval, probes.

### Cited Findings
Entry format: citation; date; venue and status; link; task/data; variant; adaptation; result vs baseline; limitations; code; verification level.

#### 2A. Toolkit, official checkpoints and systematic adaptation studies
- **[A1] TerraTorch.**
  - Citation: Gomes C., Blumenstiel B., de Sousa Almeida J. L., de Oliveira P. H., Fraccaro P., Marti Escofet F., Szwarcman D., Simumba N., Kienzler R., Zadrozny B. "TerraTorch: The Geospatial Foundation Models Toolkit." arXiv 2025-03-26; IGARSS 2025 (peer-reviewed conference).
  - Task: fine-tuning on Sen1Floods11 (13 Sentinel-2 L1C bands) and BurnScars (6 HLS bands).
  - Variant: Prithvi-EO-2.0-300M-TL.
  - Adaptation: UPerNet on 4 layers, with a neck that upscales ViT features; input 512, batch 16, AdamW with ReduceLROnPlateau, up to 100 epochs with early stopping at 20; Iterate HPO with 10 runs over learning rate and weight decay.
  - Results (Sen1Floods11 water IoU / mIoU; BurnScars burned IoU / mIoU):

    | Model | Sen1Floods11 | BurnScars |
    |---|---|---|
    | Prithvi-EO-2.0-300M-TL | 80.97 / 89.06 | 88.17 / 93.37 (best) |
    | Clay v1 | 82.43 / 89.90 | 87.68 / 93.09 |
    | DeCUR | 82.17 / 89.75 | 84.94 / 91.53 |
    | Prithvi-EO-1.0 | 80.19 / 88.62 | 80.97 / 89.32 |

  - Toolkit features: PEFT support; `dataset_bands` handling, where patch-embedding weights are copied for matching channels and randomly initialised for the others; temporal stacking; UPerNet, FCN, Identity and Faster R-CNN decoders.
  - Code: github.com/IBM/terratorch (Apache 2.0).
  - Verification: full text (automated extraction).
  — [arXiv:2503.20563](https://arxiv.org/abs/2503.20563); [DOI](https://doi.org/10.1109/IGARSS55030.2025.11243570)
- **[A2] Fine-tune Smarter, Not Harder (PEFT for GFMs).**
  - Citation: Marti-Escofet F., Blumenstiel B., Scheibenreif L., Fraccaro P., Schindler K. arXiv v1 2025-04-24, v2 2025-06-13; LNCS 2025 per OpenAlex (specific conference unverified).
  - Models: DeCUR, Clay v1, Prithvi 1.0 100M, Prithvi 2.0 300M; 300M-TL for the metadata tests.
  - Datasets: Sen1Floods11, Burn Scars, reBEN 7k, m-Cashew, m-SA-Crop.
  - Methods compared: LoRA (r=16), VPT-Deep (100 prompts per layer), ViT Adapter (Prithvi models only), linear probe.
  - Prithvi 2.0 300M, five-dataset mean mIoU: full fine-tuning 68.14, LoRA 68.02, ViT Adapter 65.75, VPT 64.24, frozen 51.55.
  - Unseen regions (GHOS splits):

    | Dataset | LoRA (in-dist → unseen) | Full fine-tuning (in-dist → unseen) |
    |---|---|---|
    | Sen1Floods11 | 90.04 → 87.57 | 90.13 → 82.07 |
    | reBEN 7k | 38.84 → 30.21 | 37.42 → 28.12 |

    Full fine-tuning showed embedding "forgetting"; LoRA kept the pretrained clustering.
  - Memory: 15.1 GB (full), 11.0 GB (LoRA), 3.6 GB (linear probe). LoRA adds 5.5M parameters (1.8%).
  - Decoders: UNet recommended. FCN was best for Prithvi 2.0; UPerNet underperformed in most settings.
  - Metadata: minimal effect (68.32 vs 68.14); fine-tuning without metadata is recommended.
  - Limitations: PEFT may fail under extreme shifts (optical to SAR, very high resolution); the Cashew test set is small; geographic generalisation remains open.
  - Code: github.com/IBM/peft-geofm.
  - Verification: full text (automated extraction).
  — [arXiv:2504.17397](https://arxiv.org/abs/2504.17397); [DOI](https://doi.org/10.1007/978-3-032-06106-5_30)
- **[A3] GEO-Bench-2.**
  - Citation: Simumba N., Lehmann N., Fraccaro P., Alemohammad H., De Mel G., Khan S., Maskey M., Longepe N., Zhu X. X., Kerner H., Bernabe-Moreno J., Lacoste A. arXiv v1 2025-11-19, v2 2026-02-02; TMLR 2026 per OpenAlex.
  - Scope: 19 datasets grouped into "capability" groups. Prithvi-EO-2.0-300M-TL and 600M-TL evaluated.
  - Protocol:
    - End-to-end fine-tuning; UNet decoder for segmentation and regression.
    - Optuna TPE with 16 trials (learning rate 1e-6 to 1e-3, batch 8/16/32), then 5 seeds.
    - Closest-wavelength band matching.
    - Each timestamp is encoded separately and the embeddings are averaged.
  - Findings:
    - TerraMind-V1-L, Prithvi-EO-2.0-600M-TL and Clay-V1 "take the podium" for the multispectral-dependent capability.
    - EO models beat natural-image models on multispectral agriculture and disaster tasks; ConvNeXt and DINOv3 lead on high-resolution RGB.
    - Freezing encoders causes systematic drops.
  - Verification: abstract plus full text (automated extraction). Per-capability Prithvi scores were not extracted.
  — [arXiv:2511.15658](https://arxiv.org/abs/2511.15658)
- **[A4] Official fine-tuned checkpoints (Hugging Face).**
  - Prithvi-EO-2.0-300M-TL-Sen1Floods11: single-timestamp fine-tuning, 6 bands, TerraTorch, Apache-2.0.
  - Prithvi-EO-2.0-300M-BurnScars: about 800 chips of 512×512 over CONUS; UNetDecoder instead of the paper's UPerNet; test burned-area IoU 87.52.
  - Verification: unverified; these details come from search-result summaries, not from opening the cards.
  — [HF Sen1Floods11 card](https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0-300M-TL-Sen1Floods11); [HF BurnScars card](https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0-300M-BurnScars)
- **[A5] Example notebooks.** The tiny-TL model card lists TerraTorch example notebooks for multitemporal crop segmentation, landslide segmentation and carbon-flux regression. — [HF tiny-TL card](https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0-tiny-TL)

#### 2B. Method contributions that change HOW Prithvi-EO-2.0 is adapted
##### B1 PEFT, LoRA, adapters
- **[B1.1] LoRA for wildfire mapping.**
  - Citation: Shibli A., Nascetti A., Ban Y. "Low-Rank Adaptation of Geospatial Foundation Models for Wildfire Mapping Using Sentinel-2 Data." arXiv 2026-05-06; IGARSS 2026.
  - Task: burned-area mapping for 3,820 events (2017–2023) in the US and Canada, with spatial and temporal hold-outs.
  - Models: Prithvi-v2 (variant not stated), TerraMind, DINOv3.
  - Adaptation compared: full fine-tuning, decoder-only fine-tuning, LoRA.
  - Result: LoRA gave the best cross-domain generalisation while updating less than 1% of parameters. Prithvi-v2 with LoRA had the highest overall accuracy and the largest gain over full fine-tuning; numbers are not in the abstract.
  - Code: github.com/alishibli97/wildfire-lora-gfm.
  - Verification: abstract-level.
  — [arXiv:2605.04989](https://arxiv.org/abs/2605.04989); [DOI](https://doi.org/10.1109/IGARSS60577.2026.11730554)
- **[B1.2] Fallow-field detection with ViT-Adapter necks and PEFT.**
  - Citation: Asif S. M., Aydin O. arXiv 2026-06-10; ACM SIGSPATIAL 2026, published as "Parameter-Efficient Fine-Tuning and ViT-Adapter Necks for Fallow Field Detection with Prithvi-EO-2.0".
  - Task: object detection of fallow land, a low-accuracy class in the USDA Cropland Data Layer.
  - Adaptation: LoRA and a hybrid PEFT (selective backbone unfreezing), combined with pseudo multi-scale, Lite ViT-Adapter and Full ViT-Adapter necks.
  - Result: Lite ViT-Adapter with a one-stage head reached mAP@50 0.9479 (DIoU loss). Without an adapter, a one-stage LoRA head beat the anchor-based baseline by 6.42%; the best configuration beat it by 25.70%.
  - Stated motivation: single-scale ViT features suit detection heads poorly.
  - Code: not stated.
  - Verification: abstract-level.
  — [arXiv:2606.12218](https://arxiv.org/abs/2606.12218); [DOI](https://doi.org/10.1145/3849726.3856120)
- **[B1.3] Deforestation driver attribution.**
  - Citation: Balogun R. O., Khallaghi S., Roy S., Ramachandran R., Alemohammad H. "Deforestation Attribution using the Prithvi E.O. Foundation Model." ESS Open Archive preprint, 2026-01-09.
  - Data: ForestNet with stratified spatial shuffling and scene augmentation.
  - Variants: 300M and 600M.
  - Adaptation compared: linear probe, LoRA (~2% of parameters, 11.3M trainable), full fine-tuning; baseline ResNet-FPN.
  - Result, imagery only: best was 600M with LoRA at 80.40%, vs 80.22% for full fine-tuning and 80.21% for the baseline.
  - Result, with auxiliary inputs: full fine-tuning reached 82.75% (300M) and 82.94% (600M), +3.8 pp over the baseline. The linear probe underperformed in some cases.
  - Verification: abstract-level.
  — [DOI](https://doi.org/10.22541/essoar.176797861.16858199/v1)
- **[B1.4] Natura 2000 grassland habitats, leave-one-park-out.**
  - Citation: Díaz-Ireland G., Medina J., Gülçin D., López-Sánchez A., Velázquez J. Preprints.org preprint, 2026-09-24.
  - Task: binary per-habitat segmentation from multitemporal Sentinel-2 across 4 parks in Spain, Portugal and France.
  - Adaptation: LoRA (r=16, 6.3M trainable parameters) on a frozen ViT-L, with a UPerNet decoder. Each training iteration ingests three stochastically sampled monthly composites.
  - Result: mean leave-one-park-out mIoU of 45.8% (habitats 6210+6230) and 52.2% (6510+6520) after a 25.3× data expansion. Within-park evaluation inflates mIoU by 14.0 pp.
  - Verification: abstract-level.
  — [DOI](https://doi.org/10.20944/preprints202609.2198.v1)
- **[B1.5] Post-fire monitoring in Spain and Portugal.**
  - Citation: Sohrabi H., Quirós E., Martínez García F. M. Trees, Forests and People, 2026-12-01 (peer-reviewed).
  - Task: 12 wildfires; Prithvi-EO-2.0 with a frozen backbone vs LoRA, using six Sentinel-2 bands per date (post-fire only, or paired pre- and post-fire).
  - Result: LoRA with paired Sentinel-2 was best (F1 0.94, IoU 0.88, area error +5.30%). Pre-fire imagery helped both Prithvi strategies. The frozen backbone gave the fastest inference (19.3 s per million pixels); post-fire-only LoRA reached IoU 0.84.
  - Verification: abstract-level.
  — [DOI](https://doi.org/10.1016/j.tfp.2026.101610)
- **[B1.6] Frozen vs LoRA vs full fine-tuning under label scarcity.**
  - Citation: Sarıyerli M. S. "How Much Do Earth-Observation Foundation Models Help Flood Mapping When Labels Are Scarce? Frozen, LoRA and Full Fine-Tuning of Prithvi-EO 2.0 on Sen1Floods11." Zenodo preprint, 2026-10-08.
  - Setup: 300M model, 1–100% of labels, 84 runs.
  - Result: U-Nets lead at every label fraction.
    - Full labels: 0.829 vs 0.767 water IoU (Prithvi with LoRA).
    - Three labelled chips: 0.809 vs 0.704.
    - LoRA matches full fine-tuning (0.767 vs 0.770) with about 140× fewer trainable parameters; frozen trails by about 7 points.
  - Stated reason: errors concentrate at water edges and on water bodies under 0.1 km², consistent with the 16-pixel patch.
  - Verification: abstract-level.
  — [DOI](https://doi.org/10.5281/zenodo.23105699)
- **[B1.7] Prithvi-GTR, SAR-guided optical time-series reconstruction.**
  - Citation: Yu W., Lei L., Yang Y., Li X., Cheng Y., Wu H. IGARSS 2026.
  - Adaptation: a symmetric decoder that preserves the backbone, LoRA modules, a SAR-guided token aggregation module (S-CATA), and explicit spatiotemporal embeddings.
  - Result: SSIM 0.963 on PASTIS-R.
  - Prithvi version: not named in the abstract. OpenAlex shows the paper cites Prithvi-EO-2.0; the variant is unverified.
  - Verification: abstract-level.
  — [DOI](https://doi.org/10.1109/IGARSS60577.2026.11730567)
- **[B1.8] SPECTRA.**
  - Citation: Li X., Caraballo-Vega J. A., Gong J., Carroll M. L., Wang J. "SPECTRA: Band-Routed Embedding and Stage-Wise LoRA for Cross-Sensor Fine-Tuning of Geospatial Foundation Models." arXiv v1 2026-08-03, v2 2026-09-09; accepted at ACM SIGSPATIAL 2026.
  - Method: Band-Routed Embedding maps all downstream bands into the pretrained band space; stage-wise transferability-aware LoRA allocates rank per stage.
  - Result: claims BRE improves performance and ST-LoRA reduces trainable parameters vs full fine-tuning and standard LoRA. Tested on three EO GFMs and four segmentation datasets, none named in the abstract.
  - Prithvi-EO-2.0 use: OpenAlex shows the full text mentions it, but whether it is one of the three models is unverified.
  - Code: github.com/big-data-lab-umbc/SPECTRA.
  — [arXiv:2608.01751](https://arxiv.org/abs/2608.01751)
- **[B1.9] Landslide segmentation and adaptation-strategy benchmark.**
  - Citation: Kowsher M., Zhan W., Chen C. C. arXiv 2026-04-17.
  - Setup: GDCLD dataset; full fine-tuning vs LoRA and AdaLoRA.
  - Result: PEFT cuts trainable parameters by up to 95% with comparable accuracy.
  - Prithvi-EO-2.0 inclusion: unverified (OpenAlex shows citation and full-text mention).
  — [arXiv:2604.16663](https://arxiv.org/abs/2604.16663)

##### B2 Hybrid encoders, decoders, heads
- **[B2.1] Prithvi-CAFE.**
  - Citation: Kaushik S., Maurya L., Tellman B. "Prithvi-Complimentary Adaptive Fusion Encoder (CAFE): Unlocking Full-Potential for Flood Inundation Mapping." arXiv 2026-01-05; CV4EO Workshop at WACV 2026 (peer-reviewed workshop).
  - Adaptation: the Prithvi encoder with adapters, plus a parallel CNN residual branch with Convolutional Attention Modules, fused at multiple scales and levels.
  - Results (IoU):

    | Dataset | Prithvi-CAFE | Original Prithvi | U-Net | TerraMind | DOFA | SpectralGPT |
    |---|---|---|---|---|---|---|
    | Sen1Floods11 test | 83.41 | 82.50 | – | 82.90 | 81.54 | 81.02 |
    | Sen1Floods11 Bolivia hold-out | 81.37 | 72.42 | 70.57 | – | – | – |
    | FloodPlanet | 64.70 | 61.91 | 60.14 | 62.33 | 59.15 | – |

  - Motivation: GFMs struggle to beat U-Net on Sen1Floods11 because they miss local detail.
  - Trainable parameters: reportedly reduced from 650M to 45.5M (from a search summary; unverified).
  - Code: github.com/Sk-2103/Prithvi-CAFE.
  - Verification: abstract-level.
  — [arXiv:2601.02315](https://arxiv.org/abs/2601.02315); [DOI](https://doi.org/10.1109/WACVW68408.2026.00155)
- **[B2.2] GL-FCR decoder.**
  - Citation: Gherib T., Guettouche M. S., Souissi B., Rabehi A., Habib M., Riche A., Guermoui M. "GL-FCR: A Global–Local Feature Context and Reconstruction Decoder for Transferable Foundation Model-Based Flood Mapping." Remote Sensing 18(21):3674, 2026-10-26 (peer-reviewed).
  - Adaptation: a task-specific global–local reconstruction decoder on Prithvi-EO-2.0.
  - Results:
    - Sen1Floods11 flood F1: 91.08% (test) and 90.02% (Bolivia).
    - Mean flood IoU over 3 seeds: 83.07 ± 0.50 (test) and 81.53 ± 0.27 (Bolivia).
    - Zero-shot on 509 WorldFloods v2 scenes: F1 84.56 and IoU 73.24, vs 83.35 and 72.15 for Prithvi's native decoder.
    - TerraMind-B with GL-FCR was best SAR-only.
  - Code: not stated.
  - Verification: abstract-level.
  — [DOI](https://doi.org/10.3390/rs18213674)
- **[B2.3] Topology-preserving road extraction.**
  - Citation: Shah J., Misra I., Moorthi S. M., Dhar D. MIGARS 2026.
  - Adaptation: makes Prithvi-EO-2.0 suit dense prediction by removing masked-autoencoder artifacts and using full tokens, adds lightweight convolutional reconstruction, and uses a hybrid Focal-Dice loss.
  - Result: trained on Sentinel-2 at 10 m and tested on Resourcesat-2A LISS-IV at 5.8 m, IoU up to 65.87%. No baseline delta in the abstract.
  - Verification: abstract-level.
  — [DOI](https://doi.org/10.1109/MIGARS72065.2026.11689334)
- **[B2.4] OntoViT-GRU.**
  - Citation: Grujdin I., Datcu M. IGARSS 2025.
  - Proposal: ontology embeddings plus Prithvi-EO-2.0 with a GRU decoder over pre-, during- and post-flood frames, for flood prediction.
  - Status: conceptual; only feasibility is shown, with no metrics.
  - Verification: abstract-level.
  — [DOI](https://doi.org/10.1109/IGARSS55030.2025.11242489)
- Further decoder and head studies: Thai burn-scar decoder and loss study (B4.2); green-up, where the "dense decoder dominates Prithvi's performance more than fine-tuning the backbone" (B7.4); fallow necks (B1.2).

##### B3 Input-band, normalisation and domain adaptation
- **[B3.1] Landslide hazard mapping with a three-axis framework (sensor, label, domain).**
  - Citation: Li W., Wang S., Lee H., Lu C., Roy S., Ramachandran R., Hsu C.-Y. arXiv 2025-11-06 (preprint).
  - Variants: 300M and 600M.
  - Adaptation:
    - Decoder of Conv2D and ConvTranspose2D layers; frozen vs full fine-tuning.
    - Losses: weighted CE (2:8), Lovász, focal. Best was Lovász for 300M and wCE for 600M.
    - Band adapter: a 1×1 linear projection or a shallow U-Net maps any band set to the six-band interface.
  - Band results (Prithvi-300M, mIoU/F1):

    | Input | mIoU | F1 |
    |---|---|---|
    | 14 bands, U-Net adapter, full tuning (best) | 73.62 | 65.42 |
    | HLS 6 bands | 71.30 | 60.70 |
    | Shuffled 6 bands | 60.62 | 39.17 |

  - Landslide4Sense, 100% labels (mIoU): Prithvi-300M 71.30 vs U-Net 70.44, SegFormer 69.89, TerraMind-B 69.77, U-Net++ 68.96, SwinV2-B 67.77, SatMAE 67.48.
  - At 1.25% of labels: Prithvi-600M 66.96 and 300M 64.45, vs U-Net 59.70.
  - Cross-dataset generalisation (mIoU; reference test / generalisability set / GVLM-S2):

    | Model | Reference test | Generalisability set | GVLM-S2 |
    |---|---|---|---|
    | Prithvi-600M | 71.18 | 86.03 | 70.75 |
    | U-Net | 58.23 | 65.73 | 53.09 |

  - Limitations: compute cost; little AI-ready landslide data; single-seed runs for the data-scarcity tests; no coordinates in Landslide4Sense; pretraining at 30 m vs 10 m data.
  - Code: not stated.
  - Verification: full text (automated extraction).
  — [arXiv:2511.04474](https://arxiv.org/abs/2511.04474)
- **[B3.2] Flood mapping from airborne RGB imagery.**
  - Citation: Polushko V., Bucher T., Rösch R., März T., Rauhut M., Weinmann A. "Flood Mapping from RGB imagery using a Vision Foundation Model." arXiv 2026-06-23; IGARSS 2026.
  - Adaptation: "Prithvi-2.0-UPN", i.e. Prithvi-EO-2.0-600M with UPerNet, fine-tuned on centimetre-scale airborne RGB (BlessemFlood21, NeuenahrFlood).
  - Result: state of the art on both datasets; better zero-shot event transfer than baselines; improves fastest when given small shares of target data.
  - Verification: abstract-level.
  — [arXiv:2606.24120](https://arxiv.org/abs/2606.24120); [DOI](https://doi.org/10.1109/IGARSS60577.2026.11730984)
- **[B3.3] Oil-spill detection from SAR (Ukrainian).**
  - Citation: Kuzin V. H., Shelestov A. Yu. "Виявлення нафтових розливiв в морi з використанням фундаментальної моделi PRITHVI 2.0" ("Detecting marine oil spills with the PRITHVI 2.0 foundation model"). KPI e-archive, 2025.
  - Adaptation: NOAA/NESDIS SAR VV images converted to an informative RGB representation.
  - Result: on 512 images, 300M vs 600M; the 600M reached 55.2% mIoU and 75.3% pixel accuracy.
  - Related: a master's thesis by Kuzin (iMERMAID project) on the same topic, found via the OpenAlex full-text search; its record link was not retrieved.
  - Verification: abstract-level.
  — [OpenAlex W7197513235 landing page](https://ela.kpi.ua/handle/123456789/76139) (link mapping per OpenAlex; the title lookup failed on an encoding error); [OpenAlex search](https://api.openalex.org/works?filter=fulltext.search:Prithvi-EO-2.0)
- **[B3.4] Cross-domain artisanal gold-mining (ASGM) segmentation, thesis.**
  - Citation: Islam S. Theseus (Finnish universities of applied sciences thesis repository), 2026.
  - Setup: Peru to Ghana transfer, with Venezuela, Indonesia and Myanmar test sets. Prithvi-EO-2.0 vs U-Net-ResNet50, with raw scaling vs z-score standardisation and seven adaptation methods (CORAL, MMD, DANN, pseudo-labelling, Mean Teacher, spectral augmentation, TENT).
  - Result: no method clearly beat source-only training; Prithvi gave only a modest Ghana-specific gain. Using target statistics for standardisation recovered most of the lost performance, and batch-norm corruption was the worst failure.
  - Verification: abstract-level.
  — [OpenAlex full-text search](https://api.openalex.org/works?filter=fulltext.search:Prithvi-EO-2.0)
- **[B3.5] Burn-scar detection in Thailand.**
  - Citation: Rotechanathamcharoen N., Prom-on S., Changaival B. "Improving Burn Scar Detection in Thailand: A Study on Fine-Tuning Prithvi-EO-2.0 with Domain Adaptation and Architectural Enhancements." ECTI DAMT & NCON 2026, 2026-02-04.
  - Adaptation: studies decoder, loss and class weights, plus Fourier Domain Adaptation to close the gap between the fine-tuning data and Thai imagery.
  - Result: "acceptable performance"; no numbers in the abstract.
  - Verification: abstract-level.
  — [DOI](https://doi.org/10.1109/ECTIDAMTNCON67592.2026.11460022)

##### B4 Training recipe: losses, class weights, sampling, HPO
- **[B4.1] Latin hypercube sampling for small burn scars.**
  - Citation: Du Y., Jacome D., Wang J. "Optimizing Fine-Tuning of Earth Foundation Models via Multidimensional Latin Hypercube Sampling for Small-Scale Burn Scar Identification." Fire 9(4):161, 2026-04-11 (peer-reviewed).
  - Adaptation: training samples selected by Latin hypercube sampling (LHS) over fire-weather indices, vs simple random sampling.
  - Result: Prithvi mIoU 0.91, +31.9% over a standard ViT, and better than Scale-MAE. Kolmogorov–Smirnov statistic under 0.1. Retains 94.5% of peak accuracy with 100 samples.
  - Prithvi version: not explicit in the abstract; OpenAlex shows citation and full-text mention of Prithvi-EO-2.0.
  - Verification: abstract-level.
  — [DOI](https://doi.org/10.3390/fire9040161)
- **[B4.2] Thai burn scars (decoder, loss, class weights):** see B3.5.
- **[B4.3] Landslide losses (wCE, Lovász, focal):** see B3.1.
- **[B4.4] Shaping Fine-Tuning of GFMs.**
  - Citation: Castiglioni G., Isla Fernández N. G., Buc Calderon C., Castillo Navarro J., Lefèvre S., Barriere V. PMLR 292:81–96, TerraBytes workshop at ICML 2025.
  - Task: crop segmentation on PASTIS-HD with 1–100% of labels and sequence lengths of 1–35.
  - Findings: a smaller learning rate for the pretrained encoder helps at 50–100% labels; full fine-tuning beats partial fine-tuning at 1–10%.
  - Models: the two GFMs are not named on the PMLR page. OpenAlex shows citation and full-text mention of Prithvi-EO-2.0, but whether it was evaluated is unverified.
  - Code: github.com/GioCastiglioni/ShapingFT.
  — [PMLR](https://proceedings.mlr.press/v292/castiglioni25a.html)
- **[B4.5] Auditing GeoFM evaluation for field-extent segmentation.**
  - Citation: Pant S. "Auditing GeoFM Evaluation for Field-Extent Segmentation: Label Proxies, Baselines, and When Frozen Features Match Fine-tuning." arXiv 2026-10-11; TMLR, Aug 2026.
  - Findings:
    - A from-scratch U-Net has higher point AUROC than a frozen Prithvi linear probe in 5 of 6 regions.
    - Frozen backbone vs full fine-tuning (same decoder, Prithvi and TerraMind, 10 seeds): 9 of 12 cells are statistically equivalent (TOST).
    - Kenya, with about 0.1% positive pixels, is the failure case where full fine-tuning wins.
    - For Prithvi, a frozen decoder trains about 110× fewer parameters than full fine-tuning.
  - Prithvi version: not stated in the abstract (the paper cites Prithvi-EO-2.0).
  - Verification: abstract-level.
  — [arXiv:2611.00054](https://arxiv.org/abs/2611.00054)

##### B5 Continued (domain-adaptive) pretraining
- **[B5.1] AWARE (water quality).**
  - Citation: Dai Y., Pu F., Zhu H., Li W., Cong L., Xu X. "AWARE: Adaptive Water Quality Assessment via Representation-Adapted Encoding and Environmental Fusion." IEEE JSTARS 2026 (peer-reviewed).
  - Stage 1: continued MAE pretraining of Prithvi-EO-2.0 on 60,855 unlabelled HLS S30 water patches, with band-weighted MSE, spectral-cosine and spectral-index-consistency losses.
  - Stage 2: fusion with ERA5-Land and GlobeLand30 via asymmetric cross-modal attention and adaptive gating.
  - Result: on Lakes Ontario and Erie (5 parameters), best of ten foundation and generative baselines; +5.1% test R² for Erie chlorophyll-a vs the top foundation model.
  - Verification: abstract-level.
  — [DOI](https://doi.org/10.1109/JSTARS.2026.3733890)
- **[B5.2] AQUA-PRITHVI (data resource for aquatic domain-adaptive pretraining).**
  - Citation: Villota-González F. H. Zenodo, 2026-11-19.
  - Contents: 169,429 approved HLS aquatic patch-period samples (6 bands, 224×224, 30 m, 2018–2024), plus 2,107,785 harmonised in-situ observations.
  - Caveat stated by the author: in-situ data are not yet paired with satellite scenes.
  — [DOI](https://doi.org/10.5281/zenodo.24356737)

##### B6 Compression: tiny models, distillation, pruning, on-board deployment
- **[B6.1] First on-orbit demonstration of a GFM.**
  - Citation: Du A., Del Prete R., Mousist A., Manser N., Marre F., Barton A., Seubert C., Meoni G., Chin T.-J. arXiv 2025-12-01 (preprint).
  - Teacher: Prithvi-EO-2.0-300M.
  - Students: embedding dimension 512 or 256, trained by "dual-MAE distillation" on 4-band (RGB+NIR) HLS. Then a frozen encoder with task heads, adapted to Kanyini imagery.
  - Tasks: cloud classification, cloud segmentation, flood, landslide, AGB.
  - Result: the 256-MAE-D student is on par with the 300M model (within run-to-run variability). Size drops from 1.2 GB to 73 MB; AGB RMSE stays within 3%; inference takes about 5.35–5.68 s per tile.
  - Deployment: flown on IMAGIN-e (ISS); Kanyini HyperScout-2 tests used the engineering model and emulator.
  - Limitations: curated test set on orbit; 50 bands reduced to 4; domain adaptation only for cloud and flood; proxy labels.
  - Verification: full text (automated extraction).
  — [arXiv:2512.01181](https://arxiv.org/abs/2512.01181); context: [NASA Science](https://science.nasa.gov/science-research/ai-foundation-model-in-orbit/)
- **[B6.2] Distilling a GFM into compact surface-water segmenters.**
  - Citation: Schmalstieg F., Mueller K., Samek W. arXiv v1 2026-09-17, v2 2026-11-18; submitted to IEEE JSTARS.
  - Teacher: Prithvi-EO-2.0 300M fine-tuned on the 252 Sen1Floods11 training images. It pseudo-labels 2,500 Sentinel-2 images, and students learn from its labels and probability maps.
  - Results:
    - A 0.7M-parameter EfficientViT-B0 student matches the teacher on WorldFloods-v2, STURM-Flood and 97 held-back events.
    - The full pipeline adds +5.7 IoU over training on hand labels alone.
    - All students (about 1k to 32.5M parameters) are within 2 IoU of the teacher.
    - On a Jetson Xavier NX: 4.9 ms per 512² image as a 1.6 MB engine. A 12,230-parameter INT8 student is within 0.5 IoU of its FP32 version.
    - The student beats a water index by 11.5 IoU, with false alarms on under 10% of water-free windows vs 57.0%.
  - Verification: abstract-level.
  — [arXiv:2609.20441](https://arxiv.org/abs/2609.20441)
- **[B6.3] Compact Prithvi-EO-2.0-Tiny for surface water.**
  - Citation: Farajpoor P., Narimani M. "Accuracy and efficiency of compact foundation models for surface-water mapping during floods." arXiv 2026-10-26.
  - Setup: Sen1Floods11, 446 chips.
  - Results:
    - With 252 chips, U-Net reached water IoU 0.856 vs 0.833 for fine-tuned Prithvi-Tiny.
    - Pretraining beat random initialisation by +0.046 IoU (25 chips) and +0.023 (252 chips).
    - Event-exclusion mean IoU: 0.768 vs 0.777 (the confidence interval includes zero).
    - Speed: 16.1 ms on GPU and 258 ms on a laptop CPU, vs 30.6 and 665 ms for U-Net.
  - Limitations: event-dependent results; shared hyperparameters; observed water is not the same as newly inundated land.
  - Code: github.com/MohammadrezaNarimaniUCDavis/Prithvi_Tiny_Floodwater_GeoAI.
  - Verification: abstract-level.
  — [arXiv:2610.34904](https://arxiv.org/abs/2610.34904)
- **[B6.4] HiT-Prithvi for onboard flood change detection.**
  - Citation: Kyselica D., Herec J., Kutis O., Pitoňák R. "Towards Onboard Continuous Change Detection for Floods." arXiv v1 2026-01-20, v3 2026-03-19; GISTAM 2026.
  - Method: a History Injection mechanism inside "Prithvi-tiny" that keeps historical context while cutting stored data by over 99%.
  - Result: accuracy maintained vs the bi-temporal baseline on STTORM-CD; 43 FPS on Jetson Orin Nano.
  - Variant: presumably Prithvi-EO-2.0-tiny-TL (unverified).
  - Code: github.com/zaitra/HiT-change-detection.
  - Verification: abstract-level.
  — [arXiv:2601.13751](https://arxiv.org/abs/2601.13751)
- **[B6.5] SIMPLER (similarity-guided layer pruning).**
  - Citation: Barreiro V., Jakubik J., Argüello F., Heras D. B. arXiv v1 2026-03-20, v3 2026-08-26; LNCS 2026.
  - Method: before fine-tuning, select layers to keep by layer-wise representation similarity on unlabelled task data.
  - Result on Prithvi-EO-2: up to 79% of parameters pruned while keeping 94% of baseline performance; 2.1× faster training and 2.6× faster inference. Generalises to TerraMind and ViT-MAE.
  - Code: gitlab.citius.gal/hpc4rs/simpler.
  - Verification: abstract-level.
  — [arXiv:2603.19873](https://arxiv.org/abs/2603.19873); [DOI](https://doi.org/10.1007/978-3-032-37174-4_34)
- **[B6.6] Structural pruning of GFMs.**
  - Citation: Said A., Dietlmeier J., McCaul M. V., O'Connor N. E. "When Less is More: Evaluating Structural Pruning in Geospatial Foundation Models." WACV 2026 Workshops.
  - Models: Prithvi-L, Clay v1 and TerraMind-B, compared with full fine-tuning, LoRA and TerraMind-S.
  - Result: pruning improved mIoU by up to +2.38% (segmentation, 1.4× compression), accuracy by +1.60% (classification) and RMSE by −0.66 Mg/ha (regression, 2.0×). Taylor pruning was best; the effect is model- and task-dependent.
  - Variant: "Prithvi-L" is probably the 300M ViT-L model (unverified).
  - Code: "GeoFM-Prune".
  - Verification: abstract-level.
  — [DOI](https://doi.org/10.1109/WACVW68408.2026.00152)
- **[B6.7] Generalised Distillation of GFMs.** Said A., Dietlmeier J., McCaul M. V., O'Connor N. E. LNCS 2026. It cites Prithvi-EO-2.0 per OpenAlex, but no abstract was retrievable and a web search found no copy, so the method and results are unverified. — [DOI](https://doi.org/10.1007/978-3-032-39385-2_41)
- **[B6.8] InstaGeo.**
  - Citation: Yusuf I. S., Houndayi I. B., Oualha R., Chérif M., Panford-Quainoo K., Pretorius A. arXiv 2025-10-07.
  - Method: task-specific distillation; distilled models up to 8× smaller.
  - Result: reproduced flood (−0.73 pp), crop (−0.20 pp) and desert locust (+1.79 pp) results.
  - Which Prithvi version is distilled is not stated in the abstract (OpenAlex shows full-text mention of Prithvi-EO-2.0); unverified.
  — [arXiv:2510.05617](https://arxiv.org/abs/2510.05617)

##### B7 Fusion, ensembles, multimodal inputs
- **[B7.1] Mixture-of-experts fusion for cereal crops.**
  - Citation: Tighlit A. M., Iftene M., Larabi M. E. A. "Data-efficient cereal crop segmentation via mixture-of-expert fusion of vision foundation models." J. Applied Remote Sensing 20(2):026515, 2026-06-24 (peer-reviewed).
  - Method: Prithvi-EO-2.0 and Satlas fine-tuned few-shot (124 image–mask pairs, Algeria) and combined by a gating network.
  - Result: IoU 95.6 ± 0.9% and OA 97.8 ± 0.6%; the MoE adds +1.5–2.0% IoU over the best single expert.
  - Code: code and checkpoints released.
  - Verification: abstract-level.
  — [DOI](https://doi.org/10.1117/1.JRS.20.026515)
- **[B7.2] U-Net and Prithvi-2.0 ensemble for viticulture potential.**
  - Citation: Perez J. I., Kee H. K., Rassbach L. CLEF 2026 Working Notes (ImageCLEF AI4Agri).
  - Result: ±1 accuracy 68.32, ranked 2nd of 7 teams.
  - Code: github.com/dsgt-arc/imageclef-ai4agri-2026.
  — [arXiv:2607.08449](https://arxiv.org/abs/2607.08449)
- **[B7.3] Embedding fusion that won the Embed2Scale challenge.**
  - Citation: Kerekes D., Brune E., Yadav R., Vinge R., Wittmann I., Marsocci V., Jia Y., Albrecht C. M., Nascetti A. arXiv v1 2026-12-02, v2 2026-12-08 (challenge held at CVPR 2025).
  - Method: an autoencoder fuses embeddings from CROMA, DOFA, Scale-MAE, Copernicus-FM and Prithvi-EO-2.0 into 1,024 dimensions (7351:1 compression).
  - Result: the fusion beats every individual FM on NeuCo-Bench.
  - Code: github.com/KerekesDavid/embed2scale-solution.
  — [arXiv:2612.10495](https://arxiv.org/abs/2612.10495)
- **[B7.4] Crop green-up detection: AlphaEarth vs Prithvi-EO-2.0 with SAR fusion.**
  - Citation: Shao B., Di L., Zhang C., Li H., Liu Z., Li H., Wang X., Wei Y. Agro-Geoinformatics 2026.
  - Setup: Prithvi-EO-2.0 300M fine-tuned on multi-temporal HLS, with and without Sentinel-1 SAR fusion; leave-one-year-out over Nebraska 2022–2024.
  - Findings:
    - SAR fusion is decisive for cross-year generalisation (r ≈ 0.75–0.81).
    - The dense decoder matters more than fine-tuning the backbone.
    - AlphaEarth rivals Prithvi on matched data (MAE 5.1 vs 5.6 days); Prithvi has the best absolute accuracy (4.2 days, r = 0.81) given more training years.
  - Verification: abstract-level.
  — [DOI](https://doi.org/10.1109/Agro-Geoinformatics70621.2026.11667499)
- **[B7.5] Forest-type mapping in Texas.**
  - Citation: Liu C., Lu Y. (Stephen F. Austin State Univ.). GSA Annual Meeting 2026 abstract.
  - Method: Prithvi EO 2.0 fine-tuned on multi-temporal Sentinel-1 and Sentinel-2. How SAR enters the six-band model is not described (unverified).
  - Result: OA 0.78, mIoU 0.66, macro-F1 0.75; plantation forest is the hardest class.
  — [DOI](https://doi.org/10.1130/abs/2026AM-17291)
- **[B7.6] FoundationSoil (soil organic carbon).**
  - Citation: Song J., Zhao C., Liao H.-Y., Shao W. ACM SIGSPATIAL 2025.
  - Method: Prithvi-EO-2.0 multi-temporal features plus 109 environmental covariates fed to random-forest and neural-network regressors; 12,692 WoSIS samples across CONUS.
  - Result: R² 0.72, RMSE 38.62; beats a pixel-based baseline.
  — [DOI](https://doi.org/10.1145/3748636.3764177)
- Other fusion within entries above: AWARE's meteorological and land-cover fusion (B5.1), auxiliary inputs for deforestation (B1.3), paired pre/post-fire inputs (B1.5).

##### B8 Prithvi-EO-2.0 as a frozen feature or conditioning module
- **[B8.1] EFDiff (diffusion conditioned on Prithvi embeddings).**
  - Citation: Chen Y., Ma Z., Jiang P., Dai Y., Hu Q., Ye X., Li L., Sousa R., Yu R. arXiv 2026-04-18; SIAM SDM 2026.
  - Method: Prithvi-EO-2.0 embeddings injected by cross-attention into a diffusion model for 32× land surface temperature (LST) super-resolution; 242,416 Landsat patches.
  - Result: outperforms baselines; cross-attention conditioning beats concatenating HLS channels.
  — [arXiv:2604.16841](https://arxiv.org/abs/2604.16841)
- **[B8.2] RSCDG (change/damage image generator).**
  - Citation: Chen P., Ma G., Zhang H., Wang D., Fan L. ISPRS Archives XLIX-B3-2026.
  - Method: Prithvi-EO-2.0 acts as a pre-event visual prompt adapter inside a latent diffusion model with ControlNet.
  - Result: FID 28.92 (change scenario) and 37.82 (damage scenario); beats ControlNet.
  — [DOI](https://doi.org/10.5194/isprs-archives-xlix-b3-2026-33-2026)
- **[B8.3] LEPA (learned equivariance for embeddings).**
  - Citation: Scheurer E., Sedona R., Kesselheim S., Cavallaro G. arXiv 2026-03-07; IEEE GRSL 2026.
  - Finding: interpolating Prithvi-EO-2.0 patch embeddings is unreliable (MRR below 0.2).
  - Method and result: LEPA predicts the transformed embedding directly, reaching MRR above 0.8 on HLS and ImageNet-1k.
  — [arXiv:2603.07246](https://arxiv.org/abs/2603.07246); [DOI](https://doi.org/10.1109/LGRS.2026.3744978)
- **[B8.4] FairRSFM (biome-aware fairness benchmark).**
  - Citation: Hossain M. A., Vaghasiya O., Dwivedi R. R., Kurmi V., Banerjee B. arXiv 2026-10-05.
  - Setup: frozen-backbone protocol.
  - Findings: Prithvi-EO-2.0 reaches 90.98% macro-F1 on m-EuroSAT but only 83.72% worst-group. On m-SA-Crop-Type, overall mIoU is 27.30% but 18.47% in the Xeric/mineralogical group.
  - Mitigation: Biome-Orthogonal Linear Probing raises Prithvi's worst-group F1@opt on m-BigEarthNet from 46.12% to 50.27%.
  - Code: github.com/aminurhossain/FairRSFM.
  — [arXiv:2610.05790](https://arxiv.org/abs/2610.05790)
- **[B8.5] Shortcut learning in disaster-damage embeddings.**
  - Citation: Shibli A., Nascetti A., Ban Y. NeurIPS REO Workshop 2026.
  - Setup: embeddings from TerraMind, Prithvi-EO-2.0, DOFA and DINOv3 on xView2 and BRIGHT.
  - Finding: holding out whole disasters drops mean balanced accuracy from 0.807 to 0.638 (xView2) and from 0.818 to 0.568 (BRIGHT).
  - Mitigation: feature transformations learned on training disasters help (supervised contrastive best on xView2, PCA best on BRIGHT).
  - Code: github.com/alishibli97/gfm-shortcut-learning.
  — [arXiv:2610.13766](https://arxiv.org/abs/2610.13766)
- **[B8.6] Mowing-event temporal localisation.**
  - Citation: Moumouris T., Tsironis V., Psalta A., Karantzalos K. ISPRS Archives XLIX-B3-2026.
  - Method: frozen Prithvi-EO-2.0 encoders (several sizes) with an MLP head and sliding windows over HLS time series (Greece).
  - Result: a 3D CNN had the best F1 (83.63%); Prithvi-600M had the best mean temporal error (0.83 timesteps, −33%). The authors add 451 new annotated parcels.
  - Code: released.
  — [DOI](https://doi.org/10.5194/isprs-archives-xlix-b3-2026-1009-2026)
- **[B8.7] Corn yield from GFM embeddings.**
  - Citation: Adriko K., Sedona R., Riedel M., Cavallaro G., Paris C. IEEE JSTARS 2026.
  - Setup: embeddings from Clay, Prithvi-EO-2.0, TerraMind, Presto and AlphaEarth for county-level corn yield.
  - Findings: concatenating embeddings over time works best (R² 0.82 with Clay and with Prithvi-EO-2.0, MLP head); mean pooling is worst. Under linear probing without meteorological data, GFMs range from 0.78 to 0.82 vs 0.77 for a vegetation-index baseline.
  — [DOI](https://doi.org/10.1109/JSTARS.2026.3752278)
- **[B8.8] WATCH (archaeological site change detection).**
  - Citation: Tadesse G. A., Bartette T., Hassanali A., Kim A., Chemla J., Zolli A., Ubelmann Y., Robinson C., Becker-Reshef I., Lavista Ferres J. arXiv 2026-05-04.
  - Setup: PlanetScope (4.7 m) embeddings from six FMs including Prithvi-EO-2.0.
  - Finding: self-supervised change detection with Prithvi-EO-2.0 or GeoRSCLIP gives the strongest early-warning profile.
  - Code: github.com/microsoft/WATCH.
  — [arXiv:2605.08160](https://arxiv.org/abs/2605.08160)
- **[B8.9] Conformal "geographic coverage debt".**
  - Citation: Fu Z. Zenodo code record, 2026-07-02.
  - Setup: linear probes on frozen Prithvi-EO-2.0-300M, Clay v1.5 and SSL4EO DINO/MAE, East-to-West Europe on EuroSAT-MS.
  - Finding: split-conformal prediction under-covers the shifted region; a target-side spatial-Mondrian correction restores coverage.
  — [DOI](https://doi.org/10.5281/zenodo.21130298)

#### 2C. Application papers (fine-tuning or comparison) not already listed, by domain
##### Floods and surface water
- **[C1.1] Benchmarking GFMs for flood mapping across sensors.**
  - Citation: Kaushik S., Maurya L., Tellman E., Zhang Z. "Assessing Geo-Foundational Models for Flood Inundation Mapping: Benchmarking Models for Sentinel-1, Sentinel-2, and Planetscope." arXiv 2025-11-03; IEEE JSTARS 2026.
  - Models: Prithvi 2.0 (stated as 650M parameters, so presumably the 600M variant; how bands were adapted for Sentinel-1 and PlanetScope is not stated), Clay v1.5, DOFA, UViT (a Prithvi variant), TransNorm, U-Net, Attention U-Net.
  - Results:
    - Best per sensor: Clay on PlanetScope (0.79 mIoU) and Sentinel-2 (0.70); Prithvi on Sentinel-1 (0.57).
    - Leave-one-region-out (PlanetScope / S2 / S1): Clay 0.72 / 0.66 / 0.51 vs Prithvi 0.70 / 0.64 / 0.49.
    - Five-image PlanetScope few-shot: Clay 0.64 vs Prithvi 0.24.
    - Clay is about 3× faster than Prithvi.
  — [arXiv:2511.01990](https://arxiv.org/abs/2511.01990); [DOI](https://doi.org/10.1109/JSTARS.2026.3656855)
- **[C1.2] Detection limits across global flood events.**
  - Citation: Kolluru V., Shinde R., Marouane A., Helbling C., Shah D., Drew O., Gurung I., Maskey M., Ramachandran R. "Land cover and flood type govern the detection limits of satellite-based flood mapping across diverse global flood events." arXiv 2026-06-05.
  - Setup: Prithvi-EO-2.0 applied to 19 out-of-distribution events (2017–2025), validated against two reference products.
  - Findings:
    - Cropland IoU 52%; riverine events F1 0.69.
    - Tree cover and built-up areas: IoU 4%.
    - 23 failure modes identified; pipeline engineering, not model capacity, dominated the initial error.
  — [arXiv:2606.07780](https://arxiv.org/abs/2606.07780)
- **[C1.3] FloodDuo (Prithvi as baseline only).**
  - Citation: Kaushik S., Tellman B., Weng Q. ISPRS J. Photogramm. Remote Sens. 2026.
  - Method: DINOv3-L and Clay v1.5 as dual frozen encoders on PlanetScope.
  - Result vs Prithvi-EO-2 baseline (leave-one-region-out water IoU): 0.728 vs 0.678 (FloodPlanet) and 0.819 vs 0.774 (UFO).
  - Verification: self-reported in the HF card; unverified against the paper.
  — [DOI](https://doi.org/10.1016/j.isprsjprs.2026.10.041); [HF card](https://huggingface.co/Sk-21/FloodDuo)
- **[C1.4] MUST-Former (efficient transformer vs FMs).**
  - Citation: Hassan M. S. et al. 3SCEA 2026.
  - Result: a SegFormer-based model beats Prithvi-100M (version 1.0) and roughly matches Prithvi-CAFE on the Bolivia split (81.43 vs 81.37 water IoU).
  — [DOI](https://doi.org/10.1109/3SCEA68071.2026.11602978)
- **[C1.5] Prithvi models inside commercial GIS.**
  - Citation: Demartis A., Giulio Tonolo F., Ajmar A. ISPRS Archives XLIX-B3-2026.
  - Finding: Prithvi-based burn-scar and flood models run in a commercial GIS agree with a Python reconstruction, more closely for burn scars than for floods.
  - Prithvi version: unverified.
  — [DOI](https://doi.org/10.5194/isprs-archives-xlix-b3-2026-1263-2026)
- **[C1.6] Bangladesh flood susceptibility (data record).**
  - Citation: Ornob A., Aktar B. Zenodo data record, 2026-11.
  - Content: data for a manuscript on "Dynamic Flood Susceptibility Assessment via Prithvi-EO-2.0 Foundation Model Fine-Tuning with SHAP… CMIP6"; the record itself lists trained U-Net weights. The manuscript is unverified.
  - Code: github.com/ornob0000ff/bangladesh-geoai-flood-prithvi-cmip6.
  — [DOI](https://doi.org/10.5281/zenodo.23852050)
- Also in this domain: CAFE (B2.1), GL-FCR (B2.2), RGB flood (B3.2), label scarcity (B1.6), distillation (B6.2), Tiny (B6.3), HiT (B6.4).

##### Fire and burn scars
- **[C2.1] UK wildfire burn scars.**
  - Citation: Vandaele R., Belcher C. M., Williams H. T. P., Pope E., Luo C. EGU26-14183 abstract, 2026-03-14.
  - Data: HLS matched to 1,409 EFFIS wildfire polygons and 1,147 Dorset fire records.
  - Result: Prithvi-EO-2.0 0.78 mIoU and TerraMind 0.81, vs 0.58 for rule-based and 0.73 for ML baselines.
  — [DOI](https://doi.org/10.5194/egusphere-egu26-14183)
- **[C2.2] Western Canada burned-area benchmark (checkpoints).**
  - Citation: Khan M. S., Afzaal H., Randhawa G. S., Farooque A. A. Zenodo checkpoints, 2026-11-08.
  - Content: a leave-one-province-out benchmark including Prithvi-EO-2.0 300M with full fine-tuning and with LoRA, among 14 configurations. The manuscript is in revision at Computers & Geosciences; results are not in the record.
  — [DOI](https://doi.org/10.5281/zenodo.23996016)
- **[C2.3] Vichada (Colombia) burned areas (thesis weights).**
  - Citation: Romero Melo J. D. Zenodo, 2026-11-26.
  - Setup: Prithvi-EO-2.0-300M-TL with UPerNet, full vs frozen, against U-Net (ResNet-34) trained from scratch; Focal+Dice loss.
  - Test IoU over 3 seeds: full fine-tuning 0.449–0.462, frozen 0.442–0.446, U-Net 0.452–0.471. Prithvi is roughly on par with the U-Net, not better.
  - Code: github.com/jdromero9402/burnscars-detection-pipeline.
  — [DOI](https://doi.org/10.5281/zenodo.24566650)
- Also in this domain: LoRA wildfire (B1.1), Spain/Portugal (B1.5), Thailand (B3.5), Latin hypercube sampling (B4.1).

##### Agriculture
- **[C3.1] Crop type and health in smallholder farms.**
  - Citation: Tomotaki-Dawoud K., Chaliganti R., Chauhan S., Wolffram P., Türkes O., Bosse S. "Fine-Tuning the Prithvi Foundation Model for Crop-Type and Health Mapping in Smallholder Farms." Procedia Computer Science 2025.
  - Setup: Prithvi-EO-2.0 on temporally stacked imagery in Telangana; several fine-tuning strategies compared.
  - Findings: full fine-tuning significantly improves accuracy but needs class-imbalance handling; spatial resolution limits performance.
  — [DOI](https://doi.org/10.1016/j.procs.2025.09.632)
- **[C3.2] FARM (canola yield regression).**
  - Citation: Nejadshamsi S., Zhang Y., Zaki S., Porth B., Porth L., Khoshdel V. "FARM: Crop Yield Prediction via Regression on Prithvi's Encoder for Satellite Sensing." AgriEngineering 8(1):2, 2026; arXiv 2510.26609.
  - Method: Prithvi-EO-2.0-600M adapted to dense 30 m canola-yield regression, pre-trained on upsampled county-level data.
  - Result: RMSE 0.44, R² 0.81; beats 3D-CNN and DeepYield; fine-tuning on limited ground truth beats training from scratch.
  — [arXiv:2510.26609](https://arxiv.org/abs/2510.26609); [DOI](https://doi.org/10.3390/agriengineering8010002)
- **[C3.3] FARM reliability under distribution shift.**
  - Citation: Nejadshamsi S. et al. Remote Sensing 18(14):2416, 2026.
  - Method: drift monitoring with Mahalanobis, cosine and Euclidean distances in input and latent space.
  - Findings: latent-space metrics separate anomalies best, but drift scores do not track prediction error.
  — [DOI](https://doi.org/10.3390/rs18142416)
- **[C3.4] Transferability of a released Prithvi crop model.**
  - Citation: Kolluru V., Shinde R., Marouane A., Helbling C., Shah D., Drew O., Kolluru S., Gurung I., Maskey M., Ramachandran R. arXiv 2610.08810 (v1 dated 2026-09-20 by the arXiv API).
  - Setup: a released Prithvi-EO-2.0 crop-classification model tested on 37 events in 12 countries.
  - Findings:
    - OA falls from 0.65 (US) to 0.40 (Europe).
    - Phenological misalignment of the observation window collapses accuracy while confidence stays high; ECE rose in 7 of 8 events; 12–51% of scenes were confidently mislabelled.
    - Monte Carlo dropout entropy detected the shift.
    - Merging 13 classes into 10 raised OA by +8.4 pp; a window of about 75 days was optimal.
  — [arXiv:2610.08810](https://arxiv.org/abs/2610.08810)
- **[C3.5] Benchmarking GFMs for agriculture across regions.**
  - Citation: Shang Z., Das S., Eldawy A. arXiv 2026-06-29 (submitted to SIGSPATIAL 2026).
  - Setup: "Prithvi" (version not stated), SpectralGPT and SatMAE; regionally disjoint splits across 4 US states.
  - Findings: all models degrade sharply and predict only the common crops; a shared input format affects each model differently.
  — [arXiv:2606.29664](https://arxiv.org/abs/2606.29664)
- Also in this domain: fallow (B1.2), MoE cereal (B7.1), viticulture (B7.2), green-up (B7.4), mowing (B8.6), corn yield (B8.7), Shaping fine-tuning (B4.4), field-extent audit (B4.5), FoundationSoil (B7.6).

##### Landslides and geohazards
- **[C4.1] "Benchmark Mirage" in landslide screening (data record).**
  - Citation: Chen J., He J., Yang Y., Chen Y., Chen X., Li H. Zenodo, 2026-10-07.
  - Content: U-TAE, 3D U-Net and Prithvi-EO-2.0-100M-TL, 3 seeds each, with external tests in Cotabato and Slovenia. The record flags an unresolved input-export audit issue; the manuscript is unverified.
  — [DOI](https://doi.org/10.5281/zenodo.23217170)
- **[C4.2] geofm-landslide-benchmark (code record).**
  - Citation: Parra F., Gil-Costa V., Bonacic C., Marín M. Zenodo, 2026-10-12.
  - Content: TerraMind and Prithvi-EO-2.0 vs a 17-layer geomorphometric baseline for landslide susceptibility in Chile, under spatial-block cross-validation. Earlier LoRA and transformer-block sweeps predate a "Prithvi input-offset correction" and are not reported.
  — [DOI](https://doi.org/10.5281/zenodo.23326365)
- Also in this domain: Li et al. (B3.1), Kowsher et al. (B1.9).

##### Ecology, habitats, forests, land cover
- **[C5.1] Ecological mapping with GFMs.**
  - Citation: Mahlasi C., Baloyi G. S., Gaffoor Z., Klein L., Jones A., Vos E., Muszynski M., Dawson G., Watson C. arXiv 2026-02-11; IGARSS 2026.
  - Tasks: forest functional traits, land use and land cover, peatland detection; fine-tuned Prithvi-EO-2.0 and TerraMind vs a ResNet-101.
  - Findings: both GFMs beat ResNet; TerraMind is marginally better in unimodal settings and gains a lot with extra modalities. Performance is sensitive to divergence between downstream inputs and pretraining modalities.
  — [arXiv:2602.10720](https://arxiv.org/abs/2602.10720); [DOI](https://doi.org/10.1109/IGARSS60577.2026.11730716)
- **[C5.2] Alpine habitat change detection.**
  - Citation: Kristen H., Kulmer D., Hirschmugl M. Remote Sensing 18(22):3975, 2026; arXiv 2511.00073.
  - Setup: very high resolution RGB+NIR plus an nDSM; five GFMs including Prithvi-EO-2.0.
  - Findings: only Clay v1.0 exceeds a transformer U-Net (macro change IoU 0.233 vs 0.209); the nDSM helps every model; rare transitions are poorly detected.
  - Companion outputs: EGU26-7472 (cross-temporal accuracy, Clay 33% vs U-Net 23%) and an ePLUS 2026 paper.
  — [arXiv:2511.00073](https://arxiv.org/abs/2511.00073); [DOI](https://doi.org/10.3390/rs18223975); [EGU26](https://doi.org/10.5194/egusphere-egu26-7472); [ePLUS](https://doi.org/10.25598/agit/2026-17)
- **[C5.3] Coastal habitat robustness (mangroves and pond aquaculture).**
  - Citation: Khallaghi S., Singh R., Abedi R., Eastman J. R., Estes L. D., Roy S., Ramachandran R., Alemohammad H. IEEE JSTARS 2026.
  - Finding: a U-Net beats fine-tuned Prithvi except on the 12.5% and 5% data subsets.
  - Prithvi version: not explicit in the abstract.
  — [DOI](https://doi.org/10.1109/JSTARS.2026.3698337)
- **[C5.4] Land cover in Sumatra and Kalimantan.**
  - Citation: Wiratama W., Chong M. K., Lim Y. L., Ho C. S. ISPRS Archives XLVIII-G-2025.
  - Finding: Clay best (mIoU 0.4819) vs Prithvi and U-Net++.
  - Prithvi version: unverified.
  — [DOI](https://doi.org/10.5194/isprs-archives-xlviii-g-2025-1559-2025)
- Also in this domain: Natura 2000 (B1.4), deforestation (B1.3), forest type (B7.5).

##### Coastal, marine and water quality
- **[C6.1] Coastline delineation on small sandy islands.**
  - Citation: Chhabra T., Bajpai M., Zesk W., Tibbits S. arXiv 2025-11-13.
  - Setup: 300M and 600M fine-tuned on 5–181 Maldives images; 225-image dataset released.
  - Result: F1 0.94 and IoU 0.79 with only 5 images.
  - Venue: NeurIPS 2025 workshop per a search summary (unverified).
  — [arXiv:2511.10177](https://arxiv.org/abs/2511.10177)
- **[C6.2] Turbidity models and spatial bias.**
  - Citation: Yates S. D., Qu Y. "When High Accuracy Misleads…" EJECE 2026.
  - Finding: frozen Prithvi-EO-2.0 embeddings did not close the inflation gap between random and spatially blocked cross-validation (about 0.40 R²).
  - Companion: the SHAD-RD platform (Prithvi features with LightGBM).
  — [DOI](https://doi.org/10.24018/ejece.2026.10.4.70436); [SHAD-RD](https://doi.org/10.24018/ejece.2026.10.3.70460)
- **[C6.3] Floating algal bloom mapping.**
  - Citation: de Lima T. M. A., Martins V. S. ISPRS J. 2026.
  - Finding: "MAE (Prithvi)" scored lowest within a ±1-pixel tolerance (F1 0.62 vs 0.73 for Swin).
  - Prithvi version: unverified.
  — [DOI](https://doi.org/10.1016/j.isprsjprs.2026.11.021)
- Also in this domain: AWARE (B5.1), oil spill (B3.3), AQUA-PRITHVI (B5.2).

##### Mining, infrastructure, urban, archaeology, change detection
- **[C7.1] Global surface coal mine segmentation.**
  - Citation: Yadav P., Zhai C., Su H. EarthArXiv preprint, 2026-11-19.
  - Result: six-band Prithvi-EO-2.0 had the best mine recall (0.6975) and mIoU (0.6971). Adding channels to an ImageNet SegFormer collapsed mine IoU to 0.0094 at 15 bands, which the authors call "spectral dilution".
  — [DOI](https://doi.org/10.31223/X5JJ99)
- **[C7.2] Infra-Bench CLS (critical infrastructure classification).**
  - Citation: Guthrie J., Oughton E., Wessels K., Rice M., Corley I. arXiv 2026-09-08.
  - Setup: 7 FMs including Prithvi-EO-2.0, with linear probing and fine-tuning at two data levels.
  - Result: the best FM reached 57.9% macro-F1 vs 39.2% for ResNet-18. Which FM was best is not stated in the abstract.
  — [arXiv:2609.09482](https://arxiv.org/abs/2609.09482)
- **[C7.3] Change detection for vector database validation.**
  - Citation: Lewis M. G., Drouillard M. US Army ERDC technical note, 2026-04-20.
  - Setup: four change-detection methods using Prithvi-EO-2.0 on Sentinel-2 over the Central Valley.
  - Result: feature-to-feature methods had the highest sensitivity (0.637); feature-to-pixel was the most reliable (0.280), above pixel-to-pixel (0.256).
  — [DOI](https://doi.org/10.21079/11681/50179)
- **[C7.4] Illegal mining and deforestation (system description).**
  - Citation: Shanku T., Srinu V., Bindhu Mythri P., Vijay Yadav D. IJCRT 2026.
  - Content: Prithvi-EO-2.0 with a bitemporal ViT; no metrics in the abstract; low-evidence venue.
  — [DOI](https://doi.org/10.56975/ijcrt.v14i10.401341)
- **[C7.5] Urban signals from Earth embeddings.**
  - Citation: Gong W. et al. arXiv 2026-04-03.
  - Finding: 64-dimensional AlphaEarth embeddings are more informative than 64-dimensional reductions of Prithvi and Clay.
  - Prithvi version: unverified.
  — [arXiv:2604.03456](https://arxiv.org/abs/2604.03456)
- Also in this domain: ASGM (B3.4), WATCH (B8.8), shortcut learning (B8.5), road extraction (B2.3).

##### Soil, LST, irrigation and other
- **[C8.1] Soil moisture.**
  - Citation: Kontogiorgakis I. et al. arXiv 2026-02-20; IGARSS 2026.
  - Finding: Prithvi embeddings give a negligible gain over hand-crafted features (R² 0.515 vs 0.514).
  - Prithvi version: unverified.
  — [arXiv:2602.18083](https://arxiv.org/abs/2602.18083)
- **[C8.2] LST embeddings benchmark (reproduction record).**
  - Citation: Hamonangan Z., Ismail R. K. Zenodo, 2026-10-17.
  - Content: frozen Prithvi-EO-2.0-300M-TL and TerraMind embeddings vs handcrafted features for 480 m LST (Flanders, with a Wallonia transfer test); results are not in the record.
  — [DOI](https://doi.org/10.5281/zenodo.23440203)
- **[C8.3] Heat and health risk mapping.**
  - Citation: Johnson D. P. Frontiers in Environmental Science 2026.
  - Method: a pipeline combining Prithvi-WxC, Prithvi-EO (version unverified) and Granite-LST for hourly LST at 10–30 m in Indianapolis.
  - Result: error under 2 °C.
  — [DOI](https://doi.org/10.3389/fenvs.2026.1770260)
- **[C8.4] WaterOrCrop (irrigation evidence inside FMs; code record).**
  - Citation: Hong Y. Zenodo, 2026.
  - Content: tests irrigation readouts from Prithvi-EO-2.0-600M and four other FMs.
  — [DOI](https://doi.org/10.5281/zenodo.24089881)
- **[C8.5] "The Earth Was Never Square" (tokenisation study; code record).**
  - Citation: Rached I. Zenodo, 2026-11-09.
  - Finding: partition-based tokens on a frozen backbone; parcel partitions raise boundary F from 0.32 to 0.70 on PASTIS.
  - Backbones used: unverified.
  — [DOI](https://doi.org/10.5281/zenodo.24079735)
- **[C8.6] Vision-language integration (thesis).** Rojas Sánchez D. S. Universidad de los Andes, 2025. Integrates Prithvi-EO-2.0 into a vision-language architecture; details unverified (no abstract). — [DOI](https://doi.org/10.71590/1992/77573)
- **[C8.7] Zero-shot geometric probe.** Shah N., Kumar S., Bokati L. SSRN 2026. A zero-shot geometric probe of whether Prithvi-EO-2.0 encodes ecological disturbance; details unverified (no abstract). — [DOI](https://doi.org/10.2139/ssrn.7418102)
- **[C8.8] Architectural review.** An IRJMETS 2026 review of Prithvi-EO-1.0 vs 2.0; no new experiments. — [DOI](https://doi.org/10.56726/irjmets89186)
- **[C8.9] Gap-aware pretraining.**
  - Citation: Zimmer C. et al. EGU26-7697 abstract.
  - Point: Prithvi-EO-2.0's sampling allows only very small gaps; the authors propose gap-aware masked pretraining with a ViViT backbone.
  — [DOI](https://doi.org/10.5194/egusphere-egu26-7697)

#### 2D. Comparator and benchmark papers that include or cite Prithvi-EO-2.0
- **[D1] TerraMind.**
  - Citation: Jakubik J., Yang F., Blumenstiel B., Scheurer E., Sedona R., Maurogiovanni S., Bosmans J., Dionelis N., et al. ICCV 2025.
  - Prithvi 2.0 300M results reported:
    - Sen1Floods11 (S2, fine-tuned): IoU 80.97 vs DeCUR 82.17.
    - Few-shot EuroSAT 1-shot 5-way: 61.06 vs TerraMind-B 70.83.
    - METER-ML: 28.26 vs 33.90.
  - The PANGAEA table in the extracted portion lists only Prithvi 1.0 (average mIoU 51.00, rank 11), with frozen encoders.
  - Verification: full text (automated extraction; first 100k characters only).
  — [arXiv:2504.11171](https://arxiv.org/abs/2504.11171); [DOI](https://doi.org/10.1109/ICCV51701.2025.00693)
- **[D2] Composition-aware pretraining.**
  - Citation: Naveen A. K., Srinivas A., Moothedath P., Bhattacharjee S. arXiv 2026-08-31.
  - Result: a 36.8M backbone outperforms SatMAE and Prithvi-EO-2.0 in most retrieval and scene-classification settings; ForestNet-12 mAP@10 rises from 0.279 to 0.434.
  — [arXiv:2608.30817](https://arxiv.org/abs/2608.30817)
- **[D3] Arctic-domain MAE.**
  - Citation: Perera A. S., Witharana C., Manos E., Pimenta M., Liljedahl A. K. arXiv 2026-05-28.
  - Result: an Arctic very-high-resolution MAE ViT-L outperforms Prithvi-EO-2.0 in every comparison, by at least 15 percentage points of mean F1.
  — [arXiv:2605.30467](https://arxiv.org/abs/2605.30467)
- **[D4] HLS-GPT.**
  - Citation: Li J., Zhang H. K., Roy D. P. ISPRS J. 240 (2026) 623–647.
  - Result: outperforms the "NASA-IBM Prithvi model" on HLS reconstruction (Prithvi version unverified).
  — [arXiv:2606.18115](https://arxiv.org/abs/2606.18115)
- **[D5] ViTCG for aerosol optical depth.**
  - Citation: Tushar Z. H., Purushotham S. IGARSS 2026.
  - Result: 62% lower MSE than foundation models including Prithvi (version unverified).
  — [arXiv:2605.00678](https://arxiv.org/abs/2605.00678)
- **[D6] Scaling laws for GFMs (PhilEO Bench).** Dionelis N. et al. arXiv 2025-06-17. Compares its models against TerraMind and Prithvi-EO-2.0; Prithvi numbers are not in the abstract. — [arXiv:2506.14765](https://arxiv.org/abs/2506.14765)
- **[D7] Foundation-model composition.** Chuc M. D. arXiv 2025-06-25. Feature-level ensembles of smaller models match or beat larger ones (Prithvi among those evaluated) on GEO-Bench; Prithvi version unverified. — [arXiv:2506.20174](https://arxiv.org/abs/2506.20174)
- **[D8] HyperKD.** Matin A. et al. arXiv 2025-08-13. Distils Prithvi into an EnMAP hyperspectral student; Prithvi version unverified. — [arXiv:2508.09453](https://arxiv.org/abs/2508.09453)
- **[D9] Benchmarks where Prithvi-EO-2.0 inclusion is unverified** (OpenAlex shows citation and/or full-text mention of Prithvi-EO-2.0):
  - Cryo-Bench: 13 GFMs; with frozen encoders a U-Net averages 69.31 mIoU vs 67.86 for TerraMind; learning-rate optimisation substantially improves fine-tuning. — [arXiv:2603.01576](https://arxiv.org/abs/2603.01576)
  - EarthShift: GFMs are 15–20% worse out of distribution. — [arXiv:2605.29330](https://arxiv.org/abs/2605.29330)
  - Calibration study ("Beyond Accuracy"): GFMs drift further into overconfidence under shift than ImageNet encoders. — [arXiv:2608.16614](https://arxiv.org/abs/2608.16614)
  - RSPDBench. — [arXiv:2609.23427](https://arxiv.org/abs/2609.23427)
  - xBD-S12: GFMs give "little practical benefit" for 10 m damage mapping. — [DOI](https://doi.org/10.5194/isprs-annals-xi-2-2026-831-2026)
  - Coastal EFM benchmark (Jacome et al.): DOFA best; encoder-only fine-tuning keeps 98.9% of performance. — [DOI](https://doi.org/10.1080/20964471.2026.2726004)
  - VHR-Bench: Sentinel-scale encoders transfer least well to RGB very high resolution. — [arXiv:2611.08003](https://arxiv.org/abs/2611.08003)
- **[D10] Other new-FM papers in the citing set** (Prithvi-EO-2.0 use as a baseline unverified):
  - [Galileo (ICML 2025)](https://arxiv.org/abs/2502.09356)
  - [Copernicus-FM (ICCV 2025)](https://doi.org/10.1109/ICCV51701.2025.00922)
  - [OlmoEarth](https://arxiv.org/abs/2511.13655)
  - [THOR](https://arxiv.org/abs/2601.16011)
  - [TerraFM (ICLR 2026)](https://arxiv.org/abs/2506.06281)
  - [AnySat (CVPR 2025)](https://doi.org/10.1109/CVPR52734.2025.01819)
  - [RAMEN](https://arxiv.org/abs/2512.05025)
  - [TerraFlow](https://arxiv.org/abs/2603.12762)
  - [MAESTRO](https://doi.org/10.1109/WACV61042.2026.00029)
  - [Clay v1.5](https://arxiv.org/abs/2611.35966)
  - [TESSERA](https://arxiv.org/abs/2506.20380)
  - [HighFM](https://doi.org/10.24963/ijcai.2026/796)
  - ["How Much of a Model Do We Need?" (slimmability)](https://arxiv.org/abs/2601.22841)
  - ["Reuse or Relearn?" (spectral analysis of fine-tuning updates)](https://arxiv.org/abs/2609.32756)

#### 2E. Excluded or version-ambiguous items
- **Prithvi-EO-1.0 (excluded):**
  - Adjei, LOCO maize yield, Prithvi-EO-1.0-100M embeddings. — [arXiv:2605.08113](https://arxiv.org/abs/2605.08113)
  - Tanaka & Tsutsumida, Presto vs Prithvi-100M baseline. — [arXiv:2509.23035](https://arxiv.org/abs/2509.23035)
  - Jacome et al., shrimp ponds, Prithvi 100M, mIoU 0.970. — [DOI](https://doi.org/10.1080/17538947.2025.2538214)
- **Ambiguous "Prithvi 100M":**
  - Ahmed, desert solar farms: 57% of Prithvi foreground probabilities fall below 0.50. — [DOI](https://doi.org/10.31223/X5SC1Q)
  - Erdem et al., UAS invasive aquatic plants: Prithvi 93.52% vs ResNet-50 98% (version unverified). — [DOI](https://doi.org/10.1109/IGARSS60577.2026.11730681)
- **Weather (Prithvi-WxC family), noted but excluded:**
  - [Prithvi-WxCv2 km-scale emulator](https://arxiv.org/abs/2612.06594)
  - [Prithvi-Precip](https://arxiv.org/abs/2608.03959)
  - [WxC-conditioned precipitation downscaling](https://arxiv.org/abs/2608.25858)
  - [Gravity-wave parameterisation](https://arxiv.org/abs/2509.03816)
  - [AI-based OSSE study](https://arxiv.org/abs/2611.22024)
  - [Power-outage prediction](https://arxiv.org/abs/2608.24665)
  - [EGU25 cloud-gap imputation (WxC vs Prithvi EO)](https://doi.org/10.5194/egusphere-egu25-16634)
- **Low-evidence:**
  - "QuantumPrithvi" (Zenodo technical summary with no evaluation). — [DOI](https://doi.org/10.5281/zenodo.18212454)
  - Federated DeFi paper that uses "Prithvi GFM evidence" tangentially. — [arXiv:2606.10658](https://arxiv.org/abs/2606.10658)

### Inferences
- The most-replicated adaptation finding is that LoRA (r≈16, about 1–2% of parameters) matches full fine-tuning in-distribution. This holds in IBM's PEFT paper (A2), the label-scarce Sen1Floods11 study (B1.6), deforestation (B1.3) and post-fire mapping (B1.5). LoRA also often generalises better to unseen regions: A2's GHOS splits and the LoRA wildfire study (B1.1). Frozen encoders trail by about 7–17 mIoU points in segmentation (A2, B1.6). The exceptions are frozen-feature tasks such as embeddings plus a regressor, and field-extent segmentation, where frozen ≈ full (B4.5).
- The second large cluster restores local spatial detail that the 16-pixel ViT tokens lose: CAFE's CNN branch, the GL-FCR decoder, topology-preserving heads and ViT-Adapter necks. This is consistent with the author-stated and third-party failure modes at edges and on small objects.
- The third cluster handles the fixed six-band HLS interface: 1×1 or U-Net band adapters (+2.3 mIoU with 14 bands in B3.1), Band-Routed Embedding (B1.8), SAR-to-RGB rendering (B3.3) and four-band students (B6.1).
- No paper was found that releases an improved general-purpose Prithvi-EO-2.0 checkpoint through continued pretraining, apart from domain-specific AWARE (water) and the distilled on-orbit students.

### Gaps
- Many 2026 Zenodo, SSRN, IGARSS and LNCS items have no abstract: Generalised Distillation, AGB estimation with GFMs, physics-informed wildfire spread, efficient land-surface-phenology mapping, ensemble impervious-surface mapping, "Strengths and Limits" of FMs for LULC, and the Matérn calibrated-uncertainty paper. Their use of Prithvi-EO-2.0 and their results are unverified.
- Full texts were not read for most entries. Variant, decoder and code details beyond the abstract are therefore unverified, and venue status is taken from arXiv comments or OpenAlex metadata.
- Semantic Scholar (rate-limited) and Google Scholar were not usable, and OpenAlex cursor paging needs an API key (not created). Coverage relies on OpenAlex cites and full-text search plus the arXiv API, so works not indexed by OpenAlex (e.g. some IGARSS 2025 papers or theses) may be missing.
- Some arXiv IDs and v1 dates look inconsistent (e.g. 2610.08810 v1 dated 2026-09-20). The dates are reported as the arXiv API gives them.

## 3. What gains did each report versus vanilla Prithvi-EO-2.0 fine-tuning or other models, and where did Prithvi-EO-2.0 underperform and why?

### Takeaway
Gains over vanilla Prithvi-EO-2.0 fine-tuning are usually modest in-distribution (about +0.5 to +2 IoU, e.g. CAFE +0.91 on Sen1Floods11) but larger under geographic shift (CAFE +8.95 IoU on Bolivia; LoRA +5.5 mIoU on unseen Sen1Floods11 regions vs full fine-tuning). Efficiency gains are large: about 79% pruning, a 16× smaller distilled model, or a 0.7M-parameter student at teacher accuracy.

Prithvi-EO-2.0 most often underperforms:
- well-tuned U-Nets on Sentinel-2 flood mapping and field extents;
- Clay on PlanetScope and few-shot flooding;
- TerraMind in multimodal settings;
- domain-specific or natural-image models on very-high-resolution RGB.

The stated reasons are patch-size granularity (edges, objects under 0.1 km²), mismatch with the 30 m, six-band HLS pretraining domain, optical saturation, phenology or observation-window shift, and poorly calibrated confidence.

### Cited Findings
#### Gains of modified adaptation over vanilla Prithvi-EO-2.0 fine-tuning
- CAFE (CNN branch with adapters):
  - Sen1Floods11 test IoU 83.41 vs 82.50 (+0.91).
  - Bolivia 81.37 vs 72.42 (+8.95).
  - FloodPlanet 64.70 vs 61.91 (+2.79).
  — [arXiv:2601.02315](https://arxiv.org/abs/2601.02315)
- GL-FCR decoder: zero-shot WorldFloods v2 F1 84.56 vs 83.35 and IoU 73.24 vs 72.15, against Prithvi's native decoder. — [DOI](https://doi.org/10.3390/rs18213674)
- LoRA vs full fine-tuning on unseen regions: Sen1Floods11 87.57 vs 82.07 and reBEN 30.21 vs 28.12 mIoU, with 27% less memory (11.0 vs 15.1 GB). — [arXiv:2504.17397](https://arxiv.org/abs/2504.17397)
- LoRA for wildfire: the largest improvement over full fine-tuning among three GFMs (no numbers in the abstract). — [arXiv:2605.04989](https://arxiv.org/abs/2605.04989)
- Band adapter: 14 bands with a U-Net adapter reach 73.62 vs 71.30 mIoU for the HLS six-band input on Landslide4Sense. — [arXiv:2511.04474](https://arxiv.org/abs/2511.04474)
- Lite ViT-Adapter neck: +25.70% over the adapter-free anchor-based detector (mAP@50 0.9479). — [arXiv:2606.12218](https://arxiv.org/abs/2606.12218)
- Mixture-of-experts with Satlas: +1.5–2.0% IoU over the best single expert. — [DOI](https://doi.org/10.1117/1.JRS.20.026515)
- Continued water-domain pretraining plus fusion (AWARE): +5.1% Erie chlorophyll-a test R² vs the top FM baseline. — [DOI](https://doi.org/10.1109/JSTARS.2026.3733890)
- Auxiliary inputs with full fine-tuning: +3.8 pp accuracy over a ResNet-FPN for deforestation attribution. — [DOI](https://doi.org/10.22541/essoar.176797861.16858199/v1)
- Pre-fire imagery helped both frozen and LoRA Prithvi for burned areas; post-fire-only LoRA IoU 0.84 vs paired 0.88. — [DOI](https://doi.org/10.1016/j.tfp.2026.101610)
- Compression:
  - SIMPLER: 79% of parameters pruned at 94% performance (2.6× faster inference). — [arXiv:2603.19873](https://arxiv.org/abs/2603.19873)
  - Structural pruning: up to +2.38% mIoU at 1.4× compression. — [DOI](https://doi.org/10.1109/WACVW68408.2026.00152)
  - On-orbit student: 1.2 GB to 73 MB at parity. — [arXiv:2512.01181](https://arxiv.org/abs/2512.01181)
  - Distillation pipeline: +5.7 IoU over hand labels; 0.7M-parameter student at teacher accuracy. — [arXiv:2609.20441](https://arxiv.org/abs/2609.20441)
- Biome-orthogonal linear probing: worst-group F1 46.12% → 50.27% on m-BigEarthNet, without touching the backbone. — [arXiv:2610.05790](https://arxiv.org/abs/2610.05790)

#### Where vanilla or lightly adapted Prithvi-EO-2.0 beat baselines
- Landslides: best on Landslide4Sense among CNNs, ViTs and TerraMind/SatMAE (71.30 mIoU); +7.3 mIoU over U-Net at 1.25% of labels (600M); much better cross-dataset generalisation (e.g. GVLM-S2 70.75 vs 53.09 for U-Net). — [arXiv:2511.04474](https://arxiv.org/abs/2511.04474)
- BurnScars (HLS, matching the pretraining domain): best burned IoU (88.17) in the TerraTorch table. — [arXiv:2503.20563](https://arxiv.org/abs/2503.20563)
- Coal mines: best recall and mIoU (0.6975 / 0.6971). — [DOI](https://doi.org/10.31223/X5JJ99)
- Few-shot coastline mapping: F1 0.94 with 5 images. — [arXiv:2511.10177](https://arxiv.org/abs/2511.10177)
- RGB airborne flood mapping: state of the art plus the best zero-shot transfer. — [arXiv:2606.24120](https://arxiv.org/abs/2606.24120)
- Canola yield (FARM): R² 0.81, beating 3D-CNN and DeepYield. — [DOI](https://doi.org/10.3390/agriengineering8010002)
- UK burn scars: 0.78 vs 0.73 mIoU for ML baselines. — [DOI](https://doi.org/10.5194/egusphere-egu26-14183)
- Mowing timing error: 33% lower than a 3D CNN. — [DOI](https://doi.org/10.5194/isprs-archives-xlix-b3-2026-1009-2026)
- Sentinel-1 flood mapping: Prithvi led (0.57 mIoU). — [arXiv:2511.01990](https://arxiv.org/abs/2511.01990)

#### Where Prithvi-EO-2.0 underperformed, and stated reasons
- **Sentinel-2 flood mapping vs CNNs.**
  - U-Nets lead at every label fraction (0.829 vs 0.767 water IoU at full labels). Reason given: errors at water edges and on water bodies under 0.1 km², consistent with 16-pixel patches. — [DOI](https://doi.org/10.5281/zenodo.23105699)
  - U-Net 0.856 vs Prithvi-Tiny 0.833. — [arXiv:2610.34904](https://arxiv.org/abs/2610.34904)
  - Prithvi-EO-2.0-300M-TL water IoU 80.97 vs Clay v1 82.43 and DeCUR 82.17. — [arXiv:2503.20563](https://arxiv.org/abs/2503.20563)
  - The CAFE authors give "limitation in capturing critical local nuances" as the reason. — [arXiv:2601.02315](https://arxiv.org/abs/2601.02315)
- **PlanetScope and few-shot flooding:** Clay beats Prithvi (five-image few-shot 0.64 vs 0.24); Clay is about 3× faster. — [arXiv:2511.01990](https://arxiv.org/abs/2511.01990)
- **Field-extent segmentation:** a from-scratch U-Net has higher point AUROC than the frozen Prithvi linear probe in 5 of 6 regions. — [arXiv:2611.00054](https://arxiv.org/abs/2611.00054)
- **Biomass (in the original paper):** the non-FM baseline RMSE of 27.49 beats Prithvi's 33.40. Reason given: optical saturation; SAR added as extra bands did not help. — [arXiv HTML v3](https://arxiv.org/html/2412.02732v3)
- **Out of distribution:**
  - Crops: OA falls from 0.65 to 0.40 when the observation window misaligns with phenology, while confidence stays high. — [arXiv:2610.08810](https://arxiv.org/abs/2610.08810)
  - Floods: near-zero detection under tree cover and in built-up areas (IoU 4%). — [arXiv:2606.07780](https://arxiv.org/abs/2606.07780)
  - Biomes: worst-group gaps (e.g. m-SA-Crop 27.30 → 18.47 mIoU). — [arXiv:2610.05790](https://arxiv.org/abs/2610.05790)
- **Multimodal tasks vs TerraMind:** TerraMind is marginally better unimodally and much better with extra modalities. Reason given: sensitivity to divergence between downstream inputs and pretraining modalities. — [arXiv:2602.10720](https://arxiv.org/abs/2602.10720)
  - UK burn scars: 0.81 for TerraMind vs 0.78. — [DOI](https://doi.org/10.5194/egusphere-egu26-14183)
- **Very high resolution:**
  - Arctic: a domain MAE beats Prithvi by at least 15 pp of mean F1. — [arXiv:2605.30467](https://arxiv.org/abs/2605.30467)
  - Alpine habitats: only Clay v1.0 beats the transformer U-Net. — [DOI](https://doi.org/10.3390/rs18223975)
  - GEO-Bench-2: natural-image models lead on high-resolution RGB. — [arXiv:2511.15658](https://arxiv.org/abs/2511.15658)
- **Frozen-embedding regressions:**
  - Soil moisture: negligible gain (0.515 vs 0.514 R²). — [arXiv:2602.18083](https://arxiv.org/abs/2602.18083)
  - Turbidity: did not fix spatial cross-validation inflation. — [DOI](https://doi.org/10.24018/ejece.2026.10.4.70436)
  - Urban signals: 64-dimensional reductions are less informative than AlphaEarth's. — [arXiv:2604.03456](https://arxiv.org/abs/2604.03456)
- **Retrieval and scene classification:** a 36.8M composition-aware model beats Prithvi-EO-2.0 600M. — [arXiv:2608.30817](https://arxiv.org/abs/2608.30817)
- **Cross-region transfer (ASGM):** preprocessing and standardisation, not the model, explained most of the transfer gap; Prithvi gave only a modest gain. — [OpenAlex search](https://api.openalex.org/works?filter=fulltext.search:Prithvi-EO-2.0)
- **Mowing event detection:** the 3D CNN had higher F1 (83.63%). — [DOI](https://doi.org/10.5194/isprs-archives-xlix-b3-2026-1009-2026)
- **Burned areas in Colombia (Vichada):** Prithvi full fine-tuning was roughly on par with a scratch U-Net (test IoU 0.449–0.462 vs 0.452–0.471). — [DOI](https://doi.org/10.5281/zenodo.24566650)

### Inferences
- Taken together, the evidence suggests Prithvi-EO-2.0's advantage concentrates in:
  - label-scarce settings (landslides at 1.25% of labels, few-shot coastlines);
  - cross-geography transfer when adapted with LoRA or a CNN side branch;
  - HLS-like six-band 30 m inputs.
- Its disadvantage concentrates in fine-boundary segmentation (floods, fields), very-high-resolution RGB, and multimodal problems.
- Gains from adaptation changes are largest exactly where vanilla fine-tuning overfits local statistics (out-of-distribution splits). The near-ties in-distribution mean that benchmark-level claims of improvement are small, and they often rest on 1–3 seeds.
- Several 2026 studies show that evaluation design can flip conclusions: within-park evaluation inflates mIoU by 14 pp, random vs spatial cross-validation by about 0.40 R², and preprocessing standardisation explains most of the transfer gap. Reported gains should therefore be read in light of each paper's split protocol.

### Gaps
- Most numbers are abstract-level. Seeds, variance and statistical tests were not checked for most papers.
- For several key papers (LoRA wildfire, SPECTRA, Thai burn scars, Prithvi-GTR, road extraction), the exact gain over vanilla Prithvi-EO-2.0 is not in the abstract.
- I found no head-to-head study comparing CAFE, GL-FCR, LoRA and band adapters under one protocol.

## 4. Are there Prithvi-EO-2.0 derivatives (tiny/100M, domain-specific Prithvis), and how does it relate to TerraMind and Prithvi-WxC?

### Takeaway
The official family grew after the paper. The paper's 300M and 600M models (±TL) were joined on Hugging Face by Prithvi-EO-2.0-tiny-TL (listed as about 5M parameters, for edge devices) and Prithvi-EO-2.0-100M-TL, and by official fine-tuned Sen1Floods11 and BurnScars checkpoints. Community derivatives include:
- compressed or distilled versions: on-orbit 73 MB students, EfficientViT students, SIMPLER-pruned models;
- domain-adapted continued pretraining: AWARE (water);
- domain foundation models that reuse the Prithvi-EO ViT architecture: Sentinel-3 OLCI ocean colour.

TerraMind is a separate IBM/ESA multimodal generative model with overlapping authors and the same TerraTorch tooling, and it is the most common head-to-head comparator. Prithvi-WxC and its derivatives are weather models, out of scope here.

### Cited Findings
- The ibm-nasa-geospatial Hugging Face collection lists Prithvi-EO-2.0-tiny-TL, -100M-TL, -300M, -300M-TL, -600M and -600M-TL, plus Prithvi-EO-1.0 models. — [HF collection](https://huggingface.co/collections/ibm-nasa-geospatial/prithvi-for-earth-observation)
- The tiny-TL model card:
  - describes a "Pretrained 5M parameter model with temporal and location embeddings", "small enough to run on edge devices like satellites and smartphones";
  - says it was pretrained on HLS V2 with 4.2M samples and six bands, and was evaluated on GEO-Bench, where it "performs lower than its bigger counterparts" (scores shown only in a figure);
  - gives no release date and does not say whether it was distilled or trained from scratch.
  — [HF tiny-TL card](https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0-tiny-TL)
- Official task checkpoints: Prithvi-EO-2.0-300M-TL-Sen1Floods11 and Prithvi-EO-2.0-300M-BurnScars (UNetDecoder; test burned IoU 87.52). Unverified: taken from search-result summaries of the cards. — [HF Sen1Floods11](https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0-300M-TL-Sen1Floods11); [HF BurnScars](https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0-300M-BurnScars)
- Uses of the tiny and 100M variants in papers:
  - Prithvi-EO-2.0-Tiny for flood water: U-Net 0.856 vs 0.833, about 2× faster than U-Net. — [arXiv:2610.34904](https://arxiv.org/abs/2610.34904)
  - "Prithvi-tiny" with HiT at 43 FPS on Jetson Orin Nano. — [arXiv:2601.13751](https://arxiv.org/abs/2601.13751)
  - Prithvi-EO-2.0-100M-TL in landslide screening. — [Zenodo](https://doi.org/10.5281/zenodo.23217170)
- On-orbit derivative: students distilled from Prithvi-EO-2.0-300M with dual-MAE distillation at embedding dimension 256 ("256-MAE-D", 73 MB, 4 bands), flown on IMAGIN-e (ISS) and tested for Kanyini HyperScout-2. — [arXiv:2512.01181](https://arxiv.org/abs/2512.01181)
  - NASA Science describes a compressed Prithvi uploaded to Kanyini and IMAGIN-e as the first GFM deployed in orbit (read via a search summary). — [NASA Science](https://science.nasa.gov/science-research/ai-foundation-model-in-orbit/)
- Domain-specific models built on the Prithvi-EO architecture: a Sentinel-3 OLCI ocean-colour FM "using the Prithvi-EO Vision Transformer architecture", fine-tuned for chlorophyll and primary production. Whether it uses the 1.0 or 2.0 architecture is unverified. Authors: Dawson G., Vandaele R., Taylor A., Moffat D., Tamura-Wicks H., Jackson S., Lickorish R., Fraccaro P., Williams H., Luo C., Jones A.; arXiv 2025-09-25, published in IEEE TGRS 2026. — [arXiv:2509.21273](https://arxiv.org/abs/2509.21273); [DOI](https://doi.org/10.1109/TGRS.2026.3732792)
- Domain-adaptive continued pretraining: AWARE continues MAE pretraining of Prithvi-EO-2.0 on 60,855 HLS water patches with water-specific losses. — [DOI](https://doi.org/10.1109/JSTARS.2026.3733890)
- TerraMind relation:
  - TerraMind (ICCV 2025) shares authors with Prithvi-EO-2.0; Blumenstiel B. and Sedona R. appear on both author lists. — [TerraMind DOI](https://doi.org/10.1109/ICCV51701.2025.00693); [Prithvi-EO-2.0 arXiv](https://arxiv.org/abs/2412.02732)
  - The TerraMind paper evaluates Prithvi 2.0 300M with Sentinel-2 L1C input only, while TerraMind takes multimodal inputs. — [arXiv:2504.11171](https://arxiv.org/abs/2504.11171)
  - Downstream head-to-heads go both ways. TerraMind wins on UK burn scars (0.81 vs 0.78) and ecological mapping. Prithvi wins on Landslide4Sense (71.30 vs 69.77 mIoU). On Sen1Floods11 under CAFE's protocol, TerraMind scores 82.90 vs Prithvi's 82.50. — [EGU26](https://doi.org/10.5194/egusphere-egu26-14183); [arXiv:2602.10720](https://arxiv.org/abs/2602.10720); [arXiv:2511.04474](https://arxiv.org/abs/2511.04474); [arXiv:2601.02315](https://arxiv.org/abs/2601.02315)
- Prithvi-WxC family (weather, excluded): Prithvi-WxCv2 (km-scale emulator), Prithvi-Precip (built on Prithvi-WxC) and WxC-conditioned downscaling. — [arXiv:2612.06594](https://arxiv.org/abs/2612.06594); [arXiv:2608.03959](https://arxiv.org/abs/2608.03959); [arXiv:2608.25858](https://arxiv.org/abs/2608.25858)
- An IBM blog reportedly notes fine-tuned Prithvi-EO-2.0 versions used for canopy-height estimation and for Valencia flood extent (unverified; read via a search summary). — [IBM Research blog](https://research.ibm.com/blog/prithvi2-geospatial)

### Inferences
- The tiny and 100M variants appear to be the intended path for edge and onboard use. Independent results show the tiny model trades a few IoU points against a U-Net for about 2× speed. The on-orbit work suggests a distilled 256-dimensional student keeps 300M-level accuracy on simple tasks.
- No official "Prithvi-EO-2.1/3.0" or multimodal Prithvi-EO was found. Multimodality in the IBM line appears to have moved to TerraMind, while users bolt SAR and DEM onto Prithvi-EO-2.0 through fusion branches.

### Gaps
- Not found: release dates and training details for tiny-TL and 100M-TL (distilled vs scratch, architecture dimensions), and any GEO-Bench numbers for them.
- Not verified: whether PANGAEA was updated with Prithvi-EO-2.0, and whether Prithvi-EO-2.0 appears in the unread part of TerraMind's PANGAEA table.
- Not found: any CVPR EarthVision 2025/2026 paper centred on Prithvi-EO-2.0 (search found none). No methane-specific Prithvi-EO-2.0 paper was found either; methane appears only as motivation in the coal-mine study.

#### Search log (queries and sources used)
- **arXiv API:**
  - `search_query=abs:"Prithvi-EO-2.0"` returned 0 (syntax issue).
  - `all:Prithvi` returned 168, sorted by date; Prithvi-EO-2.0-era records were filtered and their abstracts, comments, journal refs and DOIs extracted.
  - `all:TerraTorch` returned 3.
- **Semantic Scholar Graph API:** `paper/arXiv:2412.02732` returned HTTP 429 twice; not usable.
- **OpenAlex:**
  - `works/doi:10.48550/arXiv.2412.02732` resolved to W4417248811 (the TGRS record).
  - `search=Prithvi-EO-2.0`: 489 hits.
  - `filter=cites:W4417248811`: 448, fetched in four date windows because cursor paging needs an API key (not created).
  - `filter=fulltext.search:Prithvi-EO-2.0`: 473 retrievable via date windows.
  - Merged and deduplicated to 574. Abstracts and authors were batch-retrieved for 193 targeted works in 8 requests (Python urllib was rejected with 429; curl worked).
- **WebFetch (full text):**
  - arxiv.org/html/2412.02732v3 (two parts)
  - arxiv.org/html/2504.17397v2
  - arxiv.org/html/2511.15658v2
  - arxiv.org/html/2503.20563
  - arxiv.org/html/2511.04474
  - arxiv.org/html/2512.01181v1
  - arxiv.org/html/2504.11171 (first 100k characters)
  - arxiv.org/abs/2608.01751
  - proceedings.mlr.press/v292/castiglioni25a.html
  - huggingface.co/collections/ibm-nasa-geospatial/prithvi-for-earth-observation
  - huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0-tiny-TL
- **WebSearch queries:**
  - "Prithvi-EO-2.0-tiny-TL Hugging Face ibm-nasa-geospatial 100M model"
  - "\"FloodDuo\" dual foundation-encoder flood mapping Prithvi"
  - "SPECTRA \"Band-Routed Embedding\" stage-wise LoRA geospatial foundation model Prithvi"
  - "\"Shaping Fine-Tuning of Geospatial Foundation Models\" label availability temporal resolution PASTIS-HD"
  - "huggingface ibm-nasa-geospatial Prithvi-EO-2.0-300M-TL Sen1Floods11 BurnScars fine-tuned model"
  - "\"Generalised Distillation of Geospatial Foundation Models\" Said Dietlmeier O'Connor" (no match found)
  - "\"First On-Orbit Demonstration of a Geospatial Foundation Model\" IMAGIN-e compact ViT which model"
  - "\"Prithvi-EO-2.0\" methane OR glacier OR wetland OR urban fine-tuning 2025 paper"
  - "\"Prithvi-EO-2.0\" CVPR EarthVision workshop 2025 OR 2026 fine-tuning"
- **Not accessed:** Google Scholar "cited by", IEEE Xplore and MDPI full texts (abstracts only via OpenAlex), GitHub repositories (code availability taken from abstracts and arXiv comments), and IGARSS 2025/2026 proceedings browsed directly.
