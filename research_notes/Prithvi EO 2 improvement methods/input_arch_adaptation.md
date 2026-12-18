# Input-side and architecture-side adaptation of EO foundation models: a catalogue focused on Prithvi-EO-1.0/2.0, for a Sentinel-2/HLS mine-detection use case

Conventions used throughout:
- **Prithvi: YES** means the cited work ran the method on Prithvi-EO-1.0 or -2.0 weights. **Prithvi: BASELINE** means Prithvi was only a comparison model, and the method itself was not applied to it. **Prithvi: NO** means not applied to Prithvi.
- "unverified" marks a detail taken from a search-engine snippet, a secondary page, or a part of the paper I could not read in full.
- Titles, authors, dates, venues and DOIs of every arXiv item were checked against the arXiv API (export.arxiv.org) on 2026-12-11. Venues the arXiv record does not state are marked unverified.
- Background, verified: Prithvi-EO-2.0 was pretrained on 4.2M HLS time series at 30 m, using six bands (Blue, Green, Red, NIR, SWIR1, SWIR2) and four timesteps per sample. It comes in 300M (ViT-L) and 600M (ViT-H) sizes, with optional temporal+location ("TL") embeddings. — [Prithvi-EO-2.0 arXiv v3](https://arxiv.org/html/2412.02732v3)

---

## Q1. Spectral adaptation: how have papers added bands a model was not pretrained on (e.g., S2 red-edge on 6-band HLS Prithvi)? Results?

### Takeaway
Prithvi-EO-2.0 has been extended to non-HLS bands in roughly five published ways:
1. TerraTorch's default: copy the pretrained weights for bands whose names match, and give new bands Xavier-random weights.
2. A learned input "alignment" layer (a 1×1 conv or a shallow U-Net head) that maps N bands to the 6 pretrained channels. In a landslide study, 14 bands including red-edge, DEM and slope beat the 6 HLS bands by about +2.3 mIoU with full tuning and about +5.4 mIoU with a frozen encoder.
3. SPECTRA's zero-initialised, gated band-routing residual on top of band selection. It added +2.88 mean mIoU across backbones and tasks, but the gain is not universal.
4. Extending the patchification layer, reportedly with near-zero-initialised new channels (MAESTRO; unverified detail).
5. Band subsetting or replication (Hsu et al.).

Wavelength-conditioned hypernetworks (DOFA, Copernicus-FM), channel cross-attention (Panopticon), spectral-response encodings (SenPa-MAE, SMARTIES) and channel sampling or "band dropout" (ChannelViT, Panopticon) are the principled alternatives. None of them has been retro-fitted onto Prithvi weights in any paper I found. No paper tests spectral-index channels (NDVI, iron-oxide or clay ratios) as extra inputs to Prithvi.

### Cited Findings

#### A. Methods actually applied to Prithvi

**A1. TerraTorch default band handling (official Prithvi fine-tuning toolkit)**
- **Citation:** Gomes, C., Blumenstiel, B., de Sousa Almeida, J. L., de Oliveira, P. H., Fraccaro, P., Marti Escofet, F., Szwarcman, D., Simumba, N., et al. (2025). "TerraTorch: The Geospatial Foundation Models Toolkit." IGARSS 2025.
- **Date / link:** arXiv:2503.20563, 26 Mar 2025. — [arXiv](https://arxiv.org/abs/2503.20563)
- **Prithvi: YES.** TerraTorch is the toolkit used to fine-tune Prithvi-EO-2.0.
- **Method:** `select_patch_embed_weights` handles the patch embedding in four ways. — [TerraTorch source](https://raw.githubusercontent.com/terrastackai/terratorch/main/terratorch/models/backbones/select_patch_embed_weights.py)
  - It copies the pretrained weights for every downstream band whose name is in the pretrained band list. Matching is by band identity, not position.
  - It Xavier-uniform-initialises the slices for new bands (e.g., red-edge B5–B7, B8, B1, B9), so they start random rather than zero or mean.
  - It discards pretrained bands that are not requested.
  - It logs at INFO level only for copied bands. If the tensor shapes are incompatible, it raises a UserWarning and does not use the checkpoint's patch embedding.
- **Gains:** none reported; this is infrastructure.
- **Limitations:** Random initialisation of new channels perturbs the pretrained input statistics at step 0. No warning names the bands that were randomly initialised.
- **Code:** github.com/terrastackai/terratorch (Apache 2.0). — [arXiv](https://arxiv.org/abs/2503.20563)

**A2. Prithvi-EO-2.0 paper: how its own downstream tasks handled bands**
- **Citation:** Szwarcman, D., Roy, S., Fraccaro, P., Gíslason, Þ. E., Blumenstiel, B., Ghosal, R., de Oliveira, P. H., de Sousa Almeida, J. L., et al. (36 authors). "Prithvi-EO-2.0: A Versatile Multi-Temporal Foundation Model for Earth Observation Applications."
- **Date / link:** arXiv:2412.02732; v1 3 Dec 2024, v3 6 Mar 2026. — [arXiv v3](https://arxiv.org/html/2412.02732v3)
- **Venue:** IEEE Xplore has a record titled "...Versatile Multitemporal Foundation Model..." (document 11296896); the journal name and DOI are unverified. — [IEEE Xplore](https://ieeexplore.ieee.org/document/11296896/). NASA NTRS lists it as a preprint sent to a journal. — [NTRS](https://ntrs.nasa.gov/citations/20240015391)
- **Prithvi: YES.**
- **Band handling in downstream tasks:** — [arXiv v3](https://arxiv.org/html/2412.02732v3)
  - Sen1Floods11 uses the same six bands as pretraining.
  - Landslide4Sense uses six HLS-like bands.
  - Sen4Map provides four extra bands not seen in pretraining (NIR-broad, Red-Edge 1–3).
  - Above-ground biomass (AGB) was tested both as a 6-band S2 configuration matched to HLS and as an 11-band S2+S1 configuration.
- **Results:** Adding SAR "did not result in increased performance" for AGB. — [arXiv v3](https://arxiv.org/html/2412.02732v3)
- **Vegetation indices:** Prithvi models were run without vegetation indices. Including indices "marginally increased the performance of the baseline models" (RF/XGBoost). Which task this refers to is unverified (search snippet). — [arXiv PDF](https://arxiv.org/pdf/2412.02732)
- **Code:** weights on Hugging Face and TerraTorch. — [HF paper page](https://huggingface.co/papers/2412.02732)

**A3. SPECTRA: Band-Routed Embedding plus stage-wise LoRA**
- **Citation:** Li, X., Caraballo-Vega, J. A., Gong, J., Carroll, M. L., Wang, J. (UMBC and NASA GSFC). "SPECTRA: Band-Routed Embedding and Stage-Wise LoRA for Cross-Sensor Fine-Tuning of Geospatial Foundation Models."
- **Date / link:** arXiv:2608.01751, 3 Aug 2026. — [arXiv](https://arxiv.org/html/2608.01751v1)
- **Venue:** The page lists ACM SIGSPATIAL 2026 (3–6 Nov 2026) but does not state acceptance status.
- **Base models:** Prithvi-EO-2.0-600M (6 HLS bands), ScaleMAE (RGB) and SatMAE (10 S2 bands). **Prithvi: YES.**
- **Method (Band-Routed Embedding, BRE):** The output is X_BRE = X_sel + Δθ(X). — [arXiv](https://arxiv.org/html/2608.01751v1)
  - X_sel is the standard band-selection anchor, i.e. the pretrained bands.
  - Δθ is a residual computed from all target bands. Each band passes through a learned sigmoid gate (G = 2·sigmoid(L), initialised at 1), then through one shared 1×1 conv adapter.
  - The final residual layer is zero-initialised, so training starts exactly at band selection.
  - The pretrained patch embedding stays frozen and unchanged. Red-edge bands enter Prithvi only through this residual.
- **Method (stage-wise LoRA, ST-LoRA):** LoRA rank is allocated per encoder stage using LogME transferability scores computed on frozen features.
- **Tasks/data:** All runs use a UPerNet decoder and three seeds.
  - Sen1Floods11 (13 bands)
  - FireScars (6 bands)
  - Landslide4Sense (14 channels, including DEM)
  - SA Crop Type (12 bands)
- **Results:** — [arXiv](https://arxiv.org/html/2608.01751v1)
  - Across 60 matched cells, BRE raises mean macro mIoU from 66.36 to 69.24 (+2.88). A direct MLP projector lowers it to 64.08 (−2.28).
  - Prithvi on Sen1Floods11: SPECTRA 86.39±0.85, LoRA-32 85.10±1.70, full fine-tuning 86.24±2.95. SPECTRA trains 4.06% of parameters.
  - Prithvi on FireScars (native 6 bands): full fine-tuning 87.71±1.13 and LoRA-64 85.56±0.45 both beat SPECTRA (85.40±0.33).
- **Limitations (authors):**
  - The decoder and hyperparameters are constrained, so the results are not claimed as state of the art.
  - BRE gains vary by backbone and task.
  - ST-LoRA evidence is strongest on Sen1Floods11.
- **Code:** github.com/big-data-lab-umbc/SPECTRA

**A4. Landslide hazard mapping with an input alignment module (DEM, slope, red-edge into Prithvi-EO-2.0)**
- **Citation:** Li, W., Wang, S., Lee, H., Lu, C., Roy, S., Ramachandran, R., Hsu, C.-Y. "Landslide Hazard Mapping with Geospatial Foundation Models: Geographical Generalizability, Data Scarcity, and Band Adaptability."
- **Date / venue / link:** arXiv:2511.04474, 6 Nov 2025; preprint. — [arXiv HTML](https://arxiv.org/html/2511.04474v1)
- **Base:** Prithvi-EO-2.0-300M for the band experiments. **Prithvi: YES.**
- **Method:** An external alignment module Aψ maps B_in channels to the 6 channels the encoder expects. It is either a linear per-pixel 1×1 conv or a shallow U-Net encoder head. The module is skipped when the input already has 6 channels. The paper does not describe how the module is initialised.
- **Data:** Landslide4Sense. The tested band sets were:
  - 14B: the S2 subset plus DEM and slope
  - 9B: the 6 HLS bands plus B5–B7
  - 6B HLS, using B8 as a stand-in for B8A
  - 6B HLS with the band order shuffled
  - two alternative 6-band sets (MI-6a: B2, B3, B5, B7, B8, B9; MI-6b: B1, B2, B3, B4, B9, DEM)
  - 4B: RGB+NIR
- **Results, frozen encoder (mIoU / F1):**
  - 14B: 71.64 / 61.86
  - 9B: 68.77 / 56.27
  - 6B HLS: 66.21 / 51.53
  - 6B shuffled: 60.62 / 39.17
  - MI-6a: 70.08 / 58.79
  - MI-6b: 70.64 / 59.25
- **Results, full tuning (mIoU / F1):** 14B with U-Net adapter 73.62 / 65.42 (best) versus 6B 71.30 / 60.70. The linear adapter on 14B scored 71.08 frozen and 70.43 full.
- **Other results:** At 14B, a U-Net trained from scratch scored only 61.20 mIoU.
- **Limitations:**
  - Landslide4Sense provides B8, not B8A, so the HLS configurations are approximations.
  - The data-scarcity runs are single-seed.
- **Code:** not listed. A related NASA-IMPACT workshop repository fine-tunes Prithvi-EO-2.0 on Landslide4Sense with TerraTorch. — [arXiv HTML](https://arxiv.org/html/2511.04474v1); [NASA-IMPACT repo](https://github.com/NASA-IMPACT/world-landslide-congress-2026)

**A5. MAESTRO: extending Prithvi-EO-2.0's patchification layer as a baseline**
- **Citation:** Labatie, A., Vaccaro, M., Lardiere, N., Garioud, A., Gonthier, N. (IGN). "MAESTRO: Masked AutoEncoders for Multimodal, Multitemporal, and Multispectral Earth Observation Data."
- **Date / venue / link:** arXiv:2508.10894; v1 14 Aug 2025, v2 9 Oct 2025; preprint. — [arXiv](https://arxiv.org/abs/2508.10894)
- **Prithvi: YES**, but only as an adapted baseline.
- **Method:** The authors "adapt the patchification layer to accept new bands", keeping the pretrained channel weights. New channels reportedly start near zero to minimise disruption. This initialisation detail comes from a search snippet; the supplement section (7.4) could not be read, so it is **unverified**. — [arXiv PDF](https://arxiv.org/pdf/2508.10894)
- **Results:** The main text says the adaptation was "crucial" and that the adapted models beat the original ones. In cross-dataset tests, Prithvi-EO-2.0 versus MAESTRO scored:
  - TreeSatAI-TS weighted F1: 75.6 vs 78.8–79.6
  - PASTIS-HD mIoU: 66.2 vs 67.4–68.0
  - FLAIR#2 mIoU: 41.8 vs 62.6
  - FLAIR-HUB mIoU: 44.9 vs 64.6
- **Limitations:** The authors attribute Prithvi's weaker cross-dataset results to "domain shifts in temporal and spectral configurations." — [arXiv HTML v2](https://arxiv.org/html/2508.10894v2)
- **Code:** github.com/ignf/maestro

**A6. Band adaptation, multi-scale features and fine-tuning for Prithvi-EO-1.0**
- **Citation:** Hsu, C.-Y., Li, W., Wang, S. "Geospatial foundation models for image analysis: evaluating and enhancing NASA-IBM Prithvi's domain adaptability."
- **Date / link:** arXiv:2409.00489, 31 Aug 2024. — [arXiv](https://arxiv.org/abs/2409.00489)
- **Venue:** An NSF PAR copy is labelled *International Journal of Geographical Information Science*; the DOI is unverified. — [NSF PAR](https://par.nsf.gov/servlets/purl/10574155)
- **Prithvi: YES (EO-1.0).**
- **Method:** The paper introduces "band adaptation, multi-scale feature generation, and fine-tuning techniques" for high-level tasks such as detection and instance segmentation. — [arXiv](https://arxiv.org/abs/2409.00489)
- **Results (snippet, unverified):** The 6-band input improves a score from 0.641 to 0.657 compared with a 3-band input. The 3-band channels were replicated to build the 6-band input. — [NSF PAR](https://par.nsf.gov/servlets/purl/10574155)
- **Code:** not found.

**A7. Indirect evidence on what restricting inputs to Prithvi's 6 bands costs**
- **Source:** Marti Escofet et al. 2025; full citation at D1.
- **Finding:** For models that natively take more bands (Clay, DeCUR), cutting the input to Prithvi's 6 bands "typically costs 1–2pp". For example, Clay with full fine-tuning on reBEN-7k fell from 38.67 to 37.63. — [arXiv v2](https://arxiv.org/html/2504.17397v2)

**A8. MSc thesis on Prithvi-EO-2.0 with Sen4Map (unverified details)**
- **Source:** "Advancing Geospatial Modeling with Prithvi-EO-2.0", MSc thesis, Skemman (University of Iceland repository). The author's full name is unverified. — [PDF](https://skemman.is/bitstream/1946/49123/6/MSc_Thesis_Eli_Prithvi-EO-2.0.pdf)
- **Details (snippets only):** The thesis fine-tuned with all 10 Sen4Map bands. Instead of upscaling, it chose a patch-embedding size that divides the 15×15-pixel input, which it says avoids training the patch embedding from scratch.
- **Prithvi: YES.**

**A9. Mine-specific Prithvi band study (see Q7)**
- Yadav, Zhai, Su (SIGSPATIAL 2026) benchmark Prithvi through TerraTorch on Sentinel-2 coal-mine segmentation with 3-, 4-, 6- and 15-band inputs. — [GitHub](https://github.com/pyaada/gscm-segmentation)

#### B. Spectrally flexible designs not applied to Prithvi (candidates to transplant)

**B1. DOFA: wavelength-conditioned dynamic hypernetwork**
- **Citation:** Xiong, Z., Wang, Y., Zhang, F., Stewart, A. J., Hanna, J., Borth, D., Papoutsis, I., Le Saux, B., et al. "Neural Plasticity-Inspired Multimodal Foundation Model for Earth Observation."
- **Date / venue / link:** arXiv:2403.15356; v1 22 Mar 2024, v3 15 Oct 2025; venue unverified. — [arXiv](https://arxiv.org/abs/2403.15356)
- **Method:** A hypernetwork generates the patch-embedding weights from each band's central wavelength. DOFA is pretrained continually on five sensors. DOFA+ uses "hybrid continual pretraining" with less compute.
- **Results:** The abstract claims state-of-the-art results across multiple tasks and generalisation to unseen modalities, but gives no numbers.
- **Prithvi: NO.** DOFA appears only as a competing model in the Prithvi comparisons in Q4 (flood benchmark, Prithvi-CAFE).
- **Code:** github.com/zhu-xlab/DOFA

**B2. Copernicus-FM: extended dynamic hypernetworks plus metadata**
- **Citation:** Wang, Y., Xiong, Z., Liu, C., Stewart, A. J., Dujardin, T., Bountos, N. I., Zavras, A., Gerken, F., et al. "Towards a Unified Copernicus Foundation Model for Earth Vision." ICCV 2025.
- **Date / link:** arXiv:2503.11849; v1 14 Mar 2025. — [arXiv](https://arxiv.org/abs/2503.11849)
- **Method, spectral bands:** Each band's central wavelength and bandwidth are Fourier-encoded and passed through an MLP and attention layers that output conv kernels and biases.
- **Method, non-spectral inputs (DEM, S5P):** A "variable hypernetwork" embeds each variable name with a frozen Llama 3.2 encoder.
- **Method, resolution:** Kernels are reshaped to a per-modality patch size, following FlexiViT.
- **Method, metadata:** GSD is converted to a patch area, which is Fourier-encoded together with location and time and added to the positional encodings. A learnable token replaces missing metadata, and metadata is dropped with p=0.7 during training.
- **Results:** — [arXiv HTML v3](https://arxiv.org/html/2503.11849v3)
  - Removing metadata cut EuroSAT-S1 accuracy from 81.0 to 56.9.
  - Copernicus-FM beat DOFA on all 15 Copernicus-Bench tasks, e.g., EuroSAT-S1 87.2 vs 81.7.
- **Prithvi: NO.**
- **Code:** github.com/zhu-xlab/Copernicus-FM

**B3. Panopticon: any-sensor patch embedding via channel cross-attention**
- **Citation:** Waldmann, L., Shah, A., Wang, Y., Lehmann, N., Stewart, A. J., Xiong, Z., Zhu, X. X., Bauer, S., et al. "Panopticon: Advancing Any-Sensor Foundation Models for Earth Observation." CVPR 2025 (EarthVision workshop proceedings, pp. 2204–2214).
- **Date / link:** arXiv:2503.10845; v1 13 Mar 2025. — [arXiv](https://arxiv.org/abs/2503.10845); [CVF](https://openaccess.thecvf.com/content/CVPR2025W/EarthVision/html/Waldmann_Panopticon_Advancing_Any-Sensor_Foundation_Models_for_Earth_Observation_CVPRW_2025_paper.html)
- **Method:**
  - Built on DINOv2.
  - Applies the same 2D conv to each channel, then a learned query cross-attends over the per-channel tokens.
  - Optical channels get sinusoidal encodings of their mean wavelength; SAR channels get learned mode embeddings.
  - Channels are subsampled during training, which acts like band dropout.
  - No GSD or time encoding. — [arXiv HTML](https://arxiv.org/html/2503.10845v2)
- **Results:** State of the art on GEO-Bench, especially for S1/S2, and better than other any-sensor models on unusual sensor configurations. No numbers were captured.
- **Prithvi: NO.**
- **Code:** github.com/Panopticon-FM/panopticon

**B4. SenPa-MAE: sensor-parameter (spectral response function) encoding**
- **Citation:** Prexl, J., Schmitt, M. "SenPa-MAE: Sensor Parameter Aware Masked Autoencoder for Multi-Satellite Self-Supervised Pretraining." GCPR 2024.
- **Date / link:** arXiv:2408.11000, 20 Aug 2024. — [arXiv](https://arxiv.org/abs/2408.11000)
- **Method:** A module encodes each band's sensor parameters, including its spectral response function, into the embeddings. A spectral-superposition augmentation diversifies the pretraining data.
- **Results:** The goal is cross-sensor training and sensor-independent inference; no numbers were captured.
- **Prithvi: NO.**
- **Code:** on GitHub per a search snippet; URL not captured.

**B5. SMARTIES: shared spectrum-aware projection**
- **Citation:** Sumbul, G., Xu, C., Dalsasso, E., Tuia, D. "SMARTIES: Spectrum-Aware Multi-Sensor Auto-Encoder for Remote Sensing Images."
- **Date / venue / link:** arXiv:2506.19585, 24 Jun 2025; venue unverified. — [arXiv](https://arxiv.org/abs/2506.19585)
- **Method:** Heterogeneous sensors are projected into a shared spectrum-aware space, so any combination of bands can be used in training and inference. Training uses cross-sensor token mixup.
- **Results:** Outperforms models with sensor-specific pretraining.
- **Prithvi: NO.**
- **Code:** gsumbul.github.io/SMARTIES

**B6. ChannelViT: per-channel tokens plus Hierarchical Channel Sampling (band dropout)**
- **Citation:** Bao, Y., Sivanandan, S., Karaletsos, T. "Channel Vision Transformers: An Image Is Worth 1 x 16 x 16 Words."
- **Date / venue / link:** arXiv:2309.16108, 28 Sep 2023; ICLR 2024 (venue unverified here). — [arXiv](https://arxiv.org/abs/2309.16108)
- **Method:** Builds patch tokens independently from each channel, adds learnable channel embeddings, and uses Hierarchical Channel Sampling (HCS) so the model stays robust when only some channels are present at test time.
- **Prithvi: NO.**

**B7. SatMAE: grouped bands with spectral encodings**
- **Citation:** Cong, Y., Khanna, S., Meng, C., Liu, P., Rozi, E., He, Y., Burke, M., Lobell, D. B., et al. "SatMAE: Pre-training Transformers for Temporal and Multi-Spectral Satellite Imagery." NeurIPS 2022.
- **Date / link:** arXiv:2207.08051. — [arXiv](https://arxiv.org/abs/2207.08051)
- **Method:** Encodes bands as groups with distinct spectral positional encodings, plus a temporal embedding.
- **Prithvi: NO.** SatMAE is one of the SPECTRA base models.

**B8. FlexiMo and Any-Optical-Model (AOM): channel and resolution flexibility**
- **FlexiMo citation:** Li, X., Li, C., Ghamisi, P., Hong, D. "FlexiMo: A Flexible Remote Sensing Foundation Model." arXiv:2503.23844, 31 Mar 2025. A co-author's LinkedIn lists IEEE TGRS (unverified). — [arXiv](https://arxiv.org/abs/2503.23844)
- **FlexiMo method:** A lightweight channel-adaptation module uses sensor spectral priors. A parameter-free alignment embedding handles resolution (see Q2).
- **AOM citation:** Li, X., Li, C., Hong, D. "Any-Optical-Model: A Universal Foundation Model for Optical Remote Sensing." AAAI 2026. arXiv:2512.17224. — [arXiv](https://arxiv.org/abs/2512.17224)
- **AOM method:** Targets arbitrary band layouts, missing bands, cross-sensor fusion and unseen GSDs.
- **Prithvi: NO** for both.

**B9. SpectralX: PEFT that adapts existing RSFMs to spectral imagery**
- **Citation:** Zhang, Y., Li, W., Zhang, M., Han, J., Tao, R., Liang, S. "SpectralX: Parameter-efficient Domain Generalization for Spectral Remote Sensing Foundation Models." *ISPRS J. Photogramm. Remote Sens.* (2026), doi:10.1016/j.isprsjprs.2026.06.008. arXiv:2508.01731. — [arXiv](https://arxiv.org/abs/2508.01731)
- **Method:** Two-stage adaptation:
  - Stage 1 is masked reconstruction with a "Hyper Tokenizer" and an attribute-oriented mixture of adapters.
  - Stage 2 is segmentation with an "Attribute-refined Adapter".
- **Base models:** which RSFMs were used is not stated in the abstract.
- **Prithvi: NO** (not stated).
- **Code:** promised at github.com/YuxiangZhang-BIT.

**B10. ExPLoRA: parameter-efficient extended self-supervised pretraining on the new domain**
- **Citation:** Khanna, S., Irgau, M., Lobell, D. B., Ermon, S. "ExPLoRA: Parameter-Efficient Extended Pre-Training to Adapt Vision Transformers under Domain Shifts." ICML 2025.
- **Date / link:** arXiv:2406.10973. — [arXiv](https://arxiv.org/abs/2406.10973)
- **Method:** Continues self-supervised pretraining on the target domain with PEFT before fine-tuning.
- **Prithvi: NO.**

**B11. Controlled comparison of spectrally flexible designs**
- **Citation:** Dias, P., Abebe, W., Potnis, A., Tsaris, A., Lu, D., Wang, X., Lunga, D. "Emerging Flexible Designs for Geospatial Multimodal Foundation Models."
- **Date / venue / link:** arXiv:2606.12595, 10 Jun 2026; preprint. — [arXiv](https://arxiv.org/abs/2606.12595)
- **Method:** An apples-to-apples comparison of flexible FM architectures across band configurations, with identical SSL pretraining and evaluation on GEO-Bench.
- **Prithvi:** not stated in the abstract.

#### C. Spectral indices as extra inputs, and band dropout
- **Prithvi-EO-2.0 itself used no vegetation indices;** baselines gained only marginally from them (A2). — [arXiv PDF](https://arxiv.org/pdf/2412.02732)
- **A Springer 2026 water-body segmentation paper with DeepLabV3+, not a foundation model,** reports a +15.26 pp gain from adding spectral indices as input channels. A "spectral consistency" loss term reduced performance by about 12 pp. Authors, journal name and exact setup are **unverified** (snippets). The paper is "Bridging Spectral Indices and Deep Learning: Domain Knowledge Integration for Accurate Water Body Segmentation", doi:10.1007/s41976-026-00290-3. — [Springer](https://link.springer.com/article/10.1007/s41976-026-00290-3)
- **A Swin-Transformer algal-bloom study** found that adding NDVI and FAI gave "only marginal changes" in overall accuracy (snippet, **unverified**). The paper is arXiv:2606.17242, "Landsat-Sentinel-2 Algal Bloom Mapping Using Vision Transformers". — [arXiv PDF](https://arxiv.org/pdf/2606.17242)
- **Band dropout and channel subsampling** appear only as pretraining regularisers in non-Prithvi models: ChannelViT's HCS (B6) and Panopticon's channel subsampling (B3). Prithvi-EO-2.0 applies dropout to metadata only: the TL embeddings are dropped with p=0.1. — [arXiv v3](https://arxiv.org/html/2412.02732v3)

### Inferences
- **Cheapest supported route for adding S2 red-edge (B5–B7), B8 and possibly B1/B9 to Prithvi-EO-2.0** is a learned adapter in front of the frozen 6-channel patch embedding, with the 6 HLS bands kept as an identity anchor:
  - SPECTRA's zero-initialised gated 1×1 residual, or
  - the landslide paper's shallow U-Net projection.
  - The evidence: +2.3 mIoU for 14 vs 6 bands with full tuning and +5.4 frozen (A4), and +2.88 mean for BRE (A3).
  - Plain MLP or linear projectors were neutral or harmful in both studies: −2.28 for SPECTRA's MLP projector, and 70.43 vs 71.30 for the fully tuned linear 14B adapter versus 6B.
- **TerraTorch's default Xavier-random initialisation of new patch-embedding channels is untested against zero-init or anchor-preserving designs** in any paper found. A near-zero or zero init (MAESTRO, reportedly; SPECTRA's zero residual) is the more conservative choice.
- **Band-to-slot mapping matters.** Shuffling the 6 HLS bands cost 5.6 mIoU frozen (A4). For S2 L2A input, B8A (narrow NIR) should be mapped to the HLS NIR slot, as HLS S30 does; Landslide4Sense had to substitute B8.
- **The 1–2 pp cost of restricting multi-band models to 6 bands (A7)** is a reasonable prior for the upside of red-edge for Prithvi on a land-surface task. That gain is modest relative to decoder and tuning choices (Q5).
- **Index channels (NDVI, ferric-iron or clay ratios) are an open question for Prithvi.** Results in the wider deep-learning literature are mixed, and Prithvi's authors argue the model does not need indices. Indices could be fed through the same adapter route, with an ablation.

### Gaps
- No paper compares TerraTorch's random init, zero init, mean-of-neighbouring-band init (e.g., initialising red-edge from the Red and NIR weights), and an adapter for Prithvi on the same task.
- No DOFA-style or Copernicus-FM-style wavelength hypernetwork has been grafted onto Prithvi weights, e.g., by distilling the Prithvi patch embedding into a hypernetwork.
- No study adds iron-oxide or clay-mineral ratio channels to any geospatial foundation model, Prithvi included.
- MAESTRO's exact initialisation of new channels sits in the supplement, which I could not access.
- GSCM band-ablation numbers are not yet public (Q7).

---

## Q2. Resolution adaptation: 30 m-pretrained models on 10 m imagery; GSD-aware encodings, upsampling, patch-size changes, SR front-ends. Results for Prithvi?

### Takeaway
Prithvi has been run on 10 m S2 and on sub-metre data mostly by resizing inputs to 224×224 with no GSD conditioning. Prithvi-EO-2.0 still did well on GEO-Bench tasks from 0.1 m to 15 m despite 30 m pretraining. No GSD-aware positional encoding, FlexiViT-style patch resizing or super-resolution front-end has been published for Prithvi; these exist only in other models (Scale-MAE, Copernicus-FM, FlexiMo, AnySat, AOM). Matching the pretraining input size and normalisation is a large, cheap win (Corley et al.). PANGAEA shows that downsampling high-resolution data to a "native" GSD hurts every model, Prithvi included.

### Cited Findings

**R1. Prithvi-EO-2.0: resizing as its resolution strategy** (citation at A2)
- **Prithvi: YES.**
- **GEO-Bench:** All images were "uniformly resized to 224 × 224 pixels". The model "showed good performance on high-resolution tasks, despite being pretrained only with 30 m data", e.g., the drone-based m-NeonTree and m-nz-cattle tasks. — [arXiv v3](https://arxiv.org/html/2412.02732v3)
- **Sen4Map:** 15×15 crops were upscaled to 224×224 so the patch size stayed the same and the patch embedding did not have to be retrained. — [arXiv PDF](https://arxiv.org/pdf/2412.02732)
- **Landslide4Sense:** inputs were upsampled to 224×224.
- **Limitations:** Per-dataset high-resolution scores appear only in figures.

**R2. PANGAEA benchmark: resize/crop protocol and a resolution-matching ablation**
- **Citation:** Marsocci, V., Jia, Y., Le Bellier, G., Kerekes, D., Zeng, L., Hafner, S., Gerard, S., Brune, E., et al. "PANGAEA: A Global and Inclusive Benchmark for Geospatial Foundation Models."
- **Date / venue / link:** arXiv:2412.04204; v1 5 Dec 2024, v2 30 Apr 2025; preprint. — [arXiv](https://arxiv.org/abs/2412.04204)
- **Prithvi: YES**, as an evaluated model. The fetched text did not state the version; it is likely EO-1.0 (unverified).
- **Method:** Larger images are cropped and smaller ones resized to each model's input size, with sliding-window inference.
- **Resolution ablation:** Downsampling FiveBillionPixels from 2 m hurt all models. Prithvi fell from 46.81 to 30.99 mIoU and CROMA from 51.83 to 21.10. — [arXiv HTML v2](https://arxiv.org/html/2412.04204v2)
- **Code:** github.com/VMarsocci/pangaea-bench

**R3. Resizing and normalisation matter**
- **Citation:** Corley, I., Robinson, C., Dodhia, R., Lavista Ferres, J. M., Najafirad, P. "Revisiting pre-trained remote sensing model benchmarks: resizing and normalization matters."
- **Date / venue / link:** arXiv:2305.13456, 22 May 2023; later venue unverified. — [arXiv](https://arxiv.org/abs/2305.13456)
- **Finding:** Matching the pretraining image size and normalisation gave +32.28 overall accuracy on So2Sat (random split) and +11.16 on EuroSAT, using ImageNet-pretrained models.
- **Prithvi: NO**, but the same logic underlies Prithvi-EO-2.0's resize-to-224 protocol.

**R4. Prithvi-EO-1.0 on 10 m S2 flood data**
- **Citation:** Li, W., Lee, H., Wang, S., Hsu, C.-Y., Arundel, S. T. "Assessment of a new GeoAI foundation model for flood inundation mapping." 6th ACM SIGSPATIAL GeoAI Workshop (2023), doi:10.1145/3615886.3627747. arXiv:2309.14500. — [arXiv](https://arxiv.org/abs/2309.14500)
- **Prithvi: YES.**
- **Method:** Evaluates Prithvi's predictability, generalisability and transferability on Sen1Floods11 against CNN and ViT baselines.
- **Results:** no numbers were captured.

**R5. Scale-MAE: GSD-scaled positional encoding**
- **Citation:** Reed, C. J., Gupta, R., Li, S., Brockman, S., Funk, C., Clipp, B., Keutzer, K., Candido, S., et al. "Scale-MAE: A Scale-Aware Masked Autoencoder for Multiscale Geospatial Representation Learning." ICCV 2023.
- **Date / link:** arXiv:2212.14532. — [arXiv](https://arxiv.org/abs/2212.14532)
- **Method:** "The area of the Earth covered by the image determines the scale of the ViT positional encoding", combined with band-pass multi-scale reconstruction.
- **Prithvi: NO.** ScaleMAE is a separate base model in SPECTRA (A3).

**R6. FlexiViT: one model for all patch sizes**
- **Citation:** Beyer, L., Izmailov, P., Kolesnikov, A., Caron, M., Kornblith, S., Zhai, X., Minderer, M., Tschannen, M., et al. CVPR 2023.
- **Date / link:** arXiv:2212.08013. — [arXiv](https://arxiv.org/abs/2212.08013)
- **Method:** Randomising the patch size during training yields weights that work across patch sizes.
- **Prithvi: NO.** Copernicus-FM reuses the kernel-reshaping idea (B2).
- **Code:** github.com/google-research/big_vision

**R7. Copernicus-FM: per-modality patch size and GSD as patch-area metadata** (B2)
- **Method:** GSD does not enter the kernel directly; it is converted to a patch area in km² and fed in as metadata.
- **Results:** Metadata gave the largest gain in the ablation (EuroSAT-RGB 65.8 → 78.5). — [arXiv HTML v3](https://arxiv.org/html/2503.11849v3)
- **Prithvi: NO.**

**R8. FlexiMo: parameter-free alignment embedding** (B8)
- **Method:** Recalibrates patch embeddings to each input's resolution and size "without requiring modifications to the underlying network architecture". — [arXiv](https://arxiv.org/abs/2503.23844)
- **Prithvi: NO.**

**R9. AnySat: scale-adaptive spatial encoders under JEPA**
- **Citation:** Astruc, G., Gonthier, N., Mallet, C., Landrieu, L. "AnySat: One Earth Observation Model for Many Resolutions, Scales, and Modalities."
- **Date / venue / link:** arXiv:2412.14123, 18 Dec 2024; CVPR 2025 (venue unverified here). — [arXiv](https://arxiv.org/abs/2412.14123)
- **Method:** Trained on GeoPlex, which covers 11 sensors.
- **Prithvi: NO.**

**R10. Super-resolution front-ends: no Prithvi study**
- **Sen4x** ("Beyond Pretty Pictures", arXiv:2505.24799): super-resolution "noticeably improved" a SATLAS-based land-cover segmentation in Hanoi. Large homogeneous classes work adequately even at low resolution (snippet, **unverified**). — [arXiv](https://arxiv.org/html/2505.24799v2)
- **A 2026 Geomatics evaluation** argues that SR value depends on the derived product and that SR outputs should not be treated as sub-pixel observations (snippet, **unverified**). It is "Evaluating Sentinel-2 Super-Resolution for Geospatial Information Extraction: A Spectral and Thematic Assessment", doi:10.3390/geomatics6050097. — [MDPI](https://doi.org/10.3390/geomatics6050097)

**R11. Mining-relevant resolution evidence (not peer-reviewed)**
- **Source:** Earth Genome's Amazon Mining Watch blog (Aug 2026).
- **Findings:** 10 m data blurs the features that distinguish small mines from forest clearings. Their production system is a CNN ensemble on S2 followed by SAM2 delineation. They also tested foundation-model embeddings with probes. — [Earth Genome blog](https://www.earthgenome.org/blog/amazon-mining-watch-august-2026-update)

### Inferences
- **Feeding 10 m S2 to Prithvi without GSD conditioning is standard practice** (Sen1Floods11 throughout Q4 and Q5) and works. The 3× GSD gap mostly changes the apparent object scale.
- **Resizing chips to 224 is the established Prithvi recipe.** For a mine task, any change of chip size or upsampling factor should be evaluated as a hyperparameter, given the large swings reported by Corley et al. and PANGAEA.
- **For small artisanal mines, the 10 m limit is a real ceiling** (R11). An SR front-end is unproven for geospatial foundation models, while running Prithvi on resized high-resolution imagery is proven (R1).

### Gaps
- No published GSD-aware positional encoding, Scale-MAE-style continued pretraining, FlexiViT patch-resize, or SR-then-Prithvi experiment exists for Prithvi-EO-1.0 or 2.0.
- I found no direct comparison of Prithvi on 10 m data resampled to 30 m against native 10 m data.

---

## Q3. Temporal: multi-temporal strategies, temporal encoders and pooling, change-aware fine-tuning, seasonal composites; Prithvi-EO-2.0 TL embeddings, and whether they help

### Takeaway
Prithvi is natively multi-temporal: its patch embedding covers T frames, and Prithvi-EO-2.0 adds optional temporal+location (TL) embeddings. The measured TL gains are small: 0 to +0.7 mIoU on Sen1Floods11 and wildfire (the 600M wildfire result is a tie), mixed for GPP, and essentially none in the IBM/ETH PEFT study (68.32 vs 68.14). That study recommends fine-tuning without metadata. More timesteps help some tasks:
- PASTIS with 20 frames roughly matches U-TAE.
- AGB with 12 frames beats 4 frames but stays below the baseline.

For aggregating single-date features, L-TAE beats linear mapping for Prithvi in PANGAEA. Change-aware Prithvi work so far is limited to Siamese shared encoders. Mining benchmarks show that short-interval change is hard (one-year F1 about 0.3) and that full-trajectory inference (TRACE-Net) cuts flicker sharply. That inference has not yet been tried with Prithvi.

### Cited Findings

**T1. Prithvi-EO-2.0: TL embeddings and multi-temporal results** (citation at A2)
- **Prithvi: YES.**
- **Mechanism:** The latitude and longitude of the sample centre plus each image's year and day-of-year go through 1D sin/cos encodings. These are added to the tokens through learned weighted sums. Metadata is dropped with p=0.1 during pretraining. — [arXiv v3](https://arxiv.org/html/2412.02732v3)
- **TL results (non-TL vs TL):**
  - Sen1Floods11 mIoU: 89.7 vs 90.0 (300M) and 89.9 vs 90.3 (600M)
  - Wildfire mIoU: 88.6 vs 89.3 (300M) and 90.5 vs 90.5 (600M)
  - GPP R², 600M, years 2018/2019/2020/2021: 0.75/0.77/0.80/0.70 without TL vs 0.88/0.80/0.83/0.74 with TL
  - GPP R², 300M: mixed
  - GEO-Bench: TL models "had a higher overall performance".
- **Multi-temporal results:**
  - US crop (3 frames): 50.7 mIoU (600M) vs 42.6 (U-Net).
  - PASTIS (20 frames, L-TAE + UPerNet): 53.4 vs U-TAE 52.9.
  - Burn intensity (pre/during/post): 31.2 vs 26.3 for U-Net.
  - Sen4Map used 12 frames, although pretraining used 4.
  - AGB: RMSE improved from 35.47 (4 frames) to 33.40 (12 frames), but the baseline reached 27.49.

**T2. Fine-tune Smarter (PEFT study): metadata ablation** (citation at D1)
- **Prithvi: YES.**
- **Finding:** Using metadata in both pretraining and fine-tuning gave 68.32 mean mIoU vs 68.14 without. The abstract recommends "fine-tuning without metadata". — [arXiv v2](https://arxiv.org/html/2504.17397v2)

**T3. PANGAEA: temporal aggregation for Prithvi** (citation at R2)
- **Prithvi: YES.**
- **Method:** Prithvi handles time "within its patch embedding". Uni-temporal models are aggregated with either a linear mapping or L-TAE. Bi-temporal change detection uses a shared encoder with concatenated features.
- **Results (Prithvi, linear → L-TAE):**
  - PASTIS-R: 27.40 → 33.93 mIoU
  - Crop Type Mapping-SS: 39.92 → 43.07
  - DynamicEarthNet: 28.42 → 27.86 — [arXiv HTML v2](https://arxiv.org/html/2412.04204v2)

**T4. TerraTorch TemporalWrapper**
- **Method:** Wraps non-temporal backbones and pools in latent space over [B, C, T, H, W] input. Pooling options include "mean", "concat" (requires `n_timestamps`) and "diff" (requires exactly two subsets).
- **Config:** The YAML keys are `backbone_use_temporal` and `backbone_temporal_pooling`.
- **Prithvi:** Prithvi is described as a natively temporal backbone, so the wrapper is aimed at other models. — [TerraTorch docs](https://terrastackai.github.io/terratorch/1.2.1/guide/temporal_wrapper)

**T5. MAESTRO: early vs late temporal fusion** (citation at A5)
- **Finding:** Early multitemporal fusion beats late fusion by +2–3% on TreeSatAI-TS and PASTIS-HD, and by +1% on FLAIR-HUB.
- **Prithvi: BASELINE.** Prithvi-EO-2.0's weaker cross-dataset transfer is attributed to temporal and spectral configuration shift. — [arXiv HTML v2](https://arxiv.org/html/2508.10894v2)

**T6. Agriculture benchmark: Siamese Prithvi for change detection**
- **Citation:** Shang, Z., Das, S., Eldawy, A. "Benchmarking Geospatial Foundation Models for Agriculture Applications."
- **Date / venue / link:** arXiv:2606.29664, 29 Jun 2026; submitted to ACM SIGSPATIAL 2026. — [arXiv](https://arxiv.org/abs/2606.29664)
- **Prithvi: YES.**
- **Method:** Compares Prithvi, SpectralGPT and SatMAE on multi-temporal crop segmentation and bitemporal change detection, with train, validation and test assigned to different US states.
- **Results:** All three models "degrade sharply under regional distribution shift". The change-detection setup is a shared-weight Siamese encoder with an FPN-style head, and Prithvi's change-detection F1 was above 83 in Minnesota (snippet, **unverified**). — [arXiv HTML](https://arxiv.org/html/2606.29664)

**T7. Community Siamese Prithvi project (not peer-reviewed)**
- **Source:** PrithviWetlandBurn on GitHub.
- **Results:** Siamese with partial fine-tuning of the last 4 blocks reached test F1 0.9559, vs 0.9479 with LoRA and 0.9452 with a frozen encoder. Single event split; self-reported. — [GitHub](https://github.com/reimanrey93/PrithviWetlandBurn)

**T8. EuroMineNet: multitemporal S2 mining benchmark (no geospatial foundation models tested)**
- **Citation:** Yu, W., Nwazelibe, V., Ma, X., Zhang, X., Gloaguen, R., Zhu, X. X., Ghamisi, P. "EuroMineNet: A Multitemporal Sentinel-2 Benchmark for Spatiotemporal Mining Footprint Analysis in the European Union (2015-2024)."
- **Date / venue / link:** arXiv:2510.14661, 16 Oct 2025; preprint. — [arXiv](https://arxiv.org/abs/2510.14661)
- **Data:** 133 EU mine sites with annual labels. Ten S2 bands (B1, B9 and B10 excluded; 20 m bands resampled to 10 m), 160×160 patches. Mining footprint covers about 18–20% of pixels.
- **Results:** — [arXiv HTML](https://arxiv.org/html/2510.14661v1)
  - Best segmentation model: UperNet (Swin-T-B), with F1 0.8558.
  - Best change-detection model: TFI-GR, with overall F1 0.5119.
  - One-year-interval F1 is about 0.3.
  - Per-year segmentation flickers across years.
- **Prithvi: NO.** None of Prithvi, SatMAE, DOFA, CROMA or TerraMind was included.
- **Code:** github.com/EricYu97/EuroMineNet

**T9. MineNetTrace / TRACE-Net: trajectory inference for mine monitoring**
- **Citation:** Yu, W., Nwazelibe, V., Thiele, S., Gloaguen, R., Ghamisi, P. "MineNetTrace: A trajectory inference approach and Sentinel-2 benchmark for global mine monitoring."
- **Date / venue / link:** arXiv:2611.37858, 27 Nov 2026; preprint. — [arXiv](https://arxiv.org/abs/2611.37858)
- **Data:** 25 mines, 205 S2 acquisitions, 6 classes (pit, rock storage, tailings, infrastructure, water).
- **Results:**
  - One-year false changes fall "nearly fourteenfold", and the pixel flip rate drops from 3.1% to 0.6%.
  - The trajectory inference improves other semantic change-detection architectures "without retraining".
  - It doubles one-year change F1 on EuroMineNet.
- **Prithvi: NO**, although the method is architecture-agnostic.

**T10. TerraFlow: multimodal, multitemporal objectives**
- **Citation:** Puriy, N., Jakubik, J., Blumenstiel, B., Schindler, K. "TerraFlow: Multimodal, Multitemporal Representation Learning for Earth Observation."
- **Date / venue / link:** arXiv:2603.12762, 13 Mar 2026; preprint. — [arXiv](https://arxiv.org/abs/2603.12762)
- **Results:** Outperforms state-of-the-art foundation models on all temporal tasks of GEO-Bench-2, by "up to 50% in F1".
- **Prithvi:** the abstract does not say whether TerraFlow builds on Prithvi (unverified).

**T11. TESSERA: pixel-wise S1/S2 time-series embeddings**
- **Citation:** Feng, Z., Atzberger, C., Jaffer, S., Knezevic, J., Sormunen, S., Young, R., Lisaius, M. C., Immitzer, M., et al. "TESSERA: Temporal Embeddings of Surface Spectra for Earth Representation and Analysis."
- **Date / venue / link:** arXiv:2506.20380; v7 Apr 2026; preprint. — [arXiv](https://arxiv.org/abs/2506.20380)
- **Method:** Barlow Twins with sparse temporal sampling. Releases global annual 10 m int8 embeddings.
- **Prithvi: NO.**
- **Code:** github.com/ucam-eo/tessera

**T12. Presto: pixel time-series transformer**
- **Citation:** Tseng, G., Cartuyvels, R., Zvonkov, I., Purohit, M., Rolnick, D., Kerner, H. "Lightweight, Pre-trained Transformers for Remote Sensing Timeseries."
- **Date / link:** arXiv:2304.14065. — [arXiv](https://arxiv.org/abs/2304.14065)
- **Prithvi: NO.** Presto is used against a Prithvi baseline in Q4 (M7).

### Inferences
- **For a mine-detection task, TL embeddings are unlikely to be a lever worth more than about 0.5 mIoU**, based on T1 and T2. They may add geographic shortcut risk; the PEFT study found geographic hold-out gaps of about 7–8 pp.
- **Mines are persistent features, so a single-date or composite model may suffice for footprint mapping.** For new-mine or expansion detection, two options are supported by evidence:
  - Prithvi's native multi-frame input, or L-TAE aggregation (T3).
  - Per-date Prithvi segmentation followed by trajectory inference (T9), which needs no retraining.
- **Seasonal composites:** I found no study comparing composites against raw time series on Prithvi.

### Gaps
- No published evaluation of Prithvi-EO-2.0 on EuroMineNet or MineNetTrace.
- No study isolates TL-embedding benefit on a mining or geology task.
- No change-aware fine-tuning (e.g., change-contrastive objectives) on Prithvi was found beyond Siamese shared encoders.

---

## Q4. Multimodal fusion: adding SAR, DEM/slope, geology rasters or hyperspectral data to Prithvi or similar GFMs; early vs late fusion; adapters

### Takeaway
Prithvi is optical-only. Published "fusion" with Prithvi takes five forms:
1. **Early channel stacking through a learned adapter:** DEM and slope gave the best landslide configuration, while S1 added to S2 gave no gain for AGB.
2. **Running Prithvi directly on S1:** it led a flood benchmark on S1 and was competitive with LoRA on sea ice.
3. **A parallel CNN branch with multi-scale attention fusion:** Prithvi-CAFE, +0.9 IoU on Sen1Floods11 and about +9 IoU on a hold-out site.
4. **Feature-level ensembling** with other foundation models.
5. **Hyperspectral routes:** distilling Prithvi into an EnMAP student (HyperKD), or reducing hyperspectral data to 6 bands.

Natively multimodal models (TerraMind, Copernicus-FM, Galileo, CROMA, DOFA, AnySat, SkySense) are alternatives. MAESTRO finds that early fusion helps only among similar modalities and hurts across dissimilar ones. No study fuses geology rasters with Prithvi.

### Cited Findings

**M1. Prithvi-EO-2.0: S1 stacked with S2 for biomass**
- **Prithvi: YES.**
- **Finding:** The 11-band S2+S1 configuration "did not result in increased performance". It appears to be channel stacking, but that is unverified. — [arXiv v3](https://arxiv.org/html/2412.02732v3)

**M2. Landslide: DEM and slope through the input adapter** (A4)
- **Prithvi: YES.**
- **Finding:** The 14-band configuration (S2, DEM, slope) was the best configuration overall: 73.62 mIoU fully tuned and 71.64 frozen. A 6-band set including DEM (MI-6b) reached 70.64 frozen, vs 66.21 for 6B HLS. — [arXiv HTML](https://arxiv.org/html/2511.04474v1)

**M3. SPECTRA on Landslide4Sense (14 channels including DEM)** (A3)
- **Prithvi: YES.** BRE routes DEM into Prithvi through the gated residual. — [arXiv](https://arxiv.org/html/2608.01751v1)

**M4. Prithvi-CAFE: Complementary Adaptive Fusion Encoder**
- **Citation:** Kaushik, S., Maurya, L., Tellman, B. "Prithvi-Complimentary Adaptive Fusion Encoder (CAFE): unlocking full-potential for flood inundation mapping." CV4EO Workshop at WACV 2026.
- **Date / link:** arXiv:2601.02315, 5 Jan 2026. — [arXiv](https://arxiv.org/abs/2601.02315)
- **Prithvi: YES.**
- **Method:** Adapters in Prithvi plus a parallel CNN residual branch with Convolutional Attention Modules. The two streams are combined by multi-scale, multi-level attention fusion (M2FAF).
- **Results:**
  - Sen1Floods11 IoU: 83.41 vs Prithvi 82.50, TerraMind 82.90, DOFA 81.54, SpectralGPT 81.02.
  - Hold-out site: 81.37 vs U-Net 70.57 and Prithvi 72.42.
  - FloodPlanet: 64.70 vs U-Net 60.14, TerraMind 62.33, DOFA 59.15, Prithvi 2.0 61.91.
  - Trainable parameters fall from about 650M to 45.5M (snippet, **unverified**).
- **Limitations:** Evaluated on flood mapping only.
- **Code:** github.com/Sk-2103/Prithvi-CAFE — [arXiv HTML](https://arxiv.org/html/2601.02315v1)

**M5. Flood mapping across S1, S2 and PlanetScope with several geospatial foundation models**
- **Citation:** Kaushik, S., Maurya, L., Tellman, E., Zhang, Z. "Assessing the value of Geo-Foundational Models for Flood Inundation Mapping: Benchmarking models for Sentinel-1, Sentinel-2, and Planetscope for end-users." *IEEE JSTARS* (2026), doi:10.1109/JSTARS.2026.3656855. arXiv:2511.01990. — [arXiv](https://arxiv.org/abs/2511.01990)
- **Prithvi: YES** (Prithvi 2.0 and "UViT, a Prithvi variant").
- **Results:**
  - Prithvi led on S1 (0.57 mIoU). Clay led on S2 (0.70) and PlanetScope (0.79).
  - Leave-one-region-out, Prithvi scored 0.70, 0.64 and 0.49 on PlanetScope, S2 and S1, versus Clay at 0.72, 0.66 and 0.51.
  - Few-shot PlanetScope with 5 images: Clay 0.64, Prithvi 0.24, DOFA 0.35.
  - Clay (26M parameters) is about 3× faster than Prithvi (650M).
- **Note:** Prithvi needs appropriate "backbone bands" selected during fine-tuning (snippet). — [arXiv PDF](https://arxiv.org/pdf/2511.01990)

**M6. Ice-FMBench: Prithvi on S1 SAR sea ice**
- **Citation:** Alkaee Taleghan, S., Karimzadeh, M., Barrett, A. P., Meier, W. N., Banaei-Kashani, F. "Ice-FMBench: A Foundation Model Benchmark for Sea Ice Type Segmentation." ACM SIGSPATIAL PoIDS 2025, doi:10.1145/3764922.3771202. arXiv:2503.22516; v1 28 Mar 2025 under the title "Assessing Foundation Models for Sea Ice Type Segmentation in Sentinel-1 SAR Imagery". — [arXiv](https://arxiv.org/abs/2503.22516)
- **Prithvi: YES.**
- **Results (v1; may differ in v2):** Prithvi-600M with LoRA reached F1 0.747 vs U-Net 0.733 and DeepLabV3 0.714, using 3-channel inputs. Full fine-tuning degraded Prithvi-600M. — [arXiv v1 HTML](https://arxiv.org/html/2503.22516v1)

**M7. Presto for flood mapping with S1, S2 or both**
- **Citation:** Tanaka, T., Tsutsumida, N. "Sensor-Adaptive Flood Mapping with Pre-trained Multi-Modal Transformers across SAR and Multispectral Modalities."
- **Date / venue / link:** arXiv:2509.23035, 27 Sep 2025; preprint. — [arXiv](https://arxiv.org/abs/2509.23035)
- **Prithvi: BASELINE** (Prithvi-100M).
- **Results:** SAR+MS F1 0.896 / mIoU 0.886; MS-only F1 0.893; SAR-only F1 0.718. Presto (about 0.4M parameters) outperformed the Prithvi-100M baseline.

**M8. HyperKD: Prithvi as teacher for an EnMAP student**
- **Citation:** Matin, A., Faruk, T. B., Pallickara, S., Pallickara, S. L. "HyperKD: Distilling Cross-Spectral Knowledge in Masked Autoencoders via Inverse Domain Shift with Spatial-Aware Masking and Specialized Loss." To appear in IEEE DSAA 2025 (per the arXiv HTML header).
- **Date / link:** arXiv:2508.09453, 13 Aug 2025. — [arXiv](https://arxiv.org/abs/2508.09453); [arXiv HTML](https://arxiv.org/html/2508.09453)
- **Prithvi: YES** (Prithvi-100M as teacher).
- **Method:** Spectral-range-based channel alignment, spatial-feature-guided masking, and a loss tailored to hyperspectral imagery.
- **Results:** Better reconstruction and downstream performance on land cover, crop type and soil organic carbon. The student uses 218 EnMAP bands with a California focus (snippet, **unverified**).

**M9. Prithvi-EO-1.0 adapted to hyperspectral crop mapping**
- **Citation:** Bourriz, M., et al. "How Effective Are Foundation Models for Crop Type Mapping Using Hyperspectral ..." ISPRS Archives XLVIII-4/W17-2025, p. 69 (2026). The full title and co-authors are unverified. — [ISPRS Archives](https://isprs-archives.copernicus.org/articles/XLVIII-4-W17-2025/69/2026/)
- **Prithvi: YES (EO-1.0).**
- **Method and results (snippets, unverified):** The hyperspectral cube was reduced to six bands matching Prithvi-EO-1.0's input, on Indian Pines. Accuracy reached up to 97% OA.

**M10. Hyperspectral foundation-model benchmark that excludes Prithvi**
- **Citation:** Elbarz, W., Bourriz, M., Hajji, H., Ait Abdelali, H., Bourzeix, F. "Benchmarking foundation models for hyperspectral image classification: Application to cereal crop type mapping."
- **Date / venue / link:** arXiv:2510.11576, 13 Oct 2025; under review at WHISPERS. — [arXiv](https://arxiv.org/abs/2510.11576)
- **Prithvi: NO.** Multispectral-only models such as Prithvi 2.0 were excluded.
- **Results (OA):** HyperSIGMA 34.5%, DOFA 62.6%, SpectralEarth-pretrained ViT 93.5%.

**M11. SpectralEarth: EnMAP pretraining dataset and models**
- **Citation:** Braham, N. A. A., Albrecht, C. M., Mairal, J., Chanussot, J., Wang, Y., Zhu, X. X. *IEEE JSTARS* (2025), doi:10.1109/JSTARS.2025.3581451. arXiv:2408.08447. — [arXiv](https://arxiv.org/abs/2408.08447)
- **Data:** 538,974 patches from 415,153 locations.
- **Prithvi: NO.**

**M12. TerraMind: IBM/ESA any-to-any multimodal model**
- **Citation:** Jakubik, J., Yang, F., Blumenstiel, B., Scheurer, E., Sedona, R., Maurogiovanni, S., Bosmans, J., Dionelis, N., et al. "TerraMind: Large-Scale Generative Multimodality for Earth Observation." ICCV 2025.
- **Date / link:** arXiv:2504.11171. — [arXiv](https://arxiv.org/abs/2504.11171)
- **Method:** Nine modalities, dual-scale early fusion, and "Thinking-in-Modalities", which generates extra modalities at fine-tuning and inference time.
- **Results vs Prithvi:** In the landslide benchmark, TerraMind-base scored 69.77 vs Prithvi-EO-2.0-300M at 71.30 mIoU. — [arXiv HTML](https://arxiv.org/html/2511.04474v1)
- **Prithvi: NO** (separate model).

**M13. MAESTRO: fusion-strategy findings** (A5)
- Early fusion among similar modalities gives a modest benefit.
- Early fusion across dissimilar modalities causes a significant drop, and grouping all modalities together "performs worst on all three datasets". — [arXiv HTML v2](https://arxiv.org/html/2508.10894v2)

**M14. Foundation-model composition: feature-level ensembling**
- **Citation:** Chuc, M. D. "Towards Scalable and Generalizable Earth Observation Data Mining via Foundation Model Composition."
- **Date / venue / link:** arXiv:2506.20174, 25 Jun 2025; preprint. — [arXiv](https://arxiv.org/abs/2506.20174)
- **Prithvi: YES** (among composed models).
- **Results:** Feature-level ensembles of smaller pretrained models (Prithvi, Hiera, DOFA and others) match or exceed larger models on 11 GEO-Bench datasets. Knowledge distillation is proposed for deployment.

**M15. Natively multimodal alternatives (none applied to Prithvi)**
- **CROMA:** radar–optical contrastive MAE (Fuller, Millard, Green; NeurIPS 2023; arXiv:2311.00566). — [arXiv](https://arxiv.org/abs/2311.00566)
- **Galileo:** optical, SAR, elevation, weather and pseudo-labels with global/local contrastive losses (Tseng et al.; arXiv:2502.09356; venue unverified). — [arXiv](https://arxiv.org/abs/2502.09356)
- **SkySense:** factorised multimodal spatiotemporal encoder over optical and SAR sequences (Guo et al.; CVPR 2024; arXiv:2312.10115). — [arXiv](https://arxiv.org/abs/2312.10115)
- **MMEarth:** multi-pretext MAE with 1.2M locations (Nedungadi et al.; ECCV 2024; arXiv:2405.02771). — [arXiv](https://arxiv.org/abs/2405.02771)
- **Copernicus-FM:** brings in DEM through a variable hypernetwork (B2).
- **DOFA:** see B1.

**M16. Geology and mineral-prospectivity foundation-model work**
- **Citation:** Daruna, A., Zadorozhnyy, V., Lukoczki, G., Chiu, H.-P. "GFM4MPM: Towards Geospatial Foundation Models for Mineral Prospectivity Mapping."
- **Date / venue / link:** arXiv:2406.12756, 18 Jun 2024; preprint. — [arXiv](https://arxiv.org/abs/2406.12756)
- **Method:** Masked-image-modelling pretraining of a backbone on unlabeled multimodal geospatial rasters, followed by prospectivity classification with few positive labels.
- **Prithvi: NO.**

**M17. Injecting global geospatial embeddings into a high-resolution encoder (late fusion)**
- **Citation:** Lyu, J., et al. "Structure-Semantic Decoupled Modulation of Global Geospatial Embeddings for High-Resolution Remote Sensing Mapping."
- **Date / venue / link:** arXiv:2604.19591, Apr 2026; preprint. — [arXiv](https://arxiv.org/abs/2604.19591)
- **Method:** Two injection paths: structural priors into self-attention, and semantic injection.
- **Prithvi:** not stated.

### Inferences
- **For mine detection, the best Prithvi-specific precedent for adding DEM and slope** (pits, waste dumps, tailings dams) is the landslide adapter approach (M2/A4) or SPECTRA's BRE (M3). Both are early fusion through a learned layer feeding the frozen 6-channel embedding.
- **S1 stacked into Prithvi has not helped in the one IBM test (M1).** MAESTRO's results (M13) suggest SAR should go through a separate branch or late fusion rather than raw channel stacking.
- **A Prithvi-CAFE-style parallel CNN branch (M4)** is the strongest published architecture-side fix for Prithvi's weak local detail. It could also act as the entry point for extra modalities.
- **Hyperspectral data (EnMAP, EMIT, PRISMA) cannot be fed to Prithvi natively.** The existing options are band reduction to 6 bands (M9, unverified), distillation (M8), or a native hyperspectral foundation model (M10/M11).

### Gaps
- No paper fuses geology rasters (lithology or structural maps) or geophysics with Prithvi.
- No paper feeds EMIT or PRISMA to Prithvi.
- No controlled early vs late fusion comparison exists for Prithvi with S1.
- How M5 and M6 mapped the 1–3 SAR channels into Prithvi's 6-band embedding is unverified.

---

## Q5. Decoder/head design and losses for segmentation and classification on geospatial foundation models (UPerNet, UNet, FPN, attention pooling; class-imbalance; physics/knowledge losses)

### Takeaway
For Prithvi-EO-2.0, the best-supported recipe is LoRA with a UNet decoder:
- LoRA roughly matches full fine-tuning (68.02 vs 68.14 mean mIoU), uses about 27% less memory, and generalises better to held-out regions (87.57 vs 82.07 on Sen1Floods11).
- UNet ranked in the top two decoders for every backbone in the IBM/ETH PEFT study.
- UPerNet underperformed in most PEFT settings, even though it is the default in the Prithvi-EO-2.0 paper and in PANGAEA.

Multi-scale necks help with local detail and detection: ViT-Adapter necks and Prithvi-CAFE's CNN branch. Class imbalance on Prithvi has been handled with weighted cross-entropy (2:8) plus Lovász, with focal loss also tested. I found no Prithvi-specific Dice or Tversky study and no physics-guided fine-tuning loss on Prithvi.

### Cited Findings

**D1. Fine-tune Smarter, Not Harder: PEFT and decoders for geospatial foundation models**
- **Citation:** Marti Escofet, F., Blumenstiel, B., Scheibenreif, L., Fraccaro, P., Schindler, K. (IBM Research Europe and ETH Zurich). "Fine-tune Smarter, Not Harder: Parameter-Efficient Fine-Tuning for Geospatial Foundation Models."
- **Date / venue / link:** arXiv:2504.17397; v2 13 Jun 2025; preprint. — [arXiv v2](https://arxiv.org/html/2504.17397v2)
- **Prithvi: YES** (Prithvi 1.0 100M; Prithvi 2.0 300M with and without TL).
- **Method:** Compares LoRA, VPT and ViT-Adapter with Linear, FCN, UperNet and UNet decoders. Datasets: Sen1Floods11, Burn Scars, reBEN-7k, m-Cashew, m-SA-Crop.
- **Results, Prithvi 2.0 mean mIoU:** full fine-tuning 68.14, LoRA 68.02, ViT-Adapter 65.75, VPT 64.24, linear probe 51.55. A randomly initialised UNet scored 66.30.
- **Results, Prithvi 1.0:** full fine-tuning 64.03, LoRA 58.77.
- **Memory:** 15.1 GB (full) vs 11.0 GB (LoRA).
- **Geographic hold-out, Sen1Floods11:** full fine-tuning fell from 90.13 to 82.07, LoRA from 90.04 to 87.57.
- **Decoders:**
  - UNet "ranking within the top two across all architectures".
  - FCN was best for Prithvi 2.0.
  - UperNet underperformed in most settings.
- **Recommendation:** UNet decoders and no metadata.
- **Limitations:** Only the 300M size of Prithvi 2.0 was tested. Geographic generalisation "remains an open challenge".
- **Code:** github.com/IBM/peft-geofm. It adds LoRA, VPT and ViT-Adapter to TerraTorch, with LoRA applied to the combined qkv projection of the timm Prithvi encoder (snippet). — [GitHub](https://github.com/IBM/peft-geofm)

**D2. Prithvi-EO-2.0: heads and losses per task** (A2) — [arXiv v3](https://arxiv.org/html/2412.02732v3)
- Flood and wildfire: UPerNet with cross-entropy.
- Burn intensity: UPerNet with LoRA and weighted cross-entropy.
- Landslide: 4 deconvolution layers plus 2 convolution layers, with weighted cross-entropy (2:8) and Lovász loss.
- US crop: a simple conv decoder with weighted cross-entropy.
- PASTIS: L-TAE, then UPerNet.
- AGB: FCN with a regression head.
- GPP: frozen encoder, linear layers, a MERRA-2 branch and MSE loss.
- GEO-Bench: a linear head for classification and UPerNet for transformer segmentation.

**D3. Landslide: decoder and losses** (A4)
- **Decoder:** a lightweight FCN of Conv2D and ConvTranspose2D layers.
- **Losses tested:** weighted cross-entropy, Lovász and focal. The best Prithvi-300M baseline result used Lovász.
- **Data efficiency:** At 1.25% of labels, Prithvi-600M reached 66.96 mIoU and U-Net 59.70. — [arXiv HTML](https://arxiv.org/html/2511.04474v1)

**D4. PANGAEA: frozen encoders with UPerNet** (R2)
- **Method:** UPerNet takes four intermediate feature levels.
- **Results:** Geospatial foundation models "do not consistently outperform supervised models". Prithvi beat UNet only on PASTIS-R (33.93 vs 31.60). Examples where UNet won: MADOS 49.98 vs 54.79, Sen1Floods11 90.37 vs 91.42, AI4SmallFarms 26.86 vs 46.34. — [arXiv HTML v2](https://arxiv.org/html/2412.04204v2)

**D5. Prithvi-CAFE: parallel CNN branch plus multi-scale fusion** (M4) — [arXiv](https://arxiv.org/abs/2601.02315)
- **Prithvi: YES.**
- **Finding:** The largest gain was on the hold-out site: 81.37 vs 72.42 IoU for plain Prithvi.

**D6. ViT-Adapter necks for Prithvi detection**
- **Citation:** Asif, S. M., Aydin, O. "Adapting Prithvi-EO for Fallow Detection for Food-Water Nexus: ViT-Adapter Necks and Parameter-Efficient Backbone tuning of Geospatial Foundation Model."
- **Date / venue / link:** arXiv:2606.12218, 10 Jun 2026; submitted to ACM SIGSPATIAL 2026. — [arXiv](https://arxiv.org/abs/2606.12218)
- **Prithvi: YES.**
- **Method:** Compares pseudo multi-scale, Lite ViT-Adapter and Full ViT-Adapter necks, combined with LoRA or a hybrid PEFT.
- **Results:**
  - The best configuration, Lite ViT-Adapter with a one-stage head and DIoU loss, reached mAP@50 0.9479.
  - That is a +25.70% improvement over the adapter-free anchor-based baseline.

**D7. Multi-scale features for Prithvi-EO-1.0 with Mask R-CNN** (A6) — [arXiv](https://arxiv.org/abs/2409.00489)
- **Prithvi: YES.**

**D8. LoRA for wildfire mapping on S2**
- **Citation:** Shibli, A., Nascetti, A., Ban, Y. "Low-Rank Adaptation of Geospatial Foundation Models for Wildfire Mapping Using Sentinel-2 Data." IGARSS 2026.
- **Date / link:** arXiv:2605.04989, 6 May 2026. — [arXiv](https://arxiv.org/abs/2605.04989)
- **Prithvi: YES.**
- **Data:** 3,820 fires from 2017–2023 in the US and Canada, with spatial and temporal generalisation tests.
- **Results:** LoRA updates less than 1% of parameters and gives the strongest cross-domain generalisation. Prithvi-v2 with LoRA had the highest overall accuracy and the largest gain over full fine-tuning.
- **Decoder:** UPerNet (snippet, unverified).
- **Code:** github.com/alishibli97/wildfire-lora-gfm

**D9. Distilling Prithvi-EO-2.0 into compact segmenters (pseudo-label pipeline)**
- **Citation:** Schmalstieg, F., Mueller, K., Samek, W. "Distilling a Geospatial Foundation Model into Compact Surface-Water Segmenters."
- **Date / venue / link:** arXiv:2609.20441; v2 18 Nov 2026; submitted to IEEE JSTARS. — [arXiv](https://arxiv.org/abs/2609.20441)
- **Prithvi: YES** (300M teacher).
- **Results:**
  - A 0.7M-parameter EfficientViT-B0 student matches the teacher's IoU.
  - The teacher's probability maps "account for much of its value".
  - The full pipeline adds 5.7 IoU over training on hand labels alone.
  - The student beats a water index by 11.5 IoU.

**D10. SPECTRA ST-LoRA: stage-wise LoRA rank allocation from LogME scores** (A3)
- **Prithvi: YES.**

**D11. MineC2FNet: mining footprints, coarse-to-fine**
- **Citation:** Handoyo, A. T., Lee, V. C. S., Purwanto, R. W., Lechner, A. M., Kemp, D., Saputra, M. R. U. "Coarse-to-Fine Domain Incremental Learning with Attentive Distillation for Mining Footprint Segmentation in Multispectral Imagery." IJCAI 2026 (AI and Social Good track), doi:10.24963/ijcai.2026/800.
- **Date / link:** arXiv:2605.24460. — [arXiv](https://arxiv.org/abs/2605.24460)
- **Method:** A teacher–student setup with feature-level and prediction-level attentive distillation. It transfers from abundant coarse mining polygons to a 219-image fine-boundary set.
- **Prithvi:** not stated in the abstract.
- **Code:** github.com/risqiutama/MineC2FNet

**D12. EuroMineNet decoders** (T8)
- **Finding:** UperNet (Swin-T-B) was the best segmentation model on S2 mining footprints, with F1 0.8558. — [arXiv HTML](https://arxiv.org/html/2510.14661v1)
- **Prithvi: NO.**

### Inferences
- **A reasonable default for a Prithvi-EO-2.0 mine segmenter:**
  - LoRA plus a UNet (or FCN) decoder (D1).
  - Weighted cross-entropy plus Lovász, or focal loss, for the minority class (D2, D3). EuroMineNet's ~18–20% mine-pixel prevalence (T8) implies moderate imbalance.
  - A Prithvi-CAFE-style CNN branch or ViT-Adapter neck if boundary detail matters (D5, D6).
- **LoRA's better geographic hold-out performance (D1, D8) is especially relevant** when mines in held-out countries must be detected.
- **Pseudo-label distillation (D9) and coarse-to-fine transfer (D11)** are proven ways to use cheap global mining polygons (e.g., Maus et al., or Tang & Werner) with a small fine-label set.

### Gaps
- No study of Dice, Tversky or boundary losses on Prithvi.
- No attention-pooling classification head evaluated on Prithvi (GEO-Bench used a linear head).
- No physics- or knowledge-guided fine-tuning loss on Prithvi (see Q6).

---

## Q6. Knowledge- or physics-guided fine-tuning: injecting domain knowledge (spectral absorption features, mineral spectra) into a foundation model

### Takeaway
Knowledge- and physics-guided work on geospatial foundation models sits almost entirely at the pretraining stage:
- spectral-index-guided masking (SIGMAE)
- physics-targeted band masking plus index regression (SpecTM)
- linear spectral mixing plus spectral-angle losses (Matin et al.)
- spectral-prior normalisation of reconstruction targets (MAESTRO)
- wavelength or spectral-response conditioning (DOFA, Copernicus-FM, Panopticon, SenPa-MAE, FlexiMo)

None has been applied to Prithvi weights. I found no work that injects mineral absorption features or iron-oxide and clay ratios into foundation-model fine-tuning. The only Prithvi-linked knowledge transfer is distillation (HyperKD; Schmalstieg et al.). One non-foundation-model water study found that a spectral-consistency loss hurt by about 12 pp, while index inputs helped.

### Cited Findings

**K1. Knowledge-guided MAE with Linear Spectral Mixing and a Spectral Angle Mapper loss**
- **Citation:** Matin, A., Dey, R., Faruk, T. B., Pallickara, S., Pallickara, S. L. "Knowledge-Guided Masked Autoencoder with Linear Spectral Mixing and Spectral-Angle-Aware Reconstruction." KGML Bridge at AAAI 2026 (non-archival).
- **Date / link:** arXiv:2512.12445; v1 13 Dec 2025, v2 10 Feb 2026. — [arXiv](https://arxiv.org/abs/2512.12445)
- **Method:** A ViT-MAE whose reconstruction objective jointly optimises an LSMM physical constraint, a SAM loss and a Huber loss.
- **Results:** "Substantially enhances reconstruction quality and improves downstream task performance". No numbers were captured.
- **Prithvi:** not stated. The same group used Prithvi as the teacher in HyperKD (M8).

**K2. SIGMAE: spectral-index-guided token masking**
- **Citation:** Zhang, X., Li, B., Zhou, C., Yu, W., Zhang, L. "SIGMAE: A Spectral-Index-Guided Foundation Model for Multispectral Remote Sensing." *Neural Networks* (2026) 109931, doi:10.1016/j.neunet.2026.109931. arXiv:2603.07463. — [arXiv](https://arxiv.org/abs/2603.07463)
- **Method:** A curriculum masking scheme (SSDTM) that uses spectral indices to prioritise informative patches.
- **Results:** Outperforms other geospatial foundation models on five datasets, including change detection, and reconstructs well at a 90% mask ratio.
- **Prithvi: NO.**
- **Code:** promised at github.com/zxk688/SIGMAE.

**K3. SpecTM: physics-informed targeted band masking**
- **Citation:** Imtiaz, S. U., Nasr Azadani, M., Alamdari, N. "SpecTM: Spectral Targeted Masking for Trustworthy Foundation Models." IGARSS 2026.
- **Date / link:** arXiv:2603.22097. — [arXiv](https://arxiv.org/abs/2603.22097)
- **Method:** Multi-task self-supervised learning: targeted band reconstruction, bio-optical index inference, and 8-day-ahead prediction.
- **Prithvi: NO.**

**K4. MAESTRO's spectral-prior normalisation** (A5)
- **Method:** Reconstruction targets are normalised per patch within groups of correlated bands. It matches token-based fusion "at negligible overhead". — [arXiv HTML v2](https://arxiv.org/html/2508.10894v2)
- **Prithvi: NO** (Prithvi was only a baseline).

**K5. HyperKD's spectral-range-based channel alignment and hyperspectral loss** (M8)
- **Prithvi: YES** (as teacher).

**K6. Water-body segmentation: indices as inputs vs a spectral-consistency loss** (Section C under Q1)
- **Finding:** Index inputs gave +15.26 pp; the spectral-consistency loss cost about −12 pp. DeepLabV3+, not a foundation model; **unverified** details. — [Springer](https://link.springer.com/article/10.1007/s41976-026-00290-3)

**K7. Physically grounded spectral conditioning** (B1–B4, B8)
- DOFA and Copernicus-FM generate weights from wavelength and bandwidth.
- SenPa-MAE encodes spectral response functions.
- FlexiMo reports physical-consistency tests, namely wavelength-channel permutation and wavelength perturbation. — [FlexiMo search summary / arXiv](https://arxiv.org/abs/2503.23844)
- **Prithvi: NO.**

**K8. Mineral prospectivity foundation model (GFM4MPM)** (M16) — [arXiv](https://arxiv.org/abs/2406.12756)
- **Prithvi: NO.**

**K9. Survey coverage of foundation models for lithology and alteration**
- **Citation:** Zhao, X., Liu, B., Zhang, Y., Song, Z., Xu, W., Liu, F., Wang, F., Fei, B., et al. "Earth Science Foundation Models: From Perception to Reasoning and Discovery."
- **Date / venue / link:** arXiv:2605.12542, May 2026; preprint. — [arXiv](https://arxiv.org/abs/2605.12542)
- **Content:** A table links S2, ASTER and EMIT to lithology and alteration mapping (snippet, **unverified**).

**K10. Hand-crafted mining index in an AI pipeline**
- **Citation:** Tammali, S. K., Kumar, V., Böhlen, M. "Synthetic Reflections on Resource Extraction." HCII 2026 (prepublication).
- **Date / link:** arXiv:2602.09299. — [arXiv](https://arxiv.org/abs/2602.09299)
- **Method:** Introduces an "Urban Dwelling and Mining Index" to improve a multimodal language model's assessment of mining sites.
- **Prithvi: NO.**

**K11. ExPLoRA as a vehicle for domain-knowledge pretraining** (B10)
- **Finding:** A PEFT-based continued-pretraining recipe into which physics losses such as LSMM or SAM could be inserted. — [arXiv](https://arxiv.org/abs/2406.10973)
- **Prithvi: NO.**

### Inferences
- **Any physics-guided objective (SAM, LSMM, index regression) would most plausibly enter Prithvi** as continued self-supervised pretraining on S2 scenes of mining regions. The vehicle would be an ExPLoRA-style method or MAE continued pretraining, followed by standard fine-tuning, because published work applies such losses at pretraining time.
- **A cheaper fine-tuning-time option is an auxiliary head regressing known indices** (ferric iron, clay or hydroxyl ratios) from the encoder features. This mirrors SpecTM's index-inference objective, but it is untested on Prithvi.
- **The water-study result (K6) warns that hard spectral-consistency constraints can hurt.**

### Gaps
- No published fine-tuning-time physics or knowledge loss on Prithvi.
- No foundation-model work uses mineral spectral libraries (e.g., USGS) or SWIR absorption-feature depth as supervision.
- No evaluation of SIGMAE- or SpecTM-style masking for geological or mining targets.

---

## Q7. Cross-cutting: which adaptations have already been applied to Prithvi, and what mining-specific evidence exists

### Takeaway
Already done on Prithvi:
- band adapters and anchors (TerraTorch default, alignment module, SPECTRA BRE, MAESTRO extension)
- resizing to 224
- TL embeddings
- L-TAE and Siamese temporal heads
- DEM and slope through an adapter
- S1 alone or stacked
- a parallel CNN-branch fusion encoder
- LoRA, ViT-Adapter, VPT and stage-wise LoRA
- UNet, FCN and UPerNet decoders
- weighted cross-entropy, Lovász and focal losses
- distillation from Prithvi
- feature ensembles

Not yet done on Prithvi:
- wavelength hypernetworks
- channel cross-attention embeddings
- GSD-aware encodings or patch resizing
- super-resolution front-ends
- spectral-index or mineral-ratio channels
- band dropout during fine-tuning
- geology rasters or EMIT/PRISMA inputs
- physics-guided losses
- trajectory-consistent change inference

The only Prithvi study on mines is a SIGSPATIAL 2026 coal-mine benchmark with 3–15 S2 bands; its numbers are not yet public. The two S2 mining benchmarks (EuroMineNet, MineNetTrace) did not test any geospatial foundation model.

### Cited Findings

#### Applied-to-Prithvi matrix

| Adaptation | On Prithvi? | Evidence (Prithvi version) |
|---|---|---|
| New S2 bands: name-matched copy, Xavier init for new bands | YES (toolkit default) | TerraTorch code (EO-2.0) — [code](https://raw.githubusercontent.com/terrastackai/terratorch/main/terratorch/models/backbones/select_patch_embed_weights.py) |
| New bands: learned 1×1 or U-Net projection to 6 channels | YES | Li W. et al. 2025, landslide (EO-2.0-300M) — [arXiv](https://arxiv.org/html/2511.04474v1) |
| New bands: zero-init gated residual over band selection (BRE) | YES | SPECTRA 2026 (EO-2.0-600M) — [arXiv](https://arxiv.org/html/2608.01751v1) |
| New bands: patchification extension (near-zero init unverified) | YES, as baseline | MAESTRO 2025 (EO-2.0) — [arXiv](https://arxiv.org/abs/2508.10894) |
| Band replication or subsetting | YES | Hsu et al. 2024 (EO-1.0) — [arXiv](https://arxiv.org/abs/2409.00489) |
| Wavelength hypernetwork (DOFA, Copernicus-FM) | NO | — [DOFA](https://arxiv.org/abs/2403.15356), [Copernicus-FM](https://arxiv.org/abs/2503.11849) |
| Channel cross-attention or per-channel tokens (Panopticon, ChannelViT) | NO | — [Panopticon](https://arxiv.org/abs/2503.10845) |
| Band dropout or channel sampling during fine-tuning | NO (metadata dropout only, p=0.1) | — [Prithvi-EO-2.0](https://arxiv.org/html/2412.02732v3) |
| Spectral-index or mineral-ratio channels | NO (EO-2.0 paper used no indices) | — [arXiv PDF](https://arxiv.org/pdf/2412.02732) |
| Resize to 224, including high-resolution and tiny 15×15 chips | YES | Prithvi-EO-2.0; PANGAEA — [arXiv](https://arxiv.org/html/2412.02732v3) |
| GSD-aware positional encoding or patch-size change | NO (one thesis changed patch size, unverified) | — [Skemman thesis](https://skemman.is/bitstream/1946/49123/6/MSc_Thesis_Eli_Prithvi-EO-2.0.pdf) |
| Super-resolution front-end | NO | — |
| TL (time/location) embeddings | YES (small gains) | Prithvi-EO-2.0; PEFT study — [arXiv](https://arxiv.org/html/2504.17397v2) |
| L-TAE vs linear temporal aggregation | YES | PANGAEA — [arXiv](https://arxiv.org/html/2412.04204v2) |
| Siamese bitemporal change detection | YES | Shang et al. 2026; PANGAEA — [arXiv](https://arxiv.org/abs/2606.29664) |
| Trajectory-consistent change inference | NO | MineNetTrace — [arXiv](https://arxiv.org/abs/2611.37858) |
| DEM and slope fusion | YES (via adapter) | Li W. et al. 2025; SPECTRA — [arXiv](https://arxiv.org/html/2511.04474v1) |
| S1 SAR (alone or stacked) | YES | EO-2.0 AGB (no gain); Kaushik 2026; Ice-FMBench — [JSTARS preprint](https://arxiv.org/abs/2511.01990) |
| Parallel CNN-branch fusion encoder | YES | Prithvi-CAFE — [arXiv](https://arxiv.org/abs/2601.02315) |
| Hyperspectral (EnMAP) | Indirect only | HyperKD teacher (EO-1.0 100M); 6-band reduction (EO-1.0, unverified) — [arXiv](https://arxiv.org/abs/2508.09453) |
| Geology rasters or EMIT/PRISMA | NO | — |
| LoRA, VPT, ViT-Adapter, stage-wise LoRA | YES | PEFT study; SPECTRA; fallow; wildfire — [arXiv](https://arxiv.org/html/2504.17397v2) |
| UNet, FCN or UPerNet decoders | YES | PEFT study; PANGAEA; EO-2.0 |
| Weighted CE, Lovász, focal losses | YES | Prithvi-EO-2.0; landslide paper |
| Dice or Tversky; physics-guided losses | NO | — |
| Distillation from Prithvi | YES | Schmalstieg et al. 2026; HyperKD — [arXiv](https://arxiv.org/abs/2609.20441) |

#### Mining-specific evidence

**G1. Global Surface Coal Mine segmentation with Prithvi (the most directly relevant paper)**
- **Citation:** Yadav, P., Zhai, C., Su, H. "Global Surface Coal Mine Segmentation with Multi-Spectral Sentinel-2 Imagery: Overcoming Spectral Dilution using Geospatial Foundation Models." 34th ACM SIGSPATIAL 2026; the conference programme lists it as a lightning talk and demo (4 Nov 2026). — [GitHub](https://github.com/pyaada/gscm-segmentation); [SIGSPATIAL programme](https://sigspatial2026.sigspatial.org/detailed-program.html)
- **Data:** The GSCM dataset links the Global Coal Mine Tracker with the Global Mining Footprint (Tang & Werner 2023). It is on Zenodo, doi:10.5281/zenodo.20759680 (CC BY 4.0). Imagery is S2 from Microsoft Planetary Computer, with cluster-level spatial splits and 1024-pixel tiles.
- **Prithvi: YES.** Prithvi runs through TerraTorch (`prithvi_300.yaml`), compared with UNet and DeepLabV3+ (via geoai) and SegFormer.
- **Band configurations:** 3 bands (RGB), 4 bands (RGB+NIR), 6 bands, and 15 bands ("all Sentinel-2 bands").
- **Training (corrected from the paper's full text):** three separate Prithvi regimes were compared: frozen backbone, fully trainable (README: backbone learning rate 1e-5), and unfrozen at epoch 10. Frozen was best on mine-class metrics.
- **Missing from the README:**
  - any numeric results
  - a definition of "spectral dilution"
  - how Prithvi takes in the non-HLS bands
- **Labels:** The labels are weak (tracker matched to footprint), not audited ground truth.
- **Code:** MIT licence.

**G2. EuroMineNet** (T8): no geospatial foundation models; 10 S2 bands; best F1 0.8558 with UperNet Swin-T-B. — [arXiv HTML](https://arxiv.org/html/2510.14661v1)

**G3. MineNetTrace / TRACE-Net** (T9): global benchmark of 25 mines; trajectory inference doubles one-year change F1 on EuroMineNet. — [arXiv](https://arxiv.org/abs/2611.37858)

**G4. MineC2FNet** (D11): coarse-to-fine distillation for mining footprints; IJCAI 2026. — [arXiv](https://arxiv.org/abs/2605.24460)

**G5. LAMES dataset**
- **Citation:** Kahl, M., Chen, Z., Saha, S., Kochupillai, M., Kondmann, L., Zhu, X. X. "LAMES: A Large-Scale and Artisanal Mining Environmental Segmentation Dataset."
- **Date / venue / link:** arXiv:2605.07740, 8 May 2026; preprint. — [arXiv](https://arxiv.org/abs/2605.07740)
- **Data:** 150 large-scale mining sites and 870 km² of annotated artisanal small-scale mining, with 27 attributes per large-scale site.
- **Prithvi:** none reported in the abstract.

**G6. Earth Genome's Amazon Mining Watch** (R11): CNN ensemble plus SAM2 on S2; foundation-model embedding probes were tested. Not peer-reviewed. — [blog](https://www.earthgenome.org/blog/amazon-mining-watch-august-2026-update)

**G7. MineSegSAT** (arXiv:2311.01676): an S2 mining-disturbance segmentation system. Seen only as a search-result title; details **unverified**. — [arXiv PDF](https://arxiv.org/pdf/2311.01676)

### Inferences
- **The empty cells in the matrix are where a mine-detection project could make novel contributions:**
  - wavelength-hypernetwork retrofitting
  - iron-oxide and clay-ratio channels or auxiliary heads
  - SAR through a separate branch
  - trajectory inference on Prithvi outputs
  - physics-guided continued pretraining
- **The low-risk, evidence-backed path for Prithvi-EO-2.0 on S2 mine detection:**
  1. Map B2, B3, B4, B8A, B11 and B12 to the HLS slots.
  2. Add red-edge (and DEM/slope) through a zero-init or residual adapter (BRE-style) or a shallow U-Net projection, rather than TerraTorch's random init or an MLP.
  3. Fine-tune with LoRA and a UNet decoder.
  4. Use weighted cross-entropy plus Lovász or focal loss.
  5. Drop the TL metadata, or test it as an ablation.
  6. Optionally add a Prithvi-CAFE-style CNN branch for edges.
  7. Evaluate on geographically held-out regions.
- **GSCM is the natural comparison point** once its numbers are released. Its title implies that naive many-band input "dilutes" the signal and that geospatial foundation models mitigate it, but this reading is unverified.

### Gaps
- GSCM results and its band-handling details are unavailable; the README has no numbers.
- Venues are unverified for: DOFA, Galileo, AnySat, ChannelViT, SMARTIES, FlexiMo, Corley et al. (journal/workshop), and Hsu et al. (IJGIS DOI).
- The journal name and DOI of the published Prithvi-EO-2.0 article (IEEE Xplore 11296896) are unverified.
- Not checked due to tool-call limits: the GEO-Bench-2 paper, and Galileo, Presto and TerraMind input lists (e.g., whether NDVI is a modality).

### Search log (queries and sources used, 2026-12-11)
- **arXiv API** (export.arxiv.org `id_list`), 4 batch calls. Used to verify metadata and abstracts for about 55 arXiv IDs. Initial keyword queries to the arXiv API and the Semantic Scholar API returned HTTP 429 (rate-limited).
- **Web searches:**
  - "Prithvi-EO-2.0 additional Sentinel-2 bands patch embedding fine-tuning"
  - "Prithvi foundation model Sentinel-1 SAR fusion"
  - "Prithvi foundation model hyperspectral EnMAP OR EMIT OR PRISMA"
  - "Prithvi geospatial foundation model mining detection"
  - "Prithvi landslide DEM slope foundation model fine-tuning"
  - "parameter-efficient fine-tuning geospatial foundation models Prithvi-EO-2.0 LoRA UNet decoder"
  - "Prithvi-CAFE adaptive cross-attention fusion"
  - "Panopticon any-sensor foundation model spectral cross-attention patch embedding"
  - "foundation model mining area segmentation Sentinel-2 open-pit mine detection deep learning 2025"
  - "knowledge-guided physics-informed fine-tuning remote sensing foundation model spectral indices loss"
  - "TerraTorch temporal wrapper multi-temporal pooling backbone docs"
  - "geospatial foundation model mineral exploration hydrothermal alteration lithological mapping"
  - "Global Surface Coal Mine Segmentation ... spectral dilution ..." (two variants)
  - "SenPa-MAE sensor parameter aware masked autoencoder spectral response function"
  - "FlexiMo flexible remote sensing foundation model arbitrary spatial resolution patch embedding"
  - "Prithvi bitemporal change detection Siamese foundation model fine-tuning"
  - "Prithvi NDVI spectral indices extra input channels fine-tuning performance"
  - "How Effective Are Foundation Models for Crop Type Mapping Using Hyperspectral Prithvi"
  - "Prithvi-EO-2.0 ... IEEE Transactions on Geoscience and Remote Sensing"
  - "super-resolution Sentinel-2 preprocessing before geospatial foundation model segmentation"
- **Full-text fetches:**
  - arXiv HTML: 2608.01751 (SPECTRA), 2511.04474 (landslide), 2504.17397v2 (PEFT), 2412.02732v3 (Prithvi-EO-2.0), 2508.10894v2 (MAESTRO), 2412.04204v2 (PANGAEA), 2510.14661 (EuroMineNet), 2503.11849v3 (Copernicus-FM)
  - arXiv abstract page: 2508.10894
  - TerraTorch source: `select_patch_embed_weights.py` (raw GitHub)
  - GitHub README: pyaada/gscm-segmentation
- **Source types:** arXiv; CVF Open Access; IEEE Xplore record; ISPRS Archives; Springer; MDPI; NASA NTRS; Hugging Face; GitHub (TerraTorch, IBM peft-geofm, NASA-IMPACT, GSCM, community repos); TerraTorch docs; Earth Genome blog; Skemman thesis repository; SIGSPATIAL 2026 programme.
