# Prithvi-EO-1.0 (Prithvi-100M): adaptations, fine-tuning changes, and reported failure modes (2023 to Dec 2026)

Scope and conventions (read first). These notes cover works that adapt, fine-tune, compress, extend or benchmark the NASA–IBM Prithvi-EO-1.0 / Prithvi-100M HLS model (Jakubik et al. 2023). Prithvi-WxC (weather) is excluded. Papers that use only Prithvi-EO-2.0 appear just once, in the screened-out list (1C), so the other researcher can deduplicate. Papers that compare 1.0 with 2.0 are kept.

Version tags:
- **[V]**: the paper names Prithvi-100M, Prithvi-EO-1.0 or Prithvi V1 explicitly.
- **[I]**: the version is inferred. Grounds: published before Prithvi-EO-2.0 appeared (arXiv, 3 Dec 2024), or it describes the 100M / ">1 TB" / US-only model, or it uses the 1.0 hls-foundation-os/MMSegmentation pipeline.
- **[U]**: the version is not stated in the text I could reach.

"unverified" marks numbers or claims that come from search-engine snippets or secondary sources, or details I could not check in the full text. All searches were run on 11 Dec 2026. The newest relevant item found is dated 2 Dec 2026.

## 1. What fine-tuning modifications have been applied to Prithvi-100M (PEFT/LoRA, adapters, prompt tuning, decoder changes, temporal handling, band subsets or extra bands, resolution, SAR/DEM fusion, loss functions, augmentation, continued/domain-adaptive pretraining, distillation, quantization)?

### Takeaway
The 1.0 literature covers seven kinds of adaptation:
- **Decoder and neck redesign.** Options tried include multi-scale feature generation, U-Net and UPerNet heads, CNN/U-Net hybrid branches, and detection or instance-segmentation heads.
- **Band-input adapters.** These are a retrained patch embedding, zero-padding or channel duplication, spectral-range averaging for hyperspectral data, Conv2D spectral adapters, and "UViT" variants that accept more than 6 channels.
- **Parameter-efficient fine-tuning (PEFT).** LoRA, VPT and ViT-Adapter were tested. On 1.0 they mostly trail full fine-tuning, unlike on 2.0.
- **Task- or domain-adaptive MAE continuation.** Examples are cloud-mask-conditioned MAE, source-to-target MAE, and MAE on unlabeled regional Sentinel-2.
- **Knowledge distillation.** This covers layer-truncated students and Prithvi-100M acting as teacher to a hyperspectral student.
- **Temporal extensions.** Inputs were extended to 5 frames, and the middle frame was conditioned on a cloud mask.
- **Data and loss engineering.** Examples are Latin Hypercube sample selection, weighted CE/Dice/Tversky/L1+SSIM losses, and stratified negative sampling.

I found no Prithvi-EO-1.0-specific work on quantization, pruning, DEM fusion or augmentation-centred methods. Those exist only for 2.0.

### Cited Findings

#### 1A. Master catalogue: core Prithvi-EO-1.0 works (deduplicated; numbered P1–P28)

