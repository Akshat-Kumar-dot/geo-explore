# Mining-area detection, mining datasets, geospatial foundation models (GFMs) for mining/minerals, and iron-ore remote sensing: prior art for "Mine detection and iron-ore mine identification in India with a fine-tuned Prithvi-EO-2.0"

Compiled 11 Dec 2026; literature covered up to early Dec 2026. Conventions: "unverified" = a detail I could not confirm on a primary page (e.g., it came only from a search-engine snippet, or the abstract does not state it). Bibliographic metadata (authors, venue, volume, pages, DOI) for most journal papers below was checked against the Crossref API. Metrics are as reported by the authors; none were reproduced.

## 1. Which papers detect or segment mining areas (open pits, quarries, ASGM, coal, tailings) with CNNs, transformers or foundation models? Methods, datasets, accuracy

### Takeaway
Deep-learning mine mapping is well established for artisanal and small-scale gold mining (ASGM) in Ghana, the Amazon and West/Central Africa, for coal mines, and for open-pit mines in China and Europe. Sentinel-2 with U-Net, SegFormer or UperNet is the usual setup. Reported scores depend heavily on the label source and the split: about F1 0.10–0.50 with coarse Tang & Werner labels, and IoU or F1 about 0.75–0.86 with curated labels. The current benchmarks are MineNetCD (2024), SmallMinesDS (2025, which already includes Prithvi-EO-2.0), EuroMineNet (2026), MineNetTrace (2026) and MineC2FNet (2026). Work specific to India is thin: CNNs for coal mines, Bengaluru granite quarries, and a proposal to use a foundation model for sand mining. I found no DL paper that segments Indian iron-ore mines. The closest DL study in an iron-ore basin is Kryvyi Rih, Ukraine (2026).

### Cited Findings

