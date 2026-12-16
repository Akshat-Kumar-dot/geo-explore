# Checking whether an outline is a mine

How to verify the mine outlines in this project, which ones to check first, what others have already published, and how to share the result. Links were checked on 16 December 2026.

## Why the outlines need checking

All 1,204 Indian outlines come from [Maus et al. 2022](https://doi.org/10.1594/PANGAEA.942325). People drew them by looking at satellite images, mainly from 2019, within 10 km of known mining locations. Nobody visited the sites.

The authors tested their own work on 1,000 points:

| Test | Result | Meaning |
| --- | ---: | --- |
| Mapped as a mine and really a mine | 97.2% | About 3 in 100 are wrong |
| Real mines that were mapped | 78.9% | About 21 in 100 were missed |

So some outlines are not mines, and a place with no outline can still be a mine.

## How to check one outline

Use at least two kinds of evidence. Then mark it **mine**, **not a mine** or **unsure**.

1. **Look at the satellite image.** Start with the Google Maps link in the outline's card, then use one of these:
   - [Google Earth](https://earth.google.com/web/) for a sharper view. The desktop app also has older images, and a mine usually changes over the years.
   - [Copernicus Browser](https://browser.dataspace.copernicus.eu/) for Sentinel-2 images on a date you choose.
   - [Sentinel-2 cloudless](https://s2maps.eu/), the 2019 images the outlines were drawn from.

   | Suggests a mine | Suggests something else |
   | --- | --- |
   | Stepped pit walls (benches) | Cooling towers or tall chimneys |
   | Waste heaps beside a pit | Large factory buildings |
   | Wide haul roads leading into a pit | Flat, walled ash ponds and no pit |
   | The bare area grows over the years | Rows of coal piles beside railway lines |

2. **Check for a government mining lease.** A lease names the mineral, so it can also separate iron from manganese. It shows permission to mine, not that mining has started.
   - [PM GatiShakti leases](https://github.com/yashveeeeeeer/india-geodata/tree/main/data/environment/mining/ugi): 2,575 major mining leases with boundaries and minerals, copied from the [government portal](https://ugi.pmgatishakti.gov.in/).
   - [2022 lease copy from NGDR](https://github.com/ramSeraph/indian_land_features/releases/tag/mining): a second copy, plus coal blocks and quarries. The original is the [National Geoscience Data Repository](https://geodataindia.gov.in/).
   - [IBM directory of mining leases](https://ibm.gov.in/IBMPortal/pages/All_India_Directory_of_Mining_Leases) and the [Mining Tenement System](https://mts.ibm.gov.in/SSO/).

3. **Check a second source.**
   - [GEM iron ore tracker](https://globalenergymonitor.org/projects/global-iron-ore-mines-tracker/): each mine page links to its government inspection report.
   - [GEM coal mine tracker](https://globalenergymonitor.org/projects/global-coal-mine-tracker/) for coal.
   - [OpenStreetMap](https://www.openstreetmap.org/) for the names of plants, quarries and mines.

4. **Ask a second person.** They label without seeing your answers: all 184 belt outlines, plus about 200 random ones from the rest. Report the agreement as [Cohen's kappa](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.cohen_kappa_score.html). Settle the disagreements together.

### What to write down

Use the review mode in GeoExplore. Open your review, add a tag to the site, and write your evidence in the note, for example: *Iron lease found, pit visible in Google Earth*. Your name and the date are saved for you.

Two people can review the same sites without seeing each other's answers, as long as neither opens the other's review first. The [README](../README.md) explains how to share reviews through git.

## Check these outlines first

36 outlines have a fuel-burning power plant inside them, according to OpenStreetMap. Claude then looked at one satellite picture of each. **This is a first look, so a person still needs to confirm each one.**

### Looks like a plant or factory with no mine (31)

These are about 8% of the total outlined area in India. Two are in the iron belts. Once confirmed, remove them from the mine examples. They can be used as hard "not a mine" examples.

| Outline | What is there | Area (ha) | Iron belt | See it |
| --- | --- | ---: | --- | --- |
| IND00136 | Vijayanagar steel works and power station, Toranagallu | 4,531 | Bellary–Hospet–Sandur | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=15.175300,76.669187&zoom=15&basemap=satellite) |
| IND00097 | Bellary Thermal Power Plant | 753 | Bellary–Hospet–Sandur | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=15.197950,76.723936&zoom=15&basemap=satellite) |
| IND00574 | Bokaro steel works | 1,485 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=23.690950,86.081838&zoom=15&basemap=satellite) |
| IND00811 | Koradi Thermal Power Station | 1,318 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=21.239782,79.100792&zoom=15&basemap=satellite) |
| IND00782 | Mahan aluminium works, Bargawan | 1,173 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=24.227633,82.450851&zoom=15&basemap=satellite) |
| IND00757 | Angul steel works | 1,107 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=20.881989,84.989466&zoom=15&basemap=satellite) |
| IND01172 | North Karanpura Thermal Power Station | 1,036 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=23.841053,85.022692&zoom=15&basemap=satellite) |
| IND00792 | Sasan power plant | 878 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=23.971941,82.625413&zoom=15&basemap=satellite) |
| IND01169 | Mauda Super Thermal Power Station | 824 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=21.181655,79.405648&zoom=15&basemap=satellite) |
| IND00779 | Steel works at Meramandali | 760 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=20.799047,85.259658&zoom=15&basemap=satellite) |
| IND00818 | Gadarwara Super Thermal Power Station | 586 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=22.864076,78.868692&zoom=15&basemap=satellite) |
| IND00758 | Raghunathpur Thermal Power Station | 529 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=23.616216,86.660742&zoom=15&basemap=satellite) |
| IND00804 | Mejia Thermal Power Station | 515 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=23.459349,87.135025&zoom=15&basemap=satellite) |
| IND00750 | Lanco Amarkantak power plant | 441 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=22.240008,82.718181&zoom=15&basemap=satellite) |
| IND00402 | Korba Super Thermal Power Plant | 435 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=22.390650,82.682769&zoom=15&basemap=satellite) |
| IND00191 | Kakatiya Thermal Power Station | 430 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=18.381400,79.829825&zoom=15&basemap=satellite) |
| IND00783 | Angul power station | 410 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=21.130101,84.989872&zoom=15&basemap=satellite) |
| IND00368 | Tamnar Power Station | 372 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=22.103200,83.449846&zoom=15&basemap=satellite) |
| IND00405 | Balco aluminium works, Korba | 323 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=22.393100,82.734793&zoom=15&basemap=satellite) |
| IND00510 | Rihand Thermal Power Station | 274 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=24.037950,82.787116&zoom=15&basemap=satellite) |
| IND01177 | Ukai Thermal Power Station | 244 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=21.214282,73.553171&zoom=15&basemap=satellite) |
| IND00812 | Khaparkheda Thermal Power Station | 182 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=21.276418,79.120896&zoom=15&basemap=satellite) |
| IND00578 | Anpara Thermal Power Station | 170 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=24.200900,82.786773&zoom=15&basemap=satellite) |
| IND00701 | Barsingsar Thermal Power Station | 167 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=27.845700,73.198366&zoom=15&basemap=satellite) |
| IND00362 | Bhandhakhar Power Station | 106 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=22.338900,82.433446&zoom=15&basemap=satellite) |
| IND00152 | Mellacheruvu cement plant | 86 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=16.809950,79.917657&zoom=15&basemap=satellite) |
| IND00003 | Neyveli Zero power plant | 73 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=11.542850,79.416838&zoom=15&basemap=satellite) |
| IND00010 | Mettur Malco power plant | 66 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=11.810550,77.829881&zoom=15&basemap=satellite) |
| IND00780 | NBVL Kharagprasad power plant | 62 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=20.809738,85.287689&zoom=15&basemap=satellite) |
| IND00548 | Renusagar power plant | 45 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=24.180750,82.791812&zoom=15&basemap=satellite) |
| IND00651 | Asansol Crescent power plant | 38 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=23.786850,87.045635&zoom=15&basemap=satellite) |

