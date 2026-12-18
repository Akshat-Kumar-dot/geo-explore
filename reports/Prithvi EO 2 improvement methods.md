# Iron-ore physics opens Prithvi's unclaimed adaptation frontier

Almost every generic way to improve Prithvi-EO-2.0 has now been published at least once. Across roughly 75 works on Prithvi-EO-2.0 (Dec 2024 to Dec 2026) and about 30 on Prithvi-EO-1.0, researchers have tried LoRA, VPT and ViT-Adapter tuning, CNN side branches, new decoders, learned band adapters, DEM and SAR inputs, continued MAE pretraining, distillation, pruning and ensembles. Mine segmentation is already taken too: Prithvi-EO-2.0 reached **IoU 0.758 on Ghanaian artisanal gold mines** ([SmallMinesDS PDF](https://elib.dlr.de/221107/1/SmallMinesDS.pdf)) and **mIoU 0.697 on global coal mines** ([EarthArXiv](https://doi.org/10.31223/X5JJ99)). The reasons for modifying the model repeat across papers:
- its 16-pixel tokens at 30 m blur edges and small objects;
- its fixed six-band HLS input cannot take red-edge, SAR or terrain bands;
- its features are weak when the encoder is frozen;
- it degrades when tested in new regions.

No one has published deep-learning segmentation of Indian iron-ore mines, an image-based classifier of what a mine extracts (its commodity), or any Prithvi result on the EuroMineNet or MineNetTrace mining benchmarks. Nor has anyone given Prithvi the mineral physics its input discards: of the Sentinel-2 bands used to measure iron absorption near 0.9 µm (B6, B8A, B9), only B8A is among Prithvi's six. The most defensible contribution is therefore a mineral-physics-aware adaptation: a spectral adapter that leaves the six pretrained bands untouched ("anchor-preserving") and adds red-edge and iron-absorption features, optionally preceded by low-cost (parameter-efficient) continued pretraining. It should be tested on a new three-belt Indian iron-ore task, training on two belts and testing on the third ("leave-one-belt-out"). It should be compared against vanilla Prithvi (LoRA with a UNet decoder), a tuned U-Net, TerraMind and the published mining baselines.

The bar is high. A tuned U-Net ties or beats Prithvi in many published settings, and most numbers in this review come only from abstracts. Gains over vanilla Prithvi are typically 0.5–2 IoU on familiar regions but 5–9 IoU in held-out regions, so the evaluation design will decide whether a claim survives review. The complete, deduplicated paper log is in Appendix A.

## Three fixes dominate seventy-five Prithvi-EO-2.0 follow-ups

Prithvi-EO-2.0 is a masked-autoencoder (MAE) Vision Transformer pretrained on **4.2 million HLS time series: six bands, four timestamps, 30 m**. It comes in 300M (ViT-L) and 600M (ViT-H, patch 14) sizes, each with optional temporal-location ("TL") embeddings, and it is now published in IEEE TGRS ([arXiv](https://arxiv.org/abs/2412.02732); [DOI](https://doi.org/10.1109/TGRS.2025.3642610)). The authors claim it tops GEO-Bench and beats Prithvi-EO-1.0 by 8%, though their results text gives about 3% for the same-size 100M comparison. They also name the weaknesses later papers attack:
- small objects relative to the patch size;
- optical saturation (biomass RMSE 33.40 against a 27.49 baseline without a foundation model);
- domain gaps from resampling inputs;
- "the limitations of incorporating additional data into Prithvi at the fine-tuning stage" ([arXiv HTML v3](https://arxiv.org/html/2412.02732v3)).

Independent evaluations are less flattering, and they depend heavily on protocol:
- Prithvi-2.0 averages **rank 11.7 against 3.0 for Galileo-Base** ([Galileo](https://arxiv.org/html/2502.09356)).
- In geo-eval-harness it ranks **27.8 of 85 on all-band tasks** and **88.7 of 100 for kNN probes on RGB** ([geo-eval-harness](https://arxiv.org/html/2611.33990)).
- It falls below a from-scratch monthly model on most Analemma temporal tasks ([Analemma](https://arxiv.org/html/2611.34240)).
- Yet GEO-Bench-2 puts the 600M-TL model among the top three for multispectral-dependent tasks ([GEO-Bench-2](https://arxiv.org/html/2511.15658v2)).

The same PASTIS crop task scores **53.4 mIoU when Prithvi's authors fine-tune it and 31.28 when Analemma freezes it**, so every claim in this literature has to be read against its protocol.

The most replicated finding concerns how to tune the model. IBM and ETH's controlled study (ECML PKDD 2025) compared methods on Prithvi-EO-2.0-300M, averaging mIoU over five datasets ([arXiv v2](https://arxiv.org/html/2504.17397v2); [DOI](https://doi.org/10.1007/978-3-032-06106-5_30)):

| Method | Mean mIoU |
|---|---|
| Full fine-tuning | 68.14 |
| LoRA | 68.02 |
| ViT-Adapter | 65.75 |
| VPT | 64.24 |
| Linear probe | 51.55 |

LoRA used 11.0 GB of training memory against 15.1 GB for full fine-tuning. On unseen Sen1Floods11 regions **LoRA held 87.57 mIoU while full fine-tuning fell to 82.07**. The authors traced this to full fine-tuning distorting the pretrained feature clusters ("forgetting"). They recommend a UNet decoder and dropping metadata, which moved scores by only 0.18 pp.

Later work replicated the robustness to new regions:
- On boreal and tundra fires held out by biome and year, Prithvi-v2 with LoRA reached **78.78 IoU against 69.43 for full fine-tuning** ([PDF](https://arxiv.org/pdf/2605.04989)).
- On Sentinel-1 sea ice, the 600M model scored F1 0.747 with LoRA but 0.657 with full fine-tuning ([Ice-FMBench](https://arxiv.org/html/2503.22516v1)).

Two caveats matter for fair comparison. The wildfire study used one learning rate and batch size 2 for every variant, so its full fine-tuning baseline was untuned. And on the smaller Prithvi-EO-1.0, LoRA trails full fine-tuning (58.77 vs 64.03), so conclusions about these low-cost methods do not transfer across model sizes ([arXiv v2](https://arxiv.org/html/2504.17397v2)).

The second cluster restores local detail lost in 16-pixel tokens. The motivating result is persistent: well-tuned U-Nets beat Prithvi on boundary-heavy tasks.
- In a Sen1Floods11 label sweep, U-Nets led at every label fraction (water IoU 0.829 against 0.767 for LoRA Prithvi at full labels). Errors concentrated at water edges and on water bodies under 0.1 km² ([Zenodo](https://doi.org/10.5281/zenodo.23105699)).
- A U-Net also beat Prithvi-EO-2.0-Tiny (0.856 vs 0.833) ([arXiv](https://arxiv.org/abs/2610.34904)).

The fixes that followed:
- **Prithvi-CAFE** added adapters plus a parallel CNN branch fused at several scales. It gained only **+0.91 IoU on the Sen1Floods11 test set but +8.95 IoU on the held-out Bolivia site (81.37 vs 72.42)** ([arXiv](https://arxiv.org/abs/2601.02315)). One caveat: the 72.42 Bolivia baseline in CAFE's table appears to be a Prithvi-EO-1.0 number reused from the U-Prithvi paper, not a rerun of Prithvi-EO-2.0 ([arXiv HTML](https://arxiv.org/html/2601.02315)).
- **U-Prithvi** had earlier shown a similar +7.3 on Bolivia for Prithvi-EO-1.0 ([Dagstuhl](https://drops.dagstuhl.de/entities/document/10.4230/LIPIcs.GIScience.2025.18)).
- **Decoder-only redesigns** earn about one point: GL-FCR reached zero-shot WorldFloods F1 84.56 against 83.35 for Prithvi's native decoder ([MDPI](https://doi.org/10.3390/rs18213674)).
- **Detection** needs multi-scale "necks" (layers between encoder and detection head): a Lite ViT-Adapter neck lifted fallow-field detection to mAP@50 0.9479, 25.70% above a baseline without the adapter ([arXiv](https://arxiv.org/abs/2606.12218)).

The third cluster attacks the fixed six-band input. Three approaches have been published:
- **TerraTorch**, the official toolkit, copies pretrained patch-embedding weights for bands whose names match and gives any new band random (Xavier) initial weights ([source](https://raw.githubusercontent.com/terrastackai/terratorch/main/terratorch/models/backbones/select_patch_embed_weights.py)).
- **A landslide study** learned a projection (1×1 or shallow U-Net) from any band set into the six input slots. Fourteen bands including red-edge, DEM and slope reached **73.62 mIoU against 71.30 for the six HLS bands with full tuning, and 71.64 against 66.21 with a frozen encoder**. Merely shuffling the six bands cost 5.6 mIoU ([arXiv HTML](https://arxiv.org/html/2511.04474v1)).
- **SPECTRA's Band-Routed Embedding** keeps the six pretrained bands unchanged and adds a gated 1×1 correction from all target bands, initialised to zero so training starts from the original model. It added **+2.88 mean mIoU across 60 configurations**, whereas a plain MLP projector lost 2.28. Where bands already match (Prithvi on FireScars), full fine-tuning still wins, 87.71 vs 85.40 ([arXiv](https://arxiv.org/html/2608.01751v1)).

The warning most relevant to mining comes from the coal-mine study. Naively adding channels collapsed an ImageNet SegFormer's mine IoU to **0.0094 at 15 bands**, while six-band Prithvi scored best ([EarthArXiv](https://doi.org/10.31223/X5JJ99)).

Smaller clusters complete the picture.

**Continued pretraining** has been done at least twice on Prithvi:
- AWARE continued Prithvi-EO-2.0's MAE training on 60,855 HLS water patches. It added three loss terms (band-weighted MSE, spectral-cosine and spectral-index consistency), then fused ERA5 weather and land-cover data. Lake Erie chlorophyll-a R² improved 5.1% over the best foundation-model baseline ([DOI](https://doi.org/10.1109/JSTARS.2026.3733890)).
- A 2026 conference paper continued Prithvi-100M's MAE training on unlabeled Gulf Sentinel-2 imagery before LoRA ([DOI](https://doi.org/10.1109/iciice69672.2026.11565097)).

**Compression** is mature:
- Layer pruning guided by representation similarity removed 79% of parameters while keeping 94% of performance ([arXiv](https://arxiv.org/abs/2603.19873)).
- Distillation shrank the 300M model from 1.2 GB to 73 MB, and the small model ran on the ISS ([arXiv](https://arxiv.org/abs/2512.01181)).
- A 0.7M-parameter student matched its Prithvi teacher on flood mapping ([arXiv](https://arxiv.org/abs/2609.20441)).

**Fusion** results are mixed:
- SAR was decisive for crop green-up timing when fed as a separate stream ([DOI](https://doi.org/10.1109/Agro-Geoinformatics70621.2026.11667499)).
- SAR added nothing for biomass when stacked as extra input bands ([arXiv HTML v3](https://arxiv.org/html/2412.02732v3)).
- A mixture-of-experts combining Prithvi with Satlas added 1.5–2.0 IoU ([DOI](https://doi.org/10.1117/1.JRS.20.026515)).

**Training-recipe papers** added two techniques:
- Selecting training samples by Latin-hypercube sampling over fire-weather covariates (mIoU 0.89 vs 0.86 for random sampling, on Prithvi-100M) ([MDPI](https://www.mdpi.com/2571-6255/9/4/161)).
- Fourier domain adaptation for Thai burn scars ([DOI](https://doi.org/10.1109/ECTIDAMTNCON67592.2026.11460022)).

A final, fast-growing cluster improves evaluation rather than the model, and it sets the bar any new method must clear:
- Evaluating within the training parks inflated habitat mIoU by **14.0 pp** relative to holding out whole parks ([Preprints.org](https://doi.org/10.20944/preprints202609.2198.v1)).
- Random rather than spatial cross-validation inflated turbidity R² by about **0.40** ([EJECE](https://doi.org/10.24018/ejece.2026.10.4.70436)).
- Three unstated protocol choices shifted Analemma scores by **7.6–18.6 mIoU**, while the gaps between the top two models were 0.6–2.8 ([Analemma](https://arxiv.org/html/2611.34240)).
- The 95% confidence intervals of top-10 models overlap 73% of the time ([geo-eval-harness](https://arxiv.org/abs/2611.33990)).
- Under distribution shift, a released Prithvi crop model fell from 0.65 to 0.40 overall accuracy while its confidence stayed high ([arXiv](https://arxiv.org/abs/2610.08810)).
- A fairness audit found Prithvi's worst biome group on m-SA-Crop-Type is "Xeric/mineralogical", at **18.47 mIoU against 27.30 overall** ([arXiv](https://arxiv.org/abs/2610.05790)).

That last result is a warning sign, by inference, for bare mineral surfaces such as mine benches and waste dumps.

## Generic levers are taken; mineral physics and spectral flexibility are open

Combining the six note sets gives a clear map (Table 1). Every standard deep-learning add-on has already been tried on Prithvi, usually with public code. What remains open falls into two groups:
- methods that change what spectral and physical information reaches the frozen encoder;
- low-cost adaptation methods that have been tested only on other geospatial foundation models.

Two corrections to the individual notes matter for novelty:
- **Continued pretraining of Prithvi is not untouched.** AWARE did it on Prithvi-EO-2.0 for water, and a Gulf study did it on Prithvi-EO-1.0 for a region.
- **Physics-flavoured losses have already entered Prithvi pretraining once**, through AWARE's spectral-cosine and index-consistency terms.

A claim of "physics-guided continued pretraining of Prithvi" would therefore collide with AWARE as prior art. Any such claim must be narrower.

**Table 1. Which improvement methods have and have not been applied to Prithvi**

| Method family | Applied to Prithvi? | Strongest evidence | Status for this project |
|---|---|---|---|
| Full vs frozen vs linear probe; LoRA (r 8–32) | Yes: EO-1.0, 2.0-300M, 2.0-600M, many tasks | 2.0-300M: LoRA 68.02 vs full 68.14 mean mIoU; held-out regions 87.57 vs 82.07 ([PEFT](https://arxiv.org/html/2504.17397v2)); wildfire 78.78 vs 69.43 ([PDF](https://arxiv.org/pdf/2605.04989)) | Taken; use as baseline |
| VPT-Deep, ViT-Adapter | Yes: EO-1.0, 2.0-300M | 64.24 and 65.75 mean mIoU ([PEFT](https://arxiv.org/html/2504.17397v2)) | Taken |
| LoRA rank allocated per stage | Yes: 2.0-600M | Rank set by a transferability score (LogME); 17–34% fewer trainable parameters than LoRA-32 ([SPECTRA](https://arxiv.org/pdf/2608.01751)) | Taken |
| Partial unfreezing, decoder-only tuning | Yes | Surgical fine-tuning; hybrid unfreezing; decoder-only wildfire 71.98 IoU ([SPECTRA](https://arxiv.org/pdf/2608.01751); [fallow](https://arxiv.org/abs/2606.12218); [wildfire](https://arxiv.org/pdf/2605.04989)) | Taken |
| AdaLoRA, DoRA, QLoRA, KronA/LoKr, BitFit, (IA)3, side-tuning | No. DoRA, QLoRA and side-tuning are on no geospatial foundation model; KronA+ only on SpectralGPT | KronA+ trains 0.056% of parameters ([Ligan et al.](https://arxiv.org/abs/2505.15334)) | Open, but incremental |
| SLR adapters pretrained self-supervised on the target domain; DEFLECT | No | SLR matches full fine-tuning of ViT-L at 1–2% added parameters ([SLR](https://hsg-aiml.github.io/2024/06/12/Parameter_Efficient_Self_Supervised_Geospatial_Domain_Adaptation.html)); DEFLECT 64.6 at 0.2% vs LoRA 63.9 at 2.1% ([DEFLECT](https://arxiv.org/html/2503.09493v2)) | Open |
| Frequency-domain adapters | No; tested only on natural-image models | Earth-Adapter +9.0% for domain adaptation ([AAAI](https://ojs.aaai.org/index.php/AAAI/article/view/42498)) | Open; weak fit |
| Parallel CNN branch or U-Net hybrid | Yes | CAFE Bolivia +8.95 IoU, against a baseline that may be EO-1.0 ([arXiv](https://arxiv.org/abs/2601.02315)); U-Prithvi +7.3 ([Dagstuhl](https://drops.dagstuhl.de/entities/document/10.4230/LIPIcs.GIScience.2025.18)) | Taken |
| Decoders (UNet, FCN, UPerNet, GL-FCR, GRU, convolutional reconstruction) | Yes | UNet ranks top-two for every backbone ([PEFT](https://arxiv.org/html/2504.17397v2)); GL-FCR +1.2 F1 ([MDPI](https://doi.org/10.3390/rs18213674)) | Taken |
| Multi-scale necks for detection (FPN, ViT-Adapter) | Yes: EO-1.0 with Mask R-CNN; 2.0 for fallow fields | mAP@50 0.9479 ([arXiv](https://arxiv.org/abs/2606.12218)); [IJGIS](https://par.nsf.gov/servlets/purl/10574155) | Taken |
| Band adapters: name-matched copy with random init; retrained, zero-padded or duplicated embedding; 1×1 or U-Net projection; Conv2D adapter; zero-init gated routing; extended patch layer | Yes | 14 bands +2.3 mIoU fully tuned, +5.4 frozen ([landslide](https://arxiv.org/html/2511.04474v1)); Band-Routed Embedding +2.88, MLP projector −2.28 ([SPECTRA](https://arxiv.org/html/2608.01751v1)) | Taken. Comparisons of initial weights are untested |
| Patch-embedding weights generated from band wavelength (hypernetwork); channel cross-attention; per-channel tokens; band dropout during fine-tuning | No. Prithvi drops only metadata (p=0.1) | Copernicus-FM beats DOFA on 15 of 15 tasks ([Copernicus-FM](https://arxiv.org/html/2503.11849v3)); channel subsampling in [Panopticon](https://arxiv.org/abs/2503.10845) | Open |
| Spectral-index or mineral-ratio input channels; auxiliary head that predicts indices | No. The EO-2.0 paper used no indices | Indices helped only the non-foundation baselines, marginally ([arXiv PDF](https://arxiv.org/pdf/2412.02732)) | Open |
| Resolution-aware encodings, patch resizing, smaller patches, super-resolution front-end | No; one unverified thesis changed the patch size | Resizing to 224 px is the standard recipe ([arXiv HTML v3](https://arxiv.org/html/2412.02732v3)) | Open |
| TL metadata embeddings | Yes | At most +0.7 mIoU; 68.32 vs 68.14 in the PEFT study ([PEFT](https://arxiv.org/html/2504.17397v2)) | Taken; run as an ablation only |
| Temporal: native multi-frame input, L-TAE, Siamese change detection, temporal adapter + LoRA, history injection | Yes | L-TAE 33.93 vs linear 27.40 on PASTIS-R ([PANGAEA](https://arxiv.org/html/2412.04204v2)); dual-branch 55.25 ([TU Berlin](https://arxiv.org/html/2612.11516)) | Taken |
| Inference that enforces consistent change trajectories over time | No | TRACE-Net: 14× fewer false changes; works with any architecture; never tried with a foundation model ([arXiv](https://arxiv.org/abs/2611.37858)) | Open |
| DEM and slope inputs | Yes, via adapter (landslides) | Best configuration, 73.62 mIoU ([landslide](https://arxiv.org/html/2511.04474v1)) | Method taken; use for mines is open |
| SAR: stacked, alone, rendered to RGB, SAR-guided token aggregation, separate stream | Yes | Stacking gave no gain for biomass; S1 flood best at 0.57 ([JSTARS](https://arxiv.org/abs/2511.01990)); SAR-guided reconstruction ([IGARSS](https://doi.org/10.1109/IGARSS60577.2026.11730567)) | Mostly taken |
| Weather and covariate fusion | Yes: AWARE, ERA5 injection, MERRA-2 for GPP, FoundationSoil | — | Taken |
| Geology rasters, geophysics, EMIT/PRISMA hyperspectral input | No. Only a Prithvi teacher for an EnMAP student, and an EO-1.0 run on Indian Pines reduced to six bands | ([HyperKD](https://arxiv.org/html/2508.09453v1)) | Open |
| Continued MAE pretraining | Yes: water domain (AWARE, 2.0); Gulf region, cloud-mask MAE and source-to-target MAE (all EO-1.0) | +5.1% R² ([AWARE](https://doi.org/10.1109/JSTARS.2026.3733890)) | Generic idea taken. Low-cost (adapter-only) continued pretraining of 2.0, and a mining or geology domain, are open |
| Knowledge or physics losses | Partly: AWARE's spectral-cosine and index-consistency terms during pretraining; none during fine-tuning | LSMM/SAM, SIGMAE and SpecTM losses tested only on other models ([KG-MAE](https://arxiv.org/abs/2512.12445); [SIGMAE](https://arxiv.org/abs/2603.07463); [SpecTM](https://arxiv.org/abs/2603.22097)) | Open: fine-tuning-time physics losses and mineral absorption targets |
| Losses: weighted CE, Dice, Tversky-focal, Lovász, focal, Focal-Dice, weighted BCE | Yes | Landslide loss study; EO-1.0 recipes ([landslide](https://arxiv.org/html/2511.04474v1); [EO-1.0](https://ar5iv.labs.arxiv.org/html/2310.18660)) | Taken. Boundary-distance losses untested |
| Sample selection and domain adaptation (Latin hypercube, FDA, CORAL, MMD, DANN, Mean Teacher, TENT, entropy pseudo-labels, standardising with target statistics) | Yes | Gold-mining thesis: no domain-adaptation method beat training on source data only ([OpenAlex](https://api.openalex.org/works?filter=fulltext.search:Prithvi-EO-2.0)) | Taken |
| Distillation, pruning, slimming | Yes | 79% of parameters pruned ([SIMPLER](https://arxiv.org/abs/2603.19873)); 73 MB student ([on-orbit](https://arxiv.org/abs/2512.01181)); 0.7M student ([distillation](https://arxiv.org/abs/2609.20441)) | Taken |
| INT8/INT4 quantisation of the full Prithvi model | No; only distilled students quantised | — | Open; engineering contribution |
| Ensembles, mixture-of-experts, embedding fusion | Yes | +1.5–2.0 IoU ([JARS](https://doi.org/10.1117/1.JRS.20.026515)); [Embed2Scale](https://arxiv.org/abs/2612.10495) | Taken |
| Calibration under shift (MC-dropout entropy, conformal prediction, fairness-aware probing) | Yes, in evaluation papers | Calibration error rose in 7 of 8 events ([arXiv](https://arxiv.org/abs/2610.08810)); coverage restored ([Zenodo](https://doi.org/10.5281/zenodo.21130298)) | For mining, open |
| Mine commodity or mineral identification head | No | — | Open |

### Low-cost adaptation methods tested on other foundation models

The question also covers efficient-adaptation methods used on other geospatial foundation models. They form a short list of untested transplants.
- **SLR adapters** (CVPR 2024) first train scaled low-rank adapters with MAE on unlabeled target-domain data, such as SAR, then fine-tune on labels. They matched full fine-tuning of a 300M ViT-L with about 1–2% added parameters and beat BitFit, (IA)3 and LoRA on MAE, SatMAE and Scale-MAE ([project page](https://hsg-aiml.github.io/2024/06/12/Parameter_Efficient_Self_Supervised_Geospatial_Domain_Adaptation.html)).
- **ExPLoRA** (ICML 2025) continues self-supervised pretraining with LoRA and one or two unfrozen blocks. It reported up to **+8% linear-probe accuracy**, but started from natural-image models, not an Earth-observation model like Prithvi ([arXiv](https://arxiv.org/abs/2406.10973)).
- **DEFLECT** (ICCV 2025) adapts RGB models to multispectral input by shifting their embeddings with **0.2% trainable parameters**. On Scale-MAE it scored 64.6 against 63.9 for LoRA at ten times the parameters ([arXiv v2](https://arxiv.org/html/2503.09493v2)).
- **Kronecker-style adapters** reached full fine-tuning performance on SpectralGPT at 0.056% trainable parameters ([arXiv](https://arxiv.org/abs/2505.15334)).
- **Branch-wise LoRA over spectral subsets** was accepted at IEEE TGRS ([arXiv](https://arxiv.org/abs/2607.12782)).
- **Frequency-guided adapters** gained +9.0% in cross-domain transfer (domain adaptation) and +3.1% on unseen domains (domain generalisation), but only on natural-image models ([AAAI](https://ojs.aaai.org/index.php/AAAI/article/view/42498)).
- **LoRA is not a free lunch for memory.** On Clay, LoRA used more memory than a frozen encoder, and full fine-tuning ran out of memory on a 40 GB A100 ([arXiv](https://arxiv.org/html/2409.09907v1)).
- **This search found no application of DoRA, QLoRA or side-tuning to any geospatial foundation model.** That gap matters for an 8 GB laptop.

The spectrally flexible designs are the more strategic gap, because each solves the band-interface problem natively, yet none has been grafted onto Prithvi's weights:
- **DOFA** and **Copernicus-FM** generate patch-embedding weights from each band's wavelength and bandwidth. Copernicus-FM beat DOFA on all 15 Copernicus-Bench tasks, and removing its metadata cut EuroSAT-S1 accuracy from 81.0 to 56.9 ([arXiv HTML v3](https://arxiv.org/html/2503.11849v3)).
- **Panopticon** cross-attends over per-channel tokens and subsamples channels during training ([arXiv](https://arxiv.org/abs/2503.10845)).
- **SenPa-MAE** encodes each band's spectral response function ([arXiv](https://arxiv.org/abs/2408.11000)).
- **FlexiMo** adds tests of physical consistency, permuting and perturbing wavelengths ([arXiv](https://arxiv.org/abs/2503.23844)).

Knowledge-guided objectives sit entirely in other models' pretraining:
- linear spectral mixing plus spectral-angle losses ([arXiv](https://arxiv.org/abs/2512.12445));
- masking guided by spectral indices ([SIGMAE](https://arxiv.org/abs/2603.07463));
- targeted band masking plus inference of water-quality ("bio-optical") indices ([SpecTM](https://arxiv.org/abs/2603.22097)).

The search found no foundation-model paper of any kind that uses mineral spectral libraries or the depth of SWIR absorption features as supervision. There is one more cautionary signal. In a water-body study without a foundation model, index inputs helped by 15.26 pp but a hard spectral-consistency loss cost about 12 pp ([Springer](https://link.springer.com/article/10.1007/s41976-026-00290-3)). Spectral knowledge should therefore enter as information or a soft target, not as a hard constraint.

## Prithvi already maps mines; nobody maps India's iron ore

Mine detection with Prithvi-EO-2.0 is already published, so "first foundation model for mine detection" is not available as a claim.

**SmallMinesDS** (IEEE GRSL 2025) fine-tuned Prithvi-EO-2.0 through TerraTorch on 4,270 Ghanaian artisanal gold-mining patches ([PDF](https://elib.dlr.de/221107/1/SmallMinesDS.pdf)). Mining-class IoU:

| Model | Mining IoU |
|---|---|
| Prithvi-EO-2.0 300M (recall 0.8689) | **0.7579** |
| Prithvi-EO-2.0 600M | 0.7560 |
| U-Net, ImageNet-pretrained ResNet-50 (recall 0.8009) | 0.7539 |
| U-Net from scratch | 0.6513 |
| Random forest | 0.5027 |
| SAM-2 | 0.4261 |

Prithvi drew sharper mine boundaries near settlements. But the comparison has three limits:
- Only 15M of 300M parameters were trainable, so the encoder was probably mostly frozen (inferred from the parameter counts).
- Training and test patches were split 70:30 by histogram binning, not by geography.
- The dataset's Sentinel-1 and DEM channels were never given to Prithvi.

**A November 2026 coal-mine preprint** (EarthArXiv) found six-band Prithvi best on mine recall (0.6975) and mIoU (0.6971). It named the "spectral dilution" that sank SegFormer at 15 bands. Its labels are weak: Global Coal Mine Tracker sites matched to mine footprints, not audited ground truth ([EarthArXiv](https://doi.org/10.31223/X5JJ99); [GitHub](https://github.com/pyaada/gscm-segmentation)). It is also the only study found that compares tuning regimes on mines: fully trainable and delayed-unfreeze Prithvi **both underperformed the frozen encoder** on mine-class metrics. The authors link this to the small, imbalanced training set and call it "not a universal rule". They give no numbers for the two losing regimes, ran no repeated seeds, and did not report testing LoRA. Their manual audit judged only 50.7% of the 444 test polygons correct ([PDF](https://eartharxiv.org/repository/object/16192/download/28003/)).

The negative results matter as much:
- VitSegh24 abandoned Prithvi-100M because it underperformed ([IJCAI PDF](https://www.ijcai.org/proceedings_aai4g/2024/0004.pdf)).
- Frozen Prithvi-EO-2.0 lost to DINOv2 at classifying tailings storage facilities (macro-F1 0.34 vs 0.44). The author suggests pretraining data favour natural scenes over industrial sites ([NeurIPS](https://neurips.cc/virtual/2026/180779)).
- A thesis transferring a gold-mining model from Peru to Ghana found that no domain-adaptation method beat training on source data alone. Standardising inputs with target-region statistics recovered most of the lost accuracy ([OpenAlex](https://api.openalex.org/works?filter=fulltext.search:Prithvi-EO-2.0)).

Other foundation models do no better than small CNNs:
- Amazon Mining Watch's ensemble of small from-scratch CNNs beat probes on foundation-model embeddings on held-out regions ([Earth Genome](https://www.earthgenome.org/blog/amazon-mining-watch-august-2026-update)).
- TESSERA embeddings only matched raw Sentinel-2 for mapping illegal gold mining (garimpo) in Brazil ([Strathprints](https://strathprints.strath.ac.uk/97517/)).
- Clay embeddings retrieved heavy rare-earth precipitation pools in Myanmar with AUC 0.95, but on 3 m PlanetScope imagery ([ML4RS PDF](https://ml-for-rs.github.io/iclr2025/camera_ready/papers/16.pdf)).

### Mining benchmarks have never seen a foundation model

The mining benchmarks most relevant to a Sentinel-2 iron-ore study have never tested a foundation model.
- **EuroMineNet** (ISPRS J. 2026) covers 133 EU mine sites, 50 of them metallic, with annual Sentinel-2 imagery from 2015 to 2024. The best footprint mapper, UperNet with a Swin backbone, reached overall F1 (OF1) **0.8558**. Change detection peaked at **0.5119**, and change detection over one-year intervals at **0.3381** ([arXiv HTML](https://arxiv.org/html/2510.14661v1)).
- **MineNetTrace**'s trajectory method cut false one-year changes about **14-fold** and the share of pixels flipping class from 3.1% to 0.6%, without retraining the underlying model. Two labelled masks per site worked as well as ten ([arXiv](https://arxiv.org/abs/2611.37858)).

Scores swing with label quality:
- Coarse Tang & Werner polygons gave MineSegSAT a test F1 of 0.50 ([arXiv](https://arxiv.org/abs/2311.01676)) and VitSegh24 0.105.
- Curated labels give IoU or F1 of 0.75–0.86.

The closest deep-learning precedent in an iron-ore basin is Kryvyi Rih, Ukraine, all scored against OpenStreetMap labels ([CEUR](https://ceur-ws.org/Vol-4346/paper4.pdf)):

| Method | Mining-land IoU |
|---|---|
| U-Net | **0.826** |
| U-Net on RGB only | 0.764 |
| B12/B8A band-ratio threshold | 0.538 |

### India: almost no prior deep-learning work

India itself is nearly empty. Deep-learning mine mapping there covers:
- coal versus non-coal Sentinel-2 patches ([TNO PDF](https://publications.tno.nl/publication/34638118/iZUTzR/madhuanand-2021-deep.pdf));
- Bengaluru granite quarries, with an external audit in a separate area (PSPNet F1 93.4%) ([PubMed](https://pubmed.ncbi.nlm.nih.gov/41196908/));
- a proposal to detect sand mining with foundation models ([NeurIPS](https://nips.cc/virtual/2023/76963)).

The government's Mining Surveillance System reportedly turned only 14% of its alerts into confirmed illegal mining ([The Wire](https://thewire.in/political-economy/a-system-to-identify-illegal-mining-raises-hundreds-of-alerts-governments-sleep-on-half-of-them)).

Prithvi has been used in India for:
- smallholder crops in Telangana ([DOI](https://doi.org/10.1016/j.procs.2025.09.632));
- coastal mangrove and aquaculture mapping near Surat, where a U-Net was not outperformed ([NASA](https://science.data.nasa.gov/blog/prithvi-foundation-model-coastal-mapping));
- flood mapping with Indian Resourcesat and EOS-04 imagery ([DOI](https://doi.org/10.1109/igarss55030.2025.11314067));
- Himalayan burn scars ([IBM](https://research.ibm.com/publications/finetuning-geospatial-foundation-model-for-wildfire-scars-in-himalayan-region));
- road extraction transferred to Indian LISS-IV imagery ([DOI](https://doi.org/10.1109/MIGARS72065.2026.11689334)).

Its only mining appearance is a system description with no metrics in a low-evidence journal ([DOI](https://doi.org/10.56975/ijcrt.v14i10.401341)).

Iron-ore remote sensing in the three target belts is entirely classical (no deep learning):
- **Singhbhum–Keonjhar:** ASTER relative band depth ([DOI](https://doi.org/10.1007/s43538-025-00504-0)).
- **Bailadila:** Hyperion spectral-angle mapping of hematite classes ([Springer](https://link.springer.com/article/10.1007/s42452-021-04213-3)).
- **Noamundi:** Hyperion spectral unmixing to estimate ore grades ([DOI](https://doi.org/10.1016/j.jag.2013.09.004)).
- **Joda West Fe–Mn mine:** Sentinel-2 classification of mining waste ([DOI](https://doi.org/10.46873/2300-3960.1003)).
- **Bellary–Hospet–Sandur:** only a magnetic-mapping paper ([Springer](https://link.springer.com/article/10.1007/s12594-018-0831-z)).

### Why the physics favours a spectral contribution

The physics gives a concrete, citable reason Prithvi is suboptimal for iron ore:
- Sentinel-2 has several bands across the roughly 0.9 µm iron absorption feature, enough to fit its shape ([DOI](https://doi.org/10.3390/rs71012635)).
- The Kryvyi Rih study computes iron-absorption parameters from **B6, B8A and B9** ([CEUR](https://ceur-ws.org/Vol-4346/paper4.pdf)).
- Prithvi's six HLS bands (B2, B3, B4, B8A, B11, B12) keep B8A but drop B5–B7 and B9.

Simple band ratios work but are not specific:
- A Sentinel-2 B4/B3 ratio identified hematite on acid-mine-drainage surfaces with F1 0.78–0.80, checked against XRD ([MDPI](https://www.mdpi.com/2072-4292/18/13/2240)).
- B12/B8A responds equally to "ploughed fields, slag, rusty roofs and industrial yards" ([CEUR](https://ceur-ws.org/Vol-4346/paper4.pdf)).
- India's lateritic soils are an obvious false-positive source (an inference).

That combination is the opening: informative bands sit outside Prithvi's input, ratios alone are non-specific, and the spatial context of pits, benches and dumps is something only a learned model captures.

### Label sources

Labels can start from the global mine inventories, with commodity attached from production records:
- **Maus v2**: 44,929 polygons, CC BY-SA ([PANGAEA](https://doi.pangaea.de/10.1594/PANGAEA.942325)).
- **Tang & Werner**: 74,548 polygons tracing individual features ([GEE catalog](https://gee-community-catalog.org/projects/global-mining/)).
- **Xu et al. 2026**: 74,726 refined polygons, each with active, stable or closed status ([ESSD](https://essd.copernicus.org/articles/18/6293/2026/essd-18-6293-2026.html)).
- **Commodity**: the open mine-production database ([PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC9873908)) or Indian lease registers. No open polygon set carries commodity.

**Table 2. Which mining novelty claims are taken and which remain open**

| Claim | Status | Evidence |
|---|---|---|
| First foundation model or Prithvi for mine detection | Taken | Prithvi-EO-2.0 on Ghana gold mining ([SmallMinesDS](https://elib.dlr.de/221107/1/SmallMinesDS.pdf)); coal mines ([EarthArXiv](https://doi.org/10.31223/X5JJ99)); Prithvi-100M tried ([VitSegh24](https://www.ijcai.org/proceedings_aai4g/2024/0004.pdf)); tailings facilities ([NeurIPS](https://neurips.cc/virtual/2026/180779)) |
| Prithvi beats CNN baselines on mines | Taken and contested | Tie with ImageNet U-Net but higher recall ([SmallMinesDS](https://elib.dlr.de/221107/1/SmallMinesDS.pdf)); DINOv2 wins ([NeurIPS](https://neurips.cc/virtual/2026/180779)); small CNNs win ([Earth Genome](https://www.earthgenome.org/blog/amazon-mining-watch-august-2026-update)) |
| Prithvi resists "spectral dilution" from many bands | Taken | ([EarthArXiv](https://doi.org/10.31223/X5JJ99)) |
| First Prithvi application in India | Taken | Telangana crops ([DOI](https://doi.org/10.1016/j.procs.2025.09.632)); Indian-satellite floods ([DOI](https://doi.org/10.1109/igarss55030.2025.11314067)) |
| First rigorous foundation-model mine mapping in India | Open (cite the metric-free IJCRT system) | ([IJCRT](https://doi.org/10.56975/ijcrt.v14i10.401341)) |
| First deep-learning segmentation of Indian iron-ore mines | Open | None found; closest is Kryvyi Rih, Ukraine ([CEUR](https://ceur-ws.org/Vol-4346/paper4.pdf)) |
| First remote-sensing mine mapping of Bellary–Hospet–Sandur | Open | Only magnetics found ([Springer](https://link.springer.com/article/10.1007/s12594-018-0831-z)) |
| First image-based identification of mine commodity | Open | Closest: mine-type recognition in China ([JSTARS](https://doi.org/10.1109/JSTARS.2023.3289227)) and coal vs non-coal ([TNO PDF](https://publications.tno.nl/publication/34638118/iZUTzR/madhuanand-2021-deep.pdf)) |
| First foundation model on large industrial open-pit metal mines | Open, with caveat (coal is industrial surface mining) | EuroMineNet's metallic sites were tested without foundation models ([arXiv HTML](https://arxiv.org/html/2510.14661v1)) |
| First foundation-model results on EuroMineNet or MineNetTrace | Open | ([EuroMineNet](https://arxiv.org/abs/2510.14661); [MineNetTrace](https://arxiv.org/abs/2611.37858)) |
| Iron-oxide or clay ratio channels, or absorption-feature priors, in any foundation model | Open | No study found ([landslide](https://arxiv.org/html/2511.04474v1) and [SPECTRA](https://arxiv.org/html/2608.01751v1) feed raw bands only) |
| Continued pretraining of Prithvi in a mining domain | Domain open; generic idea taken | ([AWARE](https://doi.org/10.1109/JSTARS.2026.3733890); [Gulf](https://doi.org/10.1109/iciice69672.2026.11565097)) |
| SAR or DEM fed into Prithvi for mines | Partly open (DEM-via-adapter method taken for landslides) | SmallMinesDS never fed S1 or DEM to Prithvi ([PDF](https://elib.dlr.de/221107/1/SmallMinesDS.pdf)) |
| Per-class mining results for Prithvi on standard benchmarks (ForestNet "Mining", BigEarthNet-43 "Mineral extraction sites") | Open | Only aggregate metrics reported ([GEO-Bench](https://arxiv.org/html/2306.03831v2); [ForestNet](https://ar5iv.labs.arxiv.org/html/2011.05479)) |

## Five methods can turn the gaps into defensible claims

The strongest paper pairs two things:
- **a task no one has published:** Indian iron-ore mine detection with commodity identification, tested leave-one-belt-out;
- **a method aimed at the documented bottleneck:** spectral information outside Prithvi's six-band input.

It then proves the method under the protocols reviewers now expect. The candidates below are ordered by recommended priority. Each is my proposal, built from the cited evidence; none has been tested.

### Candidate 1: an iron-absorption spectral router (recommended headline method)

**Design.** Keep Prithvi's six HLS input slots as an untouched anchor feeding the frozen patch embedding. Map Sentinel-2 bands by name: B2, B3, B4, B8A, B11, B12 (B8A, not B8, goes in the NIR slot). Then add a correction branch whose inputs are grouped by physics rather than treated as anonymous bands:
- **Group 1:** the omitted Sentinel-2 bands B5, B6, B7, B8 and B9.
- **Group 2:** absorption-feature parameters computed on the fly: the depth of the roughly 0.9 µm iron feature after removing the spectral background ("continuum") using B6, B8A and B9, plus the B4/B3 hematite, B3/B2 goethite and B12/B8A ratios.
- **Group 3:** terrain (DEM and slope).

Each group passes through its own gate and a shared 1×1 convolution whose last layer starts at zero. Training therefore begins exactly at vanilla Prithvi, so the model cannot start worse than its anchor. During fine-tuning, randomly drop whole groups. This borrows the channel sampling used in ChannelViT and Panopticon, never used when fine-tuning Prithvi, and keeps the model robust when B9 or a DEM is missing.

**Evidence that each ingredient pays:**
- Fourteen-band inputs with DEM and red-edge added 2.3–5.4 mIoU on landslides ([landslide](https://arxiv.org/html/2511.04474v1)).
- Zero-initialised band routing added 2.88 mIoU on average, while an MLP projector hurt ([SPECTRA](https://arxiv.org/html/2608.01751v1)).
- Multi-band models lose 1–2 pp when restricted to Prithvi's six bands ([PEFT](https://arxiv.org/html/2504.17397v2)).
- Naive channel stacking can collapse a model ([EarthArXiv](https://doi.org/10.31223/X5JJ99)).

**What is new over SPECTRA:**
- the physics-structured inputs;
- gates that can be read per group, showing which absorption features the model uses in each belt;
- the first use of mineral-ratio inputs in any foundation model.

**Risk.** Prithvi's authors found indices helped only the non-foundation baselines, and only marginally ([arXiv PDF](https://arxiv.org/pdf/2412.02732)). The decisive ablation therefore separates raw red-edge, physics features and both. Run it under frozen and LoRA regimes against TerraTorch's random initialisation, the landslide projection and SPECTRA's released code.

**Cost.** The router adds only thousands of parameters and fits the 8 GB laptop alongside LoRA.

### Candidate 2: spectral-completion continued pretraining

**Design.** Before supervised fine-tuning, continue Prithvi-EO-2.0's MAE training on unlabeled HLS or Sentinel-2 chips from Indian cratonic terrain: the three belts, surrounding non-mine land, lateritic plateaus and other mineral districts. Train only LoRA or SLR-style adapters, plus perhaps the last encoder block, as ExPLoRA does. Then:
- **Add a second training task:** a light head predicts the withheld bands (B5–B7, B9) and the iron-feature depth from the six visible HLS bands. The encoder thus learns iron-absorption structure without any change to its input.
- **Optionally bias masking:** steer the MAE mask toward bare, iron-rich patches, as SIGMAE does with spectral indices.

**Motivation:**
- Prithvi's frozen features are weak: kNN rank 88.7 of 100 ([geo-eval-harness](https://arxiv.org/html/2611.33990)).
- The tailings study suspects industrial scenes are under-represented in pretraining data ([NeurIPS](https://neurips.cc/virtual/2026/180779)).
- Adapter-based continued pretraining matched full fine-tuning on other ViTs ([SLR](https://hsg-aiml.github.io/2024/06/12/Parameter_Efficient_Self_Supervised_Geospatial_Domain_Adaptation.html)) and lifted linear probes by up to 8% ([ExPLoRA](https://arxiv.org/abs/2406.10973)).
- Domain-specific continued pretraining of Prithvi already helped water quality ([AWARE](https://doi.org/10.1109/JSTARS.2026.3733890)).

**Differentiation must be explicit:**
- AWARE applies band-weighted, spectral-cosine and index-consistency losses to HLS water patches. Its abstract does not say whether all weights were tuned, so novelty should rest on cross-band completion and the geology domain, not on efficiency alone.
- SpecTM masks bands and infers indices inside its own model ([arXiv](https://arxiv.org/abs/2603.22097)).
- SIGMAE guides masking with indices inside its own model ([arXiv](https://arxiv.org/abs/2603.07463)).

No paper found predicts bands outside Prithvi's input with adapters, in a geology domain.

**Evaluation.**
- Frozen probes first: the benchmark notes identify them as the easiest place to show gains.
- Then LoRA fine-tuning.
- Then a forgetting check on Sen1Floods11 and Burn Scars against the PEFT paper's LoRA scores of 90.04 and 93.33 ([arXiv v2](https://arxiv.org/html/2504.17397v2)).

**Cost.** Continued pretraining on tens of thousands of chips (AWARE used 60,855) is a small fraction of the roughly 21,000 GPU-hours spent pretraining the 300M model ([arXiv HTML v3](https://arxiv.org/html/2412.02732v3)). Prototype with Prithvi-EO-2.0-100M-TL on the laptop and run 300M on the cluster.

### Candidate 3: detect-then-identify commodity mapping

**Design.** Pair segmentation of mine footprints with a mine-level commodity classifier (iron or iron–manganese, coal, bauxite, limestone or other). The classifier uses pooled Prithvi features, the router's physics features and site context such as waste dumps, benches, processing plants and rail sidings. Labels would come from Indian lease and commodity registers or the open mine-production database, attached to Maus, Tang & Werner or Xu polygons. Multi-commodity sites such as Joda West (iron and manganese) need an explicit labelling policy ([DOI](https://doi.org/10.46873/2300-3960.1003)).

**The gap.** No image-based commodity classifier for mines exists at regional scale. The closest prior work is mine-type recognition in two Chinese provinces ([JSTARS](https://doi.org/10.1109/JSTARS.2023.3289227)) and coal-versus-non-coal patch classification ([TNO PDF](https://publications.tno.nl/publication/34638118/iZUTzR/madhuanand-2021-deep.pdf)). MineCam found segmentation IoU stable at 0.65–0.75 across mine types and materials ([DOI](https://doi.org/10.3390/rs16060955)). That suggests footprint shape alone carries little commodity signal, which is exactly where spectral physics should help, making this task a natural testbed for Candidate 1.

**Evaluation.** Report macro-F1 and per-class confusion (iron vs manganese vs bauxite vs lateritic soil) against:
- random forest on band ratios;
- AlphaEarth embeddings with random forest;
- frozen DINOv2 or Clay probes;
- Prithvi, frozen and with LoRA.

### Candidate 4: a trajectory-consistent temporal head

**Design.** Open-pit footprints mostly grow, but reclamation is real: between 1985 and 2022, 40,596 km² of mining land was disturbed and 29,285 km² reclaimed ([ESSD](https://essd.copernicus.org/articles/18/6293/2026/essd-18-6293-2026.html)). Per-date predictions should therefore form plausible trajectories. Replace TRACE-Net's after-the-fact trajectory correction with a differentiable temporal layer trained jointly with LoRA-tuned Prithvi. The layer penalises implausible class flips while still allowing slow reclamation.

**Motivation:**
- One-year change F1 on EuroMineNet is only 0.3381 ([arXiv HTML](https://arxiv.org/html/2510.14661v1)).
- TRACE-Net's after-the-fact version cut false changes 14-fold without retraining ([arXiv](https://arxiv.org/abs/2611.37858)).
- Prithvi's native four-frame design is weak on dense time series ([Analemma](https://arxiv.org/html/2611.34240)).

Even bolting TRACE-Net onto Prithvi would give the first foundation-model results on EuroMineNet and MineNetTrace. The trainable layer is the methodological claim.

**Evaluation.**
- EuroMineNet's official site split, scored with overall F1, its two temporal IoU metrics (GCA-TIoU and LCA-TIoU), one-year change F1 and pixel flip rate.
- Annual Indian composites for 2016–2026.

### Candidate 5: a wavelength-conditioned retrofit of Prithvi's patch embedding

**Design.** Distil Prithvi's six-band patch-embedding weights into a DOFA- or Copernicus-FM-style hypernetwork that generates weights from each band's central wavelength and bandwidth. Constrain it to reproduce the original weights exactly at HLS wavelengths. The frozen encoder could then ingest any Sentinel-2 band, ASTER SWIR band or hyperspectral band, with weights interpolated by wavelength.

**Payoff.** The gap is explicit in the input-adaptation notes, and the benefit is generality. DOFA itself trails Prithvi on PASTIS (37.0 vs 53.4 mIoU) ([arXiv HTML v3](https://arxiv.org/html/2412.02732v3)) and on Sen1Floods11 under CAFE's protocol (81.54 vs 82.50) ([arXiv](https://arxiv.org/abs/2601.02315)). A retrofit could keep Prithvi's stronger representation while gaining DOFA's flexibility.

**Risk.** This is the highest-risk, most general candidate, better suited to a methods venue. It must be checked against a June 2026 controlled comparison of flexible designs whose Prithvi coverage is unknown ([arXiv](https://arxiv.org/abs/2606.12595)).

**Table 3. Candidate methods, the claim each stakes, and how to test it**

| Candidate | Claim it stakes | Prior art to cite and beat | Decisive ablation | Compute tier |
|---|---|---|---|---|
| 1. Iron-absorption spectral router | First physics-structured spectral input for a foundation model; first iron-ratio inputs in any foundation model | SPECTRA ([arXiv](https://arxiv.org/abs/2608.01751)); landslide adapter ([arXiv](https://arxiv.org/abs/2511.04474)); TerraTorch default; MAESTRO's extended patch layer ([arXiv](https://arxiv.org/abs/2508.10894)) | Raw red-edge vs physics features vs both; zero vs random initial weights; with and without group dropout; frozen and LoRA | Laptop: LoRA on 300M with mixed precision and gradient checkpointing |
| 2. Spectral-completion continued pretraining | First adapter-based continued pretraining of Prithvi-EO-2.0 that predicts bands outside its input; first geology domain | AWARE; Gulf MAE (EO-1.0); SLR; ExPLoRA; SpecTM; SIGMAE | MAE only vs MAE plus completion vs plus index-guided masking; probe and LoRA; forgetting check | Prototype 100M-TL on laptop; 300M on 16–24 GB |
| 3. Detect-then-identify commodity | First image-based identification of mine commodity | Dong 2023 ([JSTARS](https://doi.org/10.1109/JSTARS.2023.3289227)); Madhuanand 2021; MineCam | With and without physics features; footprint-only vs site context; leave-one-belt-out | Laptop for frozen features plus head; cluster for full runs |
| 4. Trajectory-consistent temporal head | First foundation-model results on EuroMineNet and MineNetTrace; first trainable trajectory constraint with Prithvi | TRACE-Net; HiT-Prithvi ([arXiv](https://arxiv.org/abs/2601.13751)); dual-branch temporal adapter; L-TAE | After-the-fact TRACE-Net vs trainable layer; per-date vs native multi-frame input | Cluster; prototype on tiny-TL |
| 5. Wavelength hypernetwork retrofit | First wavelength-conditioned patch embedding grafted onto Prithvi weights | DOFA ([arXiv](https://arxiv.org/abs/2403.15356)); Copernicus-FM; Panopticon; Dias et al. 2026 | Exact reproduction at HLS wavelengths; new bands without retraining vs adapter | Laptop to distil the embedding; cluster to evaluate |

### A fair evaluation that survives review

The evaluation design is part of the contribution, because published gains over vanilla Prithvi are small on familiar regions and large only in held-out regions.

**Splits.**
- Treat the three belts as natural domains: train on two and test on the third, giving three folds.
- Add spatial-block splits within each belt as the in-distribution test.
- Never use random patch splits. Recent mining papers avoid them, and within-site evaluation inflated habitat mIoU by 14 pp in the Natura study ([Preprints.org](https://doi.org/10.20944/preprints202609.2198.v1)).

**Labels.**
- Report which inventory supplied the labels, because Tang & Werner trace individual features while Maus draws broader outlines.
- Audit a stratified sample by hand.
- Datasets built on Maus v2 or SmallMinesDS inherit share-alike licences ([PANGAEA](https://doi.pangaea.de/10.1594/PANGAEA.942325); [HF](https://huggingface.co/datasets/ellaampy/SmallMinesDS)).

**Public anchors.** Tie every claim to published numbers by also reporting on public datasets under their original protocols:
- **SmallMinesDS** with its 70:30 histogram split (Prithvi-300M 0.7579 IoU; ImageNet U-Net 0.7539), plus a spatial re-split ([PDF](https://elib.dlr.de/221107/1/SmallMinesDS.pdf)).
- **EuroMineNet**'s official site split (UperNet-Swin overall F1 0.8558; change 0.5119; one-year change 0.3381) ([arXiv HTML](https://arxiv.org/html/2510.14661v1)).
- **The GSCM coal dataset** (Zenodo, CC BY 4.0), once its protocol is public (Prithvi mIoU 0.6971) ([GitHub](https://github.com/pyaada/gscm-segmentation)).
- **Sen1Floods11 and Burn Scars** as forgetting checks against the PEFT paper ([arXiv v2](https://arxiv.org/html/2504.17397v2)).

**Baselines, in tiers:**
- **Physics only:** a B12/B8A threshold, and random forest on band ratios.
- **Supervised networks:** U-Net from scratch and with an ImageNet ResNet-50, SegFormer, UperNet-Swin.
- **Vanilla Prithvi-EO-2.0-300M in both regimes reviewers expect:**
  - a frozen encoder with UPerNet, as in PANGAEA;
  - LoRA r=16 with a UNet decoder, plus full fine-tuning, as in GEO-Bench-2.

  Map B2, B3, B4, B8A, B11 and B12 to the HLS slots, scale reflectance by 10,000 and normalise with Prithvi's own statistics. Turn TL metadata off, since in leave-one-belt-out the coordinates become a shortcut risk.
- **Prithvi plus each published adapter:** TerraTorch default, 1×1 and U-Net projections, Band-Routed Embedding, CAFE.
- **Other foundation models:** at least one stronger model (TerraMind-B, which edges Prithvi in several head-to-heads), plus cheap embedding baselines (AlphaEarth or Clay with logistic regression or random forest) ([geo-eval-harness](https://arxiv.org/html/2611.33990); [Corley et al.](https://arxiv.org/abs/2305.13456)).

**Tuning and statistics.**
- Tune every method in the same search space, with at most 16 trials judged on validation data only.
- Repeat the chosen configuration with at least five seeds; GEO-Bench recommends ten ([GEO-Bench-2](https://arxiv.org/html/2511.15658v2); [GEO-Bench](https://arxiv.org/html/2306.03831v2)).
- Report interquartile means with stratified-bootstrap confidence intervals and paired tests across seeds and folds.
- Use equivalence tests (TOST) when claiming parity, as the field-extent audit did ([arXiv](https://arxiv.org/abs/2611.00054)).

**What to report.**
- Per-class IoU and F1, precision, recall and boundary F-score; for temporal models, pixel flip rate.
- Label fractions of 1%, 10% and 100%, because Prithvi's standing relative to other models flips most at low label counts.
- Trainable parameters, peak memory, GFLOPs and latency ([geo-eval-harness](https://arxiv.org/html/2611.33990)).
- Split index files, metric code and the training scripts for each prediction head, as Analemma recommends ([Analemma](https://arxiv.org/html/2611.34240)).

**Claim rule.** Claim an improvement only if the method beats both vanilla Prithvi (the better of LoRA and full fine-tuning) and a tuned U-Net under leave-one-belt-out, with confidence intervals that exclude zero.

### Compute split: laptop versus cluster

**On the 8 GB RTX 4070 laptop**, LoRA on the 300M model is feasible but tight:
- The PEFT study measured 11.0 GB mean for LoRA at its batch size, 9.5 GB for VPT and 3.6 GB for a linear probe ([arXiv v2](https://arxiv.org/html/2504.17397v2)).
- A Sen1Floods11 study did run frozen, LoRA and full fine-tuning of Prithvi-EO-2.0 on an 8 GB RTX 3070 Ti and a Colab T4 in 12.7 GPU-hours, though it did not report batch size or precision ([GitHub](https://github.com/mertsemih/eo-foundation-flood)).

Practical steps on the laptop:
- Use 224-pixel chips, mixed precision, gradient checkpointing and batches of 2–4 with gradient accumulation.
- Run the many ablations on Prithvi-EO-2.0-100M-TL (4.7 GB peak training memory in one flood study) or tiny-TL ([arXiv](https://arxiv.org/abs/2610.34904)).
- Cache frozen features for probe experiments.
- LoRA saves only about 27–30% of memory because activations still pass through the frozen encoder (an inference in the notes). Pre-pruning with SIMPLER, which removes 79% of parameters, is a further lever ([arXiv](https://arxiv.org/abs/2603.19873)).

**Reserve the 16 GB-plus cluster** for:
- full fine-tuning (15.1 GB mean and 21.1 GB peak, so 24 GB or gradient checkpointing);
- continued pretraining;
- the repeated seeds and folds;
- 600M runs, only if the 300M gains justify them. The 600M model added nothing on SmallMinesDS: 0.7560 vs 0.7579 ([PDF](https://elib.dlr.de/221107/1/SmallMinesDS.pdf)).

## Blocked databases and abstract-level numbers bound these conclusions

**Coverage has known holes.** Semantic Scholar returned HTTP 429 (rate-limited) on every attempt, and Google Scholar's "cited by" lists were not reachable. Coverage of the Prithvi-EO-2.0 citation network therefore comes from:
- OpenAlex: 448 works citing the Prithvi-EO-2.0 record, plus 473 full-text hits, merged to 574 unique records, of which about 193 abstracts were screened;
- the arXiv API: 168 "Prithvi" records;
- Crossref title searches;
- targeted web searches.

OpenAlex's cursor paging needed an API key that was not created. Papers OpenAlex does not index, including some IGARSS papers and theses, may be missing ([OpenAlex search](https://api.openalex.org/works?filter=fulltext.search:Prithvi-EO-2.0)).

**Many publisher full texts were blocked:**
- IEEE Xplore pages rendered empty.
- CVF PDFs and ScienceDirect returned HTTP 403, and OpenReview showed bot checks.
- Nature's page for Tang & Werner required a login.
- The Exeter, IIASA and Utrecht repositories refused access.
- Some arXiv HTML pages (2511.01990, 2606.18115) returned 404.

**Most numbers are abstract-level.** Only about fifteen key papers were read in full, by automated extraction:
- the Prithvi-EO-2.0 paper and the PEFT study;
- GEO-Bench-2, TerraTorch, the landslide paper, SPECTRA and the wildfire LoRA PDF;
- the on-orbit paper, PANGAEA, Galileo, OlmoEarth, Analemma, geo-eval-harness and MAESTRO;
- SmallMinesDS, whose table was read from rendered page images.

No number in this report was reproduced.

**Several items remain unverified:**
- the GEO-Bench-2 rank table, whose tables are images;
- which Prithvi variant many 2026 application papers used;
- CAFE's reported reduction in trainable parameters, from 650M to 45.5M;
- the frozen regime in SmallMinesDS, inferred from parameter counts;
- the coal-mine study's fully trainable and delayed-unfreeze scores, which the paper describes only in words (the paper itself was read in full text after the first version of this report);
- the class list in the closest commodity prior art (Dong et al. 2023);
- whether the Prithvi-EO-2.0-tiny parameter count on its model card was copied from another card;
- the official Hugging Face fine-tuned model cards, which were never opened.

Nothing was found for PANGAEA 2.0's Prithvi-EO-2.0 results, OlmoEarth's mining-class results for Prithvi, or any per-class Prithvi score on ForestNet "Mining" or BigEarthNet-43 "Mineral extraction sites". Chinese-language literature on mine-type recognition was not searched, and it could hold commodity-classification prior art.

**The notes disagreed in places, and this report resolved the disagreements as follows:**
- **Continued pretraining of Prithvi:** the PEFT notes found none, but the direct and EO-1.0 notes found AWARE and the Gulf study. This report treats the generic idea as taken.
- **SPECTRA's use of Prithvi:** abstract-level notes left it unverified, but the full text confirms Prithvi-EO-2.0-600M.
- **Version in the Latin-hypercube paper:** one set of notes cited it as an EO-2.0 work, but its full text names Prithvi-100M.
- **MUST-Former:** it appears under two author lists and venues, a conference paper and a journal article, both reporting 81.43 water IoU on Bolivia.

**Source papers contain internal inconsistencies:**
- Prithvi-EO-2.0's 8% vs 3% improvement figures, and a wildfire gap stated as 5.6 vs 6.4;
- the Latin-hypercube paper's IoU of 0.91 vs 0.87;
- MineSegSAT's validation figures;
- EuroMineNet's patch counts;
- InstaGeo's 14M vs 16M parameter counts for its student model.

Some arXiv identifiers carry odd dates; for example, 2610.08810's first version is dated 20 September 2026.

**Coverage is time-limited.** It ends around 11 December 2026. About 75 Prithvi-EO-2.0 works appeared in roughly 24 months, about three a month by my arithmetic, and mining-specific foundation-model work accelerated in late 2026. Rerun the search immediately before submission.

## Conclusion

The main lesson of this literature is that "improving Prithvi" has mostly meant bolting generic deep-learning parts onto a model whose two well-documented weaknesses are spatial granularity and unstable fine-tuning. For iron ore, the binding constraint is different: it is spectral. The bands that resolve the iron absorption feature sit partly outside Prithvi's six-band input. The available ratios cannot tell iron ore apart from laterite, slag and ploughed soil. And the one domain-pretraining paper that used spectral losses studied water, not minerals. That reframes the contribution from new architecture to new information reaching a frozen encoder, which is a cheaper experiment on an 8 GB GPU and a cleaner novelty argument in review.

Two strategic implications follow. First, the evidence predicts where a gain will show: in held-out regions and with few labels, not on familiar test sets. Leave-one-belt-out testing is therefore the axis on which the method can win, not just good hygiene. The opponents that matter are a tuned U-Net and LoRA-tuned vanilla Prithvi, not the original paper's numbers. Second, commodity identification turns what would otherwise be an application paper into a first-of-its-kind task. It also gives spectral physics a test where footprint shape is known to carry little signal. Mining foundation-model work is accelerating (coal mines in November 2026, LAMES in May, MineNetTrace in November), so posting a preprint that stakes the India, iron-ore and commodity claims early is as important as the method itself.

## Appendix A. Complete deduplicated paper log

This log merges all six note sets and lists each work once, under its most relevant group. Results are as reported by the authors. "Unverified" means the detail came only from a snippet, a secondary page or an abstract that does not state it.

Status codes:
- **PR:** peer-reviewed journal or main conference.
- **WS:** peer-reviewed workshop.
- **PP:** preprint.
- **AB:** conference abstract.
- **DR:** data or code record.
- **TH:** thesis.
- **GL:** grey literature (blog, report or system description).

Model codes: EO-1.0 is Prithvi-EO-1.0 (100M); EO-2.0 sizes are tiny-TL, 100M-TL, 300M(-TL) and 600M(-TL).

### A1. Prithvi model papers, toolkits and official resources

| # | Paper and link | Date; venue; status | Model | Task / data | Method | Reported result | Why it matters here |
|---|---|---|---|---|---|---|---|
| 1 | Jakubik et al., "Foundation Models for Generalist Geospatial AI" ([arXiv](https://arxiv.org/abs/2310.18660)) | 28 Oct 2023; arXiv and SSRN; PP | EO-1.0 | More than 1 TB of US HLS; Sen1Floods11, burn scars, US crops, cloud gaps | MAE ViT, 3 frames, patch 16; decoder of four transposed convolutions | Water IoU 82.99 vs Swin 80.58; burn IoU 73.62 vs 71.01; crop 0.426 vs U-Net 0.420 | EO-1.0 baseline. The authors concede unseen bands "require further experimentation" |
| 2 | Szwarcman et al., "Prithvi-EO-2.0" ([arXiv](https://arxiv.org/abs/2412.02732); [DOI](https://doi.org/10.1109/TGRS.2025.3642610)) | v1 3 Dec 2024, v3 6 Mar 2026; IEEE TGRS; PR | EO-2.0 300M/600M, with and without TL | 4.2M HLS samples; GEO-Bench plus 10 downstream tasks | MAE with 3D patch embedding and TL embeddings; UPerNet; LoRA for heavy tasks; frozen encoder for GPP | Best overall on GEO-Bench (self-reported); Sen1Floods11 90.3 mIoU; landslides at 1% labels 67.0 vs U-Net 59.7; biomass RMSE 33.40 vs 27.49 | Base model. The limits its authors state are the openings |
| 3 | Gomes et al., "TerraTorch" ([arXiv](https://arxiv.org/abs/2503.20563); [DOI](https://doi.org/10.1109/IGARSS55030.2025.11243570)) | 26 Mar 2025; IGARSS 2025; PR | EO-2.0-300M-TL, EO-1.0, Clay, DeCUR | Sen1Floods11, BurnScars | Toolkit: UPerNet, UNet and FCN heads; LoRA through Hugging Face PEFT; copies weights for name-matched bands, random (Xavier) weights for new ones | BurnScars burned IoU 88.17 (best); Sen1Floods11 water IoU 80.97 vs Clay 82.43 | Default stack. Its random initial weights for new bands have never been compared with zero initialisation |
| 4 | Official EO-2.0 checkpoints and cards: tiny-TL, 100M-TL, 300M-TL-Sen1Floods11, 300M-BurnScars ([HF collection](https://huggingface.co/collections/ibm-nasa-geospatial/prithvi-for-earth-observation); [tiny-TL](https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0-tiny-TL); [IBM blog](https://research.ibm.com/blog/prithvi2-geospatial)) | 2025–2026; resource | EO-2.0 family | Edge use; floods, burn scars, canopy height (unverified) | Released weights; example notebooks | BurnScars card test IoU 87.52 (unverified); tiny card says "5M parameters" (possibly copied) | Small variants make laptop-scale ablations possible |
| 5 | EO-1.0 legacy resources: hls-foundation-os, HF EO-1.0 checkpoints, Esri ArcGIS packages, community fine-tunes ([GitHub](https://github.com/NASA-IMPACT/hls-foundation-os); [HF](https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-1.0-100M-sen1floods11); [ArcGIS](https://hub.arcgis.com/content/9af7af28dd91473bbc8ad40942e74563); [CASSINI](https://github.com/Slowlybomb/CASSINI-Hackathon/releases/tag/prithvi-models-v1); [AGU 2023](https://ui.adsabs.harvard.edu/abs/2023AGUFMIN51C0446Z/abstract)) | 2023–2025; resources and AB | EO-1.0 | Flood, burn scars, crops | MMSegmentation recipes | Sen1Floods11 card water IoU 80.46; ArcGIS burn IoU 0.73 (both unverified) | Legacy pipeline; its README now points to TerraTorch |
| 6 | "Advancing Geospatial Modeling with Prithvi-EO-2.0", University of Iceland MSc thesis ([PDF](https://skemman.is/bitstream/1946/49123/6/MSc_Thesis_Eli_Prithvi-EO-2.0.pdf)) | about 2025; TH | EO-2.0 | Sen4Map, 10 bands | Patch-embedding size chosen to divide the 15×15-pixel input | Unverified | The only (unverified) change to Prithvi's patch size |
| 7 | IRJMETS review of EO-1.0 vs 2.0 ([DOI](https://doi.org/10.56726/irjmets89186)) | 2026; low-tier journal | Both | Review | None | No experiments | Listed for completeness |

### A2. Systematic adaptation and parameter-efficient tuning studies on Prithvi

| # | Paper and link | Date; venue; status | Model | Task / data | Method | Reported result | Why it matters here |
|---|---|---|---|---|---|---|---|
| 8 | Marti-Escofet, Blumenstiel, Scheibenreif, Fraccaro, Schindler, "Fine-tune Smarter, Not Harder" ([arXiv v2](https://arxiv.org/html/2504.17397v2); [DOI](https://doi.org/10.1007/978-3-032-06106-5_30); [code](https://github.com/IBM/peft-geofm)) | Apr and Jun 2025; ECML PKDD 2025; PR | EO-1.0, EO-2.0-300M(-TL), Clay, DeCUR | Sen1Floods11, Burn Scars, reBEN-7k, m-Cashew, m-SA-Crop | LoRA r16, VPT-Deep, ViT-Adapter and linear probe, each with four decoders; 16 tuning trials. Motive: forgetting and memory | EO-2.0: full 68.14, LoRA 68.02, ViT-Adapter 65.75, VPT 64.24, linear probe 51.55. Held-out regions: 87.57 vs 82.07. Memory 11.0 vs 15.1 GB. EO-1.0 LoRA 58.77 vs full 64.03 | Sets LoRA with a UNet decoder and no metadata as the vanilla baseline to beat |
| 9 | Shibli, Nascetti, Ban, LoRA for wildfire mapping ([arXiv](https://arxiv.org/abs/2605.04989); [PDF](https://arxiv.org/pdf/2605.04989); [DOI](https://doi.org/10.1109/IGARSS60577.2026.11730554)) | 6 May 2026; IGARSS 2026; PR | EO-2.0-300M, TerraMind-B, DINOv3 | 3,820 fires in the US and Canada; trained non-boreal 2017–20, tested boreal and tundra 2021–23 | Full vs decoder-only vs LoRA r8 | Prithvi IoU 69.43 / 71.98 / 78.78 | Strongest held-out-region evidence for LoRA, but one learning rate was used for every variant |
| 10 | Li X., Caraballo-Vega, Gong, Carroll, Wang, SPECTRA ([arXiv](https://arxiv.org/abs/2608.01751); [code](https://github.com/big-data-lab-umbc/SPECTRA)) | 3 Aug and 9 Sep 2026; ACM SIGSPATIAL 2026; PR | EO-2.0-600M, ScaleMAE, SatMAE | Sen1Floods11 (13 bands), FireScars, Landslide4Sense (14 channels), SA crop | Zero-initialised gated band routing plus LoRA ranks allocated per stage by LogME | Band routing +2.88 mean mIoU over 60 configurations; MLP projector −2.28; Prithvi Sen1Floods11 86.39 vs full 86.24 (4.06% trainable); FireScars full 87.71 beats SPECTRA 85.40 | Closest prior art for any band adapter. Must be a baseline and must be differentiated |
| 11 | Asif & Aydin, fallow detection with ViT-Adapter necks and parameter-efficient tuning ([arXiv](https://arxiv.org/abs/2606.12218); [DOI](https://doi.org/10.1145/3849726.3856120)) | 10 Jun 2026; ACM SIGSPATIAL 2026; PR | EO-2.0 (300M per one note) | Fallow-field detection from USDA CDL labels | LoRA (r32 on q/v, unverified), hybrid selective unfreezing; three neck designs. Motive: single-scale ViT features suit detection heads poorly | mAP@50 0.9479; +25.70% over a baseline without the adapter | Precedent if mines are framed as objects to detect |
| 12 | Philipps, Büyüktaş, Demir, dual-branch adaptation for image time series ([arXiv](https://arxiv.org/html/2612.11516)) | 7 Dec 2026; letter; PP | Prithvi (version unstated), SpectralGPT, SoftCon | PASTIS, Sen4AgriNet (36 timestamps) | Temporal self-attention adapter compresses a long series to the frames Prithvi expects; LoRA; parallel TSViT branch | PASTIS at 36 observations: dual branch 55.25 vs TSViT 54.93 | Temporal adapters for long series are taken |
| 13 | Balogun, Khallaghi, Roy, Ramachandran, Alemohammad, deforestation attribution ([DOI](https://doi.org/10.22541/essoar.176797861.16858199/v1)) | 9 Jan 2026; ESS Open Archive; PP | EO-2.0 300M/600M | ForestNet, whose classes include a mining driver | Linear probe vs LoRA (about 2%) vs full; auxiliary inputs | Imagery only: 600M LoRA 80.40%. Full fine-tuning plus auxiliary inputs: 82.94%, +3.8 pp over ResNet-FPN | ForestNet has a mining class, but per-class mining scores are not reported |
| 14 | Díaz-Ireland et al., Natura 2000 grassland habitats ([DOI](https://doi.org/10.20944/preprints202609.2198.v1)) | 24 Sep 2026; Preprints.org; PP | EO-2.0 ViT-L | 4 parks in Spain, Portugal and France; multitemporal S2 | LoRA r16 with UPerNet; randomly sampled monthly composites | Leave-one-park-out mIoU 45.8–52.2%; evaluating within parks inflates mIoU by 14.0 pp | Quantifies split inflation and justifies leave-one-belt-out |
| 15 | Sohrabi, Quirós, Martínez García, post-fire mapping in Spain and Portugal ([DOI](https://doi.org/10.1016/j.tfp.2026.101610)) | 1 Dec 2026; Trees, Forests and People; PR | EO-2.0 | 12 wildfires; 6 S2 bands | Frozen vs LoRA; post-fire only vs pre- and post-fire | LoRA with paired images: F1 0.94, IoU 0.88; post-fire only IoU 0.84 | Before-and-after inputs help, relevant to mine change |
| 16 | Sarıyerli, flood mapping under label scarcity ([DOI](https://doi.org/10.5281/zenodo.23105699); [GitHub](https://github.com/mertsemih/eo-foundation-flood)) | 8 Oct 2026; Zenodo; PP | EO-2.0-300M (inferred) | Sen1Floods11 at 1–100% labels; 84 runs | Frozen vs LoRA vs full, against U-Nets | U-Net 0.829 vs LoRA 0.767 at 100%; 0.809 vs 0.704 at 1%; run on an 8 GB RTX 3070 Ti and a T4 | Shows 8 GB is feasible, and that U-Nets can win at every label fraction |
| 17 | Alkaee Taleghan et al., Ice-FMBench ([arXiv](https://arxiv.org/abs/2503.22516); [DOI](https://doi.org/10.1145/3764922.3771202)) | 28 Mar 2025; ACM SIGSPATIAL PoIDS 2025; WS | Prithvi 100M/300M/600M, CROMA, DOFA and others | Sentinel-1 SAR sea-ice types | Frozen vs LoRA r4 vs full | 600M: LoRA F1 0.747 vs full 0.657; U-Net 0.766 | LoRA protects the 600M model when the input modality changes; U-Net stays competitive |
| 18 | Kowsher, Zhan, Chen, landslide adaptation benchmark ([arXiv](https://arxiv.org/abs/2604.16663)) | 17 Apr 2026; PP | Prithvi inclusion unverified (one note says the models are SAM-based) | GDCLD landslides | Full vs LoRA vs AdaLoRA | Up to 95% fewer trainable parameters at comparable accuracy | The nearest AdaLoRA precedent, probably not on Prithvi |
| 19 | Castiglioni et al., "Shaping Fine-Tuning of GFMs" ([PMLR](https://proceedings.mlr.press/v292/castiglioni25a.html); [code](https://github.com/GioCastiglioni/ShapingFT)) | 2025; TerraBytes workshop at ICML 2025; WS | CROMA and SSL4EO per the repository, not Prithvi | PASTIS-HD at 1–100% labels | Encoder learning rate; partial vs full tuning | Lower encoder learning rate helps at 50–100% labels; full tuning wins at 1–10% | Recipe guidance only |
| 20 | Pant, "Auditing GeoFM Evaluation for Field-Extent Segmentation" ([arXiv](https://arxiv.org/abs/2611.00054)) | Oct 2026; TMLR (Aug 2026); PR | EO-2.0-300M, TerraMind | Field extents in 6 regions; 10 seeds | Frozen vs full, with equivalence tests (TOST) | From-scratch U-Net beats the frozen probe in 5 of 6 regions; frozen and full equivalent in 9 of 12 cells; full wins at 0.1% positive pixels | Equivalence-testing template; rare positives need full fine-tuning |

### A3. Architecture changes: hybrid encoders, decoders, necks and heads

| # | Paper and link | Date; venue; status | Model | Task / data | Method | Reported result | Why it matters here |
|---|---|---|---|---|---|---|---|
| 21 | Kaushik, Maurya, Tellman, Prithvi-CAFE ([arXiv](https://arxiv.org/abs/2601.02315); [DOI](https://doi.org/10.1109/WACVW68408.2026.00155); [code](https://github.com/Sk-2103/Prithvi-CAFE)) | 5 Jan 2026; CV4EO workshop at WACV 2026; WS | EO-2.0-600M | Sen1Floods11, FloodPlanet | Adapters in Prithvi plus a parallel CNN branch with convolutional attention, fused at several scales. Motive: foundation models miss local detail | Test 83.41 vs 82.50; Bolivia 81.37 vs 72.42 (U-Net 70.57); FloodPlanet 64.70 vs 61.91. The 72.42 Bolivia baseline appears to be a reused EO-1.0 number | Strongest local-detail fix; public code makes it a baseline for edge-heavy pits and dumps |
| 22 | Gherib et al., GL-FCR decoder ([DOI](https://doi.org/10.3390/rs18213674)) | 26 Oct 2026; Remote Sensing; PR | EO-2.0, plus TerraMind-B | Sen1Floods11; zero-shot on 509 WorldFloods v2 scenes | Decoder combining global and local context with reconstruction | Flood F1 91.08 (test) and 90.02 (Bolivia); zero-shot F1 84.56 vs 83.35 | Decoder-only gains are small; taken |
| 23 | Shah, Misra, Moorthi, Dhar, topology-preserving road extraction ([DOI](https://doi.org/10.1109/MIGARS72065.2026.11689334)) | 2026; MIGARS 2026; PR | EO-2.0 | Trained on S2 at 10 m; tested on Indian Resourcesat-2A LISS-IV at 5.8 m | Remove MAE artefacts, use all tokens, add convolutional reconstruction and Focal-Dice loss | IoU up to 65.87% | Precedent for transfer to an Indian sensor |
| 24 | Grujdin & Datcu, OntoViT-GRU ([DOI](https://doi.org/10.1109/IGARSS55030.2025.11242489)) | 2025; IGARSS 2025; PR | EO-2.0 | Flood prediction | Ontology embeddings plus a GRU decoder over frames before, during and after a flood | Feasibility only | Conceptual |
| 25 | Kostejn et al., U-Prithvi ([DOI](https://doi.org/10.4230/LIPIcs.GIScience.2025.18); [code](https://github.com/kostejnv/prithvi_segmentation)) | 15 Aug 2025; GIScience 2025; PR | EO-1.0 (inferred) | Sen1Floods11 | Prithvi fused with a U-Net; a random half-masking layer balances the two branches | Bolivia water IoU 79.68 vs 72.42; test 82.22 vs U-Net 80.69 | Earlier CNN hybrid that CAFE extends |
| 26 | Hsu, Li, Wang, evaluating and enhancing Prithvi's domain adaptability ([DOI](https://doi.org/10.1080/13658816.2024.2397441); [NSF PAR](https://par.nsf.gov/servlets/purl/10574155)) | 30 Aug 2024; IJGIS; PR | EO-1.0 | Detection and instance segmentation: Mars craters, natural features, ice-wedge polygons, EuroCrops | Band adaptation (zero-padding, duplication or retrained embedding), FPN-like multi-scale features, Mask R-CNN | Retrained embedding best (e.g., Mars mAP50 0.840 vs 0.811 zero-padded); with multi-scale features 0.859 | A detection pipeline for Prithvi already exists |

### A4. Input, band, domain and training-recipe adaptations on Prithvi

| # | Paper and link | Date; venue; status | Model | Task / data | Method | Reported result | Why it matters here |
|---|---|---|---|---|---|---|---|
| 27 | Li W., Wang, Lee, Lu, Roy, Ramachandran, Hsu, landslide hazard mapping ([arXiv](https://arxiv.org/abs/2511.04474); [HTML](https://arxiv.org/html/2511.04474v1)) | 6 Nov 2025; PP | EO-2.0 300M/600M | Landslide4Sense, GVLM-S2 | 1×1 or shallow U-Net band adapter; convolutional decoder; weighted CE, Lovász or focal loss | 14 bands with DEM, slope and red-edge: 73.62 vs 71.30 fully tuned, 71.64 vs 66.21 frozen; shuffled bands −5.6; at 1.25% labels 66.96 vs U-Net 59.70 | Feeding DEM and slope through an adapter is taken; template for terrain inputs |
| 28 | Polushko et al., flood mapping from RGB ([arXiv](https://arxiv.org/abs/2606.24120); [DOI](https://doi.org/10.1109/IGARSS60577.2026.11730984)) | 23 Jun 2026; IGARSS 2026; PR | EO-2.0-600M with UPerNet | Centimetre-scale airborne RGB | Fine-tuning on RGB only | State of the art on two datasets; best transfer to unseen events | Prithvi works on RGB alone |
| 29 | Kuzin & Shelestov, marine oil-spill detection, in Ukrainian ([KPI archive](https://ela.kpi.ua/handle/123456789/76139)) | 2025; university archive | EO-2.0 300M/600M | 512 NOAA SAR VV images | SAR rendered as RGB | 600M: 55.2% mIoU | Rendering SAR as optical input is taken |
| 30 | Islam S., cross-domain gold-mining segmentation thesis (via [OpenAlex](https://api.openalex.org/works?filter=fulltext.search:Prithvi-EO-2.0)) | 2026; Theseus; TH | EO-2.0 vs U-Net-ResNet50 | Peru to Ghana; tests in Venezuela, Indonesia, Myanmar | Seven domain-adaptation methods (CORAL, MMD, DANN, pseudo-labelling, Mean Teacher, spectral augmentation, TENT) and input standardisation | No method beat training on source data only; standardising with target statistics recovered most of the loss | Mining-specific: normalisation matters more than domain adaptation |
| 31 | Rotechanathamcharoen, Prom-on, Changaival, Thai burn scars ([DOI](https://doi.org/10.1109/ECTIDAMTNCON67592.2026.11460022)) | 4 Feb 2026; ECTI DAMT & NCON; PR | EO-2.0 | Thai burn scars | Decoder, loss and class-weight study; Fourier domain adaptation | "Acceptable"; no numbers | Fourier domain adaptation is taken |
| 32 | Labatie et al., MAESTRO ([arXiv](https://arxiv.org/abs/2508.10894); [DOI](https://doi.org/10.1109/WACV61042.2026.00029)) | 14 Aug 2025; WACV 2026; PR | EO-2.0 as an adapted baseline | TreeSatAI-TS, PASTIS-HD, FLAIR | Patch layer extended to new bands (near-zero initial weights, unverified); early vs late fusion | Prithvi 41.8 vs MAESTRO 62.6 on FLAIR#2; early fusion of dissimilar modalities hurts | Fusion-design evidence: keep SAR in a separate stream |
| 33 | Yaghmour, Crawford, Prasad, sensor-agnostic domain generalisation ([arXiv](https://arxiv.org/html/2505.01558v1); [code](https://github.com/anan0110692/GeoAI-FoundGen)) | 2025; CVPR 2025 Workshops (MORSE); WS | EO-1.0 (inferred) | C2Seg-AB (EnMAP, S2, S1), FLAIR | Conv2D spectral adapter, entropy-based pseudo-labels, MAE training from source to target | C2Seg 0.3835 vs MIC 0.3706; FLAIR 0.5280 | Source-to-target MAE plus a spectral adapter is taken for EO-1.0 |
| 34 | Mngomezulu et al., auxiliary feature injection ([DOI](https://doi.org/10.1109/igarss55030.2025.11242382)) | 2025; IGARSS 2025; PR | Prithvi (version unverified) | Global land surface temperature | Fuses HLS and ERA5-Land embeddings with auxiliary vectors | RMSE 2.23 to 2.18 | Covariate injection is taken |
| 35 | Das et al., flood mapping with Indian satellites ([DOI](https://doi.org/10.1109/igarss55030.2025.11314067)) | 2025; IGARSS 2025; PR | Prithvi (version unverified) | Resourcesat-2/2A optical plus EOS-04 SAR, India | Fine-tuning on Indian sensors | Unseen Indian flood: F1 0.825, IoU 0.646 | Prior Prithvi use with Indian sensors; cite it |
| 36 | Dasgupta & Zouaidi, EGU26-6586 ([EGU](https://meetingorganizer.copernicus.org/EGU26/EGU26-6586.html)) | 2026; EGU; AB | Prithvi (version unverified) | Sentinel-1 VV/VH flood (Kuro Siwo) | Stratified negative sampling and weighted loss | Unseen-domain mIoU 0.768 vs SegFormer 0.772 and U-Net 0.712; sampling adds about 7% mIoU | Sampling tricks are taken |
| 37 | Du, Jacome, Wang, Latin-hypercube sample selection ([MDPI](https://www.mdpi.com/2571-6255/9/4/161)) | 11 Apr 2026; Fire; PR | Prithvi-100M (EO-1.0, per full text) | Sub-Saharan burn scars | Training samples chosen by Latin-hypercube sampling over 31 fire-weather covariates; UPerNet on layers 3/5/7/11 | mIoU 0.91 vs ViT 0.69; 0.89 vs 0.86 for random sampling; 100 samples give about 94.5% of full performance | Covariate-stratified sample selection is taken |
| 38 | Godwin, Li, Cecil, Alemohammad, cloud-gap imputation ([arXiv](https://arxiv.org/html/2404.19609v1)) | 30 Apr 2024; PP | EO-1.0 | HLS cloud gaps | MAE training conditioned on cloud masks | SSIM 0.956 vs CGAN 0.912 with 400 chips | Task-specific MAE is taken |
| 39 | Gu, Li, Guan, leaf-area index retrieval under cloud ([MDPI](https://www.mdpi.com/2072-4292/18/9/1308)) | 24 Apr 2026; Remote Sensing; PR | EO-1.0 (inferred) | Leaf-area index, China | Five temporal phases; regression head; L1 plus SSIM loss | R² 0.7787 vs 0.6997 for a two-stage pipeline | Extending temporal depth is taken |
| 40 | Fang et al., annual 30 m rice map for monsoon Asia ([DOI](https://doi.org/10.1016/j.rse.2026.115256)) | 2026; Remote Sensing of Environment; PR | EO-1.0 (inferred) | Rice, 2018–2023 | Labels generated automatically from regional products, then fine-tuning | Overall accuracy 84.14% | Precedent for weak labels at continental scale |
| 41 | Shukla et al., Himalayan wildfire scars ([IBM](https://research.ibm.com/publications/finetuning-geospatial-foundation-model-for-wildfire-scars-in-himalayan-region)) | 3 Aug 2025; IGARSS 2025; PR | EO-1.0 | Himalayan burn scars | Inputs of 2, 3 or 6 bands | 2–3 bands roughly match 6 | Prithvi in an Indian region; band subsets are taken |
| 42 | Tomotaki-Dawoud et al., crop type and health on smallholder farms ([DOI](https://doi.org/10.1016/j.procs.2025.09.632)) | 2025; Procedia Computer Science; PR | EO-2.0 | Telangana, India | Temporally stacked inputs; several fine-tuning strategies | Full fine-tuning helps but needs class-imbalance handling | Earliest Prithvi-in-India precedent |

### A5. Continued pretraining, distillation, pruning and compression

| # | Paper and link | Date; venue; status | Model | Task / data | Method | Reported result | Why it matters here |
|---|---|---|---|---|---|---|---|
| 43 | Dai et al., AWARE ([DOI](https://doi.org/10.1109/JSTARS.2026.3733890)) | 2026; IEEE JSTARS; PR | EO-2.0 | Water quality in Lakes Ontario and Erie | Continued MAE training on 60,855 HLS water patches with band-weighted MSE, spectral-cosine and spectral-index-consistency losses; fusion with ERA5 weather and land cover | +5.1% test R² for Erie chlorophyll-a vs the top foundation model | Closest prior art for physics-guided continued pretraining of Prithvi; must be differentiated |
| 44 | Villota-González, AQUA-PRITHVI ([DOI](https://doi.org/10.5281/zenodo.24356737)) | 19 Nov 2026; Zenodo; DR | EO-2.0 (dataset) | 169,429 aquatic HLS samples and 2.1M in-situ observations | Corpus for domain-specific pretraining | In-situ data not yet paired with images | Template for releasing a mining-domain corpus |
| 45 | Adamu et al., Gulf domain-adaptive MAE plus LoRA ([DOI](https://doi.org/10.1109/iciice69672.2026.11565097)) | 18 Apr 2026; ICIICE 2026; PR | Prithvi-100M (EO-1.0), SatMAE | Gulf land cover | Continued MAE training on unlabeled regional S2, then LoRA (under 1% trainable) | "Significant" gain; no numbers | Regional continued pretraining is taken for EO-1.0 |
| 46 | Du A. et al., first on-orbit geospatial foundation model ([arXiv](https://arxiv.org/abs/2512.01181); [NASA](https://science.nasa.gov/science-research/ai-foundation-model-in-orbit/)) | 1 Dec 2025; PP | EO-2.0-300M teacher | Cloud, flood, landslide, biomass | Distillation into students with 512- or 256-dimensional embeddings and 4 bands | 1.2 GB to 73 MB at equal accuracy; biomass RMSE within 3%; ran on the ISS | Route to edge deployment, not a novelty target |
| 47 | "On-Orbit Execution of a Geospatial Foundation Model" ([DOI](https://doi.org/10.3390/rs18193371)) | 2026; Remote Sensing; PR | EO-2.0-300M, distilled (snippet) | Five tasks | Encoder about 16× smaller | "Broadly comparable" performance | Possibly the journal version of #46 (unverified) |
| 48 | Schmalstieg, Mueller, Samek, distilling Prithvi into compact surface-water segmenters ([arXiv](https://arxiv.org/abs/2609.20441)) | 17 Sep and 18 Nov 2026; submitted to JSTARS; PP | EO-2.0-300M teacher | Sen1Floods11; 2,500 S2 images pseudo-labelled by the teacher | Distillation from labels and probability maps into students of 1K–32.5M parameters; INT8 | A 0.7M student matches the teacher; +5.7 IoU over hand labels alone; 4.9 ms per image on a Jetson | Pseudo-label distillation is taken; useful for deployment |
| 49 | Farajpoor & Narimani, compact foundation models for flood surface water ([arXiv](https://arxiv.org/abs/2610.34904); [code](https://github.com/MohammadrezaNarimaniUCDavis/Prithvi_Tiny_Floodwater_GeoAI)) | 26 Oct 2026; PP | EO-2.0-tiny and 100M-TL (labelled "Prithvi-100M") | Sen1Floods11 | Tiny model fine-tuned, frozen or randomly initialised, vs U-Net | U-Net 0.856, tiny 0.833, 100M-TL 0.841; 100M-TL peak memory 4.7 GB | Small variants work on 8 GB; U-Net still wins |
| 50 | Kyselica et al., HiT-Prithvi for onboard flood change detection ([arXiv](https://arxiv.org/abs/2601.13751); [code](https://github.com/zaitra/HiT-change-detection)) | Jan and Mar 2026; GISTAM 2026; PR | Prithvi-tiny (presumably EO-2.0-tiny-TL) | STTORM-CD | "History Injection" keeps past context while cutting stored data by over 99% | Matches the two-date baseline; 43 FPS on a Jetson Orin Nano | A temporal-memory mechanism is taken |
| 51 | Barreiro et al., SIMPLER ([arXiv](https://arxiv.org/abs/2603.19873); [DOI](https://doi.org/10.1007/978-3-032-37174-4_34)) | Mar–Aug 2026; LNCS 2026; PR | EO-2.0, TerraMind, ViT-MAE | Datasets not named in the abstract | Layers pruned before fine-tuning, chosen by representation similarity | 79% of parameters pruned, 94% of performance kept; 2.1× faster training, 2.6× faster inference | Memory lever for 8 GB; taken |
| 52 | Said, Dietlmeier, McCaul, O'Connor, structural pruning ([DOI](https://doi.org/10.1109/WACVW68408.2026.00152)) | 2026; WACV 2026 Workshops; WS | "Prithvi-L", Clay v1, TerraMind-B | Segmentation, classification, regression | Structural pruning with L2, Hessian or Taylor criteria, compared with LoRA | Up to +2.38% mIoU at 1.4× compression | Pruning is taken |
| 53 | Said et al., "Generalised Distillation of GFMs" ([DOI](https://doi.org/10.1007/978-3-032-39385-2_41)) | 2026; LNCS; PR | Cites EO-2.0 | Unknown | Unknown | Unverified; no abstract found | Placeholder |
| 54 | Yusuf et al., InstaGeo ([arXiv](https://arxiv.org/abs/2510.05617)) | 7 Oct 2025; PP | EO-1.0 teacher (flood); EO-2.0-300M teacher (crop, locust) | Flood, crop, desert locust | Replication; students made from the teacher's first layers, trained with a KL loss | Flood 85.40 to 84.99 mIoU at 92M to 16M parameters | Distillation is taken |
| 55 | Ai et al., "Prune Before You Adapt" (NewOrder) ([NeurIPS](https://neurips.cc/virtual/2026/174611)) | 2026; NeurIPS 2026 climate workshop; WS | 4 EO encoders (Prithvi inclusion unverified) | 4 tasks | Structured pruning before fine-tuning | Best in 14 of 16 settings; 33.4% lower peak memory | Memory lever |
| 56 | Hackel, Burgert, Demir, slimmability of remote-sensing foundation models ([arXiv](https://arxiv.org/abs/2601.22841)) | Jan–Nov 2026; NeurIPS 2026; PR | 10 models, unnamed | Remote-sensing classification | Width reduction after training | Over 85% relative accuracy kept | Background |
| 57 | Snyder et al., DLRT ([arXiv](https://arxiv.org/abs/2601.08882v1)) | 12 Jan 2026; PP | Foundation models unverified | Geospatial transfer | Low-rank training under manifold constraints | Claims to beat LoRA | Background |
| 58 | Matin, Faruk, Pallickara, Pallickara, HyperKD ([arXiv](https://arxiv.org/html/2508.09453v1); [DOI](https://doi.org/10.1109/DSAA65442.2025.11248016)) | 13 Aug 2025; IEEE DSAA 2025; PR | Prithvi-100M teacher (EO-1.0) | EnMAP hyperspectral student; crop type, land cover, soil carbon | Band averaging by wavelength range, Gabor-guided masking, KL distillation | Crop mIoU 48.60 vs 41.66 from scratch | Cross-spectral distillation is taken |
| 59 | Blumenstiel et al., image retrieval with Prithvi embeddings ([arXiv](https://arxiv.org/abs/2403.02059)) | 2024; IGARSS 2024; PR | EO-1.0, frozen | BigEarthNet-43 and ForestNet-12 retrieval | Binarised embeddings | mAP 97.62% on BigEarthNet-43; 44.51% on ForestNet-12; accuracy kept at 32× compression | BigEarthNet-43 includes mineral extraction sites, so retrieval of mines is plausible |

### A6. Fusion, ensembles, frozen-embedding and probing uses of Prithvi

| # | Paper and link | Date; venue; status | Model | Task / data | Method | Reported result | Why it matters here |
|---|---|---|---|---|---|---|---|
| 60 | Tighlit, Iftene, Larabi, mixture-of-experts for cereal crops ([DOI](https://doi.org/10.1117/1.JRS.20.026515)) | 24 Jun 2026; J. Applied Remote Sensing; PR | EO-2.0 plus Satlas | Algeria; 124 image–mask pairs | Gating network combining two models | IoU 95.6%; +1.5–2.0 over the best single model | Mixture-of-experts fusion is taken |
| 61 | Perez, Kee, Rassbach, viticulture potential ([arXiv](https://arxiv.org/abs/2607.08449)) | 2026; CLEF 2026 Working Notes; WS | EO-2.0 plus U-Net | ImageCLEF AI4Agri | Ensemble | ±1 accuracy 68.32; 2nd of 7 teams | Ensembles are taken |
| 62 | Kerekes et al., Embed2Scale winning solution ([arXiv](https://arxiv.org/abs/2612.10495)) | Dec 2026; PP (challenge at CVPR 2025) | CROMA, DOFA, Scale-MAE, Copernicus-FM, EO-2.0 | NeuCo-Bench | Autoencoder fuses embeddings into 1,024 dimensions | Beats every single model | Embedding fusion is taken |
| 63 | Shao et al., crop green-up: AlphaEarth vs Prithvi ([DOI](https://doi.org/10.1109/Agro-Geoinformatics70621.2026.11667499)) | 2026; Agro-Geoinformatics; PR | EO-2.0-300M | Nebraska 2022–24; each year held out in turn | HLS with or without Sentinel-1 fusion | SAR fusion decisive across years (r about 0.75–0.81); the decoder matters more than tuning the backbone | SAR helps as a separate stream |
| 64 | Liu & Lu, forest types in Texas ([DOI](https://doi.org/10.1130/abs/2026AM-17291)) | 2026; GSA abstract; AB | EO-2.0 | S1 and S2 | Fine-tuning; how SAR enters is not described | Overall accuracy 0.78 | Weak evidence |
| 65 | Song et al., FoundationSoil ([DOI](https://doi.org/10.1145/3748636.3764177)) | 2025; ACM SIGSPATIAL 2025; PR | EO-2.0 | Soil organic carbon; 12,692 samples | Prithvi features plus 109 covariates fed to random forest and neural networks | R² 0.72 | Covariate fusion is taken |
| 66 | Chuc, foundation-model composition ([arXiv](https://arxiv.org/abs/2506.20174)) | 25 Jun 2025; PP | Prithvi (version unverified), Hiera, DOFA | 11 GEO-Bench datasets | Ensembles at feature level | Ensembles of smaller models match larger ones | Composition is taken |
| 67 | Chen Y. et al., EFDiff ([arXiv](https://arxiv.org/abs/2604.16841)) | Apr 2026; SIAM SDM 2026; PR | EO-2.0 embeddings | 32× super-resolution of land surface temperature | Prithvi embeddings condition a diffusion model through cross-attention | Beats baselines; cross-attention beats concatenation | Use as a conditioning signal |
| 68 | Chen P. et al., RSCDG ([DOI](https://doi.org/10.5194/isprs-archives-xlix-b3-2026-33-2026)) | 2026; ISPRS Archives; PR | EO-2.0 | Generating change and damage images | Prithvi as a pre-event prompt in latent diffusion with ControlNet | FID 28.92 and 37.82 | Generative use |
| 69 | Scheurer et al., LEPA ([arXiv](https://arxiv.org/abs/2603.07246); [DOI](https://doi.org/10.1109/LGRS.2026.3744978)) | Mar 2026; IEEE GRSL; PR | EO-2.0 | HLS, ImageNet | Learns to predict embeddings of transformed images | MRR above 0.8 vs below 0.2 for interpolation | Embedding manipulation |
| 70 | Hossain et al., FairRSFM ([arXiv](https://arxiv.org/abs/2610.05790); [code](https://github.com/aminurhossain/FairRSFM)) | 5 Oct 2026; PP | EO-2.0 (frozen) and others | GEO-Bench grouped by biome | Linear probing kept orthogonal to biome | m-SA-Crop 27.30 overall vs 18.47 in the Xeric/mineralogical group; BigEarthNet worst group 46.12 to 50.27 | Prithvi is weakest on mineralogical terrain |
| 71 | Shibli, Nascetti, Ban, shortcut learning in damage embeddings ([arXiv](https://arxiv.org/abs/2610.13766)) | Oct 2026; NeurIPS REO workshop 2026; WS | TerraMind, EO-2.0, DOFA, DINOv3 | xView2, BRIGHT | Whole disasters held out; feature transformations | Balanced accuracy falls from 0.807 to 0.638 on xView2 | Region hold-outs expose shortcuts |
| 72 | Moumouris et al., timing of mowing events ([DOI](https://doi.org/10.5194/isprs-archives-xlix-b3-2026-1009-2026)) | 2026; ISPRS Archives; PR | EO-2.0, several sizes, frozen | HLS time series, Greece | MLP head over sliding windows | 3D CNN best F1 (83.63%); Prithvi-600M lowest timing error | Mixed |
| 73 | Adriko et al., corn yield from embeddings ([DOI](https://doi.org/10.1109/JSTARS.2026.3752278)) | 2026; IEEE JSTARS; PR | Clay, EO-2.0, TerraMind, Presto, AlphaEarth | US county corn yield | Embeddings concatenated over time vs pooled | R² 0.82 with Clay and with Prithvi | Concatenating over time beats mean pooling |
| 74 | Tadesse et al., WATCH ([arXiv](https://arxiv.org/abs/2605.08160); [code](https://github.com/microsoft/WATCH)) | 4 May 2026; PP | Six models including EO-2.0 | Changes at archaeological sites on PlanetScope | Self-supervised change detection on embeddings | Prithvi and GeoRSCLIP give the best early warning | Analogue for illegal-mining alerts |
| 75 | Fu Z., "geographic coverage debt" ([DOI](https://doi.org/10.5281/zenodo.21130298)) | 2 Jul 2026; Zenodo; DR | EO-2.0-300M, Clay v1.5, SSL4EO | EuroSAT-MS, East to West Europe | Conformal prediction with a regional (Mondrian) correction | Restores coverage | Basis for calibrated alerts across belts |
| 76 | Khanal, IT-Flow ([DOI](https://doi.org/10.1109/igarss60577.2026.11731386)) | 2026; IGARSS 2026; PR | Prithvi, frozen (version unverified) | EuroSAT subset | Flow matching moves embeddings toward class prototypes | F1 76.36 vs 67.80 for an adapter | A frozen-feature method |
| 77 | Adjei, maize yield with one country held out at a time ([arXiv](https://arxiv.org/abs/2605.08113)) | 27 Apr 2026; PP | EO-1.0 embeddings | Sub-Saharan maize | Frozen embeddings vs spectral features | No advantage; negative R² across countries | Frozen embeddings can fail under shift |

### A7. Application studies that fine-tune, probe or compare Prithvi

| # | Paper and link | Date; venue; status | Model | Task / data | Method | Reported result | Why it matters here |
|---|---|---|---|---|---|---|---|
| 78 | Kaushik, Maurya, Tellman, Zhang, flood benchmark across S1, S2 and PlanetScope ([arXiv](https://arxiv.org/abs/2511.01990); [DOI](https://doi.org/10.1109/JSTARS.2026.3656855)) | Nov 2025; IEEE JSTARS 2026; PR | EO-2.0 ("650M"), UViT variants, Clay, DOFA | 19 sites; one region held out at a time | Benchmark | Held-out regions (PlanetScope/S2/S1): Clay 0.72/0.66/0.51 vs Prithvi 0.70/0.64/0.49; 5-image few-shot 0.24 vs 0.64; Clay about 3× faster | Prithvi is weak in few-shot settings |
| 79 | Kolluru et al., detection limits across global floods ([arXiv](https://arxiv.org/abs/2606.07780)) | 5 Jun 2026; PP | EO-2.0 | 19 flood events outside the training distribution | Applied model | Cropland IoU 52%; tree cover and built-up 4%; 23 failure modes; pipeline engineering, not model capacity, dominated errors | Pipeline errors matter more than model capacity |
| 80 | Kaushik, Tellman, Weng, FloodDuo ([DOI](https://doi.org/10.1016/j.isprsjprs.2026.10.041); [HF](https://huggingface.co/Sk-21/FloodDuo)) | 2026; ISPRS J; PR | Prithvi as baseline | PlanetScope floods | Two frozen encoders (DINOv3 and Clay) | 0.728 vs 0.678 for Prithvi on held-out regions (from the model card) | Prithvi beaten by two frozen encoders |
| 81 | Hassan et al., MUST-Former ([DOI](https://doi.org/10.1109/3SCEA68071.2026.11602978)) | 2026; 3SCEA; PR | Prithvi-100M baseline | Sen1Floods11, Bolivia | SegFormer-based model | 81.43 vs CAFE 81.37 | An efficient non-foundation model matches Prithvi hybrids |
| 82 | Yousif et al., MUST-Former journal version ([PDF](https://journal.iberamia.org/index.php/intartif/article/download/2837/333/8580)) | 2026; Inteligencia Artificial; PR | Prithvi-100M (numbers reused from #120) | Same | 27.35M-parameter model | 81.43 vs 76.62 on Bolivia | Reuses published numbers rather than rerunning (fairness caveat); author list differs from #81 |
| 83 | Demartis, Giulio Tonolo, Ajmar, Prithvi in commercial GIS ([DOI](https://doi.org/10.5194/isprs-archives-xlix-b3-2026-1263-2026)) | 2026; ISPRS Archives; PR | Prithvi (version unverified) | Burn scars, floods | Commercial GIS vs Python | Better agreement for burn scars | Deployment |
| 84 | Ornob & Aktar, Bangladesh flood susceptibility ([DOI](https://doi.org/10.5281/zenodo.23852050)) | Nov 2026; Zenodo; DR | EO-2.0 (manuscript); the record lists U-Net weights | Flood susceptibility with CMIP6 climate scenarios | Not described | Unverified | Weak South-Asian precedent |
| 85 | Vandaele et al., UK wildfire burn scars ([DOI](https://doi.org/10.5194/egusphere-egu26-14183)) | 14 Mar 2026; EGU; AB | EO-2.0, TerraMind | HLS with EFFIS and Dorset fire polygons | Fine-tuning | 0.78 vs TerraMind 0.81; machine-learning baseline 0.73 | TerraMind edges Prithvi |
| 86 | Khan et al., Western Canada burned-area benchmark ([DOI](https://doi.org/10.5281/zenodo.23996016)) | 8 Nov 2026; Zenodo; DR | EO-2.0-300M, full and LoRA | One province held out at a time | 14 configurations | Results not in the record | Pending |
| 87 | Romero Melo, burned areas in Vichada, Colombia ([DOI](https://doi.org/10.5281/zenodo.24566650); [code](https://github.com/jdromero9402/burnscars-detection-pipeline)) | 26 Nov 2026; Zenodo; TH | EO-2.0-300M-TL with UPerNet | Colombia | Full vs frozen vs U-Net trained from scratch; Focal plus Dice loss | IoU 0.449–0.462 vs U-Net 0.452–0.471 | Prithvi roughly equals a U-Net away from its US home data |
| 88 | Nejadshamsi et al., FARM canola yield ([arXiv](https://arxiv.org/abs/2510.26609); [DOI](https://doi.org/10.3390/agriengineering8010002)) | 2026; AgriEngineering; PR | EO-2.0-600M | Canola yield at 30 m | Regression on Prithvi's encoder, pre-trained on upsampled county data | RMSE 0.44, R² 0.81 | Adapting Prithvi to dense regression |
| 89 | Nejadshamsi et al., FARM reliability under distribution shift ([DOI](https://doi.org/10.3390/rs18142416)) | 2026; Remote Sensing; PR | EO-2.0 | Drift monitoring | Distance measures on inputs and latent features | Latent drift does not track prediction error | Drift scores need care |
| 90 | Kolluru et al., transferability of a released crop model ([arXiv](https://arxiv.org/abs/2610.08810)) | Sep 2026; PP | EO-2.0-600M-TL crop model | 37 events in 12 countries | MC-dropout entropy; merging classes | Overall accuracy 0.65 to 0.40; calibration error rose in 7 of 8 events; merging classes +8.4 pp | Calibration fails under shift |
| 91 | Shang, Das, Eldawy, benchmarking foundation models for agriculture ([arXiv](https://arxiv.org/abs/2606.29664)) | 29 Jun 2026; submitted to SIGSPATIAL; PP | Prithvi (likely the EO-1.0 recipe), SpectralGPT, SatMAE | 4 US states, split by region | Crop segmentation; Siamese change detection | Prithvi crop mIoU 2.28–8.65 under region splits | Collapses when regions are disjoint |
| 92 | Xie et al., "When are Foundation Models Effective?" ([arXiv](https://arxiv.org/html/2404.11797v1)) | 17 Apr 2024; PP | EO-1.0 official fine-tuned models | Crop, burn scars, flood | Against random forest, XGBoost, U-Net and others | Crop 42.69 vs U-Net 52.00; burn 74.26 vs DeepLabv3+ 81.34 | Argues the MAE pretraining task suits pixel labelling poorly |
| 93 | Sosa et al., is large-MAE pretraining effective? ([arXiv](https://arxiv.org/html/2409.18536v1)) | 27 Sep 2024; PP | EO-1.0 | Cloud gap, crop, flood, burn scars | Training from scratch with retuned hyperparameters | Scratch matches or beats Prithvi on segmentation | Untuned baselines inflate foundation-model gains |
| 94 | Yusuf et al., desert-locust breeding grounds ("Prithvi-LB") ([arXiv](https://arxiv.org/html/2403.06860v2)) | Mar 2024; PP | EO-1.0 | Locust breeding grounds | Three frames 30 days apart | F1 81.53 vs ConvLSTM 67.34 (baselines used different inputs) | Confounded comparison |
| 95 | Savitha et al., demand for agricultural machinery ([DOI](https://doi.org/10.1109/cybercom63683.2024.10803197)) | 15 Nov 2024; CYBERCOM; PR | EO-1.0 | Not described | Not described | No numbers | Low evidence |
| 96 | Bourriz et al., hyperspectral crop mapping ([DOI](https://doi.org/10.5194/isprs-archives-xlviii-4-w17-2025-69-2026)) | 15 Jan 2026; ISPRS Archives; PR | EO-1.0 | Indian Pines hyperspectral | Mapping of 200 bands to Prithvi's input unverified | Overall accuracy up to 97% vs HybridSN 99.8% | Hyperspectral input to Prithvi works poorly |
| 97 | Chen J. et al., "Benchmark Mirage" in landslide screening ([DOI](https://doi.org/10.5281/zenodo.23217170)) | 7 Oct 2026; Zenodo; DR | EO-2.0-100M-TL, U-TAE, 3D U-Net | Landslides; external tests in the Philippines and Slovenia | 3 seeds | Unresolved audit issue with input exports | Evaluation caution |
| 98 | Parra et al., geofm-landslide-benchmark ([DOI](https://doi.org/10.5281/zenodo.23326365)) | 12 Oct 2026; Zenodo; DR | TerraMind, EO-2.0 | Landslide susceptibility in Chile; spatial-block cross-validation | Against a 17-layer terrain baseline | A correction to Prithvi's input offset invalidated earlier runs | Preprocessing bugs are common |
| 99 | Mahlasi et al., ecological mapping with foundation models ([arXiv](https://arxiv.org/abs/2602.10720); [DOI](https://doi.org/10.1109/IGARSS60577.2026.11730716)) | 11 Feb 2026; IGARSS 2026; PR | EO-2.0, TerraMind vs ResNet-101 | Forest traits, land use and cover, peatlands | Fine-tuning | Both beat ResNet; TerraMind gains more from extra modalities | TerraMind is the comparator to beat |
| 100 | Kristen, Kulmer, Hirschmugl, alpine habitat change ([arXiv](https://arxiv.org/abs/2511.00073); [MDPI](https://www.mdpi.com/2072-4292/18/22/3975); [EGU26-7472](https://doi.org/10.5194/egusphere-egu26-7472); [ePLUS](https://doi.org/10.25598/agit/2026-17)) | 19 Nov 2026; Remote Sensing; PR | Clay v1/v1.5, EO-2.0-300M, DOFA, TerraMind | 0.5 m RGB+NIR plus a surface-height model (nDSM) | Full fine-tuning; bootstrap over seeds and tiles | Prithvi segmentation 0.216 vs MiT-B2 U-Net 0.226 (not significant); robustly behind Clay | The height channel had to start from random weights; bootstrap template |
| 101 | Khallaghi et al., robustness on coastal habitats ([DOI](https://doi.org/10.1109/JSTARS.2026.3698337); [NASA blog](https://science.data.nasa.gov/blog/prithvi-foundation-model-coastal-mapping)) | 2026; IEEE JSTARS; PR | EO-2.0 300M/600M per one note; not explicit in the abstract | Mangroves and pond aquaculture, including near Surat, India (blog) | Fine-tuning vs U-Net | U-Net wins except on the 12.5% and 5% data subsets | Coastal India precedent; probably the same study as the blog (unverified) |
| 102 | Wiratama et al., land cover in Sumatra and Kalimantan ([DOI](https://doi.org/10.5194/isprs-archives-xlviii-g-2025-1559-2025)) | 2025; ISPRS Archives; PR | Prithvi (version unverified), Clay, U-Net++ | Land cover | Comparison | Clay best (mIoU 0.4819) | — |
| 103 | Chhabra et al., coastline delineation on small islands ([arXiv](https://arxiv.org/abs/2511.10177)) | 13 Nov 2025; PP (NeurIPS workshop, unverified) | EO-2.0 300M/600M | Maldives; 5–181 images | Few-shot fine-tuning | F1 0.94 with 5 images | Few-shot strength on sharp boundaries |
| 104 | Yates & Qu, "When High Accuracy Misleads" ([DOI](https://doi.org/10.24018/ejece.2026.10.4.70436); [SHAD-RD](https://doi.org/10.24018/ejece.2026.10.3.70460)) | 2026; EJECE; PR | EO-2.0, frozen | Turbidity | Random vs spatial cross-validation | About 0.40 R² inflation remains | Spatial cross-validation is essential |
| 105 | de Lima & Martins, floating algal blooms ([DOI](https://doi.org/10.1016/j.isprsjprs.2026.11.021)) | 2026; ISPRS J; PR | "MAE (Prithvi)" (version unverified) | Algal blooms | Comparison | F1 0.62 vs Swin 0.73 | Weak on fine boundaries |
| 106 | Yadav, Zhai, Su, global surface coal-mine segmentation ([EarthArXiv](https://doi.org/10.31223/X5JJ99); [GitHub](https://github.com/pyaada/gscm-segmentation); [programme](https://sigspatial2026.sigspatial.org/detailed-program.html)) | 19 Nov 2026; EarthArXiv; PP (SIGSPATIAL 2026 demo) | EO-2.0-300M (TerraTorch) vs UNet, DeepLabV3+, SegFormer | Coal Mine Tracker sites matched to Tang & Werner footprints; spatial cluster splits | Prithvi with U-Net decoder on 3, 4 or 6 bands (15 bands: SegFormer only); frozen vs fully trainable vs unfrozen at epoch 10 | Frozen beat both fine-tuned regimes; six-band Prithvi best: mine recall 0.6975, mIoU 0.6971; SegFormer falls to 0.0094 IoU at 15 bands | Most direct prior art; "spectral dilution" is taken; labels are weak |
| 107 | Guthrie et al., Infra-Bench CLS ([arXiv](https://arxiv.org/abs/2609.09482)) | 8 Sep 2026; PP | 7 models including EO-2.0 | Classifying critical infrastructure | Linear probe and fine-tuning | Best model 57.9% macro-F1 vs ResNet-18 39.2% | Benchmark for recognising industrial sites |
| 108 | Lewis & Drouillard, US Army ERDC change detection ([DOI](https://doi.org/10.21079/11681/50179)) | 20 Apr 2026; technical note; GL | EO-2.0 | S2, Central Valley | Four change-detection designs | Comparing feature to feature: sensitivity 0.637 | Change-design choices |
| 109 | Shanku et al., illegal mining and deforestation ([DOI](https://doi.org/10.56975/ijcrt.v14i10.401341)) | 2026; IJCRT; GL (low evidence) | EO-2.0 plus a two-date ViT | Illegal mining | System description | No metrics | Must cite; does not block a rigorous India claim |
| 110 | Gong W. et al., urban signals from embeddings ([arXiv](https://arxiv.org/abs/2604.03456)) | 3 Apr 2026; PP | AlphaEarth, EO-2.0-300M, Clay | 14 neighbourhood indicators in 6 US metros | Regression on embeddings | AlphaEarth > Prithvi > Clay | Embedding comparison |
| 111 | Kontogiorgakis et al., soil moisture ([arXiv](https://arxiv.org/abs/2602.18083)) | Feb 2026; IGARSS 2026; PR | EO-2.0-300M | Soil moisture | Embeddings | R² 0.515 vs 0.514 for hand-crafted features | Embeddings add little for physical regression |
| 112 | Hamonangan & Ismail, land-surface-temperature embeddings ([DOI](https://doi.org/10.5281/zenodo.23440203)) | 17 Oct 2026; Zenodo; DR | EO-2.0-300M-TL, TerraMind | 480 m temperature, Flanders | Frozen embeddings | Results not in the record | — |
| 113 | Johnson, heat and health risk ([DOI](https://doi.org/10.3389/fenvs.2026.1770260)) | 2026; Frontiers in Environmental Science; PR | Prithvi-WxC, Prithvi-EO, Granite-LST | Hourly surface temperature, Indianapolis | Pipeline of models | Error under 2 °C | — |
| 114 | Hong, WaterOrCrop ([DOI](https://doi.org/10.5281/zenodo.24089881)) | 2026; Zenodo; DR | EO-2.0-600M plus four other models | Irrigation signals in embeddings | Probes | — | — |
| 115 | Rached, "The Earth Was Never Square" ([DOI](https://doi.org/10.5281/zenodo.24079735)) | 9 Nov 2026; Zenodo; DR | Backbones unverified | PASTIS | Tokens shaped by parcel boundaries on a frozen backbone | Boundary F 0.32 to 0.70 | Non-square tokens fix boundaries; relevant to pit edges |
| 116 | Rojas Sánchez, vision-language thesis ([DOI](https://doi.org/10.71590/1992/77573)) · Shah, Kumar, Bokati, zero-shot geometric probe ([DOI](https://doi.org/10.2139/ssrn.7418102)) | 2025 and 2026; TH and SSRN PP | EO-2.0 | Vision-language; disturbance | Not available | Unverified | — |
| 117 | Zimmer et al., pretraining that tolerates data gaps ([DOI](https://doi.org/10.5194/egusphere-egu26-7697)) | 2026; EGU; AB | ViViT (critique of Prithvi-EO-2.0's sampling) | — | Masked pretraining designed for gaps | — | Prithvi's pretraining allows only tiny gaps |
| 118 | Kreismann, urban heat islands ([arXiv](https://arxiv.org/html/2509.16617); [DOI](https://doi.org/10.18420/skill2025_16)) | 2025; GI SKILL; PR | Prithvi via TerraTorch (version unverified) | Landsat-8 plus ERA5 surface temperature | Fine-tuning | Error 1.74 °C vs 2.81 °C without fine-tuning; responses to spectral-index edits physically inconsistent | Physics-consistency tests expose weaknesses |
| 119 | Erdem et al., invasive aquatic plants from drone imagery ([DOI](https://doi.org/10.1109/IGARSS60577.2026.11730681)) · Ahmed, desert solar farms ([DOI](https://doi.org/10.31223/X5SC1Q)) · Jacome et al., shrimp ponds ([DOI](https://doi.org/10.1080/17538947.2025.2538214)) | 2025–2026; PR and PP | "Prithvi 100M" (EO-1.0 for shrimp ponds; version ambiguous for the others) | Drone RGB; solar farms; aquaculture | Fine-tuning | 93.52% vs ResNet-50 98%; 57% of solar-farm foreground probabilities below 0.50; shrimp mIoU 0.970 | Under-confidence on industrial targets in deserts; built ponds segment well |
| 120 | Li W., Lee, Wang, Hsu, Arundel, assessment of Prithvi for floods ([arXiv](https://arxiv.org/abs/2309.14500); [DOI](https://doi.org/10.1145/3615886.3627747)) | 13 Nov 2023; GeoAI '23 workshop; WS | EO-1.0 | Sen1Floods11 | Standard fine-tuning, mean of 10 runs | Test: U-Net 84.03 vs Prithvi 81.98; Bolivia: Prithvi 76.62 vs U-Net 70.57 | Classic pattern: loses on the test set, wins on the held-out region |
| 121 | Tanaka & Tsutsumida, Presto vs Prithvi-100M ([arXiv](https://arxiv.org/abs/2509.23035)) | 27 Sep 2025; PP | EO-1.0 baseline | Sen1Floods11, S1 and S2 | Presto, 0.4M parameters | Presto with optical plus SAR F1 0.896 vs Prithvi 0.876 | Tiny pixel models compete |
| 122 | Remaining Prithvi applications: HLS-GPT ([arXiv](https://arxiv.org/abs/2606.18115)); aerosol optical depth with ViTCG ([arXiv](https://arxiv.org/abs/2605.00678)); EGU25 cloud-gap filling ([DOI](https://doi.org/10.5194/egusphere-egu25-16634)); Sentinel-3 ocean-colour model on Prithvi's architecture ([arXiv](https://arxiv.org/abs/2509.21273); [DOI](https://doi.org/10.1109/TGRS.2026.3732792)); EO AI Ready pipeline ([MDPI](https://www.mdpi.com/2072-4292/18/13/2152)); PrithviWetlandBurn ([GitHub](https://github.com/reimanrey93/PrithviWetlandBurn)); QuantumPrithvi ([DOI](https://doi.org/10.5281/zenodo.18212454)); a federated finance paper ([arXiv](https://arxiv.org/abs/2606.10658)) | 2025–2026; mix of PR, AB, PP, GL | Various | Reflectance reconstruction, aerosols, ocean colour, wetland burn, others | Various | HLS-GPT and ViTCG beat Prithvi (62% lower error for ViTCG); PrithviWetlandBurn: partial unfreezing 0.9155 IoU > LoRA 0.9010 > frozen 0.8960 | Mostly background. Partial unfreezing is a cheap baseline. Weather (Prithvi-WxC) papers are excluded |

### A8. Benchmarks and model papers that evaluate Prithvi, and checked benchmarks that do not

| # | Paper and link | Date; venue; status | Model | Task / data | Method | Reported result | Why it matters here |
|---|---|---|---|---|---|---|---|
| 123 | Marsocci et al., PANGAEA ([arXiv](https://arxiv.org/abs/2412.04204); [HTML](https://arxiv.org/html/2412.04204v2); [repo](https://github.com/VMarsocci/pangaea-bench)) | Dec 2024 and Apr 2025; IEEE GRSM (Dec 2025, DOI 10.1109/MGRS.2025.3628194); PR | Prithvi-1.0 100M, 11 other foundation models, U-Net and ViT trained from scratch | 11 datasets | Frozen encoder with UPerNet; 10/50/100% labels | Prithvi average rank 11.0 vs U-Net 4.89. Fine-tuning lifts xView2 from 49.35 to 57.33. Dropping normalisation costs 19% on MADOS. Testing on a new region costs 64% on FBP | The frozen-encoder baseline protocol; the repository now supports EO-2.0 and fixed a Prithvi patch-embedding bug |
| 124 | Lacoste et al., GEO-Bench ([arXiv](https://arxiv.org/html/2306.03831v2)) | Jun 2023; NeurIPS Datasets & Benchmarks (unverified); PR | No Prithvi | 12 datasets, including m-forestnet (with a "Mining" class) and m-bigearthnet (with "Mineral extraction sites") | At least 10 seeds; interquartile mean; bootstrap intervals | — | Statistical protocol; contains the mining classes |
| 125 | Simumba et al., GEO-Bench-2 ([arXiv](https://arxiv.org/abs/2511.15658); [HTML](https://arxiv.org/html/2511.15658v2); [AI Alliance](https://thealliance.ai/blog/geo-bench-2-from-performance-to-capability-rethinking-evaluation-in-geospatial-ai)) | Nov 2025 and Feb 2026; TMLR 2026 per OpenAlex; PR (unverified) | EO-2.0-300M-TL and 600M-TL plus 12 others | 19 datasets grouped into 9 capabilities | Full fine-tuning; at most 16 tuning trials; 5 repeats | 600M-TL among the top three for multispectral-dependent tasks; DINOv3-7B could not beat Prithvi on crop classification; freezing the encoder causes drops | The fine-tuning protocol to follow; it has no mining dataset |
| 126 | Fibaek et al., PhilEO Bench ([arXiv](https://arxiv.org/html/2401.04464v1)) | 9 Jan 2024; IGARSS 2024 (unverified) | Prithvi-1.0, SatMAE, U-Nets | Global S2: building density, roads, land cover | Linear probe and fine-tuning | Prithvi has the lowest error on building density, but a U-Net captures finer detail; "even a basic U-Net" outperforms it | MAE ViTs are poor at image-to-image tasks |
| 127 | López-Cifuentes, Martínez-Ferrer, Bravo Pérez-Villar, Analemma ∞ ([arXiv](https://arxiv.org/abs/2611.34240); [HTML](https://arxiv.org/html/2611.34240)) | 25 Nov and 2 Dec 2026; PP | EO-2.0-300M plus TESSERA, OlmoEarth and others | 6 temporal datasets | Frozen embeddings; 3 seeds | Prithvi falls below the from-scratch model on most tasks; PASTIS-R 31.28 vs TESSERA 66.67; three unstated protocol choices shift scores 7.6–18.6 mIoU | Temporal weakness; reporting checklist |
| 128 | Lehmann et al., geo-eval-harness ([arXiv](https://arxiv.org/abs/2611.33990); [HTML](https://arxiv.org/html/2611.33990); [code](https://github.com/torchgeo/geo-eval-harness)) | 25 Nov 2026; PP | 100 models including EO-2.0 300M and 600M | 6 classification and 14 segmentation datasets | kNN and linear probes; frozen or LoRA encoders with UPerNet | Prithvi-300M all-band rank 27.8 of 85; 600M kNN rank on RGB 88.7 of 100; top-10 confidence intervals overlap 73% of the time | Norms for reporting compute and confidence intervals |
| 129 | Jakubik et al., TerraMind ([arXiv](https://arxiv.org/abs/2504.11171); [DOI](https://doi.org/10.1109/ICCV51701.2025.00693)) | Apr 2025; ICCV 2025; PR | TerraMind vs Prithvi 2.0-300M and 1.0 | PANGAEA; Sen1Floods11; few-shot EuroSAT | Multimodal "any-to-any" generative model | Prithvi 2.0 water IoU 80.97; one-shot EuroSAT 61.06 vs 70.83 | The main comparator |
| 130 | Tseng et al., Galileo ([arXiv](https://arxiv.org/abs/2502.09356); [HTML](https://arxiv.org/html/2502.09356)) | Feb–Jun 2025; ICML 2025 (unverified) | Galileo vs Prithvi 2.0 (ViT-L) and 10 others | GEO-Bench and others | kNN, linear probe and fine-tuning, with sweeps | Prithvi average rank 11.7 vs 3.0; m-Brick-Kiln fine-tuned 98.6 | Independent re-evaluation |
| 131 | OlmoEarth team, OlmoEarth ([arXiv](https://arxiv.org/abs/2511.13655); [v1.2](https://arxiv.org/pdf/2605.20804); [v1.3](https://arxiv.org/pdf/2610.32294)) | 17 Nov 2025; PP | OlmoEarth vs Prithvi v2 Large and Huge, and others | GEO-Bench subsets; a forest-loss-driver task with a mining class | kNN, linear probe and fine-tuning | Prithvi-Huge fine-tuned m-BigEarthNet 70.6; Prithvi's mining-class result not retrieved | Holds a mining-class result not yet extracted |
| 132 | Brown et al., AlphaEarth Foundations ([arXiv](https://arxiv.org/html/2507.22291v2); [GEE tutorial](https://developers.google.com/earth-engine/tutorials/community/satellite-embedding-05-similarity-search?hl=en)) | Jul and Sep 2025; PP | AlphaEarth vs Prithvi (variant unclear), Clay, SatCLIP | 15 evaluations | kNN and linear transfer | 23.9% lower error than the next-best method | Cheap embedding baseline; no mining application found |
| 133 | Wang Y. et al., Copernicus-FM and Copernicus-Bench ([arXiv](https://arxiv.org/html/2503.11849v3)) | Mar–Jul 2025; ICCV 2025; PR | No Prithvi in results | 15 tasks | Hypernetworks that generate weights from wavelength or variable name; metadata | Removing metadata: EuroSAT-S1 81.0 to 56.9; beats DOFA on all 15 tasks | Hypernetwork design to retrofit onto Prithvi |
| 134 | Bountos et al., FoMo-Bench ([arXiv](https://arxiv.org/html/2312.10114v3)) | AAAI-25; PR | No Prithvi in the main text | Forest monitoring | — | — | Not a Prithvi benchmark |
| 135 | Corley et al., "resizing and normalization matters" ([arXiv](https://arxiv.org/abs/2305.13456); [CVF](https://openaccess.thecvf.com/content/CVPR2024W/PBVS/html/Corley_Revisiting_Pre-trained_Remote_Sensing_Model_Benchmarks_Resizing_and_Normalization_Matters_CVPRW_2024_paper.html)) | May 2023; CVPR 2024 workshop (PBVS); WS | ImageNet models | EuroSAT, So2Sat | Match each model's pretraining image size and normalisation | EuroSAT accuracy 0.66 to 0.91 | Preprocessing must match pretraining |
| 136 | Naveen et al., composition-aware pretraining ([arXiv](https://arxiv.org/abs/2608.30817)) | 31 Aug 2026; PP | A 36.8M model vs SatMAE and EO-2.0 | Retrieval, scene classification | — | ForestNet-12 mAP@10 0.279 to 0.434 | Small specialised models beat Prithvi on retrieval |
| 137 | Perera et al., Arctic-domain MAE ([arXiv](https://arxiv.org/abs/2605.30467)) | 28 May 2026; PP | Domain-pretrained ViT-L vs EO-2.0 | Very-high-resolution Arctic imagery | — | At least 15 pp better mean F1 than Prithvi | Domain pretraining beats a general model |
| 138 | Dionelis et al., scaling laws on PhilEO Bench ([arXiv](https://arxiv.org/abs/2506.14765)) | 17 Jun 2025; PP | Their models vs TerraMind and EO-2.0 | PhilEO Bench | — | Prithvi numbers not in the abstract | — |
| 139 | Benchmarks whose inclusion of Prithvi-EO-2.0 is unverified: Cryo-Bench ([arXiv](https://arxiv.org/abs/2603.01576)); EarthShift ([arXiv](https://arxiv.org/abs/2605.29330)); "Beyond Accuracy" calibration ([arXiv](https://arxiv.org/abs/2608.16614)); RSPDBench ([arXiv](https://arxiv.org/abs/2609.23427)); xBD-S12 ([DOI](https://doi.org/10.5194/isprs-annals-xi-2-2026-831-2026)); coastal model benchmark ([DOI](https://doi.org/10.1080/20964471.2026.2726004)); VHR-Bench ([arXiv](https://arxiv.org/abs/2611.08003)) | 2026; PP and PR | Various | Cryosphere, distribution shift, calibration, damage, coast, very high resolution | — | Foundation models 15–20% worse outside their training distribution; more overconfident under shift; "little practical benefit" for 10 m damage mapping | Motivates calibration and held-out-region testing |
| 140 | New foundation-model papers that cite Prithvi-EO-2.0 (use as a baseline unverified): THOR ([arXiv](https://arxiv.org/abs/2601.16011)); TerraFM ([arXiv](https://arxiv.org/abs/2506.06281)); AnySat ([DOI](https://doi.org/10.1109/CVPR52734.2025.01819)); RAMEN ([arXiv](https://arxiv.org/abs/2512.05025)); TerraFlow ([arXiv](https://arxiv.org/abs/2603.12762)); Clay v1.5 ([arXiv](https://arxiv.org/abs/2611.35966)); TESSERA ([arXiv](https://arxiv.org/abs/2506.20380)); HighFM ([DOI](https://doi.org/10.24963/ijcai.2026/796)); "Reuse or Relearn?" ([arXiv](https://arxiv.org/abs/2609.32756)) | 2025–2026; mix | Various | Various | — | TerraFlow claims up to 50% better F1 on GEO-Bench-2's temporal tasks | Alternative backbones and stronger temporal baselines |
| 141 | Dias et al., "Emerging Flexible Designs for Geospatial Multimodal Foundation Models" ([arXiv](https://arxiv.org/abs/2606.12595)) | 10 Jun 2026; PP | Flexible architectures (Prithvi not stated) | GEO-Bench | Like-for-like comparison with identical pretraining and evaluation | Not in the abstract | Must check before claiming a hypernetwork retrofit as novel |

### A9. Efficient-adaptation, spectrally flexible and knowledge-guided methods on other models (not applied to Prithvi)

| # | Paper and link | Date; venue; status | Model | Task / data | Method | Reported result | Why it matters here |
|---|---|---|---|---|---|---|---|
| 142 | Scheibenreif, Mommert, Borth, SLR adapters ([CVF](https://openaccess.thecvf.com/content/CVPR2024/papers/Scheibenreif_Parameter_Efficient_Self-Supervised_Geospatial_Domain_Adaptation_CVPR_2024_paper.pdf); [blog](https://hsg-aiml.github.io/2024/06/12/Parameter_Efficient_Self_Supervised_Geospatial_Domain_Adaptation.html); [code](https://github.com/HSG-AIML/GDA)) | 2024; CVPR 2024; PR | MAE, SatMAE, Scale-MAE (ViT-L) | 8 tasks, including a Sentinel-1 SAR dataset | Scaled low-rank adapters trained with MAE on unlabeled target-domain data, then fine-tuned | About 1–2% added parameters; on par with full fine-tuning; beats BitFit, (IA)3 and LoRA | Untested on Prithvi; template for Candidate 2 |
| 143 | Thoreau, Marsocci, Derksen, DEFLECT ([arXiv v2](https://arxiv.org/html/2503.09493v2)) | Mar and Sep 2025; ICCV 2025; PR | Scale-MAE, DINO-MC, Cross-Scale MAE | So2Sat, Brick Kiln, ForestNet, MADOS, Burn Scars | Shifts embeddings so RGB models handle multispectral input | Scale-MAE 64.6 at 0.2% parameters vs LoRA 63.9 at 2.1%; MADOS 50.6 vs full fine-tuning 47.0 | Untested on Prithvi |
| 144 | Khanna, Irgau, Lobell, Ermon, ExPLoRA ([arXiv](https://arxiv.org/abs/2406.10973)) | 2024–2025; ICML 2025; PR | DINOv2 and MAE natural-image ViTs | Satellite imagery | Continued self-supervised training with LoRA and 1–2 unfrozen blocks | Up to +8% linear-probe top-1 accuracy | Never applied to an Earth-observation model like Prithvi |
| 145 | Panner Selvam, Ramos-Pollán, Kalaitzis, rapid adaptation of Clay ([arXiv](https://arxiv.org/html/2409.09907v1)) | 16 Sep 2024; PP | Clay | WorldFloods on Sentinel-1; a Luxembourg flood held out | LoRA at ranks 8–1024 | Rank 256: F1 90.86 vs frozen 84.20; full fine-tuning ran out of memory on a 40 GB A100 | LoRA does not cure memory problems |
| 146 | Ligan et al., parameter-efficient tuning of multispectral models for hyperspectral images ([arXiv](https://arxiv.org/abs/2505.15334)) | 21 May 2025; PP | SpectralGPT | 5 hyperspectral datasets | LoRA, KronA, LoKr, LoRA+, KronA+ | KronA+ at 0.056% of parameters | Kronecker adapters untested on Prithvi |
| 147 | Zhang Y. et al., SpectralX ([arXiv](https://arxiv.org/abs/2508.01731)) | 2025 and 2026; ISPRS J (DOI 10.1016/j.isprsjprs.2026.06.008); PR | Spectral models (unnamed) | Spectral domain generalisation | Masked reconstruction with a spectral tokenizer and mixture of adapters, then a refinement adapter | Not captured | Two-stage template for adapting to new domains |
| 148 | Xu M. et al., MBTI ([arXiv](https://arxiv.org/abs/2607.12782); [code](https://github.com/Azhenmiddleblock/MBTI/tree/main)) | Jul and Oct 2026; IEEE TGRS (accepted); PR | Hyperspectral foundation models | 3 hyperspectral datasets | A separate LoRA branch for each spectral subset | 2.33–2.36% trainable parameters | Untested on Prithvi |
| 149 | Braham et al., SpectralEarth ([arXiv](https://arxiv.org/abs/2408.08447)) | 2024 and 2025; IEEE JSTARS; PR | EnMAP foundation models | 538,974 patches | Spectral adapter | Adapter-only fine-tuning beats training from scratch (unverified) | Hyperspectral route for minerals; mineral mapping appears only as motivation |
| 150 | Hu et al., Earth-Adapter ([arXiv](https://arxiv.org/abs/2504.06220); [AAAI](https://ojs.aaai.org/index.php/AAAI/article/view/42498)) | Apr–Nov 2025; AAAI 2026; PR | Natural-image models | 12 remote-sensing segmentation benchmarks | Mixture of adapters guided by frequency | +9.0% for domain adaptation and +3.1% for generalisation over the Rein baseline | Untested on Prithvi |
| 151 | Cao et al., CrossEarth-Gate ([arXiv](https://arxiv.org/abs/2511.20302)) | Nov 2025 – Jun 2026; PP | Natural-image models | 18 cross-domain segmentation benchmarks | Modules switched on per layer using Fisher information | Best on 16 of 18 | Untested on Prithvi |
| 152 | Mendieta et al., continual pretraining for geospatial models ([arXiv](https://arxiv.org/abs/2302.04476)) | 2023; ICCV 2023; PR | Starts from ImageNet-22k | 7 downstream datasets | Continual pretraining with several objectives on GeoPile | Beats earlier geospatial pretraining | Background on continued pretraining |
| 153 | Madadikhaljan, Prexl, Schmitt, geolocation-aware pretraining ([ISPRS Annals](https://isprs-annals.copernicus.org/articles/XI-2-2026/849/2026/)) | 3 Jul 2026; ISPRS Annals; PR | Remote-sensing foundation models | — | Regional adaptation of globally trained features | Helps where regional performance matters | Supports adapting to a region |
| 154 | Surveys and reviews: remote-sensing tuning ([PDF](https://www.sciopen.com/local/article_pdf/10.26599/CVM.2025.9450490.pdf)); onboard deployment ([MDPI](https://www.mdpi.com/2072-4292/18/2/298)); low-cost transfer for image-text retrieval ([arXiv](https://arxiv.org/pdf/2308.12509v1)); Earth-science foundation models ([arXiv](https://arxiv.org/abs/2605.12542)) | 2023–2026; PR and PP | — | — | Taxonomies; INT8 called the "safe boundary" for quantisation | — | Background citations |
| 155 | Low-cost tuning on natural-image or vision-language models in remote sensing: PeftCD ([arXiv](https://arxiv.org/pdf/2509.09572)); adapter vs LoRA ([arXiv](https://arxiv.org/html/2410.11160)); RSPrompter ([arXiv](https://arxiv.org/pdf/2306.16269)); HyperFree ([CVF](https://openaccess.thecvf.com/content/CVPR2025/papers/Li_HyperFree_A_Channel-adaptive_and_Tuning-free_Foundation_Model_for_Hyperspectral_Remote_CVPR_2025_paper.pdf)); DoRA on SAM ([T&F](https://www.tandfonline.com/doi/pdf/10.1080/15481603.2025.2494883)); VFM-ISRefiner ([arXiv](https://arxiv.org/pdf/2512.00718)); LoRA on a vision-language model ([arXiv](https://arxiv.org/pdf/2609.02187v1)); SoftCon ([arXiv](https://arxiv.org/pdf/2405.20462)) | 2023–2026; mix | SAM, DINOv3, CLIP, vision-language models | Change detection, segmentation, retrieval | Adapters, LoRA, DoRA, prompts | LoRA on a vision-language model: micro-F1 0.8275 | The only DoRA evidence in remote sensing is on SAM |
| 156 | Xiong et al., DOFA ([arXiv](https://arxiv.org/abs/2403.15356)) | 2024–2025; venue unverified | DOFA | Many tasks | Hypernetwork generates patch-embedding weights from wavelength | Claims state of the art | Retrofit candidate; DOFA trails Prithvi on PASTIS (37.0 vs 53.4) |
| 157 | Waldmann et al., Panopticon ([arXiv](https://arxiv.org/abs/2503.10845); [CVF](https://openaccess.thecvf.com/content/CVPR2025W/EarthVision/html/Waldmann_Panopticon_Advancing_Any-Sensor_Foundation_Models_for_Earth_Observation_CVPRW_2025_paper.html)) | 2025; CVPR 2025 EarthVision workshop; WS | DINOv2-based | GEO-Bench | Per-channel convolution, cross-attention over channels, channel subsampling | State of the art on GEO-Bench | Channel attention and band dropout untested on Prithvi |
| 158 | Spectral-encoding designs: SenPa-MAE ([arXiv](https://arxiv.org/abs/2408.11000)); SMARTIES ([arXiv](https://arxiv.org/abs/2506.19585)); ChannelViT ([arXiv](https://arxiv.org/abs/2309.16108)); SatMAE ([arXiv](https://arxiv.org/abs/2207.08051)); FlexiMo ([arXiv](https://arxiv.org/abs/2503.23844)); Any-Optical-Model ([arXiv](https://arxiv.org/abs/2512.17224)) | 2022–2026; GCPR, ICLR, NeurIPS, AAAI, PP | Various | Training across sensors | Spectral-response encoding; spectrum-aware projection; per-channel tokens with channel sampling; grouped bands; physical-consistency tests | Not captured | Methods to transplant; FlexiMo's wavelength-perturbation test is a sanity check |
| 159 | Resolution designs: Scale-MAE ([arXiv](https://arxiv.org/abs/2212.14532)); FlexiViT ([arXiv](https://arxiv.org/abs/2212.08013)); AnySat ([arXiv](https://arxiv.org/abs/2412.14123)); super-resolution studies Sen4x ([arXiv](https://arxiv.org/html/2505.24799v2)) and Geomatics 2026 ([DOI](https://doi.org/10.3390/geomatics6050097)) | 2022–2026; ICCV, CVPR, PP, PR | Various | — | Positional encoding scaled by ground resolution; random patch sizes; super-resolution front-ends | Super-resolution helped a SATLAS land-cover model (unverified) | None applied to Prithvi |
| 160 | Natively multimodal models: CROMA ([arXiv](https://arxiv.org/abs/2311.00566)); SkySense ([arXiv](https://arxiv.org/abs/2312.10115)); MMEarth ([arXiv](https://arxiv.org/abs/2405.02771)); Presto ([arXiv](https://arxiv.org/abs/2304.14065)) | 2023–2024; NeurIPS, CVPR, ECCV, PP | — | — | Contrastive radar-optical learning; separate spatial and temporal multimodal encoders; multi-task MAE; pixel time series | — | Alternatives to fusing modalities into Prithvi |
| 161 | Knowledge-guided pretraining: KG-MAE with linear spectral mixing and spectral-angle losses ([arXiv](https://arxiv.org/abs/2512.12445)); SIGMAE ([arXiv](https://arxiv.org/abs/2603.07463)); SpecTM ([arXiv](https://arxiv.org/abs/2603.22097)) | Dec 2025 – 2026; AAAI workshop (non-archival), Neural Networks, IGARSS 2026 | Their own MAE or self-supervised models | 5 datasets (SIGMAE) | Physics-constrained reconstruction; masking guided by spectral indices; targeted band masking plus index inference | SIGMAE beats other foundation models | Closest prior art for Candidate 2; none applied to Prithvi |
| 162 | Daruna et al., GFM4MPM ([arXiv](https://arxiv.org/abs/2406.12756); [DOI](https://doi.org/10.1145/3678717.3691268)) | 2024; ACM SIGSPATIAL 2024; PR | Masked-image model on geospatial layers | Zinc–lead prospectivity, North America and Australia | Pretraining, then prospectivity classification | Improved robustness | A foundation model for mineral exploration, not for mines |
| 163 | Tammali, Kumar, Böhlen, "Synthetic Reflections on Resource Extraction" ([arXiv](https://arxiv.org/abs/2602.09299)) | 2026; HCII 2026 | Multimodal language model | Assessing mining sites | Hand-crafted "Urban Dwelling and Mining Index" | — | A hand-crafted mining index used with AI |
| 164 | Evidence on spectral indices: water-body study ([Springer](https://link.springer.com/article/10.1007/s41976-026-00290-3)); algal-bloom study with Swin ([arXiv](https://arxiv.org/pdf/2606.17242)) | 2026; PR and PP | DeepLabV3+ and Swin (not foundation models) | Water bodies; algal blooms | Indices as inputs; a consistency loss | Index inputs +15.26 pp; consistency loss about −12 pp; NDVI/FAI only marginal (all unverified) | Mixed evidence for index inputs |
| 165 | Lyu et al., injecting global embeddings into high-resolution mapping ([arXiv](https://arxiv.org/abs/2604.19591)) · Elbarz et al., hyperspectral foundation-model benchmark ([arXiv](https://arxiv.org/abs/2510.11576)) | 2026 and 2025; PP | — | High-resolution mapping; hyperspectral cereal crops | Two paths for injecting embeddings; benchmark that excludes Prithvi | SpectralEarth ViT 93.5% overall accuracy | Late-fusion idea; hyperspectral comparator |

### A10. Mining-detection prior art: foundation models, deep learning, benchmarks, India, datasets and commodity

| # | Paper and link | Date; venue; status | Model | Task / data | Method | Reported result | Why it matters here |
|---|---|---|---|---|---|---|---|
| 166 | Ofori-Ampofo, Zappacosta, Kuzu, Schauer, Willberg, Zhu, SmallMinesDS ([elib](https://elib.dlr.de/221107/); [PDF](https://elib.dlr.de/221107/1/SmallMinesDS.pdf); [HF](https://huggingface.co/datasets/ellaampy/SmallMinesDS); [IEEE](https://ieeexplore.ieee.org/abstract/document/10982207)) | 2025; IEEE GRSL 22:2502705; PR | EO-2.0 300M/600M via TerraTorch; U-Net; random forest; SAM-2 | Artisanal gold mining in Ghana; 4,270 patches with 13 bands (S2, S1, DEM) | Weighted cross-entropy (0.9:0.1); 70:30 histogram split; Prithvi given only its six bands | Prithvi-300M IoU 0.7579 (recall 0.8689) vs ImageNet U-Net 0.7539 (recall 0.8009); 600M 0.7560; SAM-2 0.4261 | The only published Prithvi mining baseline. S1 and DEM never reached Prithvi; 15M of 300M parameters trainable suggests a mostly frozen encoder |
| 167 | Kangah & Tumawu, VitSegh24 ([IJCAI PDF](https://www.ijcai.org/proceedings_aai4g/2024/0004.pdf); [code](https://github.com/armtos-np/vitsegh)) | 2024; IJCAI AI for Good Symposium in Africa; WS | Prithvi-100M (abandoned), SegFormer | Ghana gold mining with Tang & Werner labels | — | Prithvi "less performant"; SegFormer test F1 0.105 | Coarse labels sink every model |
| 168 | Thema, transfer of foundation models to mining safety ([NeurIPS](https://neurips.cc/virtual/2026/180779)) | 2026; NeurIPS 2026 WiML poster; AB | EO-2.0-300M, frozen, vs DINOv2 | 47 tailings storage facilities in 6 countries | Frozen encoder plus logistic regression | Macro-F1 0.34 vs 0.44 | Pretraining data may under-represent industrial sites |
| 169 | Ballinger, illicit rare-earth mining in Myanmar ([ML4RS PDF](https://ml-for-rs.github.io/iclr2025/camera_ready/papers/16.pdf)) | 2025; ICLR 2025 ML4RS workshop; WS | Clay v1 embeddings | 3 m PlanetScope; rare-earth precipitation pools | Retrieval contrasting one positive and one negative example | AUC 0.95; F1 only 0.4 | Embedding retrieval can screen for mines |
| 170 | Jasansky, mine-segmentation repository ([GitHub](https://github.com/SimonJasansky/mine-segmentation)) | 2024; code (DOI 10.5281/zenodo.14229736) | Clay, SAM | ML-ready Maus and Tang data | — | No metrics | — |
| 171 | Fergus-Allen, Werkmeister, Macdonald, garimpo with TESSERA embeddings ([Strathprints](https://strathprints.strath.ac.uk/97517/)) | 12 Nov 2026; Proc. SPIE; PR | TESSERA embeddings; U-Nets | Illegal gold mining (garimpo), Brazil | Embeddings used to refine coarse labels | +5.4 pp IoU over the MapBiomas baseline; embeddings only match raw S2 | Label quality caps accuracy |
| 172 | Earth Genome, Amazon Mining Watch update ([blog](https://www.earthgenome.org/blog/amazon-mining-watch-august-2026-update)) | 31 Aug 2026; GL | Ensemble of small CNNs; probes on foundation-model embeddings; SAM2 | 23,463 S2 patches | CNNs trained from scratch | About 99% specificity and 90% sensitivity; foundation-model probes second on held-out regions | Small CNNs beat foundation-model probes |
| 173 | Tsandalidou et al., gold exploration with the Isometric autoencoder ([arXiv](https://arxiv.org/abs/2602.06748)) | 6 Feb 2026; EurIPS 2025 workshop; WS | Isometric autoencoder pretrained on Sentinel-2 | 63 images around Mindat gold deposits | Frozen embeddings with XGBoost | Patch accuracy 0.51 to 0.68 | Foundation models used for exploration |
| 174 | Chiarabini et al., captioning with TerraMind ([elib](https://elib.dlr.de/215040/)) | Jun 2025; Helmholtz AI poster; AB | TerraMind vs BLIP-2 | SmallMinesDS images | Captioning | No numbers | — |
| 175 | Classic mapping of artisanal and national-scale mining: Gallwey et al. 2020 ([DOI](https://doi.org/10.1016/j.rse.2020.111970)); Couttenier et al. 2022 ([PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC9498930)); Balaniuk et al. 2020 ([arXiv](https://arxiv.org/abs/2007.01076)); Camalan et al. 2022 ([DOAJ](https://doaj.org/article/b7956b8017984c10803d58a2a17f1792)); Nava et al. 2022 ([DOI](https://doi.org/10.1109/LGRS.2022.3220487)); Pasanisi et al. 2025 ([DOI](https://doi.org/10.3390/rs17244057)); Ngom et al. 2020 ([PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC7705338/)) | 2020–2025; RSE, PLOS ONE, Sensors, Remote Sensing, GRSL; PR | CNNs, U-Nets, FCNs, an improved U-Net, late fusion, SVM | Ghana, West Africa, Brazil, Peru, Burkina Faso, DR Congo, Senegal | Sentinel-2, Planet and S1 | Ghana omission/commission errors under 8%; precision 70% at 42% recall; 263 mines without concessions found; Peru kappa 0.92 (0.90 in other countries); DR Congo late fusion F1 73% | Established supervised baselines; late SAR fusion helps |
| 176 | MacDonald, Jacoby, Coady, MineSegSAT ([arXiv](https://arxiv.org/abs/2311.01676)) | 3 Nov 2023; PP | SegFormer | Western Canada; Tang & Werner labels | Dice, Tversky or Lovász loss | Test F1 0.5035 | Coarse labels give low F1 |
| 177 | Yu W. et al., MineNetCD ([arXiv](https://arxiv.org/abs/2407.03971); [data](https://rodare.hzdr.de/record/3251)) | 2024; IEEE TGRS 62; PR | ChangeFFT and 13 change-detection models | 100 sites; over 70k high-resolution image pairs | — | Numbers not retrieved | High-resolution mining change benchmark |
| 178 | Yu W. et al., EuroMineNet ([arXiv](https://arxiv.org/abs/2510.14661); [HTML](https://arxiv.org/html/2510.14661v1); [code](https://github.com/EricYu97/EuroMineNet)) | Oct 2025; ISPRS J 237 (Jul 2026); PR | 11 segmentation and 20 change-detection models; no foundation models | 133 EU sites (50 metallic); annual S2 2015–24 | Split by site | UperNet-Swin overall F1 0.8558; change 0.5119; one-year change 0.3381 | Open slot for foundation models |
| 179 | Yu W. et al., MineNetTrace and TRACE-Net ([arXiv](https://arxiv.org/abs/2611.37858)) | 27 Nov 2026; PP | Trajectory inference | 25 mines; 205 S2 acquisitions; 6 classes | Change detection based on trajectories | 14× fewer false changes; flip rate 3.1% to 0.6%; two masks as good as ten | Temporal constraint never tried with a foundation model |
| 180 | Handoyo et al., MineC2FNet ([arXiv](https://arxiv.org/abs/2605.24460); [DOI](https://doi.org/10.24963/ijcai.2026/800)) | 2026; IJCAI-26; PR | Teacher–student with attentive distillation | 219 images with precise mine boundaries | Learning from coarse labels first, then fine ones | Numbers not retrieved | Coarse-to-fine label strategy is taken |
| 181 | High-resolution open-pit studies: INSINet ([arXiv](https://arxiv.org/abs/2403.15032)); OM-DeepLab ([DOI](https://doi.org/10.1007/s11053-022-10114-y)); EMANet with CRF ([DOI](https://doi.org/10.3390/rs15153829)); SegMine ([DOI](https://doi.org/10.3390/app14146384)); Mask R-CNN on GF imagery ([DOI](https://doi.org/10.3390/rs12213474)); coal and reclamation ([MDPI](https://www.mdpi.com/2072-4292/17/6/1090)) | 2020–2025; mostly PR | CNNs and ViTs | Chinese and Indonesian open pits | Supervised segmentation and change detection | INSINet IoU 71.26%; EMANet mIoU 89.48%; Mask R-CNN pixel accuracy 0.9718 | High-resolution baselines; not Sentinel-2 |
| 182 | Jabłońska et al., MineCam ([DOI](https://doi.org/10.3390/rs16060955)) | 2024; Remote Sensing; PR | — | Over 2,000 images labelled with 10 mine components | Radar plus multispectral fusion | IoU 0.65–0.75 regardless of mine type or material; fusion gave no gain; extra channels hurt | Commodity is hard to infer from shape; naive fusion hurts |
| 183 | Kashtan & Hnatushenko, Kryvyi Rih iron-ore basin ([CEUR](https://ceur-ws.org/Vol-4346/paper4.pdf)) | 1 Dec 2026; ExplAI-2026 workshop; WS | U-Net with ResNet-34 | One S2 scene; OpenStreetMap labels; spatial-block cross-validation | Explainable segmentation | Mining IoU 0.826; B12/B8A threshold 0.538; RGB only 0.764 | The only deep learning in an iron-ore basin; gives a physics-threshold baseline |
| 184 | Indian mine mapping: Madhuanand et al. 2021, coal ([TNO PDF](https://publications.tno.nl/publication/34638118/iZUTzR/madhuanand-2021-deep.pdf)); Kumar & Gorai 2023, coal ([DOI](https://doi.org/10.1007/s12145-023-00955-3)); Himmy et al. 2025, Bengaluru quarries ([PubMed](https://pubmed.ncbi.nlm.nih.gov/41196908/)) | 2021–2025; PR | VGG, ResNet, DenseNet; CNN; U-Net, PSPNet, DeepLabV3+ | Coal vs non-coal patches; coal regions; granite quarries | Transfer learning; audit in a separate area | 98% validation accuracy for coal; quarry F1 94.6% inside the area and 93.4% outside it | Indian precedents, none for iron ore |
| 185 | Indian sand mining and surveillance: India Sand Watch proposal ([NeurIPS](https://nips.cc/virtual/2023/76963)); Sandhu & Dabral 2026 ([ISPRS](https://isprs-archives.copernicus.org/articles/XLIX-B3-2026/1059/2026/)); Mining Surveillance System ([NEGD](https://negd.gov.in/isl/Directory/statedata/925); [The Wire](https://thewire.in/political-economy/a-system-to-identify-illegal-mining-raises-hundreds-of-alerts-governments-sleep-on-half-of-them)) | 2023–2026; WS, PR, GL | Proposed foundation models; no ML; lease overlays | Sand mining; illegal mining alerts | — | 14% of alerts led to confirmed detection (secondary source) | Operational need for precise, calibrated detection |
| 186 | Global mining inventories: Maus 2020 ([DOI](https://doi.org/10.1038/s41597-020-00624-w)); Maus 2022 ([PANGAEA](https://doi.pangaea.de/10.1594/PANGAEA.942325)); Tang & Werner 2023 ([GEE](https://gee-community-catalog.org/projects/global-mining/)); Werner 2020 ([DOI](https://doi.org/10.1016/j.gloenvcha.2019.102007)); Maus & Werner 2024 ([Nature](https://www.nature.com/articles/d41586-023-04090-3)) | 2020–2024; Scientific Data, Comms Earth & Env, GEC, Nature; PR | — | 21,060 / 44,929 / 74,548 polygons; 295 mines of 9 commodities (no iron or coal); about 120,000 km² of mining land worldwide, 56% with no production data | Hand digitisation | Maus 2022 overall accuracy 88.3%; mine area explained by production, R² 0.73 | Label sources; none carries commodity |
| 187 | Derived datasets: open mine-production database ([PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC9873908)); ML-ready dataset ([Zenodo](https://zenodo.org/records/14195737)); land cover in 80,000 mining areas ([Zenodo](https://zenodo.org/records/15726306)); Xu et al. 2026 ([ESSD](https://essd.copernicus.org/articles/18/6293/2026/essd-18-6293-2026.html)); LAMES ([arXiv](https://arxiv.org/abs/2605.07740)) | 2023–2026; PR, DR, PP | — | 1,171 mines with production of 80 materials; 1,210 sites with mine type; 7 classes plus TanDEM-X elevation change; 74,726 polygons with status; 150 large sites plus 870 km² of artisanal mining | — | 40,596 km² disturbed and 29,285 km² reclaimed (1985–2022) | Commodity labels, chip extraction, classes inside mines, status over time, and a next benchmark |
| 188 | Lobo et al. 2018, Amazon mining by commodity ([MDPI](https://mdpi.com/2072-4292/10/8/1178)) · fMoW "surface_mine" class ([GitHub](https://www.github.com/fMoW/dataset)) | 2018 and later; PR and dataset | — | Brazilian Amazon; fMoW | Mapping, not deep learning | Iron at Carajás about 47.8 km² (unverified) | Attributes commodity by region; no per-class mine results found |
| 189 | Dong et al. 2023, recognising mining-area types ([DOI](https://doi.org/10.1109/JSTARS.2023.3289227)) · Fan, Wang, Li 2025, scene classification in mining areas ([arXiv](https://arxiv.org/abs/2507.20216)) | 2023 and 2025; IEEE JSTARS; IJCNN; PR | A mining index plus the Mitformer transformer; a dual-stream network | GF-5 and GF-2 imagery in Hebei and Anhui; mining-area scenes | Recognising mine types; classifying scenes | Classes unverified; overall accuracy 83.63% | The closest commodity-type prior art; read the full text before claiming commodity novelty |

### A11. Iron-ore and mineral remote sensing (source of physics priors and belt-specific knowledge)

| # | Paper and link | Date; venue; status | Model | Task / data | Method | Reported result | Why it matters here |
|---|---|---|---|---|---|---|---|
| 190 | van der Meer, van der Werff, van Ruitenbeek, Sentinel-2 for geology ([DOI](https://doi.org/10.1016/j.rse.2014.03.022)) | 2014; RSE 148; PR | — | Sentinel-2 geology indices | Band ratios for ferric iron, ferrous iron, laterite, gossan, ferrous silicates and ferric oxides | — | Source definitions for the router's physics features |
| 191 | van der Werff & van der Meer, Sentinel-2 iron absorption features ([DOI](https://doi.org/10.3390/rs71012635)); Sentinel-2/Landsat-8 continuity ([MDPI](https://mdpi.com/2072-4292/8/11/883)) | 2015 and 2016; Remote Sensing; PR | — | Iron feature near 0.9 µm | Fitting the absorption shape across several Sentinel-2 bands; ratio continuity between sensors | Ratios from the two sensors correlate at about 0.8 or higher | Explains why B6, B8A and B9 matter |
| 192 | Pereira, García-Meléndez, Ferrer-Julià, van der Werff, acid mine drainage in south-east Spain ([MDPI](https://www.mdpi.com/2072-4292/18/13/2240)) · University of Twente MSc thesis on individual iron minerals ([UT](https://essay.utwente.nl/essays/97089)) | 2026 (PR) and 2023 (TH) | — | Hematite and goethite | B4/B3 ratio and curve fitting, checked against XRD; B4/B3 for hematite, B3/B2 for goethite | 82.4% of samples correct; hematite F1 0.78–0.80 | Validated ratio performance |
| 193 | Singh, Tripathy, Behera, ASTER relative band depth in Singhbhum–Keonjhar ([DOI](https://doi.org/10.1007/s43538-025-00504-0)) | 2026; Proc. Indian National Science Academy; PR | — | Ferric-iron ore regions | ASTER relative band depth | Not retrieved | Belt-specific physics; Singhbhum–Keonjhar |
| 194 | Shaik et al., hematite ore classes at Bailadila ([Springer](https://link.springer.com/article/10.1007/s42452-021-04213-3)) | 2021; SN Applied Sciences; PR | — | EO-1 Hyperion | Spectral-angle mapping with field-spectra references | Five hematite classes; accuracy not retrieved | Belt-specific spectra; Bailadila |
| 195 | Noamundi and western Singhbhum: Magendran & Sanjeevi 2014 ([DOI](https://doi.org/10.1016/j.jag.2013.09.004)); laboratory spectra study ([ISPRS](https://isprs-archives.copernicus.org/articles/XL-8/1341/2014/)); Panda, Jain, Jeyaseelan 2018 ([DOI](https://doi.org/10.1007/s12594-018-0840-y)); Herrera García 2015 ([UNAL](https://revistas.unal.edu.co/index.php/geocol/article/view/50879)); Kayet 2017 ([ACRS](https://a-a-r-s.org/proceeding/ACRS2017/ID_753_1652/951.pdf)) | 2014–2018; PR and conference | — | Hyperion, Landsat, laboratory spectra | Spectral unmixing, spectral-angle mapping, grade regression | Laboratory Fe R² 0.96 (attribution unverified) | Spectra linked to ore grade; possible weak commodity or ore-type labels |
| 196 | Guglietta et al., mining waste at the Joda West iron–manganese mine ([DOI](https://doi.org/10.46873/2300-3960.1003)) | 2020; Journal of Sustainable Mining; PR | — | Sentinel-2 with XRD and XRF | Classification of mining waste | — | Iron and manganese co-occur in Odisha; a commodity-labelling challenge |
| 197 | AVIRIS-NG at Jahajpur, Rajasthan: Govil et al. 2018 ([ISPRS](https://isprs-archives.copernicus.org/articles/XLII-5/233/2018/)); Tripathi et al. 2020 ([DOI](https://doi.org/10.1016/j.heliyon.2020.e03487)); Agrawal et al. 2024 ([DOI](https://doi.org/10.1016/j.asr.2022.09.018)) | 2018–2024; PR | SVM and 7 other classifiers | Goethite and limonite | Hyperspectral mineral mapping | SVM best | Indian hyperspectral machine learning, classic methods only |
| 198 | Shiwangee, Ahmad, Nair, banded iron formations in Bundelkhand ([ISPRS](https://isprs-annals.copernicus.org/articles/X-5-W2-2025/597/2025/)) · Sandur schist belt magnetic mapping ([Springer](https://link.springer.com/article/10.1007/s12594-018-0831-z)) · Agasnalli et al. 2021, Nagavi not Sandur ([PDF](https://www.irsm.cas.cz/materialy/acta_content/2021_doi/Agasnalli_AGG_2021_0041.pdf)) | 2018–2025; PR | — | Laboratory spectra plus PRISMA; magnetics; Landsat with DEM | — | Ferric features at 0.53, 0.65 and 0.86 µm | Bellary–Hospet–Sandur has no remote-sensing mine mapping |
| 199 | Farahbakhsh et al., CNNs for alteration mapping at Broken Hill ([arXiv](https://arxiv.org/abs/2502.18533); [DOI](https://doi.org/10.1007/s41064-025-00344-z)) · Shirmard et al. 2022 review ([DOI](https://doi.org/10.1016/j.rse.2021.112750)) · HyDeMiC ([arXiv](https://arxiv.org/abs/2601.17352)) | 2022–2026; PFG, RSE, PP | CNN vs kNN, SVM, MLP; 1D CNN | Landsat 8/9 and ASTER; simulated USGS spectra | Supervised alteration mapping; training on spectral libraries | Landsat 9 beats Landsat 8 for iron oxides | Spectral-library supervision exists, but not for foundation models |
| 200 | Other iron provinces: Pilbara (CSIRO PRISMA and EnMAP maps ([CSIRO](https://research.csiro.au/eoi/case-studies/spaceborne-mineral-maps-for-critical-metals-exploration-in-the-gascoyne-and-pilbara)); Haest et al. 2012 ([DOI](https://doi.org/10.2113/econgeo.107.2.229)); Windrim et al. 2023 ([DOI](https://doi.org/10.1016/j.gsf.2023.101562))); Carajás (Ducart et al. 2016 ([DOI](https://doi.org/10.1590/2317-4889201620160023))); Quadrilátero Ferrífero (Klen et al. 2026 ([Mining Revue](https://reference-global.com/article/10.2478/minrv-2026-0042)); Pereira et al. 2023 ([DOI](https://doi.org/10.1590/1676-0611-bn-2022-1384))) | 2012–2026; PR and GL | Hyperspectral, SAM, SOM with XGBoost, U-Net | Iron-oxide abundance; ore vs waste; vegetation on iron-rich crust (canga) | Classical and machine learning | EnMAP gives better iron-oxide maps; canga U-Net 98.5% overall accuracy (unverified) | No satellite deep-learning study of iron-ore mines anywhere |

### A12. Excluded or out-of-scope items found in the notes

Weather models in the Prithvi-WxC family were excluded:
- Prithvi-WxCv2 ([arXiv](https://arxiv.org/abs/2612.06594));
- Prithvi-Precip ([arXiv](https://arxiv.org/abs/2608.03959));
- precipitation downscaling conditioned on WxC ([arXiv](https://arxiv.org/abs/2608.25858));
- gravity-wave parameterisation ([arXiv](https://arxiv.org/abs/2509.03816));
- an AI-based observing-system simulation study ([arXiv](https://arxiv.org/abs/2611.22024));
- power-outage prediction ([arXiv](https://arxiv.org/abs/2608.24665)).

Works the notes confirmed do not use Prithvi:
- an IBM HLS Swin model for biomass ([arXiv](https://arxiv.org/abs/2406.19888));
- a "Hydro" Swin model for marine debris on MADOS ([MDPI](https://www.mdpi.com/2072-4292/18/17/2905)).

Unverified leads with no retrievable content:
- a 2025 GRSS tutorial slide deck showing LoRA variants for crop classification ([GRSS](https://www.grss-ieee.org/wp-content/uploads/2025/09/Day4_2_Sujit-Roy.pdf));
- an ACL 2026 workshop paper on pruning ([ACL Anthology](https://aclanthology.org/people/aniket-ramchandra-munde/));
- onboard distributed fine-tuning ([ar5iv](https://ar5iv.labs.arxiv.org/html/2411.17831));
- AlphaEarth land-cover priors for SAR flood mapping ([arXiv](https://arxiv.org/pdf/2606.29134));
- a workshop white paper on Earth-observation foundation models ([IAF](https://www.iafastro.org/assets/files/White%20Paper-%20Workshop%20on%20Earth%20Observation%20AI%20Foundation%20Models.pdf)).