**A. Sentinel-2 ASM/ASGM and country-scale mine detection**
- **Gallwey, Robiati, Coggan, Vogt & Eyre (2020).** "A Sentinel-2 based multispectral convolutional neural network for detecting artisanal small-scale mining in Ghana: Applying deep learning to shallow mining." *Remote Sensing of Environment* 248:111970 (Oct 2020). DOI 10.1016/j.rse.2020.111970.
  - Setup: southern Ghana, 4 years over about 6 million ha; Sentinel-2; deep CNN mapping ASM and urban land-use change.
  - Metrics: omission and commission errors below 8% on randomly sampled points. ASM area fell by 6,000 ha in 2017 but rose by a net 15,000 ha over 2015–2019. More than 3,500 ha of illegal-mining deforestation inside protected forests, 2,400 ha of it since 2015.
  - Code and data: unverified. An accepted manuscript is in the Exeter repository.
  - Sources: [abstract via DOI/S2](https://doi.org/10.1016/j.rse.2020.111970); [Exeter ORE](https://ore.exeter.ac.uk/repository/handle/10871/122294)
- **Couttenier, Di Rollo, Inguere, Mohand & Schmidt (2022).** "Mapping artisanal and small-scale mines at large scale from space with deep learning." *PLOS ONE* 17(9): e0267963 (22 Sep 2022). DOI 10.1371/journal.pone.0267963.
  - Setup: 13 countries of sub-tropical West Africa (1.75 million km²); Sentinel-2; modified U-Net doing pixel classification.
  - Metrics: 70% precision at 42% recall. Taken from the abstract as summarised by search; full-text metrics unverified.
  - Sources: [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC9498930)
- **Balaniuk, Isupova & Reece (2020).** "Mining and Tailings Dam Detection in Satellite Imagery Using Deep Learning." *Sensors* 20(23):6936 (4 Dec 2020). DOI 10.3390/s20236936. Preprint arXiv:2007.01076.
  - Setup: all of Brazil; Sentinel-2 via Google Earth Engine; labels from official registers of mines and dams; fully convolutional networks (TF2 on Colab).
  - Result: found "263 mines that do not have an official mining concession". The abstract gives no accuracy metrics (unverified).
  - Code: github.com/remis/mining-discovery-with-deep-learning.
  - Sources: [arXiv](https://arxiv.org/abs/2007.01076)
- **Camalan et al. (2022).** "Change Detection of Amazonian Alluvial Gold Mining Using Deep Learning and Sentinel-2 Imagery." *Remote Sensing* 14(7):1746 (5 Apr 2022). DOI 10.3390/rs14071746.
  - Setup: ASGM ponds in Madre de Dios, Peru, with out-of-sample tests in Venezuela, Indonesia and Myanmar. Compares supervised E-ReCNN with semi-supervised SVM-STV for binary and multi-class change detection.
  - Metrics: best Kappa 0.92 in the focal region and 0.90 out-of-sample (6-channel, histogram-matched input).
  - Data: Zenodo 6799400.
  - Sources: [DOAJ](https://doaj.org/article/b7956b8017984c10803d58a2a17f1792); [Zenodo](https://zenodo.org/records/6799400)
- **Nava, Cuevas, Meena, Catani & Monserrat (2022).** "Artisanal and Small-Scale Mine Detection in Semi-Desertic Areas by Improved U-Net." *IEEE GRSL* 19:1–5. DOI 10.1109/LGRS.2022.3220487.
  - Setup: central-northern Burkina Faso; Sentinel-2 plus a small inventory; U-Net vs attention deep-supervised multiscale U-Net (ADSMS U-Net); dry and rainy seasons analysed.
  - Result: ADSMS U-Net is "generally more accurate". The abstract gives no numbers (unverified).
  - Sources: [abstract via DOI](https://doi.org/10.1109/LGRS.2022.3220487)
- **Pasanisi, Masolele & Reiche (2025).** "Using High-Resolution Satellite Imagery and Deep Learning to Map Artisanal Mining Spatial Extent in the Democratic Republic of the Congo." *Remote Sensing* 17(24):4057 (18 Dec 2025).
  - Setup: Planet-NICFI (4.77 m) plus Sentinel-1; pseudo ground truth built from point locations of ASM sites.
  - Metrics: late fusion was best (P 71%, R 75%, F1 73%). In deployment over Mwenga territory, OA was 88.4%.
  - Limitation: ASM is still confused with built-up areas.
  - Sources: [Crossref abstract](https://doi.org/10.3390/rs17244057)
- **MineSegSAT. MacDonald, Jacoby & Coady (2023).** "MineSegSAT: An automated system to evaluate mining disturbed area extents from Sentinel-2 imagery." arXiv:2311.01676 (3 Nov 2023), preprint.
  - Setup: Western Canada; Sentinel-2 2021 from AWS/EarthDaily; SegFormer with Dice, Tversky or Lovász loss. Labels from Tang & Werner (2023), with mine types checked against OSM and the NRCan minerals map. 134 tiles of 768×768 px.
  - Metrics (Tversky loss): test F1 0.5035 (P 0.4890, R 0.5189). Validation F1 is reported as 0.7261 with P 0.7216 and R 0.5461, which is internally inconsistent.
  - Limitations: misses tailing ponds and rock piles; small dataset; label quality not assessed; no other architectures tried; no Sentinel-1.
  - Sources: [arXiv abs](https://arxiv.org/abs/2311.01676); [arXiv HTML](https://arxiv.org/html/2311.01676v1)
- **VitSegh24. Kangah & Tumawu (2024).** "VitSegh24: Illegal Mining Footprints Surveillance with GeoSpatial Imagery of Ghana." *Second IJCAI AI for Good Symposium in Africa* (hosted by Deep Learning Indaba), pp. 25–30.
  - Setup: Tarkwa, Obuasi and Prestea areas of Ghana; Sentinel-2 2020; Tang & Werner polygons clipped to Ghana (1,003.8 km²); SegFormer following MineSegSAT. Earlier attempts with Google Maps tiles and with Prithvi-100M (HLS Foundation plus MMSegmentation) "yielded less performant results than expected".
  - Metrics: F1 0.467 train; 0.143 validation (P 0.077, R 0.999); 0.105 test (P 0.055, R 0.997). Precision is near zero, so the model essentially predicts "mine" everywhere. Only 112 of 118 masks were used.
  - Code: github.com/armtos-np/vitsegh.
  - Sources: [IJCAI PDF](https://www.ijcai.org/proceedings_aai4g/2024/0004.pdf)
- **Earth Genome, Amazon Mining Watch (Boyda, 31 Aug 2026), blog (grey literature).**
  - Setup: an ensemble of small CNNs (about 800k parameters each) trained from scratch on Sentinel-2 patches of 480 m × 480 m. Labelled set of 23,463 patches, 2,968 of them mines. Alternatives tested: other CNN sizes, ResNet-18, and probes on foundation-model embeddings. Class-patch-token embeddings ranked second on the geographic holdout; the from-scratch CNNs ranked first. A fine-tuned SAM2 segments the mining scars.
  - Metrics: about 99% specificity and 90% sensitivity at working thresholds. No holdout numbers are published.
  - Sources: [Earth Genome](https://www.earthgenome.org/blog/amazon-mining-watch-august-2026-update)
- **Ngom et al. (2020)**, non-DL baseline.
  - Setup: ASGM in south-eastern Senegal; SVM on Sentinel-2.
  - Metrics: OA 0.89 (Kappa 0.85) at Bantakokouta and 0.80 (0.73) at Kharakhena.
  - Exact title and venue unverified.
  - Sources: [PMC7705338](https://pmc.ncbi.nlm.nih.gov/articles/PMC7705338/)

**B. Mining change-detection and multi-temporal benchmarks**
- **MineNetCD. Yu, Zhang, Gloaguen, Zhu & Ghamisi (2024).** *IEEE TGRS* 62:1–16. DOI 10.1109/TGRS.2024.3491715. Preprint arXiv:2407.03971 (4 Jul 2024).
  - Setup: 100 mining sites worldwide; more than 70k bi-temporal high-resolution patch pairs with pixel labels. The ChangeFFT baseline beats 12 state-of-the-art change-detection methods, and a unified framework of 13+ CD models is provided.
  - Data and code: CC BY 4.0 on Rodare and Hugging Face; code at github.com/AI4RS/MineNetCD. Numeric results were not on the abstract page (unverified).
  - Sources: [arXiv](https://arxiv.org/abs/2407.03971); [ADS/TGRS record](https://ui.adsabs.harvard.edu/abs/2024arXiv240703971Y/abstract); [Rodare data](https://rodare.hzdr.de/record/3251)
- **EuroMineNet. Yu, Nwazelibe, Ma, Zhang, Gloaguen, Zhu & Ghamisi (2026).** *ISPRS J. Photogramm. Remote Sens.* 237:409–425 (Jul 2026). DOI 10.1016/j.isprsjprs.2026.04.046. Preprint arXiv:2510.14661 (16 Oct 2025).
  - Data: 133 EU sites in 14 countries; annual Sentinel-2 2015–2024; 10 bands; 51,330 patches of 160×160 px; binary mine masks; 11,324.5 km². Sites are typed by production: 50 metallic, 56 coal, 8 non-metallic, 19 quarry. Split by site 70/10/20.
  - Models: 11 segmentation and 20 change-detection models. No GFMs; some use ImageNet/HF backbones.
  - Best mapping: UperNet (Swin-B) OF1 0.8558, GCA-TIoU 0.8033, LCA-TIoU 0.8400. SegFormer OF1 0.8511.
  - Best change detection: TFI-GR OF1 0.5119. Best at 1-year intervals: 0.3381.
  - Caveats: arXiv v1 has internal count inconsistencies (51,330 vs 51,335 patches; "19" vs 20 CD models), and the journal version may differ.
  - Code: github.com/EricYu97/EuroMineNet.
  - Sources: [arXiv](https://arxiv.org/abs/2510.14661); [arXiv HTML](https://arxiv.org/html/2510.14661v1)
- **MineNetTrace / TRACE-Net. Yu, Nwazelibe, Thiele, Gloaguen & Ghamisi (2026).** arXiv:2611.37858 (27 Nov 2026), preprint.
  - Data: 25 mines, 205 Sentinel-2 acquisitions, six-class masks, and harmonised mine-production records.
  - Method and results: trajectory-based change detection. One-year false changes fall about 14-fold; pixel flip rate drops from 3.1% to 0.6%; one-year change F1 on EuroMineNet roughly doubles; two masks per site perform about as well as ten annual masks.
  - No GFMs used. No code link.
  - Sources: [arXiv](https://arxiv.org/abs/2611.37858)
- **MineC2FNet. Handoyo, Lee, Purwanto, Lechner, Kemp & Saputra (2026).** "Coarse-to-Fine Domain Incremental Learning with Attentive Distillation for Mining Footprint Segmentation in Multispectral Imagery." *Proc. IJCAI-26* (AI & Social Good), pp. 7192–7200. DOI 10.24963/ijcai.2026/800. Preprint arXiv:2605.24460.
  - Method: teacher–student distillation from abundant coarse-boundary labels to scarce fine-boundary labels.
  - Data: releases 219 multispectral images with precise boundaries across geographies and commodities.
  - Numbers were not on the abstract page (unverified). Code and data at github.com/risqiutama/MineC2FNet.
  - Sources: [arXiv](https://arxiv.org/abs/2605.24460)
- **INSINet. Xie et al. (2024).** arXiv:2403.15032.
  - Task: open-pit mine change detection on high-resolution images.
  - Metrics: OA 97.69%, IoU 71.26%, F1 83.22%. The dataset is not described on the abstract page.
  - Sources: [arXiv](https://arxiv.org/abs/2403.15032)

**C. High-resolution open-pit extraction and regional segmentation**
- **Du et al. (2022).** "Open-Pit Mine Extraction from Very High-Resolution Remote Sensing Images Using OM-DeepLab." *Natural Resources Research* 31(6):3173–3194. Metrics unverified (no abstract retrieved). — [DOI](https://doi.org/10.1007/s11053-022-10114-y)
- **Ren, Wang & He (2023).** *Remote Sensing* 15(15):3829.
  - Method: EMANet (ResNet-34) plus FC-CRF post-processing, compared with MobileNetV3, U-Net and FCN.
  - Metrics: PA 98.09%, mIoU 89.48%, kappa 88.48%.
  - [Crossref abstract](https://doi.org/10.3390/rs15153829)
- **Qiao, Li & Lv (2024).** *Applied Sciences* 14(14):6384.
  - Method: "SegMine", a ViT encoder with a lightweight attention mask decoder, on multispectral images.
  - Result: reported better than six transformer variants. Numbers unverified.
  - [Crossref abstract](https://doi.org/10.3390/app14146384)
- **Wang, Chang, Zhao & Niu (2020).** *Remote Sensing* 12(21):3474.
  - Method: improved Mask R-CNN with transfer learning on 2 m GF-1/GF-2/Google Earth imagery, Hubei.
  - Metrics: PA 0.9718, Kappa 0.8251, missing alarm 0.0862.
  - [Crossref abstract](https://doi.org/10.3390/rs12213474)
- **MineCam. Jabłońska et al. (2024).** *Remote Sensing* 16(6):955.
  - Data: more than 2,000 satellite images annotated with 10 mining-component labels, covering different mine types, raw materials and locations.
  - Results: fusing radar with multispectral data gave no significant gain, and adding channels degraded the metrics. IoU stayed within 0.65–0.75 "despite variations in mine type or extracted material".
  - [Crossref abstract](https://doi.org/10.3390/rs16060955)
- **Prasetya & Tsai (2025).** *Remote Sensing* 17(6):1090.
  - Task: monitoring and classifying coal mining and reclamation with U-Net/ResNet on Sentinel imagery.
  - Metrics: OA 97.4%, kappa 0.91 (search snippet; unverified). Kalimantan study area per search snippet (unverified).
  - [MDPI](https://www.mdpi.com/2072-4292/17/6/1090)
- **Kryvyi Rih iron-ore basin. Kashtan & Hnatushenko (2026).** "Explainable Semantic Segmentation of Sentinel-2 Imagery for Mapping Mining Areas." CEUR-WS Vol-4346 (ExplAI-2026 workshop, 13 Nov 2026; published 1 Dec 2026).
  - Data: one Sentinel-2 L2A scene (28 Aug 2025, tile 36TWU); 7-class labels from OpenStreetMap; spatial block cross-validation; CPU only.
  - Results: U-Net/ResNet-34 reaches mining-land IoU 0.826. A threshold on SWIR-2/NIR (B12/B8A) gets 0.538, or 0.893 only with a manual expert mask. An RGB-only model gets 0.764.
  - Caveat: all accuracies are measured against OSM labels and are "likely optimistic".
  - This is the most direct DL precedent in an iron-ore basin.
  - [CEUR PDF](https://ceur-ws.org/Vol-4346/paper4.pdf)

**D. India-specific mining detection**
- **Madhuanand, Sadavarte, Visschedijk, Denier van der Gon, Aben & Osei (2021).** "Deep convolutional neural networks for surface coal mines determination from sentinel-2 images." *European Journal of Remote Sensing* 54(1):296–309. DOI 10.1080/22797254.2021.1920341.
  - Data: 3,500 "Coal Mine" and 3,000 "No Coal Mine" Sentinel-2 patches with 13 bands.
  - Models and metrics: VGG, ResNet and DenseNet with transfer learning; VGG best with 98% validation accuracy, and more than 95% OA on unseen images from other countries.
  - India: a preliminary application over a large part of India is acknowledged (details unverified).
  - [X-MOL/T&F record](https://www.x-mol.com/paper/1392254718870798336); [TNO PDF](https://publications.tno.nl/publication/34638118/iZUTzR/madhuanand-2021-deep.pdf)
- **Kumar & Gorai (2023).** "Development of a deep convolutional neural network model for detection and delineation of coal mining regions." *Earth Science Informatics* (online 9 Feb 2023).
  - Region and metrics unverified. The authors are at NIT Rourkela; that affiliation is unverified, and Indian coalfields as the study area are an inference.
  - [DOI](https://doi.org/10.1007/s12145-023-00955-3)
- **Himmy, Nguyen, Vazhacharickal & Buerkert (2025).** "Monitoring of granite quarries using deep learning and UAV photogrammetry in Bengaluru, India." *PLOS One* 20(11): e0334493 (6 Nov 2025).
  - Models: U-Net, PSPNet, DeepLabV3+, FCN and EMANet on a multi-date 2024 Sentinel-2 composite.
  - Metrics: DeepLabV3+ was best in-area (F1 ≈94.6%, IoU ≈89.7%). In an external, geographically independent audit, PSPNet was most robust (F1 93.4%, 95% CI 90.8–95.9; IoU 87.6%).
  - Outcome: 252 candidates, of which 227 quarries (740 ha) were confirmed.
  - [PubMed](https://pubmed.ncbi.nlm.nih.gov/41196908/)
- **Nair, Shah & Boehnel (2023).** "Proposal – India Sand Watch: Leveraging Earth Observation Foundation Models to Inform Sustainable Development." NeurIPS 2023 Tackling Climate Change with ML workshop, poster.
  - Proposes fine-tuning self-supervised EO foundation models to detect sand mines in India. No metrics on the page.
  - A comparison of SSL4EO-pretrained ResNets against U-Net/SegFormer appears only in a search snippet of the slides (unverified).
  - [NeurIPS virtual](https://nips.cc/virtual/2023/76963)
- **Sandhu & Dabral (2026).** "From Pixels to Policy: Using Geospatial Technologies to Assess Sand Mining Regulations." *ISPRS Archives* XLIX-B3-2026:1059–1065.
  - Audits sand mining in a North-Indian city with Sentinel-2, Google Earth, lease coordinates and EIA reports. No ML and no quantitative metrics.
  - [ISPRS](https://isprs-archives.copernicus.org/articles/XLIX-B3-2026/1059/2026/)
- **Indian Bureau of Mines, Mining Surveillance System (government system).** Overlays lease boundaries on satellite imagery with a 500 m buffer. NEGD lists AI/ML as part of the system. The Wire reports that only 14% of alerts led to actual detection of illegal mining. Both are secondary sources. — [NEGD](https://negd.gov.in/isl/Directory/statedata/925); [The Wire](https://thewire.in/political-economy/a-system-to-identify-illegal-mining-raises-hundreds-of-alerts-governments-sleep-on-half-of-them)

### Inferences
- Scores are not comparable across label regimes. Coarse global-inventory labels (Tang & Werner, Maus) give low F1: MineSegSAT 0.50 test and VitSegh24 0.105 test. Curated labels give high scores: SmallMinesDS IoU about 0.75, EuroMineNet OF1 about 0.86, Kryvyi Rih IoU 0.83 against OSM. An India paper must report which labels it uses and keep its splits spatially disjoint.
- Recent strong papers use geographic holdouts: Amazon Mining Watch, the Bengaluru external audit, spatial block cross-validation at Kryvyi Rih, and site-level splits in EuroMineNet. Random patch splits will likely be criticised.
- Large industrial iron-ore pits should be easier to segment than ASGM. Reviewers will therefore expect a margin over strong supervised baselines: U-Net/ResNet, SegFormer, UperNet-Swin. They will also expect a margin over spectral-ratio thresholds; Kryvyi Rih shows B12/B8A thresholding at IoU 0.54 against U-Net at 0.83.
- SAM/SAM2 is weak as a standalone mine segmenter on Sentinel-2 RGB (SmallMinesDS IoU 0.43; see section 3) but useful for refining detected areas (Amazon Mining Watch).

### Gaps
- I found no DL or GFM study segmenting iron-ore (or manganese or bauxite) mines in Odisha, Jharkhand, Chhattisgarh, Karnataka or Goa.
- Metrics for Balaniuk 2020, Nava 2022, OM-DeepLab, MineNetCD, MineC2FNet and Kumar & Gorai 2023 were not retrieved; the full texts are needed.
- Couttenier 2022 precision and recall come from an abstract summary; per-country results were not checked.

## 2. Mining datasets: Maus v1/v2, Tang & Werner 2023, later global or India-specific datasets and benchmarks (2024–2026), and commodity-labelled data

### Takeaway
- **Global inventories:** Maus v1 (2020) and v2 (2022), Tang & Werner (2023) and Werner et al. (2020) were digitised by hand. The public polygon files carry no commodity field.
- **Derivative datasets, 2024–2026:**
  - Jasansky et al. (2024): ML-ready Sentinel-2 masks for 1,210 sites, with mine type and scale.
  - Cheng et al. (2025): land use and land cover inside more than 80,000 mining areas.
  - Xu et al. (2026, ESSD): 74,726 refined polygons with disturbance and reclamation time series from 1985 to 2022 and active/stable/closed status.
- **DL benchmarks:** MineNetCD, SmallMinesDS, EuroMineNet (with production types per site), MineNetTrace (with production records) and MineC2FNet.
- **Commodity information:** available only indirectly, through S&P coordinates, Werner's per-commodity mine maps, the open production database of Jasansky et al. (2023), and EuroMineNet's site types.
- **India:** I found no public mining benchmark specific to India.

### Cited Findings
- **Maus et al. (2020).** "A global-scale data set of mining areas." *Scientific Data* 7:289 (8 Sep 2020).
  - 21,060 polygons covering 57,277 km².
  - A subset of 6,021 mining locations extracting 76 commodities, as described in the paper (search snippet of the PDF; the commodity linkage is not a public polygon attribute).
  - Sources: [Crossref/DOI](https://doi.org/10.1038/s41597-020-00624-w); [IIASA PDF](https://pure.iiasa.ac.at/id/eprint/16701/1/s41597-020-00624-w.pdf); [Maus 2022 summary](https://pure.iiasa.ac.at/18508)
- **Maus et al. (2022).** "An update on global mining land use." *Scientific Data* 9:433 (22 Jul 2022). Dataset: PANGAEA DOI 10.1594/PANGAEA.942325, CC BY-SA 4.0.
  - Scale: 44,929 polygons covering 101,583 km², including large-scale and ASM mining.
  - Method: visual interpretation of the 2019 Sentinel-2 cloudless mosaic at 10 m, within 10 km buffers around 34,820 S&P mining coordinates.
  - Fields: ISO3, country, area and feature ID only. No commodity or mine-type field.
  - Validation on 1,000 points: OA 88.3%, Kappa 0.77, F1 0.87; producer's accuracy for mines 78.9%, user's accuracy 97.2%.
  - Sources: [PANGAEA](https://doi.pangaea.de/10.1594/PANGAEA.942325); [IIASA](https://pure.iiasa.ac.at/18508)
- **Tang & Werner (2023).** "Global mining footprint mapped from high-resolution satellite imagery." *Communications Earth & Environment* 4:134 (22 Apr 2023). DOI 10.1038/s43247-023-00805-6. An Author Correction exists. Data: Zenodo 10.5281/zenodo.7894216, CC BY 4.0, also published as a GEE asset.
  - Scale: 74,548 polygons over 65,585.4 km². The GEE catalogue rounds this to "~66,000 km²".
  - Content: pits, waste-rock dumps, water ponds, tailings dams, heap-leach pads and processing infrastructure, delineated manually.
  - Label style: polygons trace the feature edges and exclude the space between features. No commodity or mine-type attributes are documented.
  - Imagery sources and years are unverified; the Nature page was not accessible.
  - Sources: [GEE community catalog](https://gee-community-catalog.org/projects/global-mining/); [Mongabay](https://news.mongabay.com/2023/05/new-study-reveals-fine-detail-on-location-and-scale-of-mining-sites-worldwide/); [ProQuest correction record](https://www.proquest.com/docview/2812348240)
- **Werner, Mudd, Schipper, Huijbregts, Taneja & Northey (2020).** "Global-scale remote sensing of mine areas and analysis of factors explaining their extent." *Global Environmental Change* 60:102007.
  - Detailed maps of 295 mines producing Cu, Au, Ag, PGE, Mo, Pb-Zn, Ni, U and diamonds: 3,736 classified features totalling about 3,633 km².
  - Mine area is explained mainly by cumulative production (cross-validated R² 0.73).
  - This is the closest public dataset that links mine features to commodity, but it excludes iron ore and coal.
  - Sources: [abstract via DOI](https://doi.org/10.1016/j.gloenvcha.2019.102007)
- **Maus & Werner (2024).** "Impacts for half of the world's mining areas are undocumented." *Nature* 625(7993):26–29 (Comment).
  - About 120,000 km² of mining land worldwide. About 56% (67,000 km²) has no matching production information in S&P Capital IQ Pro, so its commodity is unknown in that database.
  - Sources: [Nature](https://www.nature.com/articles/d41586-023-04090-3); [IIASA news](https://iiasa.ac.at/news/jan-2024/impacts-for-half-of-all-mining-areas-in-world-are-undocumented)
- **Jasansky, Lieber, Giljum & Maus (2023).** "An open database on global coal and metal mine production." *Scientific Data* 10:52.
  - Production of 80 materials at 1,171 mines, 2000–2021, compiled from more than 1,900 company reports. This is an open source of commodity labels for mines.
  - Sources: [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC9873908); [Zenodo](https://zenodo.org/records/7369478)
- **Jasansky, Maus, Popa & Wilbik (2024).** "Global ML-ready dataset for mining areas in satellite images" (v1.0.0, Zenodo, 21 Nov 2024). DOI 10.5281/zenodo.14195737, CC BY-SA 4.0.
  - 1,210 sites with masks and bounding boxes on 2048×2048-px Sentinel-2 tiles. Masks come from Maus 2022 or Tang 2023 and were manually verified; variants: Maus-only 1,090, Tang-only 817.
  - Metadata: mine type (surface, placer, underground, brine and evaporation) and scale (artisanal, industrial). No commodity field.
  - Imagery is referenced via Planetary Computer, not bundled. Code: github.com/SimonJasansky/mine-segmentation.
  - Sources: [Zenodo](https://zenodo.org/records/14195737)
- **Cheng, Hoang, Maupu & Kanemoto (2025).** "Global dataset mapping land use and land cover across more than 80,000 mining areas" (Zenodo v1). DOI 10.5281/zenodo.15726306, CC BY-SA 4.0.
  - Seven classes: open pit, waste dumping site, general disturbed land, water body, facility, bare soil, vegetation.
  - Inputs: Sentinel-2 plus TanDEM-X DEM Change Maps; classification years 2017–2022.
  - The method and any associated paper are unverified.
  - Sources: [Zenodo](https://zenodo.org/records/15726306)
- **Xu et al. (2026).** "Global surface mining and land reclamation of time series from 1985–2022." *Earth System Science Data* 18:6293–6320. DOI 10.5194/essd-18-6293-2026.
  - Polygons: Tang 2023 and Maus 2022 merged and refined into 74,726 polygons covering 82,552 km².
  - Status: active 23,638, stable 36,542, closed 14,546, from Mann–Kendall trends on MODIS NDVI, bare-surface percentage and VIIRS night lights.
  - Change: 40,596 km² disturbed and 29,285 km² reclaimed over 1985–2022.
  - Method: no deep learning and no commodity labels.
  - Validation: temporal OA 67% (±5 years); 91.3% of consensus-zone points are mining.
  - Data: Zenodo 10.5281/zenodo.17085099. Code: github.com/NickCarraway96/GlobalMiningDatabase.
  - Sources: [ESSD](https://essd.copernicus.org/articles/18/6293/2026/essd-18-6293-2026.html)
- **SmallMinesDS (2025), the dataset side.**
  - 4,270 patches of 13×128×128 (2,135 per year, 2016 and 2022, January dry season), covering five districts of south-western Ghana (about 3,200 km²).
  - Bands: Sentinel-2 L2A (10 bands), Sentinel-1 VV/VH and Copernicus DEM.
  - Labels: mean-shift segmentation, then manual annotation, then RF per block, then cross-validation by two experts.
  - CC BY-SA 4.0. The Hugging Face card says 2,175 per year, which conflicts with the paper's 2,135. Expansion to Africa, South America and Asia is planned.
  - Sources: [SmallMinesDS PDF](https://elib.dlr.de/221107/1/SmallMinesDS.pdf); [HF](https://huggingface.co/datasets/ellaampy/SmallMinesDS)
- **Other benchmarks (details in section 1):** MineNetCD (100 sites, more than 70k pairs, CC BY 4.0); EuroMineNet (133 EU sites, production types); MineNetTrace (25 mines, six-class masks plus production records); MineC2FNet (219 precisely annotated images across commodities). — [MineNetCD](https://arxiv.org/abs/2407.03971); [EuroMineNet](https://arxiv.org/html/2510.14661v1); [MineNetTrace](https://arxiv.org/abs/2611.37858); [MineC2FNet](https://arxiv.org/abs/2605.24460)
- **Lobo, Souza-Filho, Novo, Carlos & Barbosa (2018).** "Mapping Mining Areas in the Brazilian Amazon Using MSI/Sentinel-2 Imagery (2017)." *Remote Sensing* 10(8):1178.
  - Mapping of 13 mining regions, reported by commodity. Iron mining at Carajás covers about 47.8 km² (search summary; unverified figure).
  - The method is not deep learning.
  - Sources: [MDPI](https://mdpi.com/2072-4292/10/8/1178)
- **Generic GFM benchmarks:**
  - fMoW includes a "surface_mine" category among its 62 classes. — [fMoW GitHub](https://www.github.com/fMoW/dataset)
  - GEO-Bench-2's named datasets (pastis, spacenet2/7, treesatai, substation, nzcattle, forestnet, …) include no mining dataset, per the search summary. — [GEO-Bench-2](https://arxiv.org/html/2511.15658v2)
- **India:** the only national system found is the IBM Mining Surveillance System (section 1, D). It is not a public ML benchmark. — [NEGD](https://negd.gov.in/isl/Directory/statedata/925)

### Inferences
- Labels for an India iron-ore study could start from Maus v2, Tang & Werner and Xu 2026 polygons clipped to India, with the Jasansky 2024 pipeline for downloading and chipping. Commodity would have to be attached separately, from IBM/GSI lease data, S&P, Mindat or the Jasansky 2023 production database. No open polygon dataset carries commodity.
- Licence: Maus v2 and SmallMinesDS are CC BY-SA 4.0. A derived India dataset built on them would likely have to be released under share-alike terms.
- Maus polygons and Tang & Werner polygons delineate differently (Tang traces individual features), so the choice of source changes IoU. Xu et al. 2026 found agreement between the two inventories gives the highest mining confirmation rate (91.3%).

### Gaps
- No India-specific open mining or mine-commodity image dataset or benchmark was found.
- Tang & Werner's imagery sources, years and accuracy assessment were not retrieved.
- Whether Cheng et al. (2025) used DL, and whether a paper accompanies it, is unknown.

## 3. Has anyone used Prithvi-EO-1.0/2.0, TerraMind, Clay, SatMAE, DOFA, AlphaEarth embeddings or other GFMs for mine detection, mineral mapping, iron-oxide mapping or geological mapping? Results?

### Takeaway
**Yes for mining, no for iron ore, mineral or geology mapping, and no for India.**
- **Prithvi has already been used for mining:**
  - SmallMinesDS (IEEE GRSL 2025) fine-tuned Prithvi-EO-2.0 300M and 600M through TerraTorch to segment ASGM in Ghana. IoU was 0.758 and 0.756, essentially tied with an ImageNet-pretrained U-Net at 0.754 and well above SAM-2 (0.426) and random forest (0.503).
  - VitSegh24 (2024) tried Prithvi-100M and abandoned it as underperforming.
  - Thema (NeurIPS 2026 WiML) found frozen Prithvi-EO-2.0-300M worse than DINOv2 for classifying tailings storage facilities (macro-F1 0.34 vs 0.44).
- **Other GFMs and embeddings used for mining:**
  - Clay v1 for rare-earth mines in Myanmar (AUC 0.95).
  - TESSERA embeddings for garimpo in Brazil (comparable to raw Sentinel-2).
  - TerraMind for captioning SmallMinesDS images.
  - Unnamed foundation-model embeddings in Amazon Mining Watch, second to small from-scratch CNNs.
  - Clay and SAM in an open mine-segmentation repository.
  - For exploration: SSL backbones, namely the Isometric autoencoder for gold (Sentinel-2) and GFM4MPM for Zn-Pb prospectivity.
- **Nothing found for:** Prithvi, TerraMind, Clay, SatMAE, DOFA or AlphaEarth applied to iron-ore mines, iron-oxide/hematite mapping, lithological or geological mapping, mine-commodity classification, or any Indian mining task.

### Cited Findings
- **SmallMinesDS. Ofori-Ampofo, Zappacosta, Kuzu, Schauer, Willberg & Zhu (2025).** "SmallMinesDS: A Multimodal Dataset for Mapping Artisanal and Small-Scale Gold Mines." *IEEE GRSL* 22:2502705 (pp. 1–5). DOI 10.1109/LGRS.2025.3566356. No arXiv version.
  - Setup: 70:30 train/validation split balanced by histogram binning; binary segmentation. "RGB+" means RGB plus narrow NIR and the two SWIR bands, i.e. Prithvi's six-band input.
  - Training: Prithvi-EO-2.0 via TerraTorch (lr 1e-3, wd 0.05); BCE loss, AdamW, class weight 0.9:0.1.
  - Results on validation, mining class (Table I):

    | Model | Bands | IoU | Precision | Recall | SDC/F1 | Trainable / total params |
    |---|---|---|---|---|---|---|
    | Random forest | RGB | 0.4109 | 0.9238 | 0.4253 | 0.5825 | – |
    | SAM-2 (hiera-small) | RGB | 0.4261 | – | – | 0.5976 | 46M / 46M |
    | U-Net (ResNet-50, ImageNet) | RGB | 0.7539 | 0.9278 | 0.8009 | 0.8597 | 9M / 33M |
    | Random forest | RGB+ | 0.5027 | – | – | 0.6691 | – |
    | U-Net from scratch | RGB+ | 0.6513 | 0.9642 | 0.6675 | 0.7889 | – |
    | Prithvi-EO-2.0-300M | RGB+ | 0.7579 | 0.8558 | 0.8689 | 0.8623 | 15M / 300M |
    | Prithvi-EO-2.0-600M | RGB+ | 0.7560 | 0.8457 | 0.8769 | 0.8610 | 19M / 600M |

  - Authors' conclusions: "No substantial difference was observed between the 300M and 600M Prithvi models". Prithvi gave sharper boundaries and handled mining near settlements better. The U-Net gain was attributed to pretrained weights rather than extra bands.
  - Limitations: severe class imbalance; tiny segments; cloud pockets in the 2016 imagery assigned to background.
  - Sources: [elib PDF](https://elib.dlr.de/221107/1/SmallMinesDS.pdf); [elib record](https://elib.dlr.de/221107/); [HF dataset](https://huggingface.co/datasets/ellaampy/SmallMinesDS)
- **Chiarabini, Espinoza Molina, Zappacosta, Kuzu & Camero (2025).** "Multimodal Learning for Earth Observation: Automating Satellite Image Captioning with Geo-FMs." Helmholtz AI Conference 2025 poster, Karlsruhe, 3–5 Jun 2025.
  - Compares TerraMind (FAST-EO) with BLIP-2 for captioning SmallMinesDS images. No quantitative results on the page.
  - Sources: [elib](https://elib.dlr.de/215040/)
- **VitSegh24. Kangah & Tumawu (2024),** IJCAI AI4G Africa.
  - Prithvi-100M via HLS Foundation/MMSegmentation was tried first and "yielded less performant results than expected". The authors also thought it "probably too complex for the simple task of binary image segmentation". No Prithvi numbers are reported. The final SegFormer reached test F1 0.105.
  - Sources: [IJCAI PDF](https://www.ijcai.org/proceedings_aai4g/2024/0004.pdf)
- **Thema (2026).** "Do Geospatial Foundation Models Transfer to Mining Safety? A Zero-Shot Computer Vision Benchmark on Tailings Storage Facilities." NeurIPS 2026, WiML affinity-event poster.
  - Data: 47 tailings storage facilities in 6 countries, labelled from Anglo American's 2023 disclosure; quarterly cloud-masked Sentinel-2 composites, 6 bands, 5 km chips.
  - Protocol: frozen encoder plus class-balanced logistic regression, 5-fold stratified cross-validation.
  - Raising method (7 classes): DINOv2 macro-F1 0.44 vs Prithvi-EO-2.0-300M 0.34. For upstream construction, F1 was 0.86 vs 0.44.
  - GISTM consequence class (5 classes): both 0.30.
  - The author suggests GFM pretraining corpora favour agricultural and natural scenes over industrial infrastructure. No arXiv or code link.
  - Sources: [NeurIPS virtual](https://neurips.cc/virtual/2026/180779)
- **Ballinger (2025).** "Monitoring Illicit Rare Earth Mining in Myanmar via Self-Supervised Learning." ICLR 2025 ML4RS Workshop.
  - Data: Clay v1 (768-d) embeddings of 250 m patches of 3 m PlanetScope imagery (1,800 km² near Pang War); 28,757 patches, 531 containing heavy rare-earth precipitation pools; 2,792 pool coordinates from Global Witness.
  - Method: "Cosine Contrast" retrieval using one positive and one negative template.
  - Metrics: Cosine Contrast AUC 0.95 vs 0.86±0.14 for single-template cosine similarity. Thresholding is 98% accurate but F1 is only 0.4. Discarding negative scores keeps 95% of mine patches while cutting the area by 82%.
  - Sources: [ML4RS PDF](https://ml-for-rs.github.io/iclr2025/camera_ready/papers/16.pdf)
- **Jasansky "mine-segmentation" repository (2024).**
  - Explores visual foundation models (Clay; segment-geospatial/SAM) against custom-trained models, using the Maus/Tang-derived ML-ready dataset. MIT licence; code DOI 10.5281/zenodo.14229736.
  - No metrics on the page. Any associated thesis is unverified.
  - Sources: [GitHub](https://github.com/SimonJasansky/mine-segmentation)
- **Fergus-Allen, Werkmeister & Macdonald (2026).** "Monitoring garimpo activity in the Brazilian Amazon with geospatial embeddings." *Proc. SPIE* 14283, 142831I (published 12 Nov 2026). DOI 10.1117/12.3116634.
  - Uses TESSERA embeddings from Sentinel-1/2 to refine coarse MapBiomas and Amazon Mining Watch labels into pseudo-labels.
  - U-Nets on Sentinel-2 and on early-fused Sentinel-1/2 each improved IoU by 5.4 pp over the MapBiomas baseline. The TESSERA-embedding model performed comparably, not better.
  - Pseudo-label quality caps the achievable accuracy.
  - Sources: [Strathprints](https://strathprints.strath.ac.uk/97517/)
- **Earth Genome Amazon Mining Watch (Aug 2026).** Probes on foundation-model embeddings ranked second, behind small from-scratch CNNs, on geographic holdouts. The post calls the result "intriguing" for Earth Index embedding work. The foundation model is not named. — [Earth Genome](https://www.earthgenome.org/blog/amazon-mining-watch-august-2026-update)
- **Tsandalidou, Dogeas, Tsonga, Parselia, Tsimiklis & Arvanitakis (2026).** "Gold Exploration using Representations from a Multispectral Autoencoder." arXiv:2602.06748 (6 Feb 2026).
  - Venue: the arXiv comment says the EurIPS 2025 workshop "Advances in Representation Learning for Earth Observation"; one search summary said NeurIPS 2025.
  - Method: the "Isometric" autoencoder, pretrained on FalconSpace-S2 v1.0 (reported as 1,156,800 Sentinel-2 images of 128×128 px with 12 bands; unverified), feeds frozen embeddings to XGBoost.
  - Evaluation: 63 images (33 Mindat gold-deposit locations, 30 random). Patch-level accuracy rises from 0.51 to 0.68 and image-level from 0.55 to 0.73. One search summary gave the patch baseline as 0.52.
  - Reported to outperform SpectralGPT (search summary; unverified).
  - Sources: [arXiv](https://arxiv.org/abs/2602.06748)
- **Daruna, Zadorozhnyy, Lukoczki & Chiu (2024).** "GFM4MPM: Towards Geospatial Foundation Models for Mineral Prospectivity Mapping." *Proc. ACM SIGSPATIAL 2024*, pp. 565–568. DOI 10.1145/3678717.3691268. arXiv:2406.12756.
  - Masked-image-modelling pretraining on unlabelled geospatial layers, then downstream prospectivity for Mississippi Valley-type and clastic-dominated Zn-Pb deposits in North America and Australia. Reports improved robustness and predictions over prior methods.
  - Sources: [abstract via DOI/S2](https://doi.org/10.1145/3678717.3691268); [arXiv](https://arxiv.org/abs/2406.12756v1)
- **Prithvi-EO-2.0 paper. Szwarcman, Roy, Fraccaro et al.,** arXiv:2412.02732 (v3, 6 Mar 2026).
  - Downstream tasks: Sen1Floods11, HLS burn scars, burn intensity, Landslide4Sense, US crops, Sen4Map, PASTIS, BioMassters, GPP and GEO-Bench.
  - No mining or geology mention in the roughly two-thirds of the paper I read; the remainder is unread.
  - Sources: [arXiv HTML](https://arxiv.org/html/2412.02732v3)
- **Mahlasi et al. (2026).** "Ecological mapping with geospatial foundation models." arXiv:2602.10720.
  - Prithvi-EO-2.0 and TerraMind both beat a ResNet-101 baseline. TerraMind "marginally exceeds" Prithvi when unimodal, with larger gains when modalities are added. Not mining.
  - Sources: [arXiv](https://arxiv.org/abs/2602.10720)
- **TerraMind.** No mining fine-tuning paper was found. The only mining use is the captioning poster above. — [search result: TerraMind HF](https://huggingface.co/ibm-esa-geospatial/TerraMind-1.0-base); [elib](https://elib.dlr.de/215040/)
- **AlphaEarth Foundations / Satellite Embedding dataset.**
  - 64-d annual embeddings at 10 m in GEE, 2017 onward.
  - No mining application found. The official similarity-search tutorial uses grain silos as its example.
  - Sources: [arXiv 2507.22291v2](https://arxiv.org/html/2507.22291v2); [GEE tutorial](https://developers.google.com/earth-engine/tutorials/community/satellite-embedding-05-similarity-search?hl=en)
- **Hyperspectral foundation models.** SpectralEarth pretrains on 538,974 EnMAP patches from 11,636 scenes. Its downstream tasks are land cover, crop type and tree species. Mineral mapping appears only as a motivation. — [arXiv](https://arxiv.org/html/2408.08447v2)
- **SatMAE / DOFA.** No mining-specific application found. fMoW, a common GFM evaluation set, contains a "surface_mine" class, but no per-class mine results were found. That SatMAE reports fMoW results is from prior knowledge and is unverified here. — [fMoW](https://www.github.com/fMoW/dataset)
- **Prithvi in India.** The only India application found is NASA's coastal mangrove and aquaculture mapping near Surat. In that study U-Net was not outperformed. The search summary quotes "Prithvi 300M … from 79 to 82, … U-Net from 73 to 84", whose context is unverified. — [NASA blog](https://science.data.nasa.gov/blog/prithvi-foundation-model-coastal-mapping)

### Inferences
- **What not to claim:** a new paper cannot claim the first use of Prithvi (or of a GFM) for mine detection. SmallMinesDS (2025) already fine-tuned Prithvi-EO-2.0 for mine segmentation, and VitSegh24 (2024) and Thema (2026) also applied Prithvi to mining tasks.
- **Novelty claims that remain defensible:**
  - (a) First GFM fine-tuned for mine mapping in India.
  - (b) First GFM-based identification of mine commodity (iron ore vs others).
  - (c) First GFM study of large industrial open-pit metal mines; prior GFM mining work is ASGM, rare-earth pools and tailings.
  - (d) Combining iron-oxide spectral priors with GFM features.
- **Evidence on Prithvi so far is mixed:**
  - Prithvi roughly equals an ImageNet U-Net (SmallMinesDS).
  - DINOv2 beats Prithvi on tailings facilities (Thema).
  - Small from-scratch CNNs beat foundation-model probes (Amazon Mining Watch).
  - TESSERA embeddings only match raw Sentinel-2 (Fergus-Allen).
  - Reviewers will therefore expect gains shown under label scarcity, geographic transfer or multi-temporal input, not just in-distribution IoU.
- **Minimum "must-beat" baselines suggested by this prior art:**
  - Random forest on spectral indices.
  - U-Net (ImageNet ResNet-50), SegFormer, UperNet-Swin.
  - SAM-2.
  - Prithvi-EO-2.0-300M, as in the SmallMinesDS setup (600M adds nothing).
  - TerraMind (slightly ahead of Prithvi elsewhere).
  - DINOv2 or Clay frozen probes.
  - AlphaEarth embeddings with RF or logistic regression: a cheap baseline with no prior mining result.
- **Must-cite core:** SmallMinesDS; Thema 2026; VitSegh24; Ballinger 2025; Fergus-Allen 2026; Amazon Mining Watch 2026; MineNetCD; EuroMineNet; Maus 2020/2022; Tang & Werner 2023; Xu 2026; Gallwey 2020; Couttenier 2022; Madhuanand 2021; Kashtan & Hnatushenko 2026; Dong 2023 (mine types); GFM4MPM and Isometric (GFMs for exploration).

### Gaps
- No published Prithvi, TerraMind, Clay, SatMAE, DOFA or AlphaEarth result was found for iron-oxide or hematite mapping, lithological or geological mapping, or mine-commodity classification.
- No DOFA or SatMAE mining results.
- Numeric results for the Jasansky Clay experiments and the TerraMind captioning poster were not found.
- The last third of the Prithvi-EO-2.0 paper was not read.
- Absence of evidence for GEO-Bench-2 and PANGAEA mining tasks rests on search summaries.

## 4. Iron-ore and mineral remote sensing with ML: iron-oxide indices, hematite/goethite detection, ASTER/Sentinel-2/hyperspectral mapping, prospectivity with DL (India and other iron provinces)

### Takeaway
- **Methods in use:** iron-oxide mapping relies on band ratios and absorption-feature parameters (Sentinel-2 red/green ratios; iron-feature fitting with B6/B8A/B9; ASTER relative band depth). Hyperspectral data are classified with SAM or linear spectral unmixing (Hyperion, AVIRIS-NG, PRISMA, EnMAP).
- **India:** studies of iron ore (Noamundi, Bailadila, Singhbhum–Keonjhar, Joda) and of iron oxides and BIF (Jahajpur, Bundelkhand) are classical; AVIRIS-NG has seen classic ML such as SVM. I found no DL study of Indian iron ore.
- **ML and DL elsewhere:** CNN alteration mapping (Broken Hill), SSL for prospectivity (GFM4MPM) and gold exploration (Isometric), but none for iron ore.
- **Other iron provinces:** Pilbara and Carajás work is hyperspectral or classical. The Quadrilátero Ferrífero has SOM+XGBoost on Sentinel-2 and a Sentinel-2 U-Net for canga vegetation.

### Cited Findings
**Iron-oxide indices and Sentinel-2 iron features**
- **van der Meer, van der Werff & van Ruitenbeek (2014).** "Potential of ESA's Sentinel-2 for geological applications." *RSE* 148:124–133. Proposes Sentinel-2 band ratios for ferric iron, ferrous iron, laterite, gossan, ferrous silicates and ferric oxides (search summary). — [DOI](https://doi.org/10.1016/j.rse.2014.03.022)
- **van der Werff & van der Meer (2015).** "Sentinel-2 for Mapping Iron Absorption Feature Parameters." *Remote Sensing* 7(10):12635–12653. Sentinel-2 has several bands across the 0.9 µm iron absorption feature, where ASTER and Landsat have one, which allows curve fitting (search summary). — [DOI](https://doi.org/10.3390/rs71012635)
- **van der Werff & van der Meer (2016).** "Sentinel-2A MSI and Landsat 8 OLI Provide Data Continuity for Geological Remote Sensing." *Remote Sensing* 8(11):883. Band-ratio products from the two sensors correlate at about 0.8 or more, but their data ranges differ. — [MDPI](https://mdpi.com/2072-4292/8/11/883)
- **Pereira, García-Meléndez, Ferrer-Julià & van der Werff (2026).** "Mapping Acid Mine Drainage Areas with Sentinel-2 and WorldView-3 VNIR Satellite Images: An Example in the SE of Spain." *Remote Sensing* 18(13):2240 (7 Jul 2026).
  - Methods: Sentinel-2 B4/B3 ratio and parabola fitting (600–900 nm), checked against XRD on 74 samples.
  - Results: Sentinel-2 band ratio correct for 82.4% of samples, beating WorldView-3. Hematite F1 0.78–0.80; goethite F1 0.32–0.82. No ML.
  - [MDPI](https://www.mdpi.com/2072-4292/18/13/2240)
- **Twente MSc thesis (2023).** "Discrimination of individual Iron-bearing minerals with the Sentinel-2 Super-Spectral Imager." Uses B4/B3 for hematite and B3/B2 for goethite (search snippet; author unverified). — [UT essay](https://essay.utwente.nl/essays/97089)
- **Kashtan & Hnatushenko (2026)**, Kryvyi Rih.
  - Iron-absorption parameters for Sentinel-2 use B6, B8A and B9.
  - The B12/B8A ratio describes surface material rather than land use: "ploughed fields, slag, rusty roofs and industrial yards give a similar signal".
  - [CEUR PDF](https://ceur-ws.org/Vol-4346/paper4.pdf)

**India: iron ore and BIF**
- **Singh, Tripathy & Behera (2026).** "Enhancing ferric iron oxide ore region mapping through relative absorption band depth (RBD) image processing on ASTER data: a study in the Singhbhum-Keonjhar Iron Ore Belt, Odisha, India." *Proc. Indian National Science Academy* 92(4):1668–1679. Metrics unverified (no abstract retrieved). — [DOI](https://doi.org/10.1007/s43538-025-00504-0)
- **Shaik, Begum, Nagamani & Kayet (2021).** "Characterization and mapping of hematite ore mineral classes using hyperspectral remote sensing technique: a case study from Bailadila iron ore mining region." *SN Applied Sciences* 3:182.
  - Data and method: EO-1 Hyperion (30 m, 9 Dec 2009), SAM with field-spectra endmembers.
  - Classes: grey, blue, laminated and lateritic hematite, plus banded hematite quartzite.
  - XRF: Fe above 60 wt% except BHQ (below 47 wt%). Classification accuracy unverified.
  - [Springer](https://link.springer.com/article/10.1007/s42452-021-04213-3)
- **Magendran & Sanjeevi (2014).** "Hyperion image analysis and linear spectral unmixing to evaluate the grades of iron ores in parts of Noamundi, Eastern India." *Int. J. Appl. Earth Obs. Geoinf.* 26:413–426. — [DOI](https://doi.org/10.1016/j.jag.2013.09.004)
  - A related laboratory-spectra study of western Singhbhum hematite, attributed in search results to Magendran & Sanjeevi in ISPRS Archives 2014, reports Fe R² = 0.96 and Al₂O₃ R² = 0.94. The search snippet's attribution is unverified. — [ISPRS XL-8 2014](https://isprs-archives.copernicus.org/articles/XL-8/1341/2014/)
- **Panda, Jain & Jeyaseelan (2018).** "A Study and Implications on the Potential of Satellite Image Spectral to Assess the Iron Ore Grades of Noamundi Iron Deposits Area." *J. Geol. Soc. India* 91(2):227–231. — [DOI](https://doi.org/10.1007/s12594-018-0840-y)
- **Herrera García (2015).** *Geología Colombiana* vol. 40. Hyperion plus Landsat, LSU and SAM, mapping iron-bearing formations in the Singhbhum–Keonjhar belt; LSU gave good results (search summary; details unverified). — [UNAL](https://revistas.unal.edu.co/index.php/geocol/article/view/50879)
- **Kayet (2017)**, ACRS proceedings. Hyperion SAM and LSU at Kiriburu–Meghahatuburu (West Singhbhum), with absorption at about 850–900 and 2150–2250 nm (search summary; unverified). — [ACRS PDF](https://a-a-r-s.org/proceeding/ACRS2017/ID_753_1652/951.pdf)
- **Guglietta et al. (2020).** "Optimising the management of mining waste by means Sentinel-2 imagery: a case study in Joda West Iron and Manganese Mine (India)." *Journal of Sustainable Mining* 19(1). XRD, XRF and spectra plus Sentinel-2A classification of mining waste. Not DL. — [DOI](https://doi.org/10.46873/2300-3960.1003)
- **AVIRIS-NG (ISRO–NASA campaign), Jahajpur, Rajasthan:**
  - Govil et al. (2018), *ISPRS Archives* XLII-5:233–237: goethite and limonite identified at the Omkarpura, Itwa and Chhabadiya mines. — [ISPRS](https://isprs-archives.copernicus.org/articles/XLII-5/233/2018/)
  - Tripathi, Govil & Chattoraj (2020), *Heliyon* 6(2):e03487. — [DOI](https://doi.org/10.1016/j.heliyon.2020.e03487)
  - Agrawal et al. (2024), *Advances in Space Research* 73(2):1517–1534: eight supervised ML classifiers compared against a SAM reference; SVM best (search summary). — [DOI](https://doi.org/10.1016/j.asr.2022.09.018)
- **Shiwangee, Ahmad & Nair (2025).** "Spectral Characterisation of Banded Iron Formations (BIFs) in Southern Bundelkhand Craton, India: Implications for Martian Surface Exploration." *ISPRS Annals* X-5/W2-2025:597–603. Laboratory VNIR-SWIR plus PRISMA; ferric features at 0.53, 0.65 and 0.86 µm. No ML. — [ISPRS](https://isprs-annals.copernicus.org/articles/X-5-W2-2025/597/2025/)
- **Bellary–Hospet–Sandur:**
  - Only a magnetic-methods paper was found: "Magnetic Mapping of Banded Iron Formation of Sandur Schist Belt", *J. Geol. Soc. India*, 2018 (title only). — [Springer](https://link.springer.com/article/10.1007/s12594-018-0831-z)
  - A Landsat ETM+ and Cartosat-DEM BIF study covers Nagavi (Gadag schist belt), not Sandur (Agasnalli et al., *Acta Geodyn. Geomater.* 2021; search summary). — [AGG PDF](https://www.irsm.cas.cz/materialy/acta_content/2021_doi/Agasnalli_AGG_2021_0041.pdf)

**ML and DL for mineral and alteration mapping and prospectivity (not iron-specific)**
- **Farahbakhsh, Goel, Pimparkar, Müller & Chandra (2025).** "Convolutional Neural Networks for Mineral Prospecting Through Alteration Mapping with Remote Sensing Data." *PFG* 93(4):379–400 (arXiv:2502.18533).
  - Region and data: Broken Hill, NSW; Landsat 8/9 and ASTER.
  - Results: CNNs compared with kNN, SVM and MLP. Landsat 9 beats Landsat 8 for mapping iron-oxide areas with ground-truth-trained CNNs; ASTER is best for argillic and propylitic alteration (search summary).
  - [DOI](https://doi.org/10.1007/s41064-025-00344-z); [arXiv](https://arxiv.org/abs/2502.18533)
- **Shirmard, Farahbakhsh, Müller & Chandra (2022).** "A review of machine learning in processing remote sensing data for mineral exploration." *RSE* 268:112750. A standard review to cite. — [DOI](https://doi.org/10.1016/j.rse.2021.112750)
- **HyDeMiC (arXiv:2601.17352, Jan 2026).** A 1D CNN trained on simulated spectra of 115 USGS minerals convolved to the AVIRIS response. Not iron-ore specific. — [arXiv](https://arxiv.org/abs/2601.17352)
- **GFM4MPM (2024) and Isometric (2026):** SSL and GFM approaches to prospectivity; see section 3.

**Other iron provinces**
- **Pilbara:**
  - CSIRO/GSWA processed PRISMA and EnMAP mineral maps of the Pilbara and Gascoyne. EnMAP's higher SNR "produces better iron oxide abundance maps". — [CSIRO](https://research.csiro.au/eoi/case-studies/spaceborne-mineral-maps-for-critical-metals-exploration-in-the-gascoyne-and-pilbara)
  - Haest, Cudahy, Laukamp & Gregory (2012), *Economic Geology* 107(2):209–228 and 229–249: quantitative HyMap and drill-core mineralogy of the Rocklea channel iron deposit. — [DOI](https://doi.org/10.2113/econgeo.107.2.229)
  - Windrim et al. (2023), *Geoscience Frontiers* 14(4):101562: unsupervised close-range hyperspectral ore/waste classification on mine faces (martite ore vs shale). — [DOI](https://doi.org/10.1016/j.gsf.2023.101562)
  - No satellite DL iron-ore study was found.
- **Carajás:**
  - Ducart, Silva, Toledo & Assis (2016), "Mapping iron oxides with Landsat-8/OLI and EO-1/Hyperion imagery from the Serra Norte iron deposits in the Carajás Mineral Province, Brazil", *Brazilian Journal of Geology* 46(3):331–349; SAM classifier per search summary. — [DOI](https://doi.org/10.1590/2317-4889201620160023); [UnB PDF](https://repositorio.unb.br/jspui/bitstream/10482/30484/1/ARTIGO_MappingIronOxides.pdf)
  - Lobo et al. (2018): Sentinel-2 mining-area map of the Brazilian Amazon; see section 2.
- **Quadrilátero Ferrífero (QF):**
  - Klen, Ulhoa de Faria, Evaristo & Velez Colorado (2026), "Bauxite Residues as a Source of Spectral Signatures for Fe and Al Exploration Using Machine Learning and Sentinel-2 Data", *Mining Revue* 32(s1):191–201. "MinMap-S2" combines SOM and XGBoost on Sentinel-2 in the Dom Bosco Syncline. No quantitative metrics in the text retrieved. — [DOI page](https://reference-global.com/article/10.2478/minrv-2026-0042)
  - Pereira, Wagner, Kamino & Carmo (2023), *Biota Neotropica* 23(1):e20221384. U-Net on Sentinel-2 maps canga, the vegetation on iron-rich duricrust. Search summary: about 30,000 ha, 98.5% OA, Peixe Bravo River Valley (unverified). — [DOI](https://doi.org/10.1590/1676-0611-bn-2022-1384)

### Inferences
- Prithvi-EO-2.0's standard six-band input (Blue, Green, Red, narrow NIR, SWIR1, SWIR2, the "RGB+" set used in SmallMinesDS) excludes red-edge B5–B7 and B9. Kashtan & Hnatushenko and van der Werff & van der Meer tie the Sentinel-2 ferric-iron feature to B6, B8A and B9. An iron-ore model may gain from adding index channels (B4/B3, iron-feature depth, B12/B8A) or the red-edge bands through an expanded patch embedding. This is a design inference, not tested in the literature.
- Iron-oxide indices are not specific: laterite, ploughed soils, slag and rusty roofs mimic them (Kashtan & Hnatushenko). In India, widespread lateritic soils are a likely false-positive source for "iron-ore mine" (inference). Context such as pits, benches and dumps, which a GFM captures, is needed beyond spectra.
- Indian hyperspectral iron-ore results (Hyperion, AVIRIS-NG, ASTER RBD) offer field-validated spectral knowledge and possible ground truth for ore type, not mine footprints.

### Gaps
- No DL study (CNN, transformer or GFM) of iron-ore or hematite/goethite mapping in India was found. No DL iron-ore prospectivity study was found anywhere.
- No satellite DL iron-ore studies were found for the Pilbara or Carajás.
- No remote-sensing mapping of the Bellary–Hospet–Sandur iron-ore belt was found (only magnetics).
- Accuracy figures for Singh 2026 (ASTER RBD) and Shaik 2021 were not retrieved.
- An AVIRIS-NG lithology study at Hutti (SVM OA 85.48%) surfaced in a search summary, but its citation could not be verified.

## 5. Commodity classification of mines from imagery (iron vs coal vs bauxite vs manganese, etc.): any prior work?

### Takeaway
I found no study that trains a model to predict a mine's commodity (iron ore vs coal vs bauxite vs manganese, etc.) from satellite imagery at regional or global scale. The nearest prior art:
- Coal vs non-coal patch classification on Sentinel-2 (Madhuanand 2021).
- Recognition of "mining area types" with NDMAI plus the Mitformer transformer on GF-5/GF-2 imagery in Hebei and Anhui (Dong et al. 2023). The type classes are not stated in the abstract.
- Scene classification of mine land cover (Fan et al. 2025, OA 83.63%).

Commodity exists only as dataset metadata or a stratification variable. Examples: EuroMineNet's metallic/coal/non-metallic/quarry site types; Werner 2020's per-commodity mine maps; Maus 2020's S&P subset with 76 commodities; Jasansky 2023 production data; MineNetTrace production records; MineCam's finding that segmentation IoU is stable (0.65–0.75) across mine types and materials. Image-based identification of iron-ore mines therefore appears novel, but it must be distinguished from iron-oxide mineral mapping, which is decades old.

### Cited Findings
- **Dong, Ming, Xu, Qiao & Zhang (2023).** "A Stepwise Framework for Fine-Scale Mining Area Types Recognition in Large-Scale Scenes by GF-5 and GF-2 Images." *IEEE JSTARS* 16:5714–5727. DOI 10.1109/JSTARS.2023.3289227.
  - Method: a GF-5 spectral index (NDMAI) locates candidate mining areas; the transformer "Mitformer" (multiscale feature enhancement plus multilevel skip-connection decoder) recognises mine types.
  - Study areas: Hebei and Anhui.
  - The list of type classes and the accuracy numbers are not in the abstract (unverified).
  - Sources: [abstract via S2](https://doi.org/10.1109/JSTARS.2023.3289227); [DOAJ](https://doaj.org/article/cffb05db112f4dc5a2edb778f9b75b49)
- **Madhuanand et al. (2021).** Binary coal vs no-coal Sentinel-2 patch classification: 98% validation accuracy and more than 95% on unseen countries. — [TNO PDF](https://publications.tno.nl/publication/34638118/iZUTzR/madhuanand-2021-deep.pdf)
- **Fan, Wang & Li (2025).** "Dual-Stream Global-Local Feature Collaborative Representation Network for Scene Classification of Mining Area." IJCNN 2025 (arXiv:2507.20216). A multi-modal dataset for classifying mine land-cover scenes; OA 83.63%. The classes are land-cover scene types, not commodities. — [arXiv](https://arxiv.org/abs/2507.20216)
- **MineCam (2024).** Models across different mine types and raw materials kept IoU within 0.65–0.75 "despite variations in mine type or extracted material". This is segmentation stratified by material, not commodity prediction. — [Crossref abstract](https://doi.org/10.3390/rs16060955)
- **Commodity or type metadata in datasets:**
  - EuroMineNet: 50 metallic, 56 coal, 8 non-metallic and 19 quarry sites. — [arXiv HTML](https://arxiv.org/html/2510.14661v1)
  - Jasansky 2024: mine type (surface, placer, underground, brine) and scale, but no commodity. — [Zenodo](https://zenodo.org/records/14195737)
  - MineNetTrace: harmonised production records. — [arXiv](https://arxiv.org/abs/2611.37858)
  - MineC2FNet: 219 images spanning commodities. — [arXiv](https://arxiv.org/abs/2605.24460)
  - Werner 2020: 295 mines across 9 commodity groups, excluding iron and coal. — [DOI](https://doi.org/10.1016/j.gloenvcha.2019.102007)
  - Jasansky 2023: production of 80 materials at 1,171 mines. — [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC9873908)
  - Maus 2020: subset of 6,021 locations with 76 commodities (search snippet). — [IIASA PDF](https://pure.iiasa.ac.at/id/eprint/16701/1/s41597-020-00624-w.pdf)
- **Label caveats:**
  - Many metal mines report more than one commodity (search snippet of the Maus 2020 discussion; unverified wording). — [IIASA PDF](https://pure.iiasa.ac.at/id/eprint/16701/1/s41597-020-00624-w.pdf)
  - About 56% of global mining area has no production record in S&P, so commodity labels are missing for much of the mapped area. — [Nature](https://www.nature.com/articles/d41586-023-04090-3)
- **Lobo et al. (2018)** reported Sentinel-2-mapped mining areas by commodity region in the Brazilian Amazon, e.g. iron at Carajás (about 47.8 km², search summary). This is attribution, not classification. — [MDPI](https://mdpi.com/2072-4292/10/8/1178)

### Inferences
- An "iron-ore mine identification" task would be the first image-based commodity classifier for mines at state or national scale, as far as this search can tell. It is best framed as mine-level classification (iron/manganese vs coal vs bauxite vs limestone/other) on detected footprints, or as joint segmentation with commodity classes.
- Labels should come from authoritative lease or commodity registers (IBM/GSI, S&P, Jasansky 2023), not the polygon inventories. Multi-commodity mines, such as Joda West Fe–Mn, need an explicit labelling policy.
- Expected confounders for iron vs others in India (inference): Fe–Mn co-occurrence (e.g., the Joda West Fe–Mn mine), lateritic bauxite cappings and red laterite soils. Spectral ratios alone are non-specific (Kashtan & Hnatushenko), which motivates GFM features plus spectral priors, evaluated with spatially held-out districts.

### Gaps
- Dong et al. 2023's class list and metrics were not retrieved; the full text is needed. It may be the closest commodity-type prior.
- I found no public benchmark with image chips labelled by commodity, and no commodity classification result for Indian mines.
- Chinese-language literature on mine-type recognition was not searched.

### Search log (queries and sources used)
- **Web searches (2026-12-11):**
  - Mine detection and GFMs: "SmallMinesDS artisanal gold mining dataset Prithvi"; "Prithvi-EO-2.0 fine-tuned mining area segmentation"; "geospatial foundation model mine detection Sentinel-2"; "Prithvi foundation model mine detection India iron ore Odisha Jharkhand".
  - Datasets: "Tang Werner 2023 global mining footprint…"; "Maus 2022 update on global mining land use…"; ""ML-ready" dataset mining areas Sentinel-2 1,210 sites…"; "global open-pit mining area dataset deep learning Sentinel-2 2025"; "global mining expansion mapped deep learning Sentinel-2 2016-2024"; "Kanemoto Cheng mining areas land use land cover TanDEM-X…"; "Werner 2020 Global Environmental Change…"; "Jasansky 2023 open database…"; "Maus Werner 2024 Nature…".
  - India mining: "deep learning mining area detection India Sentinel-2 iron ore"; "iron ore mine Odisha Keonjhar deep learning segmentation satellite"; "illegal mining detection India deep learning…"; "Jharia coalfield deep learning segmentation…"; "granite quarries Bengaluru…"; "Madhuanand 2021…".
  - Embeddings and GFMs: "Isometric Sentinel-2 foundation model gold exploration Mindat…"; "AlphaEarth satellite embeddings mining detection"; "Earth Index foundation model embeddings mining Amazon Mining Watch"; "Satellite Embedding dataset Earth Engine similarity search mines…"; "TerraMind OR Clay OR DOFA foundation model fine-tuned mining quarry detection"; "TerraMind foundation model mining sites segmentation fine-tuning"; "foundation model lithological mapping remote sensing Prithvi SatMAE geology"; "geospatial foundation model mineral prospectivity mapping embeddings"; "hyperspectral foundation model mineral mapping EnMAP PRISMA…"; "GEO-Bench-2 OR Copernicus-Bench … mining"; "fMoW … surface_mine".
  - Mine types and commodity: "mine type recognition transformer Normalized Difference Mining Area Index"; "Stepwise Framework … Mitformer …"; "classify mine commodity type from satellite imagery deep learning coal metal"; "open-pit mine type classification metal coal nonmetallic…".
  - ASM/ASGM: "Gallwey 2020 …"; "Couttenier 2022 …"; "Camalan … 2022".
  - Iron and minerals: "iron oxide mapping Sentinel-2 ASTER hematite goethite Singhbhum Noamundi"; "AVIRIS-NG hyperspectral iron ore hematite goethite mapping India"; "deep learning iron ore prospectivity mapping CNN"; "Bailadila Bellary Sandur banded iron formation remote sensing mapping"; ""Singhbhum-Keonjhar" iron belt …"; "Hyperion hematite ore classes Bailadila …"; "van der Werff van der Meer 2016 …"; "deep learning AVIRIS-NG mineral mapping India…"; "deep learning hyperspectral iron ore grade hematite goethite CNN"; "iron ore open-pit mine extraction deep learning high-resolution remote sensing".
  - Other iron provinces: "Pilbara iron ore remote sensing machine learning hyperspectral mapping"; "Carajás iron ore remote sensing deep learning Sentinel-2 mapping"; "Quadrilátero Ferrífero machine learning lithological mapping itabirite…".
- **Primary pages and PDFs read:**
  - Papers: SmallMinesDS (DLR elib PDF, pages 3–4 rendered, Table I); VitSegh24 (IJCAI AI4G PDF); Ballinger ICLR ML4RS PDF; Kashtan & Hnatushenko (CEUR PDF).
  - Venue and repository pages: NeurIPS 2026 WiML poster page; Strathprints (SPIE 2026); Earth Genome blog; DLR elib 221107 and 215040; GitHub SimonJasansky/mine-segmentation.
  - arXiv: 2407.03971, 2510.14661 (HTML), 2611.37858, 2605.24460, 2507.20216, 2403.15032, 2311.01676 (HTML), 2007.01076, 2602.06748, 2602.10720, 2602.09299, 2412.02732 (HTML).
  - Data and other pages: ESSD 18:6293; Zenodo 14195737 and 15726306; PANGAEA 942325; GEE community catalog; MDPI rs18132240; Mining Revue minrv-2026-0042; ISPRS X-5-W2-2025-597; ISPRS XLIX-B3-2026-1059; PMC7705338; Hugging Face SmallMinesDS card.
- **Metadata APIs:** Crossref REST API for DOI and metadata verification of about 45 records; Crossref and Semantic Scholar APIs for abstracts of about 16 papers.
- **Not accessible:** Nature (Tang & Werner) full text, which required login; IEEE Xplore JSTARS page for Dong 2023 (empty render); Exeter ORE PDF (403); IIASA pure 20321 (bot wall); UU research portal (403); Berkeley sandmining-watch GitHub (404).
