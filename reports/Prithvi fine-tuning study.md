# Fine-tuning Prithvi-EO-2.0 to find mines

**Question:** what is the best way to fine-tune Prithvi-EO-2.0 for "mine or not", and does it beat the frozen model by more than luck?

Written on 16 December 2026. Nothing has been trained yet. The speed and memory numbers were measured on the project laptop with an untrained model of the same size.

## Short answer

1. **Use LoRA in three stages:** train the decoder first, then tune the encoder gently, then pull the weights part of the way back towards the start. The details are in [The recipe](#the-recipe).
2. **Fine-tuning will probably beat frozen, but this is not certain for mines.** It won in six of the seven comparisons below. The one it lost was on coal mines.
3. **Compare against a strong frozen model.** Beating a weak one proves little.
4. **The laptop is enough.** Even full fine-tuning of the 300M model fits in 8 GB.
5. **Do not trust the published gold mine split on its own.** 70% of its test patches show a place that is also in the training set.

## What past studies show

Scores are IoU or mean IoU, in points out of 100. Higher is better.

| Study | Task | Frozen | LoRA | Full | Best gain over frozen |
| --- | --- | ---: | ---: | ---: | ---: |
| [IBM and ETH 2025](https://arxiv.org/abs/2504.17397) | Mean of 5 datasets | 51.6 | 68.0 | 68.1 | +16.6 |
| Same study | Floods, new region | 83.2 | **87.6** | 82.1 | +4.4 |
| [Sarıyerli 2026](https://doi.org/10.5281/zenodo.23105699) | Floods, 3 runs each | 70.1 | 76.7 | **77.0** | +6.9 |
| [Shibli 2026](https://arxiv.org/abs/2605.04989) | Wildfires, new regions and years | 72.0 | **78.8** | 69.4 | +6.8 |
| [Li 2025](https://arxiv.org/abs/2511.04474) | Landslides, 6 bands | 66.2 | not tested | **71.3** | +5.1 |
| Same study | Landslides, 14 bands with a learned band adapter | 71.6 | not tested | **73.6** | +2.0 |
| [Yadav 2026](https://doi.org/10.31223/X5JJ99) | **Coal mines** | **best** | not tested | lower, no score given | **none** |

In the IBM and ETH study, one crop dataset makes the average gain look larger than it usually is. Without it, LoRA gains 8.0 points.

### Five lessons

1. **LoRA is the safest choice.** It matches full fine-tuning on familiar places and is better in new ones. Full fine-tuning scored *below* frozen in two of the new-region tests.
2. **A stronger frozen model shrinks the gain.** In the landslide study it fell from 5.1 to 2.0 points.
3. **More LoRA is not better.** In the flood study, rank 8 on the attention layers beat rank 4, rank 16 and a wider version. That was one run each, so treat it as a hint.
4. **Prithvi's main weakness is fine detail.** In the flood study, 77% of its errors were within 3 pixels of an edge. Prithvi reads images in 16 × 16 pixel patches, so small things get blurred.
5. **The coal result is a warning, not a verdict.** The authors blame a small, unbalanced training set. They ran each setup once, did not report testing LoRA, and their own check found only 50.7% of the test outlines correct.

### The published mine score is probably a frozen score

[SmallMinesDS](https://doi.org/10.1109/LGRS.2025.3566356) reports IoU 75.8 for Prithvi-300M on gold mines in Ghana. Only 15 million of its 300 million parameters were trained, which suggests that the encoder was frozen. The paper does not say so directly. If that is right, beating 75.8 on the same split would show that tuning the encoder helps on mines.

## The recipe

### The same for every model

| Setting | Choice | Why |
| --- | --- | --- |
| Model | Prithvi-EO-2.0-300M, without the time and location version | 600M did not help on gold mines. Time and location data added only 0.2 points in the IBM and ETH study |
| Bands | B2, B3, B4, B8A, B11, B12, in that order | These are the bands Prithvi learned from. Use B8A, not B8 |
| Scaling | Prithvi's own mean and standard deviation | [Matching the original preparation](https://arxiv.org/abs/2305.13456) matters a lot |
| Image size | Enlarge 128 to 224 pixels first. Then test 448 | Each patch covers 160 m at 128, 91 m at 224 and 46 m at 448 |
| Decoder | U-Net style, from encoder layers 6, 12, 18 and 24, plus a small branch that reads the full-size image | The branch brings back the edges that patches lose |
| Loss | Half binary cross-entropy, half Dice | Mines cover only about 6 to 8% of the pixels |
| Augmentation | Flips and 90° turns | Satellite images have no "up". Do not change the colours much, as they carry information |
| Training | 5,000 steps, batch 8, AdamW, weight decay 0.05, 10% warm-up, then cosine decay | The same budget for every model keeps it fair |

### The three stages

1. **Warm start, 1,500 steps.** Keep the encoder frozen and train only the decoder, at a learning rate of 0.001. If a random decoder trains together with the encoder, its early mistakes [damage what the encoder already knows](https://arxiv.org/abs/2202.10054).
2. **Gentle tune, 3,500 steps.** Add LoRA to the attention layers (`qkv`) of all 24 blocks, with rank 8, alpha 16 and dropout 0.05. Try encoder learning rates of 0.0001, 0.0003 and 0.0005, and lower the decoder to 0.0003.
3. **Pull back, no training.** Mix the stage 1 and stage 2 weights at 0, 25, 50, 75 and 100%. Choose the best mix on the validation areas. In other fields this [improved results in new conditions](https://arxiv.org/abs/2109.01903), and it costs nothing.

**What is borrowed and what is not:** LoRA, warm starting and weight mixing are known ideas, so cite them. I found no paper that combines these three on Prithvi. That is a small bonus, not the reason to use it.

## The experiment

### Models to compare

| # | Model | What it tells you |
| --- | --- | --- |
| 1 | Frozen, simple head | The weak baseline most papers use |
| 2 | **Frozen, full decoder** | **The main one to beat** |
| 3 | Last 6 blocks tuned | Whether a simple method is enough |
| 4 | LoRA, trained in one go | Whether the three stages help |
| 5 | **LoRA, three stages** | **The proposed method** |
| 6 | Full fine-tuning | The usual alternative |
| 7 | U-Net with ImageNet weights | Whether Prithvi is worth using at all |

Give every model the same 5,000 steps and the same three learning rate tries, **including the frozen ones**. Otherwise a win may only mean that frozen was trained badly.

### Three tests, in this order

1. **Gold mines, published split.** Compare directly with the published 75.8.
2. **Gold mines, split by place.** SmallMinesDS has the same 2,135 places in 2016 and 2022. In the published split, 903 of the 1,287 test patches (70%) show a place whose other year is in training. Keep both years of a place on the same side. This is the honest test, so use it for the main claim.
3. **India.** Train on two iron belts and test on the third, three times. Use hand-checked mines and not-mine tiles, including power plants.

### Two scores

- **Mine IoU:** how well the mine area is drawn. This is the main score.
- **Mine or not, for each tile:** a tile counts as a mine when enough of it is predicted as mine. Choose that limit on the validation set. SmallMinesDS has 1,903 tiles with no mining at all, so this can be tested now.

## When can you say "significant"?

Decide this **before** looking at any test score:

> Fine-tuning is better if the three-stage LoRA beats the frozen model with the full decoder, on the split by place, and the 95% confidence interval of the difference is above zero. The gain matters in practice if it is at least 2 points.

- **Run each final model 5 times,** with the same 5 seeds for every model.
- **Build the confidence interval by resampling places and seeds,** not pixels. Neighbouring pixels are nearly the same, so counting them all makes luck look like proof.
- **For mine or not, use McNemar's test.** It counts the tiles that one model gets right and the other gets wrong.

Chance of detecting a real gain, if the difference between runs varies by about 1.2 points, as in the flood study:

| Real gain | 3 runs | 5 runs | 8 runs |
| ---: | ---: | ---: | ---: |
| 1 point | 14% | 30% | 53% |
| 2 points | 37% | 78% | 98% |
| 3 points | 62% | 98% | 100% |
| 5 points | 92% | 100% | 100% |

So 3 runs are too few and 5 are reasonable. These chances cover differences between runs only, not differences between places.

**What to expect:** my guess is a gain of 3 to 7 points over the simple frozen model and 1 to 4 over the strong one. In new regions the result could go either way.

## Can the laptop do it?

Measured on the RTX 4070 laptop GPU (8 GB), with an untrained model of the same size:

| Method | Image | Batch | Memory | 5,000 steps |
| --- | ---: | ---: | ---: | ---: |
| Frozen | 224 | 8 | 2.0 GB | 7 minutes |
| Last 6 blocks | 224 | 8 | 3.2 GB | 10 minutes |
| LoRA | 224 | 8 | 3.7 GB | 13 minutes |
| Full fine-tuning | 224 | 8 | 6.4 GB | 17 minutes |
| LoRA | 448 | 4 | 5.6 GB | 28 minutes |

Loading images and checking scores will add time. For one test, all 7 models with three learning rates and 5 runs each should take about two nights at 224 pixels. An earlier report in this project said that full fine-tuning needs a bigger GPU. That came from a study that used 15 to 21 GB with other settings.

**Downloads needed:** SmallMinesDS (1.65 GB) and the Prithvi weights (1.33 GB).

## If fine-tuning does not win

1. **Check the learning rate first.** Too high is the usual cause. Try a third of the best one.
2. **Try 448 pixels.** Small pits may be lost at 224.
3. **Check the labels.** Wrong outlines hide real gains.
4. **Report it anyway.** "Fine-tuning does not help on mines" agrees with the coal study, and a fair test of it is useful. Do not keep changing things until one run wins.

## What this study does not settle

- No model has been trained yet, so the expected gains are estimates.
- The loss, the number of steps and the size of the decoder are my choices. Check them on the validation set.
- The studies in the table used different frozen heads, data and measures. Compare the gains within a row, not the scores between rows.
- The first two tests are on gold mines in Ghana. Iron mines in India look different, so the third test matters most.
