# Parameter-efficient and efficient adaptation of geospatial / EO foundation models (GFMs), with a Prithvi-EO focus (coverage to Dec 2026)

Conventions: papers are numbered P1–P37 in the master catalogue under Q1, and later sections refer to those IDs. "(unverified)" means the detail came from a search snippet, aggregator, secondary citation or abstract-only page and was not confirmed in the primary full text. Dates are arXiv submission dates unless a venue date is given. Search date: 11 Dec 2026.

---

## Q1. Which PEFT / efficient-adaptation methods have been applied to GFMs, by whom, on which models, with what gains and memory/compute savings?

### Takeaway
LoRA is the most widely applied PEFT method on EO foundation models by a large margin. It has been tested on Prithvi-EO-1.0/2.0, Clay, TerraMind, CROMA, DOFA, Scale-MAE, SatMAE, SpectralGPT and SoftCon. On large EO-pretrained ViTs (Prithvi-EO-2.0 300M/600M) it usually matches full fine-tuning in-domain, with about 1–2% trainable encoder parameters and roughly 27–30% less training memory, and it often beats full fine-tuning under geographic or temporal shift. Other families have been applied too, but each by only a few groups: SLR, embedding deflection (DEFLECT), VPT, ViT-Adapter, stage-wise LoRA with band routing (SPECTRA), spectral and branch-wise adapters for hyperspectral data, frequency-guided adapters, temporal adapters, pruning and distillation. Some methods have little or no EO-GFM evidence at all: DoRA, QLoRA, AdaLoRA, side-tuning, BitFit (used only as a baseline) and frequency adapters on EO-pretrained backbones.

### Cited Findings

#### A. Master catalogue: core EO-GFM PEFT / efficient-adaptation papers