**[P1] Jakubik et al. 2023: the original Prithvi-100M paper and its reference fine-tuning recipes [V]**
- **Citation:** Jakubik, J., Roy, S., Phillips, C.E., Fraccaro, P., Godwin, D., Zadrozny, B., Szwarcman, D., Gomes, C., Nyirjesy, G., Edwards, B., Kimura, D., Simumba, N., Chu, L., Mukkavilli, S.K., Lambhate, D., Das, K., Bangalore, R., Oliveira, D., Muszynski, M., Ankur, K., Ramasubramanian, M., Gurung, I., Khallaghi, S., Li, H., Cecil, M., Ahmadi, M., Kordi, F., Alemohammad, H., Maskey, M., Ganti, R., Weldemariam, K., Ramachandran, R. "Foundation Models for Generalist Geospatial Artificial Intelligence."
- **Date, status and links:** arXiv preprint, 28 Oct 2023: [arXiv:2310.18660](https://arxiv.org/abs/2310.18660). Also on SSRN, 2024: [DOI 10.2139/ssrn.4804009](https://api.openalex.org/works?search=Prithvi%20geospatial&filter=from_publication_date:2023-08-01&per-page=100&select=title,publication_date,doi,primary_location).
- **Pretraining:** MAE with a ViT encoder. Inputs are 224×224 pixels, 3 timesteps, patch 1×16×16 and 75% masking. Data are more than 1 TB of US-only HLS imagery, trained for 1,000 epochs at about 100M parameters. The band list is inconsistent within the paper (B02–B07 HLSL30 in one place, Sentinel bands 2/3/4/8A/11/12 in another). [ar5iv](https://ar5iv.labs.arxiv.org/html/2310.18660)
- **Segmentation recipe:** Four ConvTranspose2D layers followed by one conv (MMSegmentation). Per task:
  - Flood: weighted CE, lr 6e-5, batch 4.
  - Burn scars: unweighted Dice loss, lr 1.3e-5.
  - Crop: lr 1.5e-5, 80 epochs. The loss is reported inconsistently as weighted CE and as Tversky-focal with SGD/SAM.

  Source: [ar5iv](https://ar5iv.labs.arxiv.org/html/2310.18660)
- **Cloud-gap imputation recipe:** The encoder takes cloud masks in the middle timestep. There is no decoder head, the loss is RMSE, and training ran up to 200 epochs. [ar5iv](https://ar5iv.labs.arxiv.org/html/2310.18660)
- **Results:**
  - Sen1Floods11 (pretrained, 500 epochs): water IoU 82.99 and mIoU 90.16, versus Swin (ADE20K) 80.58/87.98, ViT-base 67.58/81.06, and the original Sen1Floods11 baseline at 24.21 IoU.
  - Burn scars: IoU 73.62, versus U-Net (DeepLabV3) 71.01 and ViT-base 69.04.
  - Crop: mIoU 0.426 versus U-Net 0.420, and mean accuracy 64.06% versus 61.91%. Open-water IoU is worse, 0.6804 versus 0.7596.
  - Cloud gap: up to +5 pp (5.7%) SSIM over a CGAN. Prithvi trained on 400 chips beat a CGAN trained on 6,231 chips by 1.2% SSIM.

  Source: [ar5iv](https://ar5iv.labs.arxiv.org/html/2310.18660)
- **Data efficiency:**
  - Flood: halving labels (252 to 126) gave similar results, and about 90% fewer labels still gave mIoU above 80%.
  - Pretrained Prithvi reached ViT-base flood performance after 25 epochs, versus 55 epochs from random initialisation.

  Source: [ar5iv](https://ar5iv.labs.arxiv.org/html/2310.18660)
- **Stated limitations:**
  - Pretraining was US-only.
  - Handling of seasonal change did not improve significantly.
  - Only the ViT backbone was tested.
  - Imagery finer than 10 m was not tested.
  - Bands unseen in pretraining "require further experimentation".
  - The advantage of pretraining narrows with long fine-tuning.

  Source: [ar5iv](https://ar5iv.labs.arxiv.org/html/2310.18660)
- **Code and weights:** [HF ibm-nasa-geospatial](https://huggingface.co/ibm-nasa-geospatial) and [NASA-IMPACT/hls-foundation-os](https://github.com/NASA-IMPACT/hls-foundation-os), as linked in the [paper](https://ar5iv.labs.arxiv.org/html/2310.18660).

**[P2] Li, Lee, Wang, Hsu, Arundel 2023: Prithvi on Sen1Floods11 [I, by date]**
- **Citation:** Li, W., Lee, H., Wang, S., Hsu, C.-Y., Arundel, S.T. "Assessment of a new GeoAI foundation model for flood inundation mapping." 6th ACM SIGSPATIAL GeoAI Workshop (GeoAI '23), 13 Nov 2023. [DOI 10.1145/3615886.3627747](https://doi.org/10.1145/3615886.3627747); [arXiv:2309.14500](https://arxiv.org/abs/2309.14500).
- **Adaptation:** Six S2 bands. The decoder is four transposed convs plus a conv, with 3 output classes. Loss is CE with 7:3 flood:non-flood weights; optimiser AdamW at lr 6e-5, weight decay 0.01, batch 4, poly schedule. The configuration follows the HF Prithvi-100M-sen1floods11 config. [ar5iv](https://ar5iv.labs.arxiv.org/html/2309.14500)
- **Results (mean of 10 runs):**

  | Split | Model | mIoU | Flood IoU |
  |---|---|---|---|
  | Test | Prithvi | 89.59 | 81.98 |
  | Test | U-Net (29M) | 90.80 | 84.03 |
  | Test | Segformer-B5 | 89.54 | 81.89 |
  | Bolivia (unseen) | Prithvi | 86.02 | 76.62 |
  | Bolivia (unseen) | U-Net | 82.54 | 70.57 |
  | Bolivia (unseen) | Segformer-B5 | 85.59 | 75.82 |

  Source: [ar5iv](https://ar5iv.labs.arxiv.org/html/2309.14500)
- **Limitations stated:**
  - Weaker on narrow floods such as rivers and channels, attributed to the "single-level ViT-based" backbone.
  - Needs three bands beyond RGB.
  - No end-to-end pipeline for high-level tasks.

  Suggested fixes are multi-scale representation learning, end-to-end pipelines and flexible bands. [ar5iv](https://ar5iv.labs.arxiv.org/html/2309.14500)
- **Code:** None of its own. It uses MMSegmentation and the HF config. [ar5iv](https://ar5iv.labs.arxiv.org/html/2309.14500)

**[P3] Hsu, Li, Wang 2024: "evaluating and enhancing Prithvi's domain adaptability" [I, by date]**
- **Citation:** Hsu, C.-Y., Li, W., Wang, S. "Geospatial foundation models for image analysis: evaluating and enhancing NASA-IBM Prithvi's domain adaptability." *International Journal of Geographical Information Science*, published online 30 Aug 2024. [DOI 10.1080/13658816.2024.2397441](https://doi.org/10.1080/13658816.2024.2397441); [arXiv:2409.00489](https://arxiv.org/abs/2409.00489).
  - The print issue is reported as vol. 39 (2025), pp. 2096–2125 (unverified; from a [search summary of the ASU record](https://asu.elsevierpure.com/en/publications/geospatial-foundation-models-for-image-analysis-evaluating-and-en)).
  - Text extracted from the [NSF PAR copy](https://par.nsf.gov/servlets/purl/10574155).
- **Tasks:** Object detection and instance segmentation on four datasets: Mars craters, Earth's natural features, Arctic ice-wedge polygons (0.5 m Maxar), and EuroCrops (Sentinel-2, 6-band, 10 m). [NSF PAR](https://par.nsf.gov/servlets/purl/10574155)
- **Adaptation:**
  - A Mask R-CNN-style pipeline (RPN plus box and mask branches) with the Prithvi backbone and full fine-tuning (no frozen weights).
  - A **band adaptation module** for 3-band input, with three strategies: Zero-Padded Input, Channel Duplication, and Retrained Patch Embedding.
  - A **multi-scale feature map generation module**: an FPN-like simple feature pyramid built from the single-scale ViT, optionally initialised from other models' pretrained weights.

  Source: [NSF PAR](https://par.nsf.gov/servlets/purl/10574155)
- **Results:**
  - Band strategies, mAP50 (Mars / natural / ice-wedge / EuroCrops-RGB):

    | Strategy | Mars | Natural | Ice-wedge | EuroCrops-RGB |
    |---|---|---|---|---|
    | Zero-pad | 0.811 | 0.477 | 0.461 | 0.567 |
    | Duplication | 0.827 | 0.495 | 0.478 | 0.571 |
    | Retrained patch embedding | 0.840 | 0.499 | 0.483 | 0.595 |

  - Multi-scale module with pretrained weights: improves all four datasets, but the numbers appear only in Fig. 7.
  - Prithvi with the multi-scale module, mAP50 0.859 / 0.550 / 0.505 / 0.607, versus:
    - ViT: 0.844 / 0.522 / 0.492 / 0.601
    - MViTv2: 0.847 / 0.540 / 0.502 / 0.594
    - ResNet50: 0.793 / 0.515 / 0.486 / 0.561

  Source: [NSF PAR](https://par.nsf.gov/servlets/purl/10574155)
- **Weaknesses:**
  - Slower than MViTv2 and ResNet50.
  - No fully pretrained neck or head. On EuroCrops, Prithvi scores 0.657 with 6 bands and 0.641 with 3 bands, versus 0.708 for a fully pipeline-pretrained MViTv2 on RGB.
  - Halving EuroCrops resolution (10 m to 20 m) drops Prithvi by 29.16%, versus 27.78% for MViTv2.
  - Going from 100% to 25% of training data costs under 10% on three datasets and 19% on natural features.

  Source: [NSF PAR](https://par.nsf.gov/servlets/purl/10574155)
- **Code:** None found.

**[P4] Godwin, Li, Cecil, Alemohammad 2024: cloud-gap imputation [I, by date]**
- **Citation:** "Seeing Through the Clouds: Cloud Gap Imputation with Prithvi Foundation Model." arXiv preprint, 30 Apr 2024. [arXiv:2404.19609](https://arxiv.org/html/2404.19609v1).
- **Adaptation:** The MAE pretraining loop is modified to take real HLS cloud masks: any patch containing a cloudy pixel is removed, and the loss is MSE on reconstructed patches. Inputs are 6 bands × 3 frames at 224×224, trained for 200 epochs. Experiment E1 masks the middle scene only; E2 masks combinations of frames. [arXiv HTML](https://arxiv.org/html/2404.19609v1)
- **Results (SSIM / MAE):**

  | Setting | Training chips | Prithvi | CGAN |
  |---|---|---|---|
  | E2 | 6,231 | 0.960 / 0.022 | 0.937 / 0.032 |
  | E2 | 400 | 0.956 / 0.024 | 0.912 / 0.045 |
  | E2 | zero-shot | 0.946 / 0.030 | – |
  | E1 | 6,231 | 0.931 / 0.020 | 0.904 / 0.032 |
  | E1 | 400 | 0.915 / 0.027 | 0.865 / 0.045 |

  Source: [arXiv HTML](https://arxiv.org/html/2404.19609v1)
- **Limitations:**
  - Loses roads and buildings, and shows checkerboarding when data are scarce.
  - Loss spikes; in E2 it collapses after about 10 epochs.
  - Discards whole patches that contain any masked pixel.
  - Has no time encoding.

  Source: [arXiv HTML](https://arxiv.org/html/2404.19609v1)
- **Code:** None linked in the paper. The dataset is ClarkCGA/gfm-gap-filling-td, per [P1](https://ar5iv.labs.arxiv.org/html/2310.18660).

**[P5] Blumenstiel, Moor, Kienzler, Brunschwiler 2024: retrieval with binarised Prithvi embeddings [I, by date]**
- **Citation:** "Multi-Spectral Remote Sensing Image Retrieval Using Geospatial Foundation Models." IGARSS 2024. [DOI 10.1109/IGARSS53475.2024.10641903](https://api.openalex.org/works?search=Prithvi%20geospatial&filter=from_publication_date:2023-08-01&per-page=100&select=title,publication_date,doi,primary_location); [arXiv:2403.02059](https://arxiv.org/abs/2403.02059).
- **Adaptation:** No fine-tuning. Frozen 6-band Prithvi embeddings, with three binarisation/compression methods. [arXiv](https://arxiv.org/abs/2403.02059)
- **Results:** mAP 97.62% on BigEarthNet-43 and 44.51% on ForestNet-12, beating RGB models. Accuracy is kept at 32× compression. [arXiv](https://arxiv.org/abs/2403.02059)
- **Code:** [IBM/remote-sensing-image-retrieval](https://github.com/IBM/remote-sensing-image-retrieval), per [arXiv](https://arxiv.org/abs/2403.02059).

**[P6] Yusuf, Yusuf, Panford-Quainoo, Pretorius 2024: desert-locust breeding grounds ("Prithvi-LB") [V via P17 replication]**
- **Citation:** "A Geospatial Approach to Predicting Desert Locust Breeding Grounds in Africa." arXiv, Mar 2024. [arXiv:2403.06860](https://arxiv.org/html/2403.06860v2).
- **Adaptation:** Input is 3 frames (30 days apart) × 6 HLS bands × 224×224. Decoder is transpose-conv plus a conv. Training: 10 epochs, AdamW, lr 1e-4. [arXiv HTML](https://arxiv.org/html/2403.06860v2)
- **Results:**

  | Model | Accuracy | F1 | ROC-AUC |
  |---|---|---|---|
  | Prithvi-LB | 83.03 | 81.53 | 87.69 |
  | ConvLSTM | 75.76 | 67.34 | 63.61 |
  | Conv3D | 75.38 | 64.74 | 69.91 |

  The comparison is confounded: the baselines use climate and environmental inputs, while Prithvi uses imagery only. The paper's text gains do not match its table. [arXiv HTML](https://arxiv.org/html/2403.06860v2)
- **Code:** Promised but not linked.

**[P7] Xie et al. 2024: "When are Foundation Models Effective?" [I, by date; official fine-tuned 1.0 checkpoints]**
- **Citation:** Xie, Y., Wang, Z., Chen, W., Li, Z., Jia, X., Li, Y., Wang, R., Chai, K., Li, R., Skakun, S. arXiv preprint, 17 Apr 2024. [arXiv:2404.11797](https://arxiv.org/html/2404.11797v1).
- **Setup:** Uses the official fine-tuned Prithvi models for crop, burn scar and flood. Baselines are RF, XGBoost (with and without augmentation), FCN, U-Net, DeepLabv3+, ViT and SegFormer. Results are covered under Q3. [arXiv HTML](https://arxiv.org/html/2404.11797v1)

**[P8] Sosa et al. 2024: is large-MAE pretraining effective? [I; cites Prithvi-100M model cards]**
- **Citation:** Sosa, J., Aloulou, M., Rukhovich, D., Sleimi, R., Changaival, B., Kacem, A., Aouada, D. arXiv preprint, 27 Sep 2024. [arXiv:2409.18536](https://arxiv.org/html/2409.18536v1).
- **Method:** Compares Prithvi initialisation against training from scratch, and against scratch with retuned hyperparameters (higher lr, MultiStepLR, different depth and number of heads). Tasks are cloud gap, crop, flood and burn scars. Results are covered under Q2 and Q3. [arXiv HTML](https://arxiv.org/html/2409.18536v1)

**[P9] Fibaek, Camilleri, Luyts, Dionelis, Le Saux 2024: PhilEO Bench [I, by date]**
- **Citation:** "PhilEO Bench: Evaluating Geo-Spatial Foundation Models." [arXiv:2401.04464](https://arxiv.org/html/2401.04464v2), Jan 2024, submitted to IGARSS 2024 (the published version is unverified).
- **Setup:** Prithvi (30 m pretraining) is used on 10 m Sentinel-2 with a shared U-Net-style decoder. [arXiv HTML](https://arxiv.org/html/2401.04464v2)
- **Code:** [ESA-PhiLab/PhilEO-Bench](http://github.com/ESA-PhiLab/PhilEO-Bench).

**[P10] Marsocci et al. 2024/2025: PANGAEA benchmark [version not stated in extracted text; most likely EO-1.0-100M given timing (unverified)]**
- **Citation:** Marsocci, V., Jia, Y., Le Bellier, G., Kerekes, D., Zeng, L., Hafner, S., Gerard, S., Brune, E., Yadav, R., Shibli, A., Fang, H., Ban, Y., Vergauwen, M., Audebert, N., Nascetti, A. "PANGAEA: A Global and Inclusive Benchmark for Geospatial Foundation Models."
- **Status and links:** [arXiv:2412.04204](https://arxiv.org/html/2412.04204v2), v2 Apr 2025. Published as "PANGAEA: Assessing Geospatial Foundation Models Capabilities through a Global and Inclusive Benchmark", *IEEE GRSM*, Dec 2025, DOI 10.1109/MGRS.2025.3628194 ([OpenAlex](https://api.openalex.org/works?search=Prithvi%20geospatial&filter=from_publication_date:2023-08-01&per-page=100&select=title,publication_date,doi,primary_location)).
- **Adaptation:** Frozen encoder with a trained UPerNet (80 epochs). Missing bands are zero-padded. Temporal input is native to Prithvi. Ablations cover L-TAE versus linear temporal mapping, encoder fine-tuning, and resolution matching. [arXiv HTML](https://arxiv.org/html/2412.04204v2)
- **Results:** Covered under Q2 and Q3.
- **Code:** [VMarsocci/pangaea-bench](https://github.com/VMarsocci/pangaea-bench).

**[P11] Marti-Escofet, Blumenstiel, Scheibenreif, Fraccaro, Schindler 2025: PEFT for GFMs [V]**
- **Citation:** "Fine-tune Smarter, Not Harder: Parameter-Efficient Fine-Tuning for Geospatial Foundation Models." [arXiv:2504.17397](https://arxiv.org/html/2504.17397v2) (v2, 13 Jun 2025). Preprint; no peer-reviewed venue stated.
- **Adaptation on Prithvi 1.0:**
  - LoRA with r=16 on the FFN projections and the attention q/v.
  - VPT-Deep with 100 prompts.
  - ViT-Adapter, adding 12M parameters (13.8%).
  - Linear probing.
  - Decoders tested: linear, FCN, UPerNet and UNet.

  Datasets are Sen1Floods11, Burn Scars, reBEN 7k, m-Cashew and m-SA-Crop. [arXiv HTML](https://arxiv.org/html/2504.17397v2)
- **Results:** Covered under Q2 and Q3. The authors recommend UNet decoders and fine-tuning without metadata. [arXiv HTML](https://arxiv.org/html/2504.17397v2)
- **Code:** [IBM/peft-geofm](https://github.com/IBM/peft-geofm) (TerraTorch).

**[P12] Szwarcman et al. 2024/2025: Prithvi-EO-2.0 paper, kept only for its direct 1.0 versus 2.0 comparisons [V for the 1.0 runs]**
- **Citation:** Szwarcman, D., Roy, S., Fraccaro, P., … Maskey, M., Ramachandran, R., Bernabe Moreno, J. (36 authors). "Prithvi-EO-2.0: A Versatile Multi-Temporal Foundation Model for Earth Observation Applications." [arXiv:2412.02732](https://arxiv.org/html/2412.02732v3). *IEEE TGRS* (online Dec 2025, 2026 issue), [DOI 10.1109/TGRS.2025.3642610](https://api.crossref.org/works?query.title=Prithvi&filter=from-pub-date:2023-08-01&rows=100&select=title,DOI,container-title,published,author,type).
- **Content:** Re-runs 1.0 under the same protocols. Numbers are under Q2. [arXiv HTML](https://arxiv.org/html/2412.02732v3)

**[P13] Kostejn, Essus, Abrahamson, Vatsavai 2025: U-Prithvi, a Prithvi + U-Net hybrid [I; the 1.0 label comes from Prithvi-CAFE's citation]**
- **Citation:** "U-Prithvi: Integrating a Foundation Model and U-Net for Enhanced Flood Inundation Mapping." GIScience 2025, LIPIcs vol. 346, 18:1–18:17, 15 Aug 2025. [DOI 10.4230/LIPIcs.GIScience.2025.18](https://drops.dagstuhl.de/entities/document/10.4230/LIPIcs.GIScience.2025.18).
- **Adaptation:** Fuses the Prithvi transformer with a U-Net. A "RandomHalfMaskLayer" balances learning from the two branches. [Dagstuhl](https://drops.dagstuhl.de/entities/document/10.4230/LIPIcs.GIScience.2025.18)
- **Results, as tabulated in Prithvi-CAFE:**
  - Sen1Floods11 test, water IoU / mIoU: U-Net 80.69 / 88.84; U-Prithvi 82.22 / 89.73.
  - Bolivia: "Prithvi 1.0" 72.42 / 82.89; U-Prithvi 79.68 / 87.70.

  Source: [arXiv 2601.02315](https://arxiv.org/html/2601.02315)
- **Further claims (from a search snippet of the [paper PDF](https://drops.dagstuhl.de/storage/00lipics/lipics-vol346-giscience2025/LIPIcs.GIScience.2025.18/LIPIcs.GIScience.2025.18.pdf); unverified):** U-Net beat Prithvi in-sample. A U-Net with more parameters can reach results comparable to U-Prithvi.
- **Code:** [kostejnv/prithvi_segmentation](https://github.com/kostejnv/prithvi_segmentation).

**[P14] Shukla, Shukla, Klampt, Kimura 2025: Himalayan wildfire scars with band subsets [V]**
- **Citation:** "Finetuning Geospatial Foundation Model for Wildfire Scars in Himalayan Region." IGARSS 2025, 3 Aug 2025. DOI 10.1109/IGARSS55030.2025.11243934. [IBM Research page](https://research.ibm.com/publications/finetuning-geospatial-foundation-model-for-wildfire-scars-in-himalayan-region).
- **Adaptation:** Prithvi 100M fine-tuned on region-specific burn-scar labels with 2-, 3- and 6-band inputs. [IBM](https://research.ibm.com/publications/finetuning-geospatial-foundation-model-for-wildfire-scars-in-himalayan-region)
- **Result:** The 2- and 3-band inputs perform comparably to 6 bands; 6 bands are slightly more precise and robust. No numbers appear on the page. [IBM](https://research.ibm.com/publications/finetuning-geospatial-foundation-model-for-wildfire-scars-in-himalayan-region)
- **Code:** None.

**[P15] Du, Jacome, Wang 2026: Latin Hypercube sample selection for burn-scar fine-tuning [V: "Prithvi 100M"; cites Jakubik 2023]**
- **Citation:** "Optimizing Fine-Tuning of Earth Foundation Models via Multidimensional Latin Hypercube Sampling for Small-Scale Burn Scar Identification." *Fire* 9(4):161, 11 Apr 2026. [DOI 10.3390/fire9040161](https://www.mdpi.com/2571-6255/9/4/161).
- **Adaptation:** UPerNet on layers 3/5/7/11, with 512×512×6 HLS L30 input. Training samples are selected by LHS over 31 SeasFire covariates (Sub-Saharan Africa, 2019). [MDPI](https://www.mdpi.com/2571-6255/9/4/161)
- **Results:**
  - mIoU 0.91 at 1,000 samples, versus ViT 0.69 and RemoteCLIP 0.65.
  - LHS beats simple random sampling, 0.89 versus 0.86 mIoU, with lower variance.
  - 100 samples give about 94.5% of the 1,000-sample performance.

  Source: [MDPI](https://www.mdpi.com/2571-6255/9/4/161)
- **Limitations:**
  - Africa only.
  - 30 m labels.
  - No hyperparameter sensitivity analysis.
  - Internal inconsistencies (burn IoU given as 0.91 and as 0.87).

  Source: [MDPI](https://www.mdpi.com/2571-6255/9/4/161)
- **Code:** None.

**[P16] Matin, Faruk, Pallickara, Pallickara 2025: HyperKD, Prithvi-100M as teacher for a hyperspectral MAE [V]**
- **Citation:** "HyperKD: Distilling Cross-Spectral Knowledge in Masked Autoencoders via Inverse Domain Shift with Spatial-Aware Masking and Specialized Loss." IEEE DSAA 2025. DOI 10.1109/DSAA65442.2025.11248016 ([OpenAlex](https://api.openalex.org/works?search=Prithvi%20geospatial&filter=from_publication_date:2023-08-01&per-page=100&page=2&select=title,publication_date,doi,primary_location)); [arXiv:2508.09453](https://arxiv.org/html/2508.09453v1).
- **Adaptation:**
  - The 218 EnMAP bands are averaged within each HLS band's wavelength range, giving 6 synthetic teacher inputs.
  - Feature distillation from teacher layer 8, with KL divergence the best of the losses tried.
  - Gabor-guided masking.
  - MSE + SSIM reconstruction loss.

  Downstream heads are lightweight CNNs on the frozen encoder. [arXiv HTML](https://arxiv.org/html/2508.09453v1)
- **Results:**
  - Reconstruction PSNR/SSIM: 31.02/0.77, versus 24.61/0.55 for the student trained from scratch.
  - CDL crop type, Top-1 / mIoU: 73.27 / 48.60 versus 67.41 / 41.66.
  - Soil organic carbon MAE: 0.038 versus 0.045.
  - NLCD land cover: a tie (75.49 vs 75.42).

  There is no direct Prithvi baseline. [arXiv HTML](https://arxiv.org/html/2508.09453v1)
- **Limitations:**
  - Same spatial resolution for teacher and student.
  - Ablations run on reduced data.
  - Single timestamp.
  - Noisy labels.

  Source: [arXiv HTML](https://arxiv.org/html/2508.09453v1)
- **Code:** Not linked.

**[P17] Yusuf, Houndayi, Oualha, Chérif et al. 2025: InstaGeo, replication plus task-specific distillation [V: "Prithvi-V1-100M"]**
- **Citation:** "InstaGeo: Compute-Efficient Geospatial Machine Learning from Data to Deployment." arXiv preprint, 7 Oct 2025. [arXiv:2510.05617](https://arxiv.org/html/2510.05617).
- **Replication with Prithvi-V1-100M:** mIoU differences against the published studies were −0.73 pp (flood), −0.20 pp (crop) and +1.79 pp (locust). [arXiv HTML](https://arxiv.org/html/2510.05617)
- **Distillation:** The student is the teacher's first N encoder layers, trained with task loss plus KL to the teacher's logits.
  - Flood, with a V1-100M teacher: 85.40 to 84.99 mIoU, 92M to 16M parameters, 49 to 45 GFLOPs.
  - Crop and locust used a Prithvi-V2-300M teacher.

  The paper has internal inconsistencies (14M vs 16M parameters for the flood student). [arXiv HTML](https://arxiv.org/html/2510.05617)
- **Code:** [instadeepai/InstaGeo-E2E-Geospatial-ML](https://github.com/instadeepai/InstaGeo-E2E-Geospatial-ML.git).

**[P18] Bourriz, Laamrani, Ait Abdelali, Bourzeix et al. 2026: Prithvi-EO-1.0 adapted to hyperspectral crop mapping [V]**
- **Citation:** "How Effective Are Foundation Models for Crop Type Mapping Using Hyperspectral Imaging? A Comparative Study of Machine Learning, Deep Learning, and Geospatial Foundation Models." *ISPRS Archives* XLVIII-4/W17-2025, published 15 Jan 2026. [DOI 10.5194/isprs-archives-xlviii-4-w17-2025-69-2026](https://doi.org/10.5194/isprs-archives-xlviii-4-w17-2025-69-2026) (abstract read via OpenAlex).
- **Results:** On Indian Pines, Prithvi-EO-1.0 reaches overall accuracy up to 97%, versus HybridSN up to 99.8%. HyperSIGMA is best at 1% labels. [DOI](https://doi.org/10.5194/isprs-archives-xlviii-4-w17-2025-69-2026)
- **Adaptation details:** The abstract does not describe how the 200-band input is mapped (unverified).
- **Code:** Unknown.

**[P19] Adamu, Negash, Chaudhry, Yassin 2026: domain-adaptive MAE plus LoRA on the Arabian Gulf [V: "Prithvi-100M"]**
- **Citation:** "Domain Adaptation of Geospatial Vision Transformers (ViT) for Climate Resilience in the Gulf: A Self-Supervised CV Approach." ICIICE 2026, 18 Apr 2026. [DOI 10.1109/ICIICE69672.2026.11565097](https://doi.org/10.1109/iciice69672.2026.11565097) (abstract via OpenAlex).
- **Adaptation:** Continued MAE pretraining of Prithvi-100M (and SatMAE) on unlabeled regional Sentinel-2, then LoRA with under 1% of parameters trainable, for land-cover segmentation. [DOI](https://doi.org/10.1109/iciice69672.2026.11565097)
- **Gain:** "Significantly" improved; no numbers in the abstract (unverified).
- **Code:** Unknown.

**[P20] Adjei 2026: frozen Prithvi-EO-1.0 embeddings for maize yield in Sub-Saharan Africa [V]**
- **Citation:** "Do Foundation Model Embeddings Improve Cross-Country Crop Yield Generalisation? A Leave-One-Country-Out Evaluation in Sub-Saharan Africa." arXiv preprint, 27 Apr 2026. [arXiv:2605.08113](https://arxiv.org/abs/2605.08113).
- **Results:** Covered under Q3. The code is said to be released, but no URL is given in the arXiv feed.

**[P21] Tanaka, Tsutsumida 2025: Presto (0.4M) versus a Prithvi-100M baseline on Sen1Floods11 [V]**
- **Citation:** "Sensor-Adaptive Flood Mapping with Pre-trained Multi-Modal Transformers across SAR and Multispectral Modalities." arXiv preprint, 27 Sep 2025. [arXiv:2509.23035](https://arxiv.org/html/2509.23035).
- **Results:** Covered under Q3.
- **Code:** None.

**[P22] Yousif, Hamdy, Osama, Elsayed, Abd El Salam 2026: MUST-Former, which uses Prithvi-100M as an optical baseline [V; reuses Li et al.'s numbers]**
- **Citation:** "MUST-Former: A Family of Transformer-Based Models for Robust Multi-Modal Flood Mapping from Satellite Data." *Inteligencia Artificial* 29(78):123–150 (2026). DOI 10.4114/intartif.vol29iss78pp123-150. [PDF](https://journal.iberamia.org/index.php/intartif/article/download/2837/333/8580).
- **Results:** Covered under Q3.
- **Caveat:** The paper says Prithvi-CAFE "builds upon the Prithvi-100M backbone". This contradicts the CAFE paper itself, whose encoder is Prithvi-EO-2.0 at 600M ([arXiv 2601.02315](https://arxiv.org/html/2601.02315)).

**[P23] Shang, Das, Eldawy 2026: GFMs for agriculture under regional shift [I: cites Jakubik 2023 and uses the 1.0 crop recipe]**
- **Citation:** "Benchmarking Geospatial Foundation Models for Agriculture Applications." arXiv preprint, 29 Jun 2026, submitted to ACM SIGSPATIAL 2026. [arXiv:2606.29664](https://arxiv.org/html/2606.29664v1).
- **Adaptation:**
  - Crop segmentation: 18-channel input (6 S2 bands × 3 seasons) with a ConvT+FCN head, lr 1.5e-5, 80 epochs, weighted CE.
  - Change detection: Siamese shared-weight encoder with an FPN-style head.

  Source: [arXiv HTML](https://arxiv.org/html/2606.29664v1)
- **Results:** Covered under Q3.
- **Code:** None.

**[P24] Fang, Liang, Li, Chen et al. 2026: annual 30 m rice map for monsoon Asia [I: the code runs the NASA/IBM "geospatial_fm" MMSegmentation workflow from hls-foundation-os; version not named]**
- **Citation:** Fang, H., Liang, S., Li, W., Chen, Y., Ma, H., Xu, J., Ma, Y., He, T., Tian, F., Zhang, F., Liang, H. "Generating an annual 30 m rice cover product for monsoon Asia (2018–2023) using harmonized Landsat and Sentinel-2 data and the NASA-IBM geospatial foundation model." *Remote Sensing of Environment* 335:115256 (2026). [DOI 10.1016/j.rse.2026.115256](https://doi.org/10.1016/j.rse.2026.115256) (abstract via OpenAlex).
- **Adaptation:** Labels are generated automatically from existing regional rice products, then used to fine-tune Prithvi on HLS. [DOI](https://doi.org/10.1016/j.rse.2026.115256)
- **Results:**
  - Overall accuracy 84.14% across monsoon Asia, and 83.07–90.06% across four climate zones. [DOI](https://doi.org/10.1016/j.rse.2026.115256)
  - Higher precision than U-Net and faster convergence (from a search summary of the [HKU news page](https://jcqrs.hku.hk/post/p20260129-fang); unverified).
  - Error modes: other crops are confused with rice in the arid zone, and clouds cause errors in the tropical zone ([HKU notes](https://glass.hku.hk/casual/rice_mapping/notes.txt)).
- **Code:** Said to be at www.glass.hku.hk ([HKU notes](https://glass.hku.hk/casual/rice_mapping/notes.txt)).

**[P25] Gu, Li, Guan 2026: end-to-end LAI retrieval under cloud cover [I: "over 100 million parameters, pre-trained on L30 data over the United States", cites Jakubik 2023]**
- **Citation:** "An End-to-End Foundation Model-Based Framework for Robust LAI Retrieval Under Cloud Cover." *Remote Sensing* 18(9):1308, 24 Apr 2026. [DOI 10.3390/rs18091308](https://www.mdpi.com/2072-4292/18/9/1308).
- **Adaptation:**
  - Temporal depth extended to **5 phases** of 6 HLS bands.
  - The segmentation decoder's output is changed to a continuous regression, followed by a Gaussian post-filter.
  - Loss λ1·L1 + λ2·(1−SSIM).
  - Full fine-tuning: Adam, lr 1.3e-4, MMSegmentation.
  - Trained directly on cloud-contaminated inputs, with no explicit gap-filling step.

  Source: [MDPI](https://www.mdpi.com/2072-4292/18/9/1308)
- **Results:** R² 0.7787 and RMSE 0.5705, versus cascaded pipelines (reconstruct then regress):
  - Transformer reconstruction: 0.6997 / 0.6645.
  - GAN reconstruction: 0.6520 / 0.7153.

  Source: [MDPI](https://www.mdpi.com/2072-4292/18/9/1308)
- **Limitations:**
  - The reference is Hi-GLASS (a model product), not in-situ data.
  - No uncertainty estimates; the authors judge MC-dropout and ensembles too costly for an FM.
  - Underestimates high LAI.
  - Signs of overfitting.
  - Data cover China, 2018–2020, only.

  Source: [MDPI](https://www.mdpi.com/2072-4292/18/9/1308)
- **Code:** Weights on request.

**[P26] Kaushik, Maurya, Tellman, Zhang 2025/2026: flood GFM benchmark across S1, S2 and PlanetScope, including a 100M "UViT" Prithvi variant [V per IEEE snippet; unverified]**
- **Citation:** "Assessing the value of Geo-Foundational Models for Flood Inundation Mapping: Benchmarking models for Sentinel-1, Sentinel-2, and Planetscope for end-users." [arXiv:2511.01990](https://arxiv.org/abs/2511.01990); *IEEE JSTARS* 2026, DOI 10.1109/JSTARS.2026.3656855.
- **Adaptation:** UViT variants of Prithvi are used "because [they] can handle more than six input channels". UViT100M scores mIoU 0.67 and UViT600M 0.72 (from a search snippet of the [IEEE Xplore abstract page](https://ieeexplore.ieee.org/abstract/document/11362928/); unverified).
- **Other results:** Covered under Q2.

**[P27] Yaghmour, Crawford, Prasad 2025: sensor-agnostic domain generalisation [I: "pre-trained on over 1TB", patch 16, 6-band input; version not named]**
- **Citation:** "A Sensor Agnostic Domain Generalization Framework for Leveraging Geospatial Foundation Models: Enhancing Semantic Segmentation via Synergistic Pseudo-Labeling and Generative Learning." CVPR 2025 Workshops (MORSE). [arXiv:2505.01558](https://arxiv.org/html/2505.01558v1).
- **Adaptation:**
  - A Conv2D "spectral adaptation" layer maps target bands to Prithvi's 6 channels.
  - Soft-alignment pseudo-labelling via a pixel-wise entropy loss on target predictions.
  - Source-to-target MAE pretraining: the encoder sees source tokens plus unmasked target tokens and reconstructs masked target patches.

  Source: [arXiv HTML](https://arxiv.org/html/2505.01558v1)
- **Results (mIoU):**

  | Dataset | Proposed | MIC | Source-only |
  |---|---|---|---|
  | C2Seg-AB, Berlin→Augsburg (242-band EnMAP+S2+S1) | 0.3835 | 0.3706 | 0.0646 |
  | FLAIR | 0.5280 | 0.4938 | 0.1401 |

  Source: [arXiv HTML](https://arxiv.org/html/2505.01558v1)
- **Code:** [anan0110692/GeoAI-FoundGen](https://github.com/anan0110692/GeoAI-FoundGen).

**[P28] Savitha, Nishikado, Sukumar, Swain et al. 2024: Prithvi 100M for agricultural machinery demand [V]**
- **Citation:** CYBERCOM 2024, 15 Nov 2024. [DOI 10.1109/CYBERCOM63683.2024.10803197](https://doi.org/10.1109/cybercom63683.2024.10803197) (abstract via OpenAlex).
- **Content:** The method is not described and the abstract gives no numbers. Evidential value is low (unverified).

**Version-unverified works ([U]; dates suggest a mix of 1.0 and 2.0, so do not count them as 1.0 without checking the full text)**
- **[U1] Mngomezulu, Gaffoor, Vos, Govindasamy et al.** "Auxiliary Feature Injection for Prithvi-ViT Fine-Tuning." IGARSS 2025. [DOI 10.1109/IGARSS55030.2025.11242382](https://doi.org/10.1109/igarss55030.2025.11242382). A learnable function fuses HLS and ERA5-Land patch embeddings with auxiliary vector features, followed by a regression head, for global land surface temperature (LST). RMSE goes from 2.23 to 2.18 (units not stated). Described as a marginal gain under training constraints.
- **[U2] Das, Jain, Baghel, Padmanaban et al.** "Advancing Flood Mapping with Geo-Spatial Models and Indian Satellites." IGARSS 2025. [DOI 10.1109/IGARSS55030.2025.11314067](https://doi.org/10.1109/igarss55030.2025.11314067). Prithvi fine-tuned on Resourcesat-2/2A optical plus EOS-04 SAR. On an unseen Indian flood: mean F1 0.825, mean IoU 0.646.
- **[U3] Dasgupta, Zouaidi.** "Do Geospatial Foundation Models Improve SAR-Based Flood Mapping?" EGU26-6586 (abstract). [EGU page](https://meetingorganizer.copernicus.org/EGU26/EGU26-6586.html). Prithvi on Sentinel-1 VV/VH (Kuro Siwo) with stratified negative sampling and weighted loss.
- **[U4] Erdem, Samiappan, Turnage, Zylka et al.** "Comparing Fine-Tuned SatMAE and Prithvi with CNN and ResNet-50 for Classifying Non-Indigenous Invasive Aquatic Species Using UAS Imagery." IGARSS 2026. [DOI 10.1109/IGARSS60577.2026.11730681](https://doi.org/10.1109/igarss60577.2026.11730681).
- **[U5] Khanal.** "IT-Flow: Interpolant Transport Flow Matching for Challenging Remote Sensing Classification with Geospatial Foundation Models." IGARSS 2026. [DOI 10.1109/IGARSS60577.2026.11731386](https://doi.org/10.1109/igarss60577.2026.11731386). Flow matching moves frozen Prithvi embeddings toward class prototypes. EuroSAT annual-versus-permanent crop: F1 76.36±1.67 versus 67.80±4.12 for an adapter baseline.
- **[U6] Yu, Lei, Yang, Li et al.** "Prithvi-GTR: A Foundation Model-Based Framework for SAR-Guided Optical Time Series Reconstruction." IGARSS 2026. [DOI 10.1109/IGARSS60577.2026.11730567](https://doi.org/10.1109/igarss60577.2026.11730567). LoRA, a symmetric decoder, a SAR-guided token aggregation module (S-CATA) and spatiotemporal embeddings, on PASTIS-R. SSIM 0.963.
- **[U7] Kreismann 2025.** "Detection and Simulation of Urban Heat Islands Using a Fine-Tuned Geospatial Foundation Model." [arXiv:2509.16617](https://arxiv.org/html/2509.16617); GI SKILL 2025, DOI 10.18420/skill2025_16.
  - Setup: TerraTorch; Landsat-8 B1–B6 plus ERA5 T2M.
  - Results: LST MAE 1.74 °C (high-heat test), versus 2.81 °C zero-shot.
  - Limitation: responses to NDBI/NDWI edits are physically inconsistent, which the author attributes to possible reliance on RGB and to MAE pretraining.
- **[U8] Demartis, Giulio Tonolo, Ajmar 2026.** *ISPRS Archives* XLIX-B3-2026. [DOI 10.5194/isprs-archives-xlix-b3-2026-1263-2026](https://doi.org/10.5194/isprs-archives-xlix-b3-2026-1263-2026). Prithvi burn-scar and flood segmentation run in a commercial GIS and in Python. Results agree better for burn scars than for floods.
- **[U9] Li, Zhang, Roy 2026.** "HLS-GPT." [arXiv:2606.18115](https://arxiv.org/abs/2606.18115); *ISPRS JPRS* 240:623–647, DOI 10.1016/j.isprsjprs.2026.08.006. A pixel time-series transformer outperforms the "NASA-IBM Prithvi model" for HLS reflectance reconstruction.
- **[U10] Gong et al. 2026.** "Earth Embeddings Reveal Diverse Urban Signals from Space." [arXiv:2604.03456](https://arxiv.org/abs/2604.03456). 64-D AlphaEarth embeddings are more informative than 64-D reductions of Prithvi and Clay embeddings.
- **[U11] Tushar, Purushotham 2026.** "Foundation AI Models for Aerosol Optical Depth Estimation from PACE Satellite Data." IGARSS 2026, [arXiv:2605.00678](https://arxiv.org/abs/2605.00678). ViTCG reduces MSE by 62% versus FMs including "Prithvi".
- **[U12] Medimem et al.** EGU25-16634. [DOI 10.5194/egusphere-egu25-16634](https://doi.org/10.5194/egusphere-egu25-16634). Prithvi-WxC fine-tuned for MODIS cloud-gap imputation, benchmarked against "Prithvi EO". No numbers.
- **[U13] Dawson et al. 2025/2026.** "A Sentinel-3 foundation model for ocean colour." [arXiv:2509.21273](https://arxiv.org/abs/2509.21273); IEEE TGRS 2026. Built on the "Prithvi-EO Vision Transformer architecture" and pretrained on OLCI. Whether this reuses the architecture only or also the 1.0 weights is unverified.

**Resources and community fine-tunes**
- **[R1] Official 1.0 fine-tuning code.** NASA-IMPACT/hls-foundation-os (MMSegmentation). Examples cover flood, burn scars and crop; the README now points users to TerraTorch ([search snippet of GitHub](https://github.com/NASA-IMPACT/hls-foundation-os)).
- **[R2] Official HF 1.0 checkpoints.** Prithvi-EO-1.0-100M, -sen1floods11, -burn-scar and -multi-temporal-crop-classification ([HF search](https://huggingface.co/models?search=prithvi&sort=downloads)).
  - Sen1Floods11 card: water IoU 80.46% ([search snippet of HF card](https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-1.0-100M-sen1floods11); unverified).
  - Crop model input is 224×224×18 (6 bands × 3 steps) ([HF](https://huggingface.co/ibm-nasa-geospatial/Prithvi-100M-multi-temporal-crop-classification), snippet).
- **[R3] TerraTorch toolkit.** Gomes, Blumenstiel, de Sousa Almeida, de Oliveira, Fraccaro, Marti Escofet, Szwarcman, Simumba, Kienzler, Zadrozny, IGARSS 2025. [arXiv:2503.20563](https://arxiv.org/abs/2503.20563); [IBM/terratorch](https://github.com/IBM/terratorch). A config-driven backbone and decoder factory.
- **[R4] Esri ArcGIS packaged Prithvi-100M models.**
  - Burn scars: IoU 0.73 and 96% overall accuracy. Runs on Landsat-8 and Sentinel-2 L2 inputs but works best on HLS ([ArcGIS](https://hub.arcgis.com/content/9af7af28dd91473bbc8ad40942e74563), snippet, unverified).
  - Crop model: mean IoU 0.43 ([ArcGIS doc](https://doc.arcgis.com/en/pretrained-models/latest/imagery/introduction-to-prithvi-crop-classification.htm), snippet).
- **[R5] Community models.**
  - The HF search lists 162 "prithvi" repositories. Possible 1.0 community fine-tunes are keya254/EO-Model-Prithvi and srivassid/prithvi-landslide; their base model is unverified ([HF](https://huggingface.co/models?search=prithvi&sort=downloads)).
  - CASSINI hackathon "SAOL Prithvi flood" weights; base model unverified ([GitHub](https://github.com/Slowlybomb/CASSINI-Hackathon/releases/tag/prithvi-models-v1)).
- **[R6] AGU 2023 abstract 2023AGUFMIN51C0446Z.** "Fine-tuning a Geospatial Foundation Model for Environmental Impact Monitoring Tasks." An MMSegmentation fine-tuning module for flood, fire scar and LULC, comparing unfrozen, frozen and random weights. Known only from a search snippet; authors and numbers unverified ([ADS](https://ui.adsabs.harvard.edu/abs/2023AGUFMIN51C0446Z/abstract)).
- **[R7] Architectural review of 1.0 versus 2.0.** IRJMETS 2026. [DOI 10.56726/irjmets89186](https://api.crossref.org/works?query.title=Prithvi&filter=from-pub-date:2023-08-01&rows=100&select=title,DOI,container-title,published,author,type). Low-tier venue; content unverified.

#### 1B. Modifications by category (Prithvi-EO-1.0; IDs refer to 1A)

- **Full fine-tuning versus frozen versus PEFT.** On Prithvi 1.0 the mean mIoU over five datasets is:

  | Method | Mean mIoU |
  |---|---|
  | Full fine-tuning | 64.03 |
  | ViT-Adapter | 63.15 |
  | LoRA (r=16) | 58.77 |
  | VPT-Deep | 52.61 |
  | Linear probe | 50.10 |

  LoRA matches full fine-tuning on Sen1Floods11 and Burn Scars (89.33 / 89.34) but collapses on m-Cashew (53.00 vs 77.41). [P11](https://arxiv.org/html/2504.17397v2)
  - PANGAEA: fine-tuning the encoder instead of freezing it raised HLS Burn Scars from 83.62 to 85.52, xView2 from 49.35 to 57.33, and DynamicEarthNet from 27.86 to 29.21. [P10](https://arxiv.org/html/2412.04204v2)
  - In the original paper, a frozen encoder performed worse than full fine-tuning on burn scars. [P1](https://ar5iv.labs.arxiv.org/html/2310.18660)
  - Domain-adaptive MAE followed by LoRA (under 1% trainable) was used in [P19](https://doi.org/10.1109/iciice69672.2026.11565097).
- **Decoder and neck changes.**
  - Baseline head: four ConvTranspose2D layers plus a conv ([P1](https://ar5iv.labs.arxiv.org/html/2310.18660), [P2](https://ar5iv.labs.arxiv.org/html/2309.14500)).
  - UPerNet: [P10](https://arxiv.org/html/2412.04204v2), and [P15](https://www.mdpi.com/2571-6255/9/4/161) on layers 3/5/7/11.
  - The UNet decoder was "consistently strong", ranking in the top two, while UPerNet underperformed in most settings ([P11](https://arxiv.org/html/2504.17397v2)).
  - Multi-scale FPN-like feature generation plus Mask R-CNN heads, with pretrained neck weights giving the largest boost ([P3](https://par.nsf.gov/servlets/purl/10574155)).
  - U-Net parallel branch with RandomHalfMaskLayer ([P13](https://drops.dagstuhl.de/entities/document/10.4230/LIPIcs.GIScience.2025.18)).
  - Regression heads for LAI ([P25](https://www.mdpi.com/2072-4292/18/9/1308)) and LST ([U1](https://doi.org/10.1109/igarss55030.2025.11242382)).
  - Siamese encoder with an FPN head for change detection ([P23](https://arxiv.org/html/2606.29664v1)).
- **Temporal handling.**
  - Three frames for crop and cloud gap, with a cloud mask injected for the middle frame ([P1](https://ar5iv.labs.arxiv.org/html/2310.18660), [P4](https://arxiv.org/html/2404.19609v1)).
  - Three 30-day steps for locust ([P6](https://arxiv.org/html/2403.06860v2)).
  - **Five** temporal phases for LAI ([P25](https://www.mdpi.com/2072-4292/18/9/1308)).
  - PANGAEA: L-TAE beats linear temporal mapping on PASTIS-R (33.93 vs 27.40) and CTM-SS (43.07 vs 39.92). Linear mapping is better on BioMassters (RMSE 39.99 vs 42.90) and DynamicEarthNet (27.86 vs 28.42) ([P10](https://arxiv.org/html/2412.04204v2)).
- **Band subsets or extra bands.**
  - Retrained patch embedding beats channel duplication, which beats zero-padding, for RGB input ([P3](https://par.nsf.gov/servlets/purl/10574155)).
  - 2 and 3 bands are about as good as 6 for Himalayan burn scars ([P14](https://research.ibm.com/publications/finetuning-geospatial-foundation-model-for-wildfire-scars-in-himalayan-region)).
  - Zero-padding of missing bands in PANGAEA ([P10](https://arxiv.org/html/2412.04204v2)).
  - UViT variant to take more than 6 channels ([P26](https://ieeexplore.ieee.org/abstract/document/11362928/), unverified).
  - Spectral-range averaging of hyperspectral bands for the teacher ([P16](https://arxiv.org/html/2508.09453v1)).
  - Conv2D spectral adapter ([P27](https://arxiv.org/html/2505.01558v1)).
  - Adaptation to Indian Pines hyperspectral data ([P18](https://doi.org/10.5194/isprs-archives-xlviii-4-w17-2025-69-2026)).
  - ERA5 auxiliary-feature injection ([U1](https://doi.org/10.1109/igarss55030.2025.11242382)).
- **Resolution.**
  - Downsampling FiveBillionPixels to Prithvi's 30 m cut mIoU from 46.81 to 30.99 ([P10](https://arxiv.org/html/2412.04204v2)).
  - Halving EuroCrops resolution cost 29% ([P3](https://par.nsf.gov/servlets/purl/10574155)).
  - The 30 m versus 10 m mismatch skews PhilEO metrics ([P9](https://arxiv.org/html/2401.04464v2)).
- **SAR and DEM fusion.**
  - Prithvi-100M "only accepts HLS data (6 channels)", so direct SAR+MS comparison was impossible ([P21](https://arxiv.org/html/2509.23035)).
  - SAR fusion appears only in version-unverified works: [U2](https://doi.org/10.1109/igarss55030.2025.11314067) (EOS-04 SAR plus optical), [U3](https://meetingorganizer.copernicus.org/EGU26/EGU26-6586.html) (SAR only), [U6](https://doi.org/10.1109/igarss60577.2026.11730567) (SAR-guided reconstruction).
  - The UViT S1 runs in [P26](https://arxiv.org/abs/2511.01990).
  - No 1.0 DEM-fusion study was found.
- **Losses.**
  - Weighted CE (flood), Dice (burn), Tversky-focal (crop, inconsistently reported), and RMSE (gap filling) ([P1](https://ar5iv.labs.arxiv.org/html/2310.18660)).
  - CE with 7:3 weights ([P2](https://ar5iv.labs.arxiv.org/html/2309.14500)).
  - L1 + SSIM ([P25](https://www.mdpi.com/2072-4292/18/9/1308)).
  - MSE + SSIM + KL distillation ([P16](https://arxiv.org/html/2508.09453v1)).
  - Weighted loss plus stratified negative sampling, giving about +7% mIoU and +6% precision ([U3](https://meetingorganizer.copernicus.org/EGU26/EGU26-6586.html)).
- **Sample selection and augmentation.**
  - Latin Hypercube selection: +0.03 mIoU over random sampling, with lower variance ([P15](https://www.mdpi.com/2571-6255/9/4/161)).
  - Gap-filled imagery as augmentation is proposed but not tested ([P4](https://arxiv.org/html/2404.19609v1)).
  - No dedicated augmentation study for 1.0 was found.
- **Continued or domain-adaptive pretraining.**
  - Cloud-mask-conditioned MAE fine-tuning ([P4](https://arxiv.org/html/2404.19609v1)).
  - MAE on unlabeled Gulf Sentinel-2 ([P19](https://doi.org/10.1109/iciice69672.2026.11565097)).
  - Source-to-target MAE ([P27](https://arxiv.org/html/2505.01558v1)).
- **Distillation and compression.**
  - Layer-truncated student with logit KL; flood 92M to 16M at −0.41 mIoU ([P17](https://arxiv.org/html/2510.05617)).
  - Cross-spectral teacher-to-student KD ([P16](https://arxiv.org/html/2508.09453v1)).
  - Binarised embeddings at 32× compression for retrieval ([P5](https://arxiv.org/abs/2403.02059)).
  - No quantization or pruning work on 1.0 was found. Such work exists only for 2.0; see 1C.

#### 1C. Screened out for deduplication (Prithvi-EO-2.0-only, naming traps, or not Prithvi)

- **Naming trap:** [arXiv 2610.34904](https://arxiv.org/html/2610.34904) (Farajpoor & Narimani). Its "Prithvi-100M" is **Prithvi-EO-2.0-100M-TL**, not 1.0. That model scored 0.841 IoU versus U-Net 0.856, with 4.7 GB peak training memory.
- **Prithvi-CAFE** (Kaushik, Maurya, Tellman; WACVW 2026, DOI 10.1109/WACVW68408.2026.00155) uses a 2.0 600M encoder. It only reuses U-Prithvi's "Prithvi 1.0" Bolivia baseline ([arXiv](https://arxiv.org/html/2601.02315)).
- **2.0-only adaptation papers:**
  - SPECTRA (band-routed embedding plus stage-wise LoRA; 2.0 600M) ([arXiv](https://arxiv.org/html/2608.01751v2))
  - Distillation into compact surface-water segmenters (2.0 300M teacher; W8A8 QAT) ([arXiv 2609.20441](https://arxiv.org/abs/2609.20441))
  - On-orbit distillation of 2.0-300M ([arXiv 2512.01181](https://arxiv.org/html/2512.01181))
  - SIMPLER layer pruning (2.0) ([arXiv 2603.19873](https://arxiv.org/abs/2603.19873))
  - WACVW 2026 structural pruning of "Prithvi-L" (likely 2.0-300M; unverified) ([CVF](https://openaccess.thecvf.com/content/WACV2026W/CV4EO/papers/Said_When_Less_is_More_Evaluating_Structural_Pruning_in_Geospatial_Foundation_WACVW_2026_paper.pdf))
  - LoRA for wildfire mapping ([arXiv 2605.04989](https://arxiv.org/abs/2605.04989))
  - Landslide hazard mapping ([arXiv 2511.04474](https://arxiv.org/abs/2511.04474))
  - Fallow detection with ViT-Adapter necks and PEFT (2.0-300M) ([arXiv 2606.12218](https://arxiv.org/html/2606.12218v1))
  - Field-extent audit (2.0-300M) ([arXiv 2611.00054](https://arxiv.org/html/2611.00054v1))
  - Soil moisture embeddings (2.0-300M) ([arXiv 2602.18083](https://arxiv.org/html/2602.18083v1))
  - FM composition (2.0) ([arXiv 2506.20174](https://arxiv.org/html/2506.20174v2))
  - Coastal habitat robustness (2.0 300M/600M) ([NASA blog](https://science.data.nasa.gov/blog/prithvi-foundation-model-coastal-mapping))
  - Smallholder crop, Telangana (2.0; Procedia CS 2025)
  - Deforestation attribution (2.0)
  - FoundationSoil (2.0)
  - UK burn scars, EGU26 (2.0)
  - Corn-yield embeddings, JSTARS 2026 (2.0)
  - Coal mines (2.0)
  - Cocoa/ASGM, JSTARS 2026 (2.0)
  - OntoViT-GRU (2.0)

    Source for the last eight: [OpenAlex abstracts](https://api.openalex.org/works?filter=doi:10.1109/igarss55030.2025.11242382|10.1109/cybercom63683.2024.10803197|10.1016/j.procs.2025.09.632|10.1109/igarss60577.2026.11730681|10.1109/igarss55030.2025.11242489|10.1109/jstars.2026.3656855|10.1109/igarss53475.2024.10641750&select=title,doi,publication_date,authorships,abstract_inverted_index&per-page=50).
  - Others (2.0, from abstracts): FARM, coastline delineation, ecological mapping, LEPA, alpine change detection, FairRSFM, Infra-Bench, Embed2Scale, shortcut learning, WATCH, EFDiff LST, viticulture, crop transferability (2.0-600M-TL), flood detection limits ([arXiv API batches](http://export.arxiv.org/api/query?id_list=2609.09482,2609.20441,2610.05790,2610.08810,2610.13766,2610.34904,2611.00054,2612.10495&max_results=20)).
  - PrithviWetlandBurn (Sardinia; "Prithvi EO V2"; Siamese frozen 0.8960 IoU, LoRA 0.9010, partial fine-tuning 0.9155) ([GitHub](https://github.com/reimanrey93/PrithviWetlandBurn)).
  - EO AI Ready data pipeline, *Remote Sensing* 18(13):2152 (2.0-300M) ([MDPI](https://www.mdpi.com/2072-4292/18/13/2152)).
- **Not Prithvi:**
  - Aboveground-biomass fine-tuning (IBM HLS Swin-B) ([arXiv 2406.19888](https://arxiv.org/abs/2406.19888))
  - MADOS marine "Hydro" Swin ([MDPI 18(17):2905](https://www.mdpi.com/2072-4292/18/17/2905))
  - SAM landslide benchmark ([arXiv 2604.16663](https://arxiv.org/html/2604.16663v1))
  - ShapingFT (CROMA/SSL4EO only) ([GitHub](https://github.com/GioCastiglioni/ShapingFT))
  - Bhamjee et al. IGARSS 2024 UHI (unnamed GFM; Swin per [U7](https://arxiv.org/html/2509.16617))

### Inferences
- Version rule: any "Prithvi" paper dated before Prithvi-EO-2.0's arXiv release (3 Dec 2024) used 1.0. Three later papers describe the model as "100M" or "1 TB HLS, US", or use the hls-foundation-os/MMSegmentation stack, and are also very likely 1.0 ([P24](https://glass.hku.hk/casual/rice_mapping/notes.txt), [P25](https://www.mdpi.com/2072-4292/18/9/1308), [P27](https://arxiv.org/html/2505.01558v1)).
- The PEFT ranking on 1.0 (full FT > ViT-Adapter > LoRA > VPT > linear probe) differs from 2.0, where LoRA matches or beats full FT ([P11](https://arxiv.org/html/2504.17397v2)). PEFT conclusions drawn on 1.0 should therefore not be assumed for 2.0, and the reverse holds too.
- Several fixes target 1.0 weaknesses that 2.0 shares: a single-scale ViT with no pretrained neck or head, patch-16 tokens at 30 m, and fixed 6-band HLS input. These fixes should carry over most directly:
  - multi-scale necks and pretrained necks ([P3](https://par.nsf.gov/servlets/purl/10574155));
  - CNN/U-Net side branches ([P13](https://drops.dagstuhl.de/entities/document/10.4230/LIPIcs.GIScience.2025.18));
  - UNet decoders ([P11](https://arxiv.org/html/2504.17397v2));
  - retrained patch embeddings and spectral adapters ([P3](https://par.nsf.gov/servlets/purl/10574155), [P27](https://arxiv.org/html/2505.01558v1)).

  This is an inference: 2.0 keeps the ViT/MAE/HLS-6-band design, per [P12](https://arxiv.org/html/2412.02732v3).
- Task-adaptive or domain-adaptive MAE continuation is cheap and well suited to the 2.0 MAE decoder. The 1.0 examples are cloud-mask MAE, source-to-target MAE and regional MAE ([P4](https://arxiv.org/html/2404.19609v1), [P27](https://arxiv.org/html/2505.01558v1), [P19](https://doi.org/10.1109/iciice69672.2026.11565097)).

### Gaps
- No Prithvi-EO-1.0 study of DEM/terrain fusion, quantization, pruning, or augmentation-focused fine-tuning was found. Those methods appear only on 2.0 (1C).
- The 1.0 SAR-fusion evidence (U2, U3, U6) all comes from abstracts without a stated version. The full texts are paywalled IEEE or EGU items and could not be read.
- Hsu et al.'s multi-scale gains are reported only in a figure, so exact numbers are unavailable. Several abstracts give no numbers: P14, P18, P19, P28, and U2's adaptation details.
- These items could not be read: IEEE Xplore pages (empty to the fetcher), CVF PDFs and ScienceDirect (403), and OpenReview (bot check). Semantic Scholar returned 429, so citation-graph coverage relies on arXiv, OpenAlex and Crossref keyword searches, not a full citing-paper list of Jakubik et al. 2023.

## 2. On which tasks/datasets (Sen1Floods11, burn scars, multi-temporal crop, landslides, land cover, cloud gap filling, etc.), and with what gains?

### Takeaway
Prithvi-EO-1.0 has been adapted for:
- flood (Sen1Floods11 and FloodPlanet-type data, plus SAR in unverified-version work)
- HLS burn scars (US, Himalaya, Sub-Saharan Africa)
- US multi-temporal CDL crops, plus rice in Asia, EuroCrops and hyperspectral crops
- cloud-gap imputation and end-to-end LAI under clouds
- land cover (Sen4Map, Gulf, NLCD)
- detection and instance segmentation (craters, ice-wedge polygons)
- locust breeding grounds, retrieval and yield

In-distribution gains over strong supervised baselines are small, roughly −2 to +3 pp IoU. The clearer gains come out-of-region (Bolivia +6 pp water IoU over U-Net in Li et al.) and in low-label or reconstruction tasks (cloud gap). No verified Prithvi-EO-1.0 landslide paper was found.

### Cited Findings

**Flood (Sen1Floods11)**
- Original paper, 500 epochs: water IoU 82.99 and mIoU 90.16, versus Swin (ADE20K) 80.58 / 87.98. [P1](https://ar5iv.labs.arxiv.org/html/2310.18660)
- Li et al.:
  - Test: Prithvi 81.98 IoU versus U-Net 84.03.
  - Bolivia: Prithvi 76.62 IoU / 86.02 mIoU versus U-Net 70.57 / 82.54.

  Source: [P2](https://ar5iv.labs.arxiv.org/html/2309.14500)
- U-Prithvi on Bolivia: 79.68 water IoU versus Prithvi 1.0 at 72.42, a gain of about 7.3 pp from the U-Net hybrid. [P13 via CAFE table](https://arxiv.org/html/2601.02315)
- PEFT on Prithvi 1.0, mIoU: full FT 89.02, LoRA 89.33, ViT-Adapter 87.72, linear probe 88.78. [P11](https://arxiv.org/html/2504.17397v2)
- PANGAEA, frozen encoder plus UPerNet: 90.37 versus UNet 91.42. [P10](https://arxiv.org/html/2412.04204v2)
- InstaGeo: a 16M-parameter distilled student reaches 84.99 versus 85.40 for the teacher (mIoU). [P17](https://arxiv.org/html/2510.05617)
- Benchmark across S1, S2 and PlanetScope:
  - Clay is best on PlanetScope (0.79) and S2 (0.70); "Prithvi" (2.0) is best on S1 (0.57).
  - In 5-image few-shot, Prithvi scores 0.24 versus Clay 0.64.
  - UViT100M (1.0-based) 0.67 versus UViT600M 0.72 (unverified snippet).

  Sources: [P26 arXiv](https://arxiv.org/abs/2511.01990); [IEEE snippet](https://ieeexplore.ieee.org/abstract/document/11362928/)
- SAR only, version unverified: in-distribution mIoU about 0.82 for every architecture. Out-of-distribution on Sen1Floods11: Prithvi 0.768, SegFormer 0.772, U-Net 0.712. Optical pretraining adds only +3.4% mIoU on SAR. [U3](https://meetingorganizer.copernicus.org/EGU26/EGU26-6586.html)
- Indian satellites (optical plus SAR), version unverified: F1 0.825 and IoU 0.646 on an unseen event. [U2](https://doi.org/10.1109/igarss55030.2025.11314067)

**Burn scars**
- HLS Burn Scars: IoU 73.62 versus U-Net (DeepLabV3) 71.01, a gain of +2.61 pp. [P1](https://ar5iv.labs.arxiv.org/html/2310.18660)
- PEFT, mIoU: full 89.31, ViT-Adapter 89.47, LoRA 89.34, linear probe 83.23. [P11](https://arxiv.org/html/2504.17397v2)
- PANGAEA: frozen 83.62 versus UNet 84.51; fine-tuned 85.52. Prithvi is the best GFM only on this HLS dataset. [P10](https://arxiv.org/html/2412.04204v2)
- Himalaya: 2- and 3-band inputs comparable to 6-band. [P14](https://research.ibm.com/publications/finetuning-geospatial-foundation-model-for-wildfire-scars-in-himalayan-region)
- Sub-Saharan Africa: mIoU 0.91 versus ViT 0.69; LHS sampling +0.03 over random. [P15](https://www.mdpi.com/2571-6255/9/4/161)
- ArcGIS-packaged model: IoU 0.73 (unverified snippet). [R4](https://hub.arcgis.com/content/9af7af28dd91473bbc8ad40942e74563)

**Multi-temporal crop (US CDL) and other agriculture**
- US CDL: mIoU 0.426 versus U-Net 0.420. [P1](https://ar5iv.labs.arxiv.org/html/2310.18660)
- Replicated in InstaGeo within −0.20 pp. [P17](https://arxiv.org/html/2510.05617)
- Prithvi-EO-2.0 paper: 1.0 scores 42.7 mIoU versus 2.0-600M at 50.7. [P12](https://arxiv.org/html/2412.02732v3)
- Other crop benchmarks (mIoU):
  - PANGAEA: PASTIS-R 33.93 (above UNet 31.60), CTM-SS 43.07 (below 47.57), AI4SmallFarms 26.86 (below 46.34). [P10](https://arxiv.org/html/2412.04204v2)
  - PEFT, full fine-tuning: m-SA-Crop 32.59, m-Cashew 77.41. [P11](https://arxiv.org/html/2504.17397v2)
- EuroCrops instance segmentation: mAP50 0.607 versus MViTv2 0.594. [P3](https://par.nsf.gov/servlets/purl/10574155)
- Monsoon-Asia rice: overall accuracy 84.14%. [P24](https://doi.org/10.1016/j.rse.2026.115256)
- Indian Pines hyperspectral: overall accuracy up to 97%. [P18](https://doi.org/10.5194/isprs-archives-xlviii-4-w17-2025-69-2026)
- CDL through an EnMAP student distilled from Prithvi: 48.60 versus 41.66 mIoU. [P16](https://arxiv.org/html/2508.09453v1)

**Cloud gap filling and LAI**
- Cloud gap, E2 with 400 chips: SSIM 0.956 versus CGAN 0.912. [P4](https://arxiv.org/html/2404.19609v1)
- Cloud gap, best setting: SSIM 0.972 versus 0.964 for retuned scratch training. [P8](https://arxiv.org/html/2409.18536v1)
- End-to-end LAI under clouds: R² 0.7787 versus 0.6997 for a cascaded pipeline. [P25](https://www.mdpi.com/2072-4292/18/9/1308)
- HLS-GPT outperforms "Prithvi" on HLS reconstruction (version unverified). [U9](https://arxiv.org/abs/2606.18115)

**Land cover**
- Sen4Map, weighted F1 (from the 2.0 paper):

  | Task | Labels used | 1.0 | 2.0-600M |
  |---|---|---|---|
  | Land cover | 100% | 74.5 | 76.1 |
  | Land cover | 6.25% | 59.4 | 62.3 |
  | Crop type | 100% | 83.0 | 84.6 |

  Source: [P12](https://arxiv.org/html/2412.02732v3)
- PANGAEA land cover, frozen (mIoU): DynamicEarthNet 27.86 versus UNet 39.46; FiveBillionPixels 46.81 versus 60.47; MADOS 49.98 versus 54.79. [P10](https://arxiv.org/html/2412.04204v2)
- Gulf land cover after domain-adaptive MAE plus LoRA: "significant" gain, no numbers. [P19](https://doi.org/10.1109/iciice69672.2026.11565097)

**Other tasks**
- Locust breeding grounds: F1 81.53 versus ConvLSTM 67.34. [P6](https://arxiv.org/html/2403.06860v2)
- Retrieval: mAP 97.62% on BigEarthNet-43. [P5](https://arxiv.org/abs/2403.02059)
- Building damage (xView2): 49.35 frozen and 57.33 fine-tuned, versus UNet 58.68. [P10](https://arxiv.org/html/2412.04204v2)
- Biomass (BioMassters): RMSE 39.99 versus UNet 35.67. [P10](https://arxiv.org/html/2412.04204v2)
- Detection of craters and ice-wedge polygons (mAP50 0.859 / 0.505). [P3](https://par.nsf.gov/servlets/purl/10574155)
- LST, version unverified: [U1](https://doi.org/10.1109/igarss55030.2025.11242382), [U7](https://arxiv.org/html/2509.16617).

**Landslides**
- No verified Prithvi-EO-1.0 landslide paper was found. The landslide literature located uses 2.0 ([arXiv 2511.04474](https://arxiv.org/abs/2511.04474); SPECTRA's Landslide4Sense runs use 2.0 600M per [arXiv 2608.01751](https://arxiv.org/html/2608.01751v2)).
- One HF community repository, srivassid/prithvi-landslide, has an unverified base model ([HF](https://huggingface.co/models?search=prithvi&sort=downloads)).

#### 2A. Direct Prithvi-EO-1.0 versus 2.0 comparisons
- **Prithvi-EO-2.0 paper, same protocols:**
  - Sen1Floods11: mIoU 88.3 versus 90.3 (600M-TL); water IoU 79.6 versus 83.1.
  - Burn scars: mIoU 86.9 versus 90.5; IoU 76.8 versus 83.2.
  - US crop: mIoU 42.7 versus 50.7.
  - GEO-Bench: 2.0 is "+8% across tasks" in the abstract, but only "+3%" for the same-size 100M comparison in the results.

  The 1.0 limitations cited are US-only data, 250k versus 4.2M samples, 3 versus 4 timestamps, and no time or location metadata. [P12](https://arxiv.org/html/2412.02732v3)
- **PEFT study:** 2.0-300M full fine-tuning averages 68.14 mIoU versus 64.03 for 1.0 (+4.1 pp), attributed to more pretraining data and a larger model. LoRA helps 2.0 but hurts 1.0. [P11](https://arxiv.org/html/2504.17397v2)
- **InstaGeo:** the published crop mIoU is 42.7 for 1.0 and 48.6 for 2.0; 2.0-300M with a larger CDL training set reached 60.65. [P17](https://arxiv.org/html/2510.05617)
- **Kaushik et al.:** UViT100M 0.67 versus UViT600M 0.72 mIoU (unverified snippet). [P26](https://ieeexplore.ieee.org/abstract/document/11362928/)
- **Prithvi-CAFE Bolivia table:** Prithvi 1.0 scores 82.89 mIoU (from U-Prithvi). Prithvi 2.0-300M scores 82.07 with full fine-tuning, 84.94 with ViT-Adapter and 87.57 with LoRA. These numbers come from different papers and protocols, so they are not a controlled comparison. [arXiv 2601.02315](https://arxiv.org/html/2601.02315)

### Inferences
- In-distribution gains of 1.0 are within about ±2–3 pp of a well-trained U-Net (P1, P2, P8, P10). The robust advantages are cross-region transfer (P2, P13) and label or compute efficiency (P1, P4, P15, P17). Improvement work on 2.0 should therefore be evaluated on geographic hold-outs and low-label splits, not only on in-distribution test sets.
- Within the PANGAEA suite, 1.0 is only top GFM on HLS Burn Scars, the dataset closest to its pretraining distribution ([P10](https://arxiv.org/html/2412.04204v2)). This is consistent with domain-gap explanations, and it argues for domain-adaptive pretraining or adapters when 2.0 is applied off-HLS.

### Gaps
- No verified 1.0 work exists for landslides, Landslide4Sense, DEM inputs, kelp or methane. Searches found only 2.0 work or nothing.
- Exact GEO-Bench per-task numbers for 1.0 appear only as figures in [P12](https://arxiv.org/html/2412.02732v3).
- Rice ([P24](https://doi.org/10.1016/j.rse.2026.115256)) and LAI ([P25](https://www.mdpi.com/2072-4292/18/9/1308)) are 1.0 by inference only.

## 3. Which papers report Prithvi-100M underperforming simpler baselines (U-Net, ResNet, Random Forest), and what reasons do they give?

### Takeaway
At least a dozen 1.0 studies report a U-Net, ResNet, RF/XGBoost, a re-tuned scratch ViT, or a far smaller task model matching or beating Prithvi-100M. This mostly happens in-distribution, on fine-detail or texture-heavy targets, at resolutions or sensors far from 30 m HLS, and when the encoder is frozen. The recurring explanations are:
- single-scale patch-16 ViT features lose fine structures
- the MAE reconstruction pretext is mismatched with pixel classification
- US-only HLS pretraining creates a domain gap
- the fixed 6-band input cannot use SAR or extra bands
- no pretrained neck or head is provided
- comparisons are confounded by unequal hyperparameter tuning

### Cited Findings
- **Li et al. 2023 ([P2](https://ar5iv.labs.arxiv.org/html/2309.14500)):**
  - On the in-region test set, U-Net 90.80 mIoU / 84.03 flood IoU beats Prithvi 89.59 / 81.98.
  - Prithvi is weaker on narrow rivers and channels.
  - Reasons given: "single-level ViT-based" features; needs 3 extra bands beyond RGB; no end-to-end pipeline.
- **Jakubik et al. 2023 ([P1](https://ar5iv.labs.arxiv.org/html/2310.18660)):**
  - Crop mIoU shows "no significant difference" from U-Net (0.426 vs 0.420), and open-water IoU is lower (0.68 vs 0.76).
  - The paper concedes that in some tasks "its performance did not surpass state-of-the-art models".
- **Xie et al. 2024 ([P7](https://arxiv.org/html/2404.11797v1)):**

  | Task | Prithvi | Better baselines |
  |---|---|---|
  | Crop (mIoU) | 42.69 | RF 47.07, RFaug 47.70, U-Net 52.00 |
  | Burn scar (IoU) | 74.26 | U-Net 76.95, DeepLabv3+ 81.34, ViT 78.77, SegFormer 77.72 |
  | Flood (water IoU) | 80.02 | XGBaug 84.29 |

  - When clouds are treated as a class, Prithvi's flood mIoU drops to 58.59.
  - Reasons given:
    - the MAE pretext "differs substantially from classifying the labels at the pixel-level";
    - masked patches are not human labels;
    - the large parameter count is hard to train;
    - textures at moderate resolution are weak.
  - The authors conclude that the MAE paradigm "is not necessarily suitable for many remote sensing problems".
- **Sosa et al. 2024 ([P8](https://arxiv.org/html/2409.18536v1)):** Scratch training with retuned hyperparameters matches or beats Prithvi on segmentation:

  | Task | Prithvi | Scratch + retuned |
  |---|---|---|
  | Flood IoU / mIoU | 82.99 / 90.16 (500 epochs) | 83.11 / 90.24 (400 epochs) |
  | Burn IoU | 73.62 (50 epochs) | 73.99 (100 epochs) |
  | Crop mIoU | 46.03 (Prithvi + retuned) | 47.42 |

  - Pretraining helps only reconstruction-like tasks.
  - The authors suspect the limits are "more related to model design than to the data itself".
- **PhilEO Bench ([P9](https://arxiv.org/html/2401.04464v2)):**
  - "Even a basic U-Net" outperforms models such as SatMAE and Prithvi.
  - U-Net captures finer building detail.
  - Prithvi's lower MSE is attributed to 30 m evaluation "skewing the results in their favour".
- **PANGAEA ([P10](https://arxiv.org/html/2412.04204v2)):**
  - UNet beats frozen Prithvi on 10 of 11 datasets. Examples: AI4SmallFarms 46.34 vs 26.86, FiveBillionPixels 60.47 vs 46.81, DynamicEarthNet 39.46 vs 27.86, xView2 58.68 vs 49.35.
  - Reasons given:
    - the domain gap between pretraining and downstream data, since task-specific models "leverage the spectral and spatial details" better;
    - natively multi-temporal GFMs (Prithvi, SatlasNet) were "outperformed by several uni-temporal GFMs when combined with a temporal module";
    - low-resolution tasks are easy for UNet;
    - resolution mismatch (FiveBillionPixels drops to 30.99 when downsampled to 30 m).
- **PEFT study ([P11](https://arxiv.org/html/2504.17397v2)):**
  - Prithvi 1.0 has the lowest overall performance among the GFMs, "likely due to its limited pre-training data".
  - It also shows the largest geographic-generalisation drop under LoRA (−17.30 pp).
- **Hsu et al. ([P3](https://par.nsf.gov/servlets/purl/10574155)):**
  - Prithvi is slower than MViTv2 and ResNet50.
  - It trails a fully pipeline-pretrained MViTv2 on EuroCrops (0.657 vs 0.708) because it "lacks a fully trained task-specific pipeline".
- **U-Prithvi ([P13](https://drops.dagstuhl.de/storage/00lipics/lipics-vol346-giscience2025/LIPIcs.GIScience.2025.18/LIPIcs.GIScience.2025.18.pdf), snippet; unverified):**
  - U-Net beats Prithvi in-sample.
  - A larger U-Net can match U-Prithvi.
  - Motivation: transformers capture "fine-grained detail less effectively than CNNs" ([Dagstuhl](https://drops.dagstuhl.de/entities/document/10.4230/LIPIcs.GIScience.2025.18)).
- **Tanaka & Tsutsumida 2025 ([P21](https://arxiv.org/html/2509.23035)):**
  - Presto (about 0.4M parameters) with MS+SAR scores F1 0.896 / mIoU 0.886 on Bolivia, versus Prithvi-100M 0.876 / 0.867. MS-only Presto (0.893 / 0.884) also beats it.
  - Reasons given: Prithvi "only accepts HLS data (6 channels)" and is "vulnerable to cloud cover".
- **MUST-Former 2026 ([P22](https://journal.iberamia.org/index.php/intartif/article/download/2837/333/8580)):**
  - A 27.35M model reaches 81.43 Bolivia water IoU versus Prithvi-100M at 76.62, though it is slightly lower on the test split (80.97 vs 81.98).
  - The authors suggest FMs "may overfit to the spectral and geographic patterns present in their pre-training corpora".
  - The Prithvi numbers are reused from Li et al., not re-run.
- **Adjei 2026 ([P20](https://arxiv.org/abs/2605.08113)):**
  - Frozen Prithvi-EO-1.0-100M embeddings give no meaningful advantage over Sentinel-2 spectral features for maize yield.
  - Cross-country R² is negative for every feature set.
  - Reason given: yield distribution shift between countries. Fine-tuning is suggested as a remedy.
- **Shang et al. 2026, 1.0 inferred ([P23](https://arxiv.org/html/2606.29664v1)):**
  - Under region-split training and testing, Prithvi's 13-class crop mIoU collapses to 2.28–8.65. SpectralGPT (17.59–44.20) and SatMAE in Iowa (53.36) do better.
  - Reasons given: models "concentrate on dominant crop classes"; "a compatible input is not by itself enough".
- **Version-unverified failures:**
  - VHR UAS RGB invasive species: ResNet-50 98% vs Prithvi 93.52%, and 97.15% vs 93.27% with reduced data. Reason given: no pretraining on such imagery. [U4](https://doi.org/10.1109/igarss60577.2026.11730681)
  - HLS-GPT beats Prithvi on HLS reconstruction. [U9](https://arxiv.org/abs/2606.18115)
  - ViTCG has 62% lower MSE than FMs including Prithvi for aerosol optical depth. [U11](https://arxiv.org/abs/2605.00678)
  - Physically inconsistent spectral-index sensitivity in LST downscaling. [U7](https://arxiv.org/html/2509.16617)
- **Counter-evidence (Prithvi beats simpler baselines):**
  - Bolivia out-of-region flood: +6.05 IoU over U-Net. [P2](https://ar5iv.labs.arxiv.org/html/2309.14500)
  - Burn scars: +2.61 IoU over U-Net (DeepLabV3). [P1](https://ar5iv.labs.arxiv.org/html/2310.18660)
  - Detection: beats ResNet50 on all four datasets. [P3](https://par.nsf.gov/servlets/purl/10574155)
  - Cloud gap: beats the CGAN. [P4](https://arxiv.org/html/2404.19609v1)
  - Locust: beats ConvLSTM and Conv3D, though the comparison is confounded. [P6](https://arxiv.org/html/2403.06860v2)
  - Rice: higher precision than U-Net (snippet). [P24](https://jcqrs.hku.hk/post/p20260129-fang)
  - SAR flood out-of-distribution: beats U-Net (version unverified). [U3](https://meetingorganizer.copernicus.org/EGU26/EGU26-6586.html)

### Inferences
- The failure reasons fall into two groups.
  - **Fixed in 2.0's design:** limited US-only data and no time or location metadata ([P12](https://arxiv.org/html/2412.02732v3)).
  - **Not fixed by 2.0's design:** single-scale patch-16 ViT features at 30 m, the MAE pretext mismatch, fixed 6-band HLS input, and no pretrained neck or head.

  The second group motivates carrying over multi-scale necks and CNN hybrid branches (P3, P13), UNet decoders (P11), band or spectral adapters (P3, P27, P16), and domain-adaptive MAE (P19, P27) to 2.0. This is an inference.
- Fair-baseline confounds are common:
  - re-tuned scratch training closes the gap ([P8](https://arxiv.org/html/2409.18536v1));
  - frozen-encoder protocols understate Prithvi ([P10](https://arxiv.org/html/2412.04204v2) shows +16% on xView2 with fine-tuning);
  - some papers reuse literature numbers ([P22](https://journal.iberamia.org/index.php/intartif/article/download/2837/333/8580)).

  Any claimed 2.0 improvement method should be checked against a tuned U-Net and a full fine-tuning baseline under matched budgets.

### Gaps
- Most underperformance reports are preprints: P7, P8, P9 (published version unverified), P20, P21 and P23. PANGAEA is the main peer-reviewed one (IEEE GRSM).
- The version of several failure reports (U3, U4, U7, U9, U11) could not be confirmed.
- I found no paper that systematically ablates why 1.0 fails on narrow or fine structures, for example by varying patch size or adding a high-resolution skip path, beyond the qualitative claims in P2 and P13.

#### Search and source log (11 Dec 2026)
- **WebSearch queries:**
  - "Prithvi-100M fine-tuning arXiv"
  - "Prithvi geospatial foundation model flood mapping Sen1Floods11 evaluation"
  - "Prithvi foundation model LoRA parameter-efficient fine-tuning remote sensing"
  - "Prithvi foundation model landslide segmentation"
  - "Prithvi-100M crop type mapping multi-temporal fine-tuned"
  - "Prithvi foundation model underperforms U-Net baseline remote sensing"
  - "Hsu Li Wang Prithvi domain adaptability…"
  - "U-Prithvi … GIScience 2025 authors"
  - "\"Prithvi-100M\" fine-tuned remote sensing journal article MDPI"
  - "\"Prithvi\" IGARSS 2024 foundation model fine-tuning HLS segmentation paper"
  - "Prithvi foundation model thesis fine-tuning master's dissertation HLS"
  - "Prithvi-100M Sentinel-1 SAR optical fusion fine-tuning flood"
  - "Prithvi … crop mapping Africa smallholder…"
  - "Prithvi land use land cover … India…"
  - "Prithvi … knowledge distillation quantization compression edge deployment"
  - "Prithvi-100M hyperspectral adaptation…"
  - "Prithvi … change detection Siamese…"
  - "Prithvi-100M Landsat wildfire burned area…"
  - "\"Shaping Fine-Tuning of Geospatial Foundation Models\"…"
  - "Khallaghi Prithvi coastal habitat…"
  - "annual 30 m rice cover monsoon Asia … Prithvi…"
  - "Yaghmour sensor agnostic … Prithvi…"
  - "Prithvi foundation model fine-tuning segmentation HLS" (mdpi.com only)
  - "Prithvi-100M geospatial foundation model fine-tuned" (ieeexplore.ieee.org only)
- **Bulk listings:**
  - arXiv full-text search "Prithvi": 168 hits, all post-2023 entries screened ([arXiv search](https://arxiv.org/search/?query=Prithvi&searchtype=all&abstracts=hide&order=-announced_date_first&size=200)).
  - arXiv API batch abstract pulls (4 batches).
  - OpenAlex search "Prithvi geospatial" since Aug 2023: 782 hits, of which the first ~165 by relevance were screened ([page 1](https://api.openalex.org/works?search=Prithvi%20geospatial&filter=from_publication_date:2023-08-01&per-page=100&select=title,publication_date,doi,primary_location), [page 2](https://api.openalex.org/works?search=Prithvi%20geospatial&filter=from_publication_date:2023-08-01&per-page=100&page=2&select=title,publication_date,doi,primary_location)).
  - OpenAlex DOI-batch abstract pulls (4 batches).
  - Crossref title search "Prithvi" since Aug 2023: 47 hits ([Crossref](https://api.crossref.org/works?query.title=Prithvi&filter=from-pub-date:2023-08-01&rows=100&select=title,DOI,container-title,published,author,type)).
  - Hugging Face model search "prithvi": 162 repositories, first page screened.
- **Full-text and abstract reads:**
  - ar5iv: 2310.18660, 2309.14500.
  - arXiv HTML: 2404.19609, 2404.11797, 2409.18536, 2401.04464, 2412.04204, 2412.02732, 2504.17397, 2508.09453, 2510.05617, 2505.01558, 2403.06860, 2509.23035, 2606.29664, 2601.02315, 2610.34904, 2608.01751, 2606.12218, 2611.00054, 2602.18083, 2506.20174, 2509.16617.
  - MDPI: Fire 9(4):161; RS 18(9):1308; RS 18(13):2152; RS 18(17):2905.
  - PDFs whose text was extracted locally: the NSF PAR copy of Hsu et al.; the Iberamia MUST-Former PDF.
  - Other pages: the Dagstuhl landing page, the IBM Research page, the NASA blog, the HKU notes, the EGU26 abstract page, and the GitHub repos (PrithviWetlandBurn, ShapingFT).
- **Failed or blocked:**
  - Semantic Scholar API (HTTP 429)
  - IEEE Xplore document pages (empty)
  - CVF PDFs (403)
  - ScienceDirect (403)
  - OpenReview (bot check)
  - ADS/SciX (redirect, then empty)
  - arXiv HTML for 2511.01990 and 2606.18115 (404)
  - IBM Research page for the Indian-satellites paper (404)
  - Google Scholar "cited-by" not accessed