### Has a power plant and a mine (5)

Keep these as mines. The outline could be trimmed to leave out the plant.

| Outline | What is there | Area (ha) | Iron belt | See it |
| --- | --- | ---: | --- | --- |
| IND00004 | Neyveli Thermal Power Station I | 4,635 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=11.570550,79.508756&zoom=15&basemap=satellite) |
| IND00539 | Ratija power project | 4,024 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=22.334500,82.559375&zoom=15&basemap=satellite) |
| IND00515 | Barmer power plant | 3,366 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=25.930100,71.344696&zoom=15&basemap=satellite) |
| IND00354 | Dongamahua power plant | 1,418 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=22.121650,83.531340&zoom=15&basemap=satellite) |
| IND00719 | Giral Lignite power plant | 626 | No | [Google Maps](https://www.google.com/maps/@?api=1&map_action=map&center=26.058050,71.245119&zoom=15&basemap=satellite) |

This check only finds sites with a power plant marked on the map, so there are probably more wrong outlines.

## What others have already published

No published dataset was found that is checked by hand, covers India and gives the mineral for each outline.

| Dataset | What it is | What is missing | Licence |
| --- | --- | --- | --- |
| [Maus et al. 2022](https://doi.org/10.1594/PANGAEA.942325) ([paper](https://doi.org/10.1038/s41597-022-01547-4)) | 44,929 outlines worldwide, 1,204 in India | Minerals; has some wrong sites | CC BY-SA 4.0 |
| [India copy of Maus](https://github.com/yashveeeeeeer/india-geodata/tree/main/data/environment/mining), Nov 2026 | The same 1,204 outlines | Not cleaned, no minerals | CC BY-SA 4.0 |
| [Tang & Werner 2023](https://doi.org/10.5281/zenodo.7894216) ([paper](https://doi.org/10.1038/s43247-023-00805-6)) | 74,548 outlines worldwide, drawn separately from Maus | Minerals | CC BY 4.0 |
| [Xu et al. 2026](https://doi.org/10.5281/zenodo.17085099) ([paper](https://doi.org/10.5194/essd-18-6293-2026)) | 74,726 outlines made by merging the two above and trimming vegetation | Minerals; the paper does not mention power plants | CC BY 4.0 |
| [Jasansky et al. 2024](https://doi.org/10.5281/zenodo.14195737) | 1,210 sites worldwide, checked by hand, ready for machine learning | Minerals; few sites per country | CC BY-SA 4.0 |
| [Jasansky et al. 2023](https://zenodo.org/records/7369478) | Mine locations with minerals and production | Outlines | CC BY 4.0 |
| [CoRE Stack Industrial–Mining](https://aikosh.indiaai.gov.in/home/datasets/details/industrial_mining.html) | Industry and mining areas in India | **File not opened yet. Check it before claiming to be first** | CC BY 4.0 |

## Sharing the checked data with the paper

Maus et al. use [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), so a corrected version can be published if it:

- credits Maus et al. and links to the original
- says what was changed
- is released under the same licence

Also credit Global Energy Monitor, whose data is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Uploading to [Zenodo](https://zenodo.org/) is free and gives the dataset a DOI that others can cite.

**Lease boundaries:** the terms for re-sharing the government lease files are unclear. Use them for checking, and do not publish the boundaries without permission from the Ministry of Mines.

### Text to credit Maus et al.

> Maus, V., da Silva, D. M., Gutschlhofer, J., da Rosa, R., Giljum, S., Gass, S. L. B., Luckeneder, S., Lieber, M., McCallum, I. (2022): Global-scale mining polygons (Version 2) [dataset]. PANGAEA. https://doi.org/10.1594/PANGAEA.942325. CC BY-SA 4.0.