**P1. Marti Escofet, F., Blumenstiel, B., Scheibenreif, L., Fraccaro, P., Schindler, K. "Fine-Tune Smarter, Not Harder: Parameter-Efficient Fine-Tuning for Geospatial Foundation Models."**
- Date/status: arXiv:2504.17397 (v1 Apr 2025; v2 13 Jun 2025). Published at ECML PKDD 2025, pp. 516–532, DOI 10.1007/978-3-032-06106-5_30 — [arXiv v2](https://arxiv.org/html/2504.17397v2); [MLAnthology record](https://mlanthology.org/ecmlpkdd/2025/escofet2025ecmlpkdd-finetune)
- Affiliations: IBM Research Europe and ETH Zurich — [arXiv v2](https://arxiv.org/html/2504.17397v2)
- Models: Prithvi-EO-1.0 (ViT-B/16, 100M; 86M encoder parameters), Prithvi-EO-2.0 300M (ViT-L/16, 304M), Clay v1 (ViT-B/8, 92M) and DeCUR (ResNet-50, 25M). Baselines were a random-init UNet and an ImageNet-21k ViT-B/16. TerraMind and Prithvi-EO-2.0-600M were not evaluated — [arXiv v2](https://arxiv.org/html/2504.17397v2)
- Methods: LoRA (r=16), VPT-Deep (100 prompts/layer), ViT-Adapter (Prithvi only), linear probing and full fine-tuning. BitFit and partial freezing were not evaluated — [arXiv v2](https://arxiv.org/html/2504.17397v2)
- Data: Sen1Floods11, HLS Burn Scars, reBEN 7k, m-Cashew Plantation, m-SA Crop Type — [arXiv v2](https://arxiv.org/html/2504.17397v2)
- Results (test mIoU, mean over datasets) — [arXiv v2](https://arxiv.org/html/2504.17397v2):
  - Prithvi-EO-2.0 300M: full FT 68.14, LoRA 68.02, ViT-Adapter 65.75, VPT 64.24, linear probe 51.55.
  - Clay v1: full FT 66.58, LoRA 64.75, VPT 56.50, linear probe 52.80.
  - Prithvi-EO-1.0 100M: full FT 64.03, ViT-Adapter 63.15, LoRA 58.77, VPT 52.61, linear probe 50.10.
  - Prithvi-EO-2.0, full FT vs LoRA per dataset: Sen1Floods11 90.13 vs 90.04; Burn Scars 92.85 vs 93.33; reBEN 7k 37.42 vs 38.84; Cashew 80.58 vs 77.53; SA Crop 39.74 vs 40.35.
- Trainable parameters: LoRA 1.8% (Prithvi-2.0), 2.2% (Clay), 2.4% (Prithvi-1.0). VPT 0.8%, 1.0%, 1.1%. ViT-Adapter 6.6% (Prithvi-2.0) and 13.8% (Prithvi-1.0) — [arXiv v2](https://arxiv.org/html/2504.17397v2)
- Memory, Prithvi-EO-2.0 mean: full FT 15.1 GB (up to 21.1 GB); LoRA 11.0 GB (72.8% of full); ViT-Adapter 12.4 GB (81.9%); VPT 9.5 GB (63.1%); linear probe 3.6 GB (23.7%). Training time was similar for LoRA and full FT at a fixed batch size — [arXiv v2](https://arxiv.org/html/2504.17397v2). The repo README states LoRA matches or surpasses full FT on most datasets "while reducing the memory consumption by 30%" — [IBM/peft-geofm](https://github.com/IBM/peft-geofm)
- Generalization to held-out regions (GHOS): Prithvi-2.0 + LoRA kept 87.57 mIoU on the Sen1Floods11 hold-out set (90.04 on test). Full FT fell to 82.07 (90.13 on test). Prithvi-1.0 + LoRA had the largest drop (−17.30 pp) — [arXiv v2](https://arxiv.org/html/2504.17397v2)
- Decoders: UNet was consistently top-2 and is recommended. UPerNet underperformed in most settings. Metadata inputs changed Prithvi-2.0 results by only −0.17/+0.18 pp — [arXiv v2](https://arxiv.org/html/2504.17397v2)
- Limitations (stated): few models; PEFT may struggle under extreme shifts such as optical→SAR or very high resolution; Cashew test set is only 50 samples. Limited-label regimes were not tested — [arXiv v2](https://arxiv.org/html/2504.17397v2). The authors argue full FT can forget pretrained features and weaken generalization — [MLAnthology](https://mlanthology.org/ecmlpkdd/2025/escofet2025ecmlpkdd-finetune)
- Code: [github.com/IBM/peft-geofm](https://github.com/IBM/peft-geofm), integrated into TerraTorch; hyperparameters tuned with TerraTorch-Iterate (16 Bayesian trials) — [arXiv v2](https://arxiv.org/html/2504.17397v2)

**P2. Shibli, A., Nascetti, A., Ban, Y. (KTH). "Low-Rank Adaptation of Geospatial Foundation Models for Wildfire Mapping Using Sentinel-2 Data."**
- Date/status: arXiv:2605.04989, 6 May 2026. Accepted at IGARSS 2026 — [arXiv abs](https://arxiv.org/abs/2605.04989)
- Models: Prithvi-v2 (306.2M encoder parameters, i.e. the 300M model), TerraMind (86.0M encoder), DINOv3 (86.1M) — [PDF Table I](https://arxiv.org/pdf/2605.04989). Reading the 86M models as the base/ViT-B variants is my inference.
- Methods: full FT, decoder-only FT, LoRA (r=8, α=1.0, on attention projections; encoder frozen) — [PDF](https://arxiv.org/pdf/2605.04989). The method section also says Prithvi-v2 got LoRA in its MLP layers and 1×1-conv adapters in the 3D patch embedding, which conflicts with the "attention projections" statement in the experiments section — [PDF](https://arxiv.org/pdf/2605.04989)
- Data: about 3,800 fires (abstract says 3,820) in the US and Canada, 2017–2023, from MTBS and NBAC. Inputs are Sentinel-2 B4/B8/B12 in 128×128 patches. Training uses 2,298 fires from 2017–2020 in non-boreal biomes; testing uses 1,522 fires from 2021–2023 in Boreal/Taiga and Tundra — [PDF](https://arxiv.org/pdf/2605.04989)
- Results (IoU/F1) — [PDF Table II](https://arxiv.org/pdf/2605.04989):
  - Prithvi-v2: full 69.43/81.96, decoder-only 71.98/83.71, LoRA **78.78/88.13**.
  - TerraMind: 70.52/82.71, 73.39/84.65, 75.59/86.10.
  - DINOv3: 71.77/83.56, 74.72/85.53, 75.79/86.23.
- Trainable parameters, encoder only: LoRA 0.51% for TerraMind and DINOv3 (442,368 parameters) and 1.03% for Prithvi-v2 (3,145,728). Full network including neck and decoder: 15.25%, 15.23% and 6.79% — [PDF](https://arxiv.org/pdf/2605.04989)
- Training setup: Adam, lr 1e-4, batch size 2. No GPU or memory numbers are given — [PDF](https://arxiv.org/pdf/2605.04989)
- Limitations: covers North America only. The reference list mis-cites Prithvi ("Reichstein… NeurIPS 2023") and TerraMind ("CVPR 2024") — [PDF](https://arxiv.org/pdf/2605.04989)
- Code: [github.com/alishibli97/wildfire-lora-gfm](https://github.com/alishibli97/wildfire-lora-gfm) — [arXiv abs](https://arxiv.org/abs/2605.04989)

**P3. Li, X., Caraballo-Vega, J. A., Gong, J., Carroll, M. L., Wang, J. "SPECTRA: Band-Routed Embedding and Stage-Wise LoRA for Cross-Sensor Fine-Tuning of Geospatial Foundation Models."**
- Date/status: arXiv:2608.01751 (v1 3 Aug 2026; v2 camera-ready 9 Sep 2026). ACM SIGSPATIAL 2026, research track — [arXiv abs](https://arxiv.org/abs/2608.01751); [PDF](https://arxiv.org/pdf/2608.01751)
- Models: Prithvi-EO-2.0 600M (listed as ViT-Huge, 6 HLS bands), ScaleMAE, SatMAE (ViT-L, 10 Sentinel-2 bands) — [PDF](https://arxiv.org/pdf/2608.01751)
- Method:
  - BRE maps every downstream band into the pretrained band interface.
  - ST-LoRA allocates stage-wise LoRA ranks using a LogME transferability estimate.
  - Baselines: linear probing (LP), LoRA-16/32/64, Surgical FT, full FT — [PDF](https://arxiv.org/pdf/2608.01751)
- Data: Sen1Floods11, FireScars, Landslide4Sense, GEO-Bench SA crop type — [PDF](https://arxiv.org/pdf/2608.01751)
- Results (test macro mIoU; trainable % includes decoder) — [PDF Table 4](https://arxiv.org/pdf/2608.01751):
  - Prithvi-600M, Sen1Floods11: LP 85.91 (2.88%), LoRA-32 85.10 (6.12%), full 86.24, SPECTRA 86.39 (4.06%).
  - Prithvi-600M, FireScars: LoRA-64 85.56, full 87.71, SPECTRA 85.40.
  - Prithvi-600M, Landslide4Sense: full 77.25, SPECTRA 77.28 (3.29%).
  - Prithvi-600M, SA Crop: full 37.63, SPECTRA 36.32.
  - ScaleMAE, Sen1Floods11: full 75.41, LoRA-64 77.17, SPECTRA 85.45.
- Ablations — [PDF](https://arxiv.org/pdf/2608.01751):
  - Across 60 configurations, BRE adds +2.88 mean macro mIoU over band selection. A plain MLP projector hurts.
  - ST-LoRA cuts active trainable parameters by 17.1–33.6% vs LoRA-32 while scoring higher on Sen1Floods11.
  - Hardware: a single L40S (48 GB).
  - Limitation: when bands are natively matched (Prithvi + FireScars), uniform LoRA-64 and full FT remain better.
- Code: [github.com/big-data-lab-umbc/SPECTRA](https://github.com/big-data-lab-umbc/SPECTRA) — [arXiv abs](https://arxiv.org/abs/2608.01751)

**P4. Asif, S. M., Aydin, O. "Adapting Prithvi-EO for Fallow Detection for Food-Water Nexus: ViT-Adapter Necks and Parameter-Efficient Backbone tuning of Geospatial Foundation Model."**
- Date/status: arXiv:2606.12218, 10 Jun 2026. Submitted to ACM SIGSPATIAL 2026 — [arXiv abs](https://arxiv.org/abs/2606.12218)
- Model: Prithvi-EO, version not stated on the abstract page — [arXiv abs](https://arxiv.org/abs/2606.12218)
- Methods: three necks (pseudo multi-scale, Lite ViT-Adapter, Full ViT-Adapter) and two PEFT schemes (LoRA; a hybrid PEFT with selective backbone unfreezing) — [arXiv abs](https://arxiv.org/abs/2606.12218). LoRA is reportedly rank 32 on the query and value projections of every block, with the backbone frozen (unverified, from a PDF snippet) — [PDF](https://arxiv.org/pdf/2606.12218)
- Task: object detection of fallow fields, with labels from the USDA Cropland Data Layer — [arXiv abs](https://arxiv.org/abs/2606.12218)
- Results: best configuration (Lite ViT-Adapter, one-stage head, DIoU loss) reaches mAP@50 0.9479. That is +25.70% over an adapter-free anchor-based baseline; adapter-free one-stage detection under LoRA gives +6.42%. No full-FT comparison and no memory numbers on the abstract page. Code: none found — [arXiv abs](https://arxiv.org/abs/2606.12218)

**P5. Philipps, J., Büyüktaş, B., Demir, B. (TU Berlin / BIFOLD). "Dual-Branch Adaptation of Geospatial Foundation Models for Satellite Image Time Series."**
- Date/status: arXiv:2612.11516, Dec 2026 (page date 07 Dec 2026). Described as a letter; venue not named — [arXiv HTML](https://arxiv.org/html/2612.11516)
- Models: Prithvi (version not stated), SpectralGPT, SoftCon — [arXiv HTML](https://arxiv.org/html/2612.11516)
- Method — [arXiv HTML](https://arxiv.org/html/2612.11516):
  - A temporal adapter (temporal self-attention) compresses the full time series into the number of frames the GFM expects.
  - The GFM is fine-tuned with LoRA.
  - A parallel TSViT branch processes the full series, and the two branches are fused by transformer layers.
- Data: PASTIS and Sen4AgriNet, 36 timestamps per series — [arXiv HTML](https://arxiv.org/html/2612.11516)
- Results — [arXiv HTML](https://arxiv.org/html/2612.11516):
  - PASTIS with Prithvi (mIoU): frozen GFM at 3 observations 22.00; adapter+GFM 26.20 at 3 obs and 46.34 at 36 obs; dual-branch 30.01 / 55.25; TSViT alone 29.52 / 54.93.
  - Sen4AgriNet (mIoU/F1): Prithvi alone 32.29/44.27; TSViT 60.44/71.23; dual-branch Prithvi 62.28/72.51; dual-branch SoftCon 62.46/72.84 (best); dual-branch SpectralGPT 59.62/70.44.
  - Cost: standalone Prithvi has 145.0M total / 32.3M trainable parameters and 63.24 GMACs; dual-branch Prithvi has 118.0M / 4.7M and 161.73 GMACs.
- Limitations (stated): extra compute; only +0.32 mIoU over TSViT at 36 obs on PASTIS; ablations only for Prithvi on PASTIS — [arXiv HTML](https://arxiv.org/html/2612.11516)
- Code: [git.tu-berlin.de/rsim/gfm-rs](https://git.tu-berlin.de/rsim/gfm-rs) — [arXiv HTML](https://arxiv.org/html/2612.11516)

**P6. Barreiro, V., Jakubik, J., Argüello, F., Heras, D. B. "SIMPLER: Efficient Foundation Model Adaptation via Similarity-Guided Layer Pruning for Earth Observation."**
- Date/status: arXiv:2603.19873 (v1 20 Mar 2026; v3 26 Aug 2026). Preprint — [arXiv abs](https://arxiv.org/abs/2603.19873)
- Models: Prithvi-EO-2 (primary), TerraMind, ImageNet ViT-MAE — [arXiv abs](https://arxiv.org/abs/2603.19873)
- Method: chooses model depth before fine-tuning by measuring layer-wise representation similarity on unlabeled task data. Needs no gradients and no hyperparameter tuning — [arXiv abs](https://arxiv.org/abs/2603.19873)
- Results on Prithvi-EO-2: up to 79% of parameters pruned, 94% of baseline performance retained, 2.1× faster training, 2.6× faster inference. Datasets are not named on the abstract page — [arXiv abs](https://arxiv.org/abs/2603.19873)
- Code: [gitlab.citius.gal/hpc4rs/simpler](https://gitlab.citius.gal/hpc4rs/simpler) — [arXiv abs](https://arxiv.org/abs/2603.19873)

**P7. Said, A., Dietlmeier, J., McCaul, M., O'Connor, N. E. "When Less is More: Evaluating Structural Pruning in Geospatial Foundation Models."**
- Status: WACV 2026 Workshops (CV4EO). The main PDF returned HTTP 403, so only the supplement and snippets were seen — [paper PDF link](https://openaccess.thecvf.com/content/WACV2026W/CV4EO/papers/Said_When_Less_is_More_Evaluating_Structural_Pruning_in_Geospatial_Foundation_WACVW_2026_paper.pdf); [supplement](https://openaccess.thecvf.com/content/WACV2026W/CV4EO/supplemental/Said_When_Less_is_WACVW_2026_supplemental.pdf)
- Models and setup: Clay-v1, Prithvi-L, TerraMind-B. Global structural pruning (Torch-Pruning; L2 / Hessian / Taylor criteria) compared with full FT and LoRA, with patch embeddings and output layers excluded from pruning. TerraTorch was used — [supplement](https://openaccess.thecvf.com/content/WACV2026W/CV4EO/supplemental/Said_When_Less_is_WACVW_2026_supplemental.pdf)
- Results (unverified, from snippets): Clay-v1 with Hessian pruning at ratios 0.3–0.9 shrinks from about 310M to about 174M parameters while RMSE stays near the full model's 31.86 (task appears to be regression). A snippet says the fastest model was "TerraMind-B with LoRA" — [supplement](https://openaccess.thecvf.com/content/WACV2026W/CV4EO/supplemental/Said_When_Less_is_WACVW_2026_supplemental.pdf)

**P8. Ai, M., Fan, A. L., He, X., He, X., Chen, S., Han, Y., Tong, H., He, J. "Prune Before You Adapt: Efficient Earth Observation Foundation Models for Climate Monitoring."**
- Status: NeurIPS 2026 Workshop on Tackling Climate Change with ML (poster) — [NeurIPS page](https://neurips.cc/virtual/2026/174611); [OpenReview](https://openreview.net/forum?id=SG1X69NCUr)
- Method: "NewOrder", structured pruning of EO foundation models before full downstream fine-tuning (output-sensitive scoring, progressive pruning, representative calibration). An earlier search snippet called it "MUSE"; the workshop page says NewOrder — [NeurIPS page](https://neurips.cc/virtual/2026/174611)
- Results: across 4 encoders × 4 tasks at 50% compression, best among pruning methods in 14 of 16 settings and better than dense adaptation in 8. Up to 1.73× inference speedup, 1.72× training-step speedup and 33.4% lower peak training memory. The encoders are not named on the page (unverified whether Prithvi is included) — [NeurIPS page](https://neurips.cc/virtual/2026/174611)

**P9. Hackel, L., Burgert, T., Demir, B. "How Much of a Model Do We Need? Redundancy and Slimmability in Remote Sensing Foundation Models."**
- Date/status: arXiv:2601.22841 (v1 30 Jan 2026; v3 11 Nov 2026). Accepted at NeurIPS 2026 — [arXiv abs](https://arxiv.org/abs/2601.22841)
- Method and findings: post-hoc width slimming of 10 RS foundation models (names not on the abstract page). RS models keep more than 85% relative accuracy on RS classification under aggressive width reduction; CV MAE and DINOv2 degrade more sharply. Learned slimmable training helps contrastive objectives but not reconstruction (MAE-type) ones — [arXiv abs](https://arxiv.org/abs/2601.22841). The v1 HTML snippet instead said ">71% relative accuracy at the same computational budget", so the figure differs by version — [arXiv v1 HTML](https://arxiv.org/html/2601.22841v1)
- Code: [github.com/hackelle/slimmable-remote-sensing-foundation-models](https://github.com/hackelle/slimmable-remote-sensing-foundation-models)

**P10. Snyder, T., Yang, H. L., Schnake, S., Schotthöfer, S. "Compressing Vision Transformers in Geospatial Transfer Learning with Manifold-Constrained Optimization."**
- Date/status: arXiv:2601.08882, 12 Jan 2026. A NeurIPS 2025 virtual page also appeared in search, so the venue is unverified — [arXiv abs](https://arxiv.org/abs/2601.08882v1); [NeurIPS 2025 page](https://neurips.cc/virtual/2025/123315)
- Method and claims: DLRT, a manifold-constrained low-rank training framework applied during transfer learning. Claims it beats off-the-shelf LoRA with "substantial parameter reduction with minimal accuracy loss". GFMs and numbers are not given on the abstract page (unverified) — [arXiv abs](https://arxiv.org/abs/2601.08882v1)

**P11. Scheibenreif, L., Mommert, M., Borth, D. "Parameter Efficient Self-Supervised Geospatial Domain Adaptation" (SLR adapters).**
- Venue: CVPR 2024, pp. 27841–27851 — [CVF paper](https://openaccess.thecvf.com/content/CVPR2024/papers/Scheibenreif_Parameter_Efficient_Self-Supervised_Geospatial_Domain_Adaptation_CVPR_2024_paper.pdf); [project blog](https://hsg-aiml.github.io/2024/06/12/Parameter_Efficient_Self_Supervised_Geospatial_Domain_Adaptation.html)
- Models: MAE, SatMAE, Scale-MAE (ViT-L) — [project blog](https://hsg-aiml.github.io/2024/06/12/Parameter_Efficient_Self_Supervised_Geospatial_Domain_Adaptation.html)
- Method: scaled low-rank (SLR) adapters on the QKV and MLP linear layers. They add trainable scaling vectors and low-rank matrices to frozen weights. The adapters are first trained self-supervised (MAE) on unlabeled target-domain data such as SAR, then the model is fine-tuned on labels — [search summary of CVF paper](https://openaccess.thecvf.com/content/CVPR2024/papers/Scheibenreif_Parameter_Efficient_Self-Supervised_Geospatial_Domain_Adaptation_CVPR_2024_paper.pdf)
- Results:
  - About 1–2% added parameters; "on-par with supervised fine-tuning of the entire 300M ViT-L model".
  - Outperforms BitFit, (IA)3, LoRA and normalization tuning (paper Tab. 5).
  - Eight RS classification/segmentation tasks, including BENGE-8k (Sentinel-1 SAR).
  - Scaling vectors support few-shot learning.
  - Source: [project blog](https://hsg-aiml.github.io/2024/06/12/Parameter_Efficient_Self_Supervised_Geospatial_Domain_Adaptation.html)
- Code: [github.com/HSG-AIML/GDA](https://github.com/HSG-AIML/GDA)

**P12. Thoreau, R., Marsocci, V., Derksen, D. "Parameter-Efficient Adaptation of Geospatial Foundation Models through Embedding Deflection" (DEFLECT).**
- Date/status: arXiv:2503.09493 (v1 12 Mar 2025; v2 25 Sep 2025). ICCV 2025 — [arXiv abs](https://arxiv.org/abs/2503.09493); [ICCV PDF](https://openaccess.thecvf.com/content/ICCV2025/papers/Thoreau_Parameter-Efficient_Adaptation_of_Geospatial_Foundation_Models_through_Embedding_Deflection_ICCV_2025_paper.pdf)
- Goal: adapt RGB-pretrained GFMs to multispectral input with very few extra parameters — [arXiv abs](https://arxiv.org/abs/2503.09493)
- Models: Scale-MAE, DINO-MC, Cross-Scale MAE — [arXiv v2 HTML](https://arxiv.org/html/2503.09493v2)
- Data: So2Sat, Brick Kiln, ForestNet (classification); MADOS, Burn Scars (segmentation) — [arXiv v2 HTML](https://arxiv.org/html/2503.09493v2)
- Baselines: frozen encoder, full FT, Norm-tuning, BitFit, LoRA, SLR — [arXiv v2 HTML](https://arxiv.org/html/2503.09493v2)
- Results (average score, trainable %) — [arXiv v2 HTML](https://arxiv.org/html/2503.09493v2):
  - Scale-MAE: DEFLECT 64.6 (0.2%), LoRA 63.9 (2.1%), SLR 64.0 (2.2%), full 64.5.
  - DINO-MC: DEFLECT 64.8 (0.9%), LoRA 39.8 (5.4%), SLR 52.7 (5.7%), full 66.0.
  - Cross-Scale MAE: DEFLECT 59.9 (0.2%), LoRA 53.0, SLR 56.3, full 61.2.
  - MADOS with Scale-MAE: DEFLECT 50.6 mIoU vs full FT 47.0.
  - The abstract claims 5–10× fewer parameters than competing methods.
- Limitations: only 3 GFMs; choosing which layers to adapt matters (adapting all layers hurts); hyperspectral, multi-temporal and SAR left to future work. Code "will be made publicly available" (not found) — [arXiv v2 HTML](https://arxiv.org/html/2503.09493v2)

**P13. Khanna, S., Irgau, M., Lobell, D. B., Ermon, S. "ExPLoRA: Parameter-Efficient Extended Pre-Training to Adapt Vision Transformers under Domain Shifts."**
- Date/status: arXiv:2406.10973 (v1 16 Jun 2024 to v5 30 Dec 2025). ICML 2025 — [arXiv abs](https://arxiv.org/abs/2406.10973); [ICML poster](https://icml.cc/virtual/2025/poster/45411)
- Method: start from DINOv2 or MAE natural-image weights, then continue self-supervised pretraining on the target domain (e.g., satellite imagery). One or two ViT blocks are unfrozen and the rest is tuned with LoRA. Final supervised fine-tuning uses LoRA only — [arXiv abs](https://arxiv.org/abs/2406.10973)
- Results: "up to 8% improvement in linear probing top-1 accuracy"; uses under 10% of the parameters of prior fully tuned state-of-the-art approaches; claims to beat full pretraining plus fine-tuning on satellite imagery — [arXiv abs](https://arxiv.org/abs/2406.10973). Specific datasets (e.g., fMoW-RGB/fMoW-Sentinel vs SatMAE) are unverified.
- Code: [project page](https://samar-khanna.github.io/ExPLoRA/)

**P14. Panner Selvam, K., Ramos-Pollán, R., Kalaitzis, F. "Rapid Adaptation of Earth Observation Foundation Models for Segmentation."**
- Date/status: arXiv:2409.09907, 16 Sep 2024. Preprint, credited to the FDL Europe 2024 SAR-FM team — [arXiv HTML](https://arxiv.org/html/2409.09907v1)
- Model: Clay EO-FM encoder (ViT, 12 layers, dimension 768). Not Prithvi — [arXiv HTML](https://arxiv.org/html/2409.09907v1)
- Setup: WorldFloods modified to use Sentinel-1 SAR. LoRA on `to_qkv`/`to_out` with ranks 8–1024 and alpha 2r. Out-of-distribution test on the Luxembourg flood of July 2021 — [arXiv HTML](https://arxiv.org/html/2409.09907v1)
- Results (A100 40 GB) — [arXiv HTML](https://arxiv.org/html/2409.09907v1):
  - Full FT ran out of memory (123.94M trainable parameters).
  - Frozen encoder: F1 84.20 / IoU 0.72, 17.46 GB, 8.65M trainable.
  - LoRA r-256: F1 90.86 / IoU 0.83, 19.45 GB, 26.74M trainable.
  - LoRA r-1024: 24.39 GB.
  - OOD: frozen F1 41.09; LoRA r-1024 48.60; r-8 and r-512 scored below frozen.
- Code: none (only the Clay repository is referenced) — [arXiv HTML](https://arxiv.org/html/2409.09907v1)

**P15. Alkaee Taleghan, S., Karimzadeh, M., Barrett, A. P., Meier, W. N., Banaei-Kashani, F. "Assessing Foundation Models for Sea Ice Type Segmentation in Sentinel-1 SAR Imagery."**
- Date/status: arXiv:2503.22516v1, 28 Mar 2025. A later listing uses the title "Ice-FMBench: A Foundation Model Benchmark for Sea Ice Type Segmentation" — [arXiv v1 HTML](https://arxiv.org/html/2503.22516v1); [later PDF](https://arxiv.org/pdf/2503.22516)
- Models: Prithvi-100M/300M/600M, CROMA, DINO-MM, DOFA, CMID, SARATR-X, FG-MAE, RVSA — [arXiv v1 HTML](https://arxiv.org/html/2503.22516v1)
- Strategies: frozen encoder + UPerNet; LoRA (r 4, α 16, dropout 0.1); full FT — [arXiv v1 HTML](https://arxiv.org/html/2503.22516v1)
- Results (F1/IoU) — [arXiv v1 HTML](https://arxiv.org/html/2503.22516v1):
  - Prithvi-600M: frozen 0.735/0.671; **LoRA 0.747/0.681** (best 3-channel result); full FT 0.657/0.579.
  - Prithvi-300M: frozen 0.722/0.645; LoRA 0.707/0.626; full 0.722/0.650.
  - Prithvi-100M: frozen 0.714/0.644; LoRA 0.658/0.569; full 0.721/0.649.
  - CROMA (2-channel): frozen 0.496/0.446; LoRA 0.602/0.534; full 0.761/0.694.
  - U-Net (2-channel): 0.766/0.696.
- No GPU or memory numbers; no code link — [arXiv v1 HTML](https://arxiv.org/html/2503.22516v1)

**P16. Ligan, B., Jbilou, K., Kalloubi, F., Ratnani, A. "Parameter-Efficient Fine-Tuning of Multispectral Foundation Models for Hyperspectral Image Classification."**
- Date/status: arXiv:2505.15334, 21 May 2025. Preprint — [arXiv abs](https://arxiv.org/abs/2505.15334)
- Model: SpectralGPT — [arXiv abs](https://arxiv.org/abs/2505.15334)
- Methods: LoRA, KronA, LoKr, LoRA+, and a new KronA+ — [arXiv abs](https://arxiv.org/abs/2505.15334)
- Results: full FT of SpectralGPT beats a dedicated hyperspectral FM on some of 5 datasets using about 1/4 of the epochs. KronA+ reaches similar performance with about 0.056% trainable parameters and about 0.2 MB of storage. Dataset names and code are unverified — [arXiv abs](https://arxiv.org/abs/2505.15334)

**P17. Zhang, Y., Li, W., Zhang, M., Han, J., Tao, R., Liang, S. "SpectralX: Parameter-efficient Domain Generalization for Spectral Remote Sensing Foundation Models."**
- Date/status: arXiv:2508.01731, 3 Aug 2025. The page lists related DOI 10.1016/j.isprsjprs.2026.06.008, which suggests an ISPRS Journal version (unverified) — [arXiv abs](https://arxiv.org/abs/2508.01731)
- Method: Stage 1 does masked reconstruction with a Hyper Tokenizer plus an Attribute-oriented Mixture of Adapters (AoMoA). Stage 2 does segmentation with an Attribute-refined Adapter — [arXiv abs](https://arxiv.org/abs/2508.01731)
- Evaluation: eight domain-generalization tasks over three spectral datasets, per a search snippet (unverified) — [arXiv PDF](https://arxiv.org/pdf/2508.01731)
- Base RSFMs and numbers: unverified. Code "will be available" — [arXiv abs](https://arxiv.org/abs/2508.01731)

**P18. Xu, M., Guo, H., Wang, D., Qu, Y., Zhou, Z., Zhang, L., Yao, H., Zhao, R., Wang, F., Wan, G., Du, B., Zhang, L. "MBTI: A Multi-Branch Efficient Fine-Tuning Framework for Hyperspectral Image Classification with Foundation Models."**
- Date/status: arXiv:2607.12782 (v1 14 Jul 2026; v2 20 Oct 2026). Accepted by IEEE TGRS per arXiv comments — [arXiv abs](https://arxiv.org/abs/2607.12782)
- Method: spectral subsets each get their own LoRA branch, with band reuse (no padding) and channel-attention fusion — [arXiv abs](https://arxiv.org/abs/2607.12782)
- Results: about 2.33–2.36% trainable parameters at rank 8, on 3 public hyperspectral datasets. Foundation-model names are unverified — [arXiv abs](https://arxiv.org/abs/2607.12782)
- Code: [github.com/Azhenmiddleblock/MBTI](https://github.com/Azhenmiddleblock/MBTI/tree/main)

**P19. Braham, N. A. A., Albrecht, C. M., Mairal, J., Chanussot, J., Wang, Y., Zhu, X. X. "SpectralEarth: Training Hyperspectral Foundation Models at Scale."**
- Date/status: arXiv:2408.08447 (v1 15 Aug 2024; v2 13 Aug 2025). The page lists related DOI 10.1109/JSTARS.2025.3581451 (IEEE JSTARS) — [arXiv abs](https://arxiv.org/abs/2408.08447)
- Content: 538,974 EnMAP patches; a spectral adapter integrated into classical backbones; nine downstream datasets — [arXiv abs](https://arxiv.org/abs/2408.08447)
- Adapter-only fine-tuning (about 56K extra parameters) reportedly beats training from scratch on several datasets (unverified, search snippet) — [arXiv PDF](https://arxiv.org/pdf/2408.08447)

**P20. Hu, X., Gong, Z., Wang, Y., Jia, Y., Lin, F., Gao, D., An, K., Han, J., Sun, Z., Luo, G., Yang, X. "Earth-Adapter: Bridge the Geospatial Domain Gaps with Mixture of Frequency Adaptation."** The AAAI title is "…with a Frequency-Guided Mixture of Adapters".
- Date/status: arXiv:2504.06220 (v1 8 Apr 2025; v4 26 Nov 2025). AAAI 2026 — [arXiv abs](https://arxiv.org/abs/2504.06220); [AAAI page](https://ojs.aaai.org/index.php/AAAI/article/view/42498)
- Method: a DFT-based split into frequency components, with spatial, low-frequency and high-frequency adapters plus a router — [AAAI page](https://ojs.aaai.org/index.php/AAAI/article/view/42498)
- Results vs the Rein baseline: +1.2% mIoU in-domain, +9.0% for domain adaptation, +3.1% for domain generalization, over 12 benchmarks — [AAAI page](https://ojs.aaai.org/index.php/AAAI/article/view/42498)
- Backbone: generic vision foundation models; which one is unverified, and it is not an EO-pretrained GFM — [arXiv abs](https://arxiv.org/abs/2504.06220)
- Code: [github.com/VisionXLab/Earth-Adapter](https://github.com/VisionXLab/Earth-Adapter)

**P21. Cao, S., Gong, Z., Lin, H., Liu, Y., Cheng, J., Hu, X., Liang, H., Li, G., Qin, C., Cheng, H., Yang, X., Zheng, J., Fu, H. "CrossEarth-Gate: Fisher-Guided Adaptive Tuning Engine for Efficient Adaptation of Cross-Domain Remote Sensing Semantic Segmentation."**
- Date/status: arXiv:2511.20302 (v1 25 Nov 2025; v3 17 Jun 2026) — [arXiv abs](https://arxiv.org/abs/2511.20302)
- Method and results: a toolbox of spatial, semantic and frequency modules, with Fisher-information-guided activation per layer. Reports state of the art on 16 of 18 cross-domain RS segmentation benchmarks. Backbone, parameter counts and code are unverified — [arXiv abs](https://arxiv.org/abs/2511.20302)

**P22. Kowsher, M., Zhan, W., Chen, C. "A Benchmark Study of Segmentation Models and Adaptation Strategies for Landslide Detection from Satellite Imagery."**
- Date/status: arXiv:2604.16663, 17 Apr 2026 — [arXiv abs](https://arxiv.org/abs/2604.16663)
- Setup and results: GDCLD dataset; full FT vs LoRA vs AdaLoRA; PEFT cuts trainable parameters by up to 95% at comparable accuracy — [arXiv abs](https://arxiv.org/abs/2604.16663). SegFormer-B5 + AdaLoRA reportedly reached 82.81% mIoU (unverified snippet) — [arXiv HTML](https://arxiv.org/html/2604.16663v1)
- Whether any EO-pretrained GFM was included is unverified.

**P23. Kaushik, S., Maurya, L., Tellman, B. "Prithvi-Complimentary Adaptive Fusion Encoder (CAFE): unlocking full-potential for flood inundation mapping."**
- Date/status: arXiv:2601.02315, 5 Jan 2026. CV4EO @ WACV 2026 — [arXiv abs](https://arxiv.org/abs/2601.02315)
- Method: a Prithvi encoder plus a parallel CNN residual branch with convolutional attention modules, using "fast and efficient fine-tuning through adapters in Prithvi". Adapter type and freezing are unverified — [arXiv abs](https://arxiv.org/abs/2601.02315)
- Results (IoU) — [arXiv abs](https://arxiv.org/abs/2601.02315):
  - Sen1Floods11 test: CAFE 83.41 vs Prithvi 82.50, TerraMind 82.90.
  - Sen1Floods11 hold-out site: 81.37 vs U-Net 70.57, Prithvi 72.42.
  - FloodPlanet: 64.70 vs Prithvi 2.0 61.91.
- Code: [github.com/Sk-2103/Prithvi-CAFE](https://github.com/Sk-2103/Prithvi-CAFE)

**P24. Hsu, C.-Y., Li, W., Wang, S. "Geospatial foundation models for image analysis: evaluating and enhancing NASA-IBM Prithvi's domain adaptability."**
- Date/status: arXiv:2409.00489, 31 Aug 2024 — [arXiv abs](https://arxiv.org/abs/2409.00489)
- Content: band adaptation, multi-scale feature generation and fine-tuning techniques for Prithvi. Tasks, numbers and code are unverified — [arXiv abs](https://arxiv.org/abs/2409.00489)

**P25. Szwarcman, D., Roy, S., Fraccaro, P., et al. (36 authors). "Prithvi-EO-2.0: A Versatile Multi-Temporal Foundation Model for Earth Observation Applications."**
- Date/status: arXiv:2412.02732 (v1 3 Dec 2024; v3 6 Mar 2026) — [arXiv abs](https://arxiv.org/abs/2412.02732)
- Background: pretrained on 4.2M HLS time series; +8% over Prithvi-EO-1.0 on GEO-Bench — [arXiv abs](https://arxiv.org/abs/2412.02732)
- PEFT inside the paper — [arXiv v3 HTML](https://arxiv.org/html/2412.02732v3):
  - LoRA for burn intensity: "using a parameter-efficient fine-tuning technique called Low-Rank Adaptation, or LoRA".
  - LoRA for AGB: best result with 12 Sentinel-2 timestamps + LoRA, "lowering training time and cost".
  - LoRA for PASTIS: "The GFMs were trained using LoRA".
  - Frozen encoder for GPP.
  - "all fine-tuning experiments conducted in this work require a single GPU".
- Label efficiency — [arXiv v3 HTML](https://arxiv.org/html/2412.02732v3):
  - Landslide with about 1% of data (50 images): Prithvi-EO-2.0-600M 67.0 mIoU vs U-Net 59.7.
  - PASTIS: 37.4 mIoU at 10% vs 53.4 at 100%.
  - AGB: RMSE 34.31–38.06 across 50%–5% training subsets.
- Released variants: tiny-TL, 100M-TL, 300M(-TL), 600M(-TL). A tiny model of "5M" parameters is stated on a model card but appears to be copied between cards (unverified) — [HF tiny-TL](https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0-tiny-TL); [HF collection](https://huggingface.co/collections/ibm-nasa-geospatial/prithvi-for-earth-observation)

**P26. Farajpoor, P., Narimani, M. "Accuracy and efficiency of compact foundation models for surface-water mapping during floods."**
- Date/status: arXiv:2610.34904, 26 Oct 2026. Preprint — [arXiv abs](https://arxiv.org/abs/2610.34904)
- Setup: Prithvi-EO-2.0-Tiny (fine-tuned, frozen encoder, random init) vs U-Net vs a larger Prithvi, on Sen1Floods11 Sentinel-2 — [arXiv abs](https://arxiv.org/abs/2610.34904)
- Results (water IoU) — [arXiv abs](https://arxiv.org/abs/2610.34904):
  - 252 training chips: U-Net 0.856 vs fine-tuned Tiny 0.833.
  - Pretraining gain over random init: +0.046 at 25 chips, +0.023 at 252 chips.
  - Event-exclusion tests: 0.768 vs 0.777 (interval includes zero).
  - Speed: Tiny 16.1 ms GPU / 258 ms laptop CPU vs U-Net 30.6 / 665 ms.
- A PDF snippet adds: fine-tuned Prithvi-100M 0.841, fine-tuned Tiny 0.833, frozen Tiny 0.832, random-init Tiny 0.809 (unverified) — [arXiv PDF](https://arxiv.org/pdf/2610.34904v1)
- Code: [github.com/MohammadrezaNarimaniUCDavis/Prithvi_Tiny_Floodwater_GeoAI](https://github.com/MohammadrezaNarimaniUCDavis/Prithvi_Tiny_Floodwater_GeoAI)

**P27. Sarıyerli, M. S. (2026). "eo-foundation-flood" code repository and Zenodo preprint (DOI 10.5281/zenodo.23105699). Not peer reviewed.**
- Setup: Prithvi-EO-2.0 (size not stated; about 305M parameters fully trainable, so the 300M model is inferred) with frozen encoder, LoRA (about 2.2M trainable) and full FT, vs U-Nets. Sen1Floods11 at label fractions from 100% down to 1%, 3 seeds — [GitHub](https://github.com/mertsemih/eo-foundation-flood)
- Results (test water IoU) — [GitHub](https://github.com/mertsemih/eo-foundation-flood):
  - 100%: Prithvi LoRA 0.767, full 0.770, frozen 0.701; U-Net ImageNet 0.829.
  - 10%: LoRA 0.742 vs U-Net ImageNet 0.827.
  - 1%: LoRA 0.704 vs U-Net 0.809.
  - U-Nets lead at every fraction.
- Compute: 84 runs, 12.7 GPU-hours on an RTX 3070 Ti (8 GB) and a Colab T4 — [GitHub](https://github.com/mertsemih/eo-foundation-flood)

**P28. Marsocci, V., Jia, Y., Le Bellier, G., Kerekes, D., Zeng, L., Hafner, S., Gerard, S., Brune, E., Yadav, R., Shibli, A., Fang, H., Ban, Y., Vergauwen, M., Audebert, N., Nascetti, A. "PANGAEA: A Global and Inclusive Benchmark for Geospatial Foundation Models."**
- Date/status: arXiv:2412.04204 (v1 5 Dec 2024; v2 30 Apr 2025) — [arXiv abs](https://arxiv.org/abs/2412.04204)
- Models: CROMA, DOFA, GFM-Swin, Prithvi, RemoteCLIP, SatlasNet, Scale-MAE, SpectralGPT, and four SSL4EO-S12 variants — [arXiv v2 HTML](https://arxiv.org/html/2412.04204v2)
- Protocol: frozen encoders + UPerNet; label fractions 10/50/100% — [arXiv v2 HTML](https://arxiv.org/html/2412.04204v2)
- Results — [arXiv v2 HTML](https://arxiv.org/html/2412.04204v2):
  - UNet's top-2 count falls from 6 (100%) to 4 (50%) to 2 (10%); CROMA has a top-2 count of 6 at 10%.
  - Encoder fine-tuning is mixed: DOFA on FBP +45%, RemoteCLIP on Burn Scars −15%.
  - Prithvi on Burn Scars: 83.62 frozen → 85.52 fine-tuned.
- Code: [github.com/VMarsocci/pangaea-bench](https://github.com/VMarsocci/pangaea-bench)

**P29. Du, A., Del Prete, R., Meoni, G., Mousist, A., Manser, N., Marre, F., Barton, A., Seubert, C., Chin, T.-J. "First On-Orbit Demonstration of a Geospatial Foundation Model."**
- Date/status: arXiv:2512.01181, 1 Dec 2025. Preprint — [arXiv HTML](https://arxiv.org/html/2512.01181)
- Method: teacher Prithvi-EO-2.0-300M; "dual-MAE distillation" in which the student reconstructs the teacher's MAE outputs; student embedding dimension reduced from 1024 to 512 or 256 — [arXiv HTML](https://arxiv.org/html/2512.01181)
- Size: the 256-dimension student is about 1.2 GB → 73 MB (16× smaller) — [arXiv HTML](https://arxiv.org/html/2512.01181)
- Retained performance: cloud tasks within <1 pp; AGB RMSE within 3% — [arXiv HTML](https://arxiv.org/html/2512.01181)
- FP32→FP16 on Myriad-2 via OpenVINO — [arXiv HTML](https://arxiv.org/html/2512.01181):
  - Cloud classification 97.22 → 97.10.
  - Cloud segmentation mIoU 90.14 → 90.12.
  - Flood mIoU 91.45 → 91.56.
- Hardware — [arXiv HTML](https://arxiv.org/html/2512.01181):
  - Kanyini (HyperScout-2, Myriad-2): engineering model and emulator only, because of a payload anomaly. About 5.4–5.7 s per tile, about 630–640 MB peak memory, 5.76–7.26 W.
  - IMAGIN-e on the ISS (ARM CPU): ran on orbit.
- Code: "will be released" — [arXiv HTML](https://arxiv.org/html/2512.01181)
- Possibly related journal paper: "On-Orbit Execution of a Geospatial Foundation Model", Remote Sensing, DOI 10.3390/rs18193371; link to P29 unverified — [DOI](https://doi.org/10.3390/rs18193371)
- A workshop white paper gives about 19M parameters and 92–98% retained performance (unverified) — [IAF white paper](https://www.iafastro.org/assets/files/White%20Paper-%20Workshop%20on%20Earth%20Observation%20AI%20Foundation%20Models.pdf)

**P30. Schmalstieg, F., Mueller, K., Samek, W. "Distilling a Geospatial Foundation Model into Compact Surface-Water Segmenters."** v1 was indexed as "Cross-Architecture Foundation-Model Distillation for Edge Flood Segmentation".
- Date/status: arXiv:2609.20441 (v1 17 Sep 2026; v2 18 Nov 2026). Submitted to IEEE JSTARS — [arXiv abs](https://arxiv.org/abs/2609.20441); [v1 PDF](https://arxiv.org/pdf/2609.20441v1)
- Method: teacher Prithvi-EO-2.0 300M, fine-tuned on 252 Sen1Floods11 chips, pseudo-labels 2,500 Sentinel-2 images (labels plus probability maps) — [arXiv abs](https://arxiv.org/abs/2609.20441)
- Students: about 1K–32.5M parameters; main student EfficientViT-B0 with 0.7M — [arXiv abs](https://arxiv.org/abs/2609.20441)
- Results — [arXiv abs](https://arxiv.org/abs/2609.20441):
  - Matches the teacher's water IoU on WorldFloods-v2, STURM-Flood and 97 held-back events.
  - +5.7 IoU over training on hand labels only.
  - 1.6 MB mixed INT8/FP16 engine on a Jetson Xavier NX at 4.9 ms per 512×512 image.
  - The 12,230-parameter student runs fully in INT8 within 0.5 IoU of its FP32 version.
- TensorRT 8.4 per-tensor INT8 caused Hardswish post-training-quantization failures (unverified snippet) — [v1 PDF](https://arxiv.org/pdf/2609.20441v1)

**P31. Matin, A., Bin Faruk, T., Pallickara, S., Pallickara, S. L. "HyperKD: Distilling Cross-Spectral Knowledge in Masked Autoencoders via Inverse Domain Shift with Spatial-Aware Masking and Specialized Loss."**
- Date/status: arXiv:2508.09453, 13 Aug 2025 — [arXiv abs](https://arxiv.org/abs/2508.09453)
- Method: Prithvi as teacher, an EnMAP hyperspectral MAE as student; channel alignment, feature-guided masking, specialized loss — [arXiv abs](https://arxiv.org/abs/2508.09453)
- Tasks: land cover, crop type, soil organic carbon. No numbers or code on the abstract page — [arXiv abs](https://arxiv.org/abs/2508.09453)

**P32. Mendieta, M., Han, B., Shi, X., Zhu, Y., Chen, C. "Towards Geospatial Foundation Models via Continual Pretraining."**
- Date/status: arXiv:2302.04476. ICCV 2023 — [arXiv abs](https://arxiv.org/abs/2302.04476); [CVF](https://openaccess.thecvf.com/content/ICCV2023/papers/Mendieta_Towards_Geospatial_Foundation_Models_via_Continual_Pretraining_ICCV_2023_paper.pdf)
- Method and results: GeoPile dataset plus multi-objective continual pretraining from ImageNet-22k models. Beats prior geospatial pretraining on 7 downstream datasets at "minimal resource cost and carbon impact" — [arXiv abs](https://arxiv.org/abs/2302.04476). A teacher-student set-up (ImageNet features guiding in-domain learning) is described in secondary summaries (unverified) — [Amazon Science blog](https://www.amazon.science/blog/building-geospatial-foundation-models-via-continual-pretraining)

**P33. Madadikhaljan, M., Prexl, J., Schmitt, M. "Geolocation-Aware Pretraining Strategies for Globally Applicable Remote Sensing Foundation Models."**
- Status: ISPRS Annals XI-2-2026, 849–856, 3 Jul 2026, DOI 10.5194/isprs-annals-XI-2-2026-849-2026 — [ISPRS Annals](https://isprs-annals.copernicus.org/articles/XI-2-2026/849/2026/)
- Findings: regional representation learning helps when region-specific performance matters; the authors propose regional adaptation of globally trained FM features. Models, numbers and whether PEFT was used are unverified — [ISPRS Annals](https://isprs-annals.copernicus.org/articles/XI-2-2026/849/2026/)

**P34. Gomes, C., Blumenstiel, B., de Sousa Almeida, J. L., de Oliveira, P. H., Fraccaro, P., Marti Escofet, F., Szwarcman, D., Simumba, N., Kienzler, R., Zadrozny, B. "TerraTorch: The Geospatial Foundation Models Toolkit."**
- Date/status: arXiv:2503.20563, 26 Mar 2025 — [arXiv HTML](https://arxiv.org/html/2503.20563v1)
- Content: LoRA through Hugging Face PEFT. GFM backbones: MOCOv2, DINO, DeCUR, Satlas, ScaleMAE, DOFA, Clay v1, Prithvi-EO-1.0/2.0 — [arXiv HTML](https://arxiv.org/html/2503.20563v1)
- Releases: TerraTorch 1.0 "supports parameter efficient fine-tuning (PEFT) using LoRA and ViT-Adapter. VPT will be available with TT 1.1." (IBM blog, 3 Apr 2025) — [IBM Research blog](https://research.ibm.com/blog/simplifying-geospatial-ai-with-terra-torch-1-0)

**P35. "Remote sensing tuning: A survey."** Computational Visual Media 2025, DOI 10.26599/CVM.2025.9450490 (from the PDF URL); authors unverified, companion repo by DongshuoYin.
- Groups RS fine-tuning into six categories, including adapter, prompt, reparameterized and hybrid tuning. Mentions AiRS (adapter tuning) and UPetu (quantization adapter + prompts) — [survey PDF](https://www.sciopen.com/local/article_pdf/10.26599/CVM.2025.9450490.pdf); [GitHub list](https://github.com/DongshuoYin/Remote-Sensing-Tuning-A-Survey)

**P36. "Onboard Deployment of Remote Sensing Foundation Models: A Comprehensive Review of Architecture, Optimization, and Hardware."** Remote Sensing (MDPI) 18(2):298; authors and date unverified.
- Illustrates static memory of about 1 GB at FP16 vs about 500 MB at INT8, and calls INT8 the "safe boundary" for uniform quantization — [MDPI](https://www.mdpi.com/2072-4292/18/2/298)

**P37. "Parameter-Efficient Transfer Learning for Remote Sensing Image-Text Retrieval."** arXiv:2308.12509; authors unverified; CLIP-based, not an EO GFM.
- About 0.16M trainable parameters, a 98.9% reduction vs full FT — [arXiv PDF](https://arxiv.org/pdf/2308.12509v1)

#### B. Adjacent RS-PEFT work on natural-image / VLM backbones (not EO-pretrained GFMs; included for method coverage)
- PeftCD: LoRA and Adapter with SAM2 and DINOv3 backbones for change detection — [arXiv 2509.09572](https://arxiv.org/pdf/2509.09572)
- Multimodal RS segmentation framework comparing Adapter vs LoRA on ViT-B/L/H (SAM-based) — [arXiv 2410.11160](https://arxiv.org/html/2410.11160)
- RSPrompter (learned prompts for SAM, instance segmentation) — [arXiv 2306.16269](https://arxiv.org/pdf/2306.16269)
- HyperFree, a channel-adaptive, tuning-free hyperspectral FM using prompts (CVPR 2025) — [CVF](https://openaccess.thecvf.com/content/CVPR2025/papers/Li_HyperFree_A_Channel-adaptive_and_Tuning-free_Foundation_Model_for_Hyperspectral_Remote_CVPR_2025_paper.pdf)
- DoRA on the SAM image encoder for historical-map segmentation (GIScience & Remote Sensing) — [T&F](https://www.tandfonline.com/doi/pdf/10.1080/15481603.2025.2494883)
- VFM-ISRefiner, which argues standard PEFT ignores spectral heterogeneity — [arXiv 2512.00718](https://arxiv.org/pdf/2512.00718)
- LoRA (r 16, α 32) on a general VLM for multispectral/SAR: 0.8275 micro-F1 on a BigEarthNet-v2-derived benchmark — [arXiv 2609.02187](https://arxiv.org/pdf/2609.02187v1)

#### C. Method → paper index
- **LoRA (standard):**
  - Prithvi-EO-1.0/2.0 and Clay [P1](https://arxiv.org/html/2504.17397v2)
  - Prithvi-v2, TerraMind, DINOv3 [P2](https://arxiv.org/pdf/2605.04989)
  - Prithvi-600M, ScaleMAE, SatMAE [P3](https://arxiv.org/pdf/2608.01751)
  - Prithvi-EO, fallow detection [P4](https://arxiv.org/abs/2606.12218)
  - Prithvi, SpectralGPT, SoftCon [P5](https://arxiv.org/html/2612.11516)
  - Clay on SAR [P14](https://arxiv.org/html/2409.09907v1)
  - Prithvi-100M/300M/600M, CROMA, DOFA, others on SAR [P15](https://arxiv.org/html/2503.22516v1)
  - SpectralGPT [P16](https://arxiv.org/abs/2505.15334)
  - Inside the Prithvi-EO-2.0 paper [P25](https://arxiv.org/html/2412.02732v3)
  - Prithvi-EO-2.0 flood label sweep [P27](https://github.com/mertsemih/eo-foundation-flood)
- **LoRA variants:**
  - KronA/LoKr/LoRA+/KronA+ on SpectralGPT [P16](https://arxiv.org/abs/2505.15334)
  - Stage-wise rank allocation (ST-LoRA) [P3](https://arxiv.org/pdf/2608.01751)
  - Branch-wise LoRA [P18](https://arxiv.org/abs/2607.12782)
  - AdaLoRA in a landslide benchmark, models unverified [P22](https://arxiv.org/abs/2604.16663)
  - DLRT, a low-rank compression alternative to LoRA [P10](https://arxiv.org/abs/2601.08882v1)
  - DoRA and QLoRA: no EO-GFM paper found (see Gaps)
- **Scaled low-rank (SLR):** MAE/SatMAE/Scale-MAE [P11](https://hsg-aiml.github.io/2024/06/12/Parameter_Efficient_Self_Supervised_Geospatial_Domain_Adaptation.html); used as a baseline in [P12](https://arxiv.org/html/2503.09493v2)
- **Embedding/patch-level spectral adaptation:**
  - DEFLECT [P12](https://arxiv.org/html/2503.09493v2)
  - Band-Routed Embedding [P3](https://arxiv.org/pdf/2608.01751)
  - Prithvi band adaptation [P24](https://arxiv.org/abs/2409.00489)
  - SpectralEarth spectral adapter [P19](https://arxiv.org/abs/2408.08447)
  - Hyper Tokenizer + AoMoA [P17](https://arxiv.org/abs/2508.01731)
  - Band-reuse branches [P18](https://arxiv.org/abs/2607.12782)
- **Visual prompt tuning:** VPT-Deep on Prithvi-1.0/2.0 and Clay [P1](https://arxiv.org/html/2504.17397v2); TerraTorch keys `backbone_vpt*` [peft-geofm](https://github.com/IBM/peft-geofm)
- **ViT-Adapter:** Prithvi-1.0/2.0 segmentation [P1](https://arxiv.org/html/2504.17397v2); detection necks on Prithvi-EO [P4](https://arxiv.org/abs/2606.12218)
- **Bottleneck / mixture adapters:**
  - "Adapters in Prithvi" in CAFE (type unverified) [P23](https://arxiv.org/abs/2601.02315)
  - AoMoA [P17](https://arxiv.org/abs/2508.01731)
  - Frequency-guided MoA [P20](https://ojs.aaai.org/index.php/AAAI/article/view/42498)
  - Fisher-gated module toolbox [P21](https://arxiv.org/abs/2511.20302)
- **Frequency adapters:** Earth-Adapter [P20](https://ojs.aaai.org/index.php/AAAI/article/view/42498); CrossEarth-Gate frequency modules [P21](https://arxiv.org/abs/2511.20302). Both on natural-image VFMs.
- **Temporal adapters:** temporal self-attention adapter feeding Prithvi/SpectralGPT/SoftCon [P5](https://arxiv.org/html/2612.11516). "TeMo" was not found (see Gaps).
- **BitFit / (IA)3 / norm-tuning:** only as baselines, on MAE/SatMAE/Scale-MAE [P11](https://hsg-aiml.github.io/2024/06/12/Parameter_Efficient_Self_Supervised_Geospatial_Domain_Adaptation.html) and Scale-MAE/DINO-MC/Cross-Scale MAE [P12](https://arxiv.org/html/2503.09493v2)
- **Linear probing / frozen encoder / decoder-only:** [P1](https://arxiv.org/html/2504.17397v2), [P2](https://arxiv.org/pdf/2605.04989), [P3](https://arxiv.org/pdf/2608.01751), [P14](https://arxiv.org/html/2409.09907v1), [P15](https://arxiv.org/html/2503.22516v1), [P26](https://arxiv.org/abs/2610.34904), [P27](https://github.com/mertsemih/eo-foundation-flood), [P28](https://arxiv.org/html/2412.04204v2)
- **Partial unfreezing:** Surgical FT [P3](https://arxiv.org/pdf/2608.01751); selective unfreezing / hybrid PEFT [P4](https://arxiv.org/abs/2606.12218); 1–2 unfrozen blocks plus LoRA during extended pretraining [P13](https://arxiv.org/abs/2406.10973)
- **Side-tuning / ladder side-tuning:** no EO-GFM application found (see Gaps)
- **Pruning / slimming:** [P6](https://arxiv.org/abs/2603.19873), [P7](https://openaccess.thecvf.com/content/WACV2026W/CV4EO/supplemental/Said_When_Less_is_WACVW_2026_supplemental.pdf), [P8](https://neurips.cc/virtual/2026/174611), [P9](https://arxiv.org/abs/2601.22841)

### Inferences
- Model scale seems to decide whether LoRA works on Prithvi. On Prithvi-EO-2.0 300M/600M it matched or beat full FT ([P1](https://arxiv.org/html/2504.17397v2), [P2](https://arxiv.org/pdf/2605.04989), [P15](https://arxiv.org/html/2503.22516v1)). On Prithvi-EO-1.0 100M it trailed full FT by about 5 mIoU in P1 and scored below both frozen and full FT in P15. A researcher should not assume LoRA results transfer to the 100M or tiny models.
- For spectral or sensor mismatch, adapting the input/embedding side looks more effective per parameter than adding encoder LoRA rank. DEFLECT gets 0.2% trainable vs LoRA's 2.1% at equal or better accuracy, and BRE adds +2.88 mIoU on average. Neither DEFLECT nor SLR has been tried on Prithvi.
- Several "PEFT beats full FT" results may partly reflect untuned full-FT hyperparameters. P2 used one learning rate (1e-4) and batch size 2 for all variants, and P15's full-FT drop for Prithvi-600M is attributed by its authors to disrupted features. P1 tuned each configuration with 16 Bayesian trials and found LoRA ≈ full FT rather than clearly better in-domain.

### Gaps
- **DoRA, QLoRA, AdaLoRA:** no paper found applying DoRA or QLoRA to an EO-pretrained GFM (Prithvi, SatMAE, Scale-MAE, CROMA, DOFA, SSL4EO, Clay, Satlas, SpectralGPT, TerraMind, Copernicus-FM). AdaLoRA appears only in a landslide benchmark whose backbones were not confirmed (P22).
- **Side-tuning and BitFit:** no EO-GFM side-tuning study found. BitFit appears only as a baseline.
- **"TeMo":** searches for "TeMo" temporal adapters returned nothing; the term could not be verified. The nearest match is P5's temporal adapter.
- **Unopened full texts:** exact numbers for SpectralX, CrossEarth-Gate, Earth-Adapter (backbone), SIMPLER (datasets), the main "When Less is More" paper (403 error) and HyperKD were not available from abstract pages.
- **Models with no PEFT study found:** no dedicated PEFT study was found for SatlasPretrain, SSL4EO-S12 (only frozen in PANGAEA), Copernicus-FM or TerraMind beyond P2, P6 and P7.

---

## Q2. Which methods have been applied specifically to Prithvi-EO-1.0 / 2.0 (including via TerraTorch), and which have NOT?

### Takeaway
On Prithvi, the following have been applied:
- standard LoRA, many times, on 1.0-100M, 2.0-300M and 2.0-600M;
- VPT-Deep and ViT-Adapter (P1, both in TerraTorch);
- stage-wise LoRA with band routing (P3);
- a temporal adapter + LoRA (P5);
- frozen, linear-probe and decoder-only baselines;
- surgical/selective unfreezing (P3, P4);
- CNN-fusion adapters (P23);
- layer and structural pruning (P6, P7);
- distillation with Prithvi-EO-2.0-300M as teacher (P29, P30), plus HyperKD with a Prithvi teacher of unverified version (P31).

I found no evidence that these have been applied to Prithvi:
- SLR adapters, DEFLECT, DoRA, QLoRA, AdaLoRA, KronA/LoKr;
- BitFit, (IA)3, side-tuning, frequency-domain adapters, hyperspectral mixture adapters;
- ExPLoRA-style (or any) continued self-supervised pretraining of Prithvi on a target region or domain;
- INT8 quantization of the full Prithvi model.

### Cited Findings

#### Prithvi application matrix
| Method | Prithvi-EO-1.0 (100M) | Prithvi-EO-2.0 (300M / 600M / tiny) | Sources |
|---|---|---|---|
| LoRA | Yes. Mean 58.77 vs full 64.03 mIoU; on SAR, "Prithvi-100M" LoRA F1 0.658 vs frozen 0.714 (I assume P15's "Prithvi-100M" is EO-1.0) | Yes. 300M: 68.02 vs full 68.14 mean mIoU; wildfire IoU 78.78 vs full 69.43; flood 0.767 vs 0.770. 600M: sea-ice F1 0.747 vs full 0.657; LoRA-16/32/64 in SPECTRA. Also used inside the Prithvi-EO-2.0 paper (burn intensity, AGB, PASTIS) | [P1](https://arxiv.org/html/2504.17397v2), [P15](https://arxiv.org/html/2503.22516v1), [P2](https://arxiv.org/pdf/2605.04989), [P27](https://github.com/mertsemih/eo-foundation-flood), [P3](https://arxiv.org/pdf/2608.01751), [P25](https://arxiv.org/html/2412.02732v3) |
| Stage-wise LoRA (ST-LoRA) + band-routed embedding | — | Yes (600M): Sen1Floods11 86.39 at 4.06% trainable vs full 86.24 | [P3](https://arxiv.org/pdf/2608.01751) |
| VPT-Deep | Yes (52.61 mean mIoU, 1.1% params) | Yes (300M: 64.24 mean mIoU, 0.8% params, 9.5 GB) | [P1](https://arxiv.org/html/2504.17397v2) |
| ViT-Adapter | Yes (63.15, 13.8% params) | Yes (300M: 65.75, 6.6% params, 12.4 GB); also as detection necks (version unverified) | [P1](https://arxiv.org/html/2504.17397v2), [P4](https://arxiv.org/abs/2606.12218) |
| Linear probe / frozen encoder | Yes | Yes (P1: 51.55 mean mIoU at 3.6 GB; P3: LP 85.91 on Sen1Floods11 for 600M; frozen for GPP in the Prithvi-EO-2.0 paper; frozen Tiny in P26) | [P1](https://arxiv.org/html/2504.17397v2), [P3](https://arxiv.org/pdf/2608.01751), [P25](https://arxiv.org/html/2412.02732v3), [P26](https://arxiv.org/abs/2610.34904) |
| Decoder-only FT | — | Yes (300M wildfire: 71.98 IoU) | [P2](https://arxiv.org/pdf/2605.04989) |
| Surgical / selective unfreezing | — | Surgical FT (600M, 27.16% trainable); hybrid PEFT with selective unfreezing (version unverified) | [P3](https://arxiv.org/pdf/2608.01751), [P4](https://arxiv.org/abs/2606.12218) |
| Temporal adapter (+LoRA) | — | Yes (Prithvi version unstated): PASTIS 3→36 observations, 26.20→46.34 mIoU | [P5](https://arxiv.org/html/2612.11516) |
| Parallel CNN branch with adapters | — | Prithvi-CAFE (adapter type unverified) | [P23](https://arxiv.org/abs/2601.02315) |
| Band adaptation / multi-scale features | Likely Prithvi-1.0 by date (unverified) | — | [P24](https://arxiv.org/abs/2409.00489) |
| Layer pruning before FT | — | SIMPLER: 79% of parameters pruned, 94% of performance, 2.1×/2.6× faster | [P6](https://arxiv.org/abs/2603.19873) |
| Structural pruning (+LoRA comparison) | — | "Prithvi-L" (size unverified) | [P7](https://openaccess.thecvf.com/content/WACV2026W/CV4EO/supplemental/Said_When_Less_is_WACVW_2026_supplemental.pdf) |
| Distillation (Prithvi as teacher) | HyperKD teacher (version unverified) | 300M teacher → 73 MB student (on-orbit); 300M teacher → 0.7M EfficientViT (edge INT8/FP16) | [P31](https://arxiv.org/abs/2508.09453), [P29](https://arxiv.org/html/2512.01181), [P30](https://arxiv.org/abs/2609.20441) |

#### TerraTorch PEFT support (what a Prithvi user can run today)
- TerraTorch supports LoRA through Hugging Face PEFT. Listed GFM backbones include Prithvi-EO-1.0/2.0, Clay v1, DOFA, ScaleMAE, Satlas, DeCUR, DINO and MOCOv2 — [TerraTorch paper](https://arxiv.org/html/2503.20563v1)
- TerraTorch 1.0 (blog, 3 Apr 2025) added LoRA and ViT-Adapter, with VPT promised for TT 1.1. The blog also lists SatMAE among natively supported models — [IBM Research blog](https://research.ibm.com/blog/simplifying-geospatial-ai-with-terra-torch-1-0)
- Config keys, from the IBM peft-geofm README (all under `model_args` of `EncoderDecoderFactory`) — [IBM/peft-geofm](https://github.com/IBM/peft-geofm):
  - **LoRA:** `peft_config: {method: LORA, replace_qkv: qkv, peft_config_kwargs: {target_modules: [qkv.q_linear, qkv.v_linear, mlp.fc1, mlp.fc2], lora_alpha: 16, r: 16}}`.
  - **VPT:** `backbone_vpt: true`, `backbone_vpt_n_tokens: 100`, `backbone_vpt_dropout: 0.1`.
  - **ViT-Adapter:** `backbone_vit_adapter: true`. Needs CUDA to compile deformable attention and `torch<2.6.0`.
  - LoRA was "tested … for Prithvi and Clay"; VPT is integrated into the Prithvi and Clay backbones.
- An optional install extra `pip install terratorch[peft]` exists (unverified, README snippet) — [TerraTorch README](https://raw.githubusercontent.com/torchgeo/terratorch/HEAD/README.md)
- The Prithvi-EO-2.0 tiny-TL card shows loading through TerraTorch's `BACKBONE_REGISTRY.build("prithvi_eo_v2_tiny_tl", pretrained=True)` — [HF tiny-TL card](https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0-tiny-TL)

#### Not applied to Prithvi (no evidence found as of 11 Dec 2026)
- **SLR (scaled low-rank adapters) with self-supervised target-domain adapter training:** tested on MAE, SatMAE and Scale-MAE only — [P11](https://hsg-aiml.github.io/2024/06/12/Parameter_Efficient_Self_Supervised_Geospatial_Domain_Adaptation.html)
- **DEFLECT:** tested on Scale-MAE, DINO-MC and Cross-Scale MAE only — [P12](https://arxiv.org/html/2503.09493v2)
- **ExPLoRA (parameter-efficient extended pretraining):** starts from DINOv2/MAE natural-image weights, not from an EO model like Prithvi — [P13](https://arxiv.org/abs/2406.10973)
- **KronA / LoKr / LoRA+ / KronA+:** SpectralGPT only — [P16](https://arxiv.org/abs/2505.15334)
- **Branch-wise LoRA (MBTI) and SpectralX AoMoA:** hyperspectral/spectral FMs, not Prithvi — [P18](https://arxiv.org/abs/2607.12782); [P17](https://arxiv.org/abs/2508.01731)
- **Frequency-guided adapters (Earth-Adapter, CrossEarth-Gate):** natural-image VFMs — [P20](https://ojs.aaai.org/index.php/AAAI/article/view/42498); [P21](https://arxiv.org/abs/2511.20302)
- **BitFit, (IA)3, norm-tuning:** only baselines on other GFMs — [P11](https://hsg-aiml.github.io/2024/06/12/Parameter_Efficient_Self_Supervised_Geospatial_Domain_Adaptation.html); [P12](https://arxiv.org/html/2503.09493v2)
- **DoRA, QLoRA, AdaLoRA, side-tuning, continued MAE pretraining of Prithvi on a target region, and INT8 PTQ/QAT of full Prithvi:** none found (see Gaps; quantization found only for distilled students, [P29](https://arxiv.org/html/2512.01181), [P30](https://arxiv.org/abs/2609.20441))

### Inferences
- Untested directions on Prithvi-EO-2.0 that existing evidence supports:
  - SLR- or ExPLoRA-style self-supervised adapter or LoRA pretraining on unlabeled target-region HLS/Sentinel-2 before supervised LoRA fine-tuning. SLR and ExPLoRA both report gains on other ViTs, and Prithvi's MAE decoder makes the MAE objective directly reusable.
  - DEFLECT-style embedding deflection when adding non-HLS bands (e.g., Sentinel-2 red-edge or SAR).
  - DoRA/AdaLoRA, BitFit and side-tuning baselines in TerraTorch.
  - Frequency-domain adapters for artifact-heavy imagery.
- P1 reports no Prithvi-EO-2.0-600M PEFT numbers, and P3 and P15 are the only 600M PEFT data points found. A 600M LoRA vs full-FT study under controlled HPO is still missing.

### Gaps
- Prithvi version and size are unclear in P4, P5, P7 ("Prithvi-L") and P24; full texts would be needed.
- Prithvi-CAFE's adapter design (bottleneck vs other) and freezing are unverified.
- Whether TerraTorch's current releases expose VPT and ViT-Adapter for Prithvi-EO-2.0 out of the box beyond peft-geofm configs was not checked in the live docs. The docs site was not fetched; evidence comes from the blog, the README and the P1 repo.
- A GRSS 2025 tutorial slide deck (Sujit Roy) reportedly shows Prithvi crop-classification results with "LoRA variants" at 10% labels. The table was unreadable, so treat it as an unverified lead — [GRSS slides](https://www.grss-ieee.org/wp-content/uploads/2025/09/Day4_2_Sujit-Roy.pdf)
- One search summary claimed Prithvi-EO-2.0 itself "was trained with LoRA" on 4.2M samples. This appears to conflate pretraining with downstream LoRA use: the v3 paper text shows LoRA only in downstream tasks — [P25](https://arxiv.org/html/2412.02732v3)

---

## Q3. What do papers report about PEFT vs full fine-tuning under limited labels and limited GPU memory (8–16 GB)?

### Takeaway
Memory evidence is thin but consistent. On Prithvi-EO-2.0 300M, full FT averaged 15.1 GB (peaks of 21.1 GB) vs 11.0 GB for LoRA, 9.5 GB for VPT and 3.6 GB for a linear probe. LoRA therefore saves about 27–30%, not an order of magnitude. My inference is that activations still have to be stored for backpropagation through the frozen encoder; the papers do not state the reason. On a 40 GB A100, LoRA on Clay used more memory than a frozen encoder, and full FT ran out of memory. Label-scarcity evidence is mixed:
- PANGAEA and the Prithvi-EO-2.0 paper show GFMs gaining relative standing as labels shrink.
- A 2026 Sen1Floods11 label sweep run on an 8 GB GPU and a Colab T4 (P27) found U-Nets beat Prithvi-EO-2.0 (frozen, LoRA or full) at every label fraction from 100% to 1%.
- A second 2026 study (P26) found a U-Net matched or beat Prithvi-EO-2.0-Tiny.
- No paper benchmarks PEFT methods side by side under fixed 8 GB or 16 GB budgets.

### Cited Findings
**Memory and compute**
- Prithvi-EO-2.0 300M (fixed batch size; GPU type not stated in my extraction): full FT 15.1 GB mean (up to 21.1 GB); LoRA 11.0 GB (72.8%); ViT-Adapter 12.4 GB (81.9%); VPT 9.5 GB (63.1%); LP 3.6 GB (23.7%). LoRA and full-FT training time were similar — [P1](https://arxiv.org/html/2504.17397v2)
- The README summarises the LoRA saving as "reducing the memory consumption by 30%" — [IBM/peft-geofm](https://github.com/IBM/peft-geofm)
- Clay ViT-B on an A100 40 GB (SAR flood) — [P14](https://arxiv.org/html/2409.09907v1):
  - Full FT: out of memory.
  - Frozen encoder: 17.46 GB.
  - LoRA: 17.54 GB (r-8), 19.45 GB (r-256), 24.39 GB (r-1024).
  - LoRA r-256 reached F1 90.86 vs frozen 84.20.
- Frozen, LoRA and full fine-tuning of Prithvi-EO-2.0 were run on an RTX 3070 Ti (8 GB) and a Colab T4: 84 runs, 12.7 GPU-hours. Batch size and precision were not reported in my extraction — [P27](https://github.com/mertsemih/eo-foundation-flood)
- The Prithvi-EO-2.0 paper states "all fine-tuning experiments conducted in this work require a single GPU" — [P25](https://arxiv.org/html/2412.02732v3)
- The wildfire LoRA study trained with batch size 2 (GPU not reported) — [P2](https://arxiv.org/pdf/2605.04989). SPECTRA used a single 48 GB L40S — [P3](https://arxiv.org/pdf/2608.01751)
- Pruning before fine-tuning cuts compute: SIMPLER gives 2.1× faster training and 2.6× faster inference on Prithvi-EO-2 — [P6](https://arxiv.org/abs/2603.19873). NewOrder gives 33.4% lower peak training memory and 1.72× faster training steps at 50% compression — [P8](https://neurips.cc/virtual/2026/174611)
- Compact models: Prithvi-EO-2.0-Tiny runs at 16.1 ms (GPU) and 258 ms (laptop CPU) per 512² chip, vs 30.6/665 ms for a U-Net — [P26](https://arxiv.org/abs/2610.34904)

**Limited labels**
- PANGAEA (frozen encoders + UPerNet): UNet's top-2 count fell from 6 to 4 to 2 as labels went 100%→50%→10%, while CROMA was top-2 in 6 tasks at 10%. "GFMs do not consistently outperform supervised models" — [P28](https://arxiv.org/html/2412.04204v2); [arXiv abs](https://arxiv.org/abs/2412.04204)
- Prithvi-EO-2.0 paper — [P25](https://arxiv.org/html/2412.02732v3):
  - Landslide with about 1% of data (50 images): 600M model 67.0 mIoU vs U-Net 59.7.
  - Sen4Map: Prithvi beat ViViT at every training ratio from 1.0 to 0.0625.
  - PASTIS with LoRA: 37.4 mIoU at 10% vs 53.4 at 100%.
  - AGB: the 5% subset "only differs by 10.36%" from the best.
- Sen1Floods11 label sweep with Prithvi-EO-2.0 (100%→1% labels) — [P27](https://github.com/mertsemih/eo-foundation-flood):
  - LoRA ≈ full FT at 100% (0.767 vs 0.770).
  - LoRA > frozen at every fraction (e.g., 0.742 vs 0.708 at 10%).
  - U-Nets beat Prithvi at every fraction, and the gap widened to 10–11 points at 1–2% labels.
  - Extra Prithvi errors cluster at water edges and small water bodies, which the author links to the 16-pixel patch size.
- Prithvi-EO-2.0-Tiny: pretraining helps more with fewer labels (+0.046 IoU over random init at 25 chips vs +0.023 at 252), but a U-Net remained competitive or better — [P26](https://arxiv.org/abs/2610.34904)
- SLR adapters "enable supervised training of large models with few labels" and support few-shot learning via scaling vectors — [P11](https://hsg-aiml.github.io/2024/06/12/Parameter_Efficient_Self_Supervised_Geospatial_Domain_Adaptation.html)
- P1 did not test limited labels and says LoRA suits resource-constrained settings "with large datasets" — [P1](https://arxiv.org/html/2504.17397v2)

**Robustness and generalization (related to scarce target-domain labels)**
- LoRA held up better on geographic hold-out regions: Prithvi-2.0 LoRA 87.57 vs full FT 82.07 mIoU on the Sen1Floods11 hold-out set — [P1](https://arxiv.org/html/2504.17397v2)
- Under temporal and biome shift, LoRA beat decoder-only, which beat full FT, for all three GFMs (Prithvi-v2 +9.35 IoU over full FT) — [P2](https://arxiv.org/pdf/2605.04989)
- On SAR sea ice, Prithvi-600M full FT collapsed to F1 0.657 vs 0.747 with LoRA — [P15](https://arxiv.org/html/2503.22516v1)
- On SAR flood OOD (Luxembourg), LoRA r-1024 reached F1 48.60 vs frozen 41.09, but r-8 and r-512 were below frozen — [P14](https://arxiv.org/html/2409.09907v1)
- Pretraining did not reduce the drop on the held-out Bolivia region in the flood label sweep — [P27](https://github.com/mertsemih/eo-foundation-flood)

### Inferences
- Within an 8–16 GB budget, P1's numbers suggest Prithvi-EO-2.0-300M LoRA (about 11 GB mean) and VPT (about 9.5 GB) fit a 12–16 GB card at P1's batch size, while full FT can exceed 16 GB (21.1 GB peak). On 8 GB, P27's runs show it is possible, but the batch size and precision used are unknown. Gradient checkpointing, mixed precision and smaller batches are untested levers in the GFM-PEFT literature I found.
- Because LoRA's memory saving is modest, methods that avoid backpropagating through the backbone may matter more for 8 GB GPUs. Linear probing, decoder-only training, side-tuning (untested on GFMs) and pre-pruning (P6, P8) are candidates.
- On simple, high-contrast tasks like surface-water segmentation, label scarcity alone does not guarantee a Prithvi advantage over U-Nets (P26, P27). The reported GFM label-efficiency wins (P25 landslide, P28) are task-dependent.

### Gaps
- No study compares LoRA, VPT, ViT-Adapter, BitFit and side-tuning on Prithvi under fixed hardware budgets (8, 12, 16 GB) with matched batch sizes, gradient checkpointing and AMP.
- No study tests QLoRA (4-bit frozen base) on any GFM.
- P1's memory measurements do not state the GPU model or batch size in my extraction.
- The full limited-label PEFT comparisons in P3 and P5 were not extracted.

---

## Q4. Domain-adaptive / continued pretraining of GFMs on a target region or domain; knowledge distillation and quantization of GFMs

### Takeaway
Continued, domain-adaptive pretraining exists for EO in four forms:
- parameter-efficient self-supervised adapters on target-sensor data (SLR, CVPR 2024);
- LoRA-based extended pretraining from natural-image ViTs (ExPLoRA, ICML 2025);
- continual pretraining from ImageNet-22k (GFM, ICCV 2023);
- regional adaptation of globally trained features (ISPRS Annals 2026).

I found no paper that continues Prithvi's own MAE pretraining on a target region before fine-tuning. Distillation of Prithvi-EO-2.0-300M is established in two 2025–2026 works: dual-MAE distillation to a 73 MB on-orbit student, and pseudo-label/probability distillation to 0.7M-parameter edge segmenters. A third distils Prithvi into a hyperspectral MAE. Quantization has been shown only on these distilled students (FP16 on a Myriad-2 VPU; mixed INT8/FP16 and full INT8 on a Jetson), not on full-size Prithvi.

### Cited Findings
**Continued / domain-adaptive pretraining**
- SLR adapters are trained by MAE self-supervision on unlabeled target-domain data (e.g., SAR) before supervised fine-tuning. They add about 1–2% parameters, perform on par with full FT of a 300M ViT-L, and reportedly improve downstream results even without extra unlabeled data (paraphrase) — [P11](https://hsg-aiml.github.io/2024/06/12/Parameter_Efficient_Self_Supervised_Geospatial_Domain_Adaptation.html)
- ExPLoRA continues DINOv2/MAE-objective pretraining on satellite imagery, unfreezing 1–2 blocks and using LoRA elsewhere. It reports up to +8% linear-probe top-1 with under 10% of the parameters of fully tuned prior SOTA, and claims to beat full domain pretraining — [P13](https://arxiv.org/abs/2406.10973)
- GFM (Mendieta et al.): multi-objective continual pretraining from ImageNet-22k on GeoPile. Beats prior geospatial pretraining on 7 datasets "with minimal resource cost and carbon impact" — [P32](https://arxiv.org/abs/2302.04476)
- Regional adaptation of globally trained RS-FM features helps when region-specific performance matters (ISPRS Annals 2026). Mechanism and numbers unverified — [P33](https://isprs-annals.copernicus.org/articles/XI-2-2026/849/2026/)
- SpectralX's Stage 1 is a parameter-efficient masked-reconstruction stage (HyperT + AoMoA) on spectral data before task fine-tuning — [P17](https://arxiv.org/abs/2508.01731)
- SoftCon reportedly initializes EO pretraining from DINOv2 weights, leaving non-RGB input layers randomly initialized. This is a "continue from a strong natural-image FM" design (unverified snippet) — [SoftCon arXiv 2405.20462](https://arxiv.org/pdf/2405.20462)
- The on-orbit Prithvi student was adapted to the target sensor domain (Kanyini/IMAGIN-e) only for cloud and flood tasks, because the other tasks lacked labels. The adaptation method was not detailed in my extraction — [P29](https://arxiv.org/html/2512.01181)

**Knowledge distillation**
- Dual-MAE distillation from Prithvi-EO-2.0-300M, with the student embedding dimension cut from 1024 to 256 — [P29](https://arxiv.org/html/2512.01181):
  - 1.2 GB → 73 MB (16×).
  - Cloud tasks within <1 pp; AGB RMSE within 3%.
  - Ran on the IMAGIN-e ARM CPU on the ISS; validated on the Kanyini Myriad-2 engineering model at about 5.4–5.7 s per tile, about 630–640 MB peak memory, 5.76–7.26 W.
- Prithvi-EO-2.0 300M teacher (fine-tuned on 252 Sen1Floods11 chips) pseudo-labels 2,500 Sentinel-2 scenes; students from about 1K to 32.5M parameters — [P30](https://arxiv.org/abs/2609.20441):
  - The 0.7M EfficientViT-B0 student matches teacher IoU on WorldFloods-v2, STURM-Flood and 97 held-back events.
  - It beats a fixed water index by 11.5 IoU.
  - False alarms on dry scenes drop to under 10% (vs 57.0%).
- HyperKD distils cross-spectral knowledge from Prithvi into an EnMAP hyperspectral MAE using channel alignment, spatial-feature-guided masking and a specialized loss — [P31](https://arxiv.org/abs/2508.09453)
- Mendieta et al.'s continual pretraining is described in secondary sources as teacher-student guidance from ImageNet features (unverified) — [Amazon Science blog](https://www.amazon.science/blog/building-geospatial-foundation-models-via-continual-pretraining)
- IBM released compact Prithvi-EO-2.0 variants (tiny-TL, 100M-TL); how they were trained (distilled or pretrained from scratch) is unverified — [HF collection](https://huggingface.co/collections/ibm-nasa-geospatial/prithvi-for-earth-observation); [HF tiny-TL](https://huggingface.co/ibm-nasa-geospatial/Prithvi-EO-2.0-tiny-TL)

**Quantization**
- FP32→FP16 of the distilled Prithvi student via ONNX→OpenVINO for Myriad-2 (cloud seg mIoU 90.14→90.12; flood 91.45→91.56). No INT8 used — [P29](https://arxiv.org/html/2512.01181)
- Distilled flood students run as a 1.6 MB mixed INT8/FP16 engine on a Jetson Xavier NX (4.9 ms per 512² image); a 12,230-parameter student runs fully in INT8 within 0.5 IoU of FP32 — [P30](https://arxiv.org/abs/2609.20441)
- Per-tensor INT8 PTQ failed the accuracy check because of Hardswish activations under TensorRT 8.4, and QAT needed rescaling (unverified snippet) — [P30 v1 PDF](https://arxiv.org/pdf/2609.20441v1)
- Review: memory about 1 GB at FP16 vs about 500 MB at INT8 for an onboard RS-FM example; INT8 described as the "safe boundary" for uniform quantization — [P36](https://www.mdpi.com/2072-4292/18/2/298)

**Pruning / slimming (related efficiency methods)**
- SIMPLER (Prithvi-EO-2: 79% pruned, 94% retained) — [P6](https://arxiv.org/abs/2603.19873)
- Structural pruning of Clay-v1, Prithvi-L and TerraMind-B vs LoRA — [P7](https://openaccess.thecvf.com/content/WACV2026W/CV4EO/supplemental/Said_When_Less_is_WACVW_2026_supplemental.pdf)
- NewOrder pruning before fine-tuning — [P8](https://neurips.cc/virtual/2026/174611)
- RS-FM slimmability (>85% relative accuracy under aggressive width reduction) — [P9](https://arxiv.org/abs/2601.22841)
- DLRT low-rank compression during transfer — [P10](https://arxiv.org/abs/2601.08882v1)

### Inferences
- The two Prithvi distillation papers suggest an edge-deployment recipe: fine-tune Prithvi-EO-2.0 (LoRA or full), use it to pseudo-label unlabeled regional imagery, then distil into a small CNN or ViT and quantize it. This sidesteps INT8 quantization of the ViT itself (P30).
- 73 MB at FP32 is about 18M parameters (73e6 bytes ÷ 4 bytes per weight). That is consistent with the white paper's "about 19M" figure for P29's 256-dimension student, but it is my arithmetic, not a reported number.
- SLR and ExPLoRA together show that LoRA or adapter-based self-supervised continued pretraining works at about 1–10% parameter cost on non-Prithvi ViTs. Applying it to Prithvi-EO-2.0 with its own MAE objective on target-region HLS data is an open experiment.

### Gaps
- No study found that continues Prithvi-EO-1.0/2.0 MAE pretraining (full or PEFT) on a target region or domain such as a country, biome or new sensor before fine-tuning. The same holds for TerraMind and Copernicus-FM.
- No PTQ or QAT study of full-size Prithvi-EO-2.0 (300M/600M) in INT8/INT4 was found, nor any measurement of the accuracy cost of quantizing GFM encoders.
- It is unverified whether Prithvi-EO-2.0 tiny/100M were obtained by distillation.
- HyperKD's numbers and teacher version, and the ISPRS Annals regional-adaptation details, need full texts.
- An ACL 2026 workshop paper (Munde, Nareddy, Niebling) reportedly finds depth pruning more stable than width pruning, with LoRA recovering accuracy after pruning, possibly involving TerraMind. Unverified — [ACL Anthology author page](https://aclanthology.org/people/aniket-ramchandra-munde/)
- Leads not examined: onboard distributed fine-tuning of a segmentation model ([arXiv 2411.17831](https://ar5iv.labs.arxiv.org/html/2411.17831)); AlphaEarth land-cover priors across foundation backbones for SAR flood ([arXiv 2606.29134](https://arxiv.org/pdf/2606.29134)); GEO-Bench-2 (arXiv 2511.15658, cited in [P2](https://arxiv.org/pdf/2605.04989)).

### Search log (queries and sources used, 11 Dec 2026)
- **Web searches:**
  - "parameter-efficient fine-tuning geospatial foundation models Prithvi TerraMind LoRA"
  - "scaled low-rank adapters SLR self-supervised geospatial domain adaptation multispectral SAR"
  - "ExPLoRA parameter-efficient extended pre-training vision transformers domain shift satellite"
  - "LoRA remote sensing foundation model multispectral adapter benchmark"
  - "knowledge distillation geospatial foundation model lightweight student Prithvi onboard satellite"
  - "continual pretraining remote sensing foundation model target region domain-adaptive pretraining before fine-tuning"
  - "visual prompt tuning remote sensing foundation model multispectral SatMAE prompt"
  - "temporal adapter Prithvi satellite image time series parameter-efficient TeMo"
  - "Earth-Adapter mixture of frequency adaptation remote sensing segmentation"
  - "quantization geospatial foundation model INT8 edge deployment remote sensing ViT"
  - "TerraTorch peft_config LoRA documentation backbone Prithvi"
  - "DoRA OR QLoRA OR AdaLoRA remote sensing foundation model fine-tuning segmentation"
  - "spectral adapter hyperspectral foundation model parameter-efficient SpectralGPT HyperSIGMA fine-tuning"
  - "Prithvi LoRA fine-tuning flood crop landslide limited labels frozen encoder comparison"
  - "BitFit side-tuning remote sensing parameter-efficient transfer learning benchmark scene classification"
  - "continued self-supervised pretraining Prithvi regional unlabeled imagery domain shift geospatial foundation model adaptation"
  - "survey parameter-efficient fine-tuning remote sensing foundation models adapters prompts LoRA review"
  - "Rapid Adaptation of Earth Observation Foundation Models for Segmentation LoRA flood"
  - "\"When Less is More\" structural pruning geospatial foundation models Clay Prithvi TerraMind"
  - "DOFA CROMA Copernicus-FM LoRA parameter-efficient fine-tuning evaluation Sentinel"
  - "Prithvi-EO-2.0 tiny small 100M TL Hugging Face ibm-nasa-geospatial parameters"
  - "\"Fine-tune Smarter, Not Harder\" Marti Escofet ECML PKDD 2025"
  - "Said Dietlmeier McCaul O'Connor structural pruning geospatial foundation models LoRA Clay Prithvi TerraMind results"
- **Pages fetched:**
  - arXiv abstract/HTML pages: 2504.17397v2, 2605.04989 (full PDF text extracted locally), 2608.01751 (full PDF text extracted locally), 2603.19873, 2606.12218, 2612.11516, 2512.01181, 2503.09493(v2), 2412.04204(v2), 2409.00489, 2610.34904, 2609.20441, 2503.20563v1, 2409.09907v1, 2601.22841, 2406.10973, 2508.09453, 2505.15334, 2511.20302, 2508.01731, 2604.16663, 2503.22516v1, 2412.02732(v3), 2601.02315, 2504.06220, 2408.08447, 2302.04476, 2607.12782, 2601.08882.
  - Other pages: HSG-AIML SLR blog; IBM Research TerraTorch 1.0 blog; GitHub IBM/peft-geofm; GitHub mertsemih/eo-foundation-flood; NeurIPS 2026 TCCML page (Prune Before You Adapt); ISPRS Annals XI-2-2026-849.
- **Failed:** CVF WACV 2026 workshop paper PDF (HTTP 403). Direct WebFetch of arXiv PDFs returned binary, so those were converted locally with pypdf.
- **Not searched:** Semantic Scholar was not queried directly; venue proceedings (IGARSS, EarthVision, TGRS/JSTARS) were reached only through web search results.
