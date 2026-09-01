import { max1 } from "d3-array";
import { geoMercator, geoPath } from "d3-geo";
import { select, selectAll } from "d3-selection";

import * as topojson from "topojson-client";

import observations from "../data/data.json";
import nilgiris from "../data/nilgiris_epsg_4326.json";

import stratiotesImg from 'url:../assets/pistia_stratiotes.jpg'
import polystachyumImg from 'url:../assets/polygonum_polystachyum.jpg'
import crassipesImg from 'url:../assets/pontederia_crassipes.jpg'
import julifloraImg from 'url:../assets/prosopis_juliflora.jpg'
import spectabilisImg from 'url:../assets/senna_spectabilis.jpg'
import mauritianumImg from 'url:../assets/solanum_mauritianum.jpg'
import europaeusImg from 'url:../assets/ulex_europaeus.jpg'
import mearnsiiImg from 'url:../assets/acacia_mearnsii.jpg'
import adenophoraImg from 'url:../assets/ageratina_adenophora.jpg'
import conyzoidesImg from 'url:../assets/ageratum_conyzoides.jpg'
import houstonianumImg from 'url:../assets/ageratum_houstonianum.jpg'
import philoxeroidesImg from 'url:../assets/alternanthera_philoxeroides.jpg'
import curassavicaImg from 'url:../assets/asclepias_curassavica.jpg'
import pilosaImg from 'url:../assets/bidens_pilosa.jpg'
import aurantiacumImg from 'url:../assets/cestrum_aurantiacum.jpg'
import odorataImg from 'url:../assets/chromolaena_odorata.jpg'
import scopariusImg from 'url:../assets/cytisus_scoparius.jpg'
import innoxiaImg from 'url:../assets/datura_innoxia.jpg'
import purpureaImg from 'url:../assets/gamochaeta_purpurea.jpg'
import camaraImg from 'url:../assets/lantana_camara.jpg'
import micranthaImg from 'url:../assets/mikania_micrantha.jpg'
import julifloraImg from 'url:../assets/neltuma_juliflora.jpg'
import tunaImg from 'url:../assets/opuntia_tuna.jpg'
import hysterophorusImg from 'url:../assets/parthenium_hysterophorus.jpg'
import mollissimaImg from 'url:../assets/passiflora_mollissima.jpg'
import clandestinumImg from 'url:../assets/pennisetum_clandestinum.jpg'
import australisImg from 'url:../assets/phragmites_australis.jpg'
import allspeciesImg from 'url:../assets/allspecies.jpg'

const speciesImages = {
    "allspecies": allspeciesImg,
    "Acacia mearnsii": mearnsiiImg,
    "Ageratina adenophora": adenophoraImg,
    "Ageratum conyzoides": conyzoidesImg,
    "Ageratum houstonianum": houstonianumImg,
    "Alternanthera philoxeroides": philoxeroidesImg,
    "Asclepias curassavica": curassavicaImg,
    "Bidens pilosa": pilosaImg,
    "Cestrum aurantiacum": aurantiacumImg,
    "Chromolaena odorata": odorataImg,
    "Cytisus scoparius": scopariusImg,
    "Datura innoxia": innoxiaImg,
    "Pontederia crassipes": crassipesImg,
    "Gamochaeta purpurea": purpureaImg,
    "Lantana camara": camaraImg,
    "Mikania micrantha": micranthaImg,
    "Opuntia tuna": tunaImg,
    "Parthenium hysterophorus": hysterophorusImg,
    "Passiflora mollissima": mollissimaImg,
    "Pennisetum clandestinum": clandestinumImg,
    "Phragmites australis": australisImg,
    "Pistia stratiotes": stratiotesImg,
    "Polygonum polystachyum": polystachyumImg,
    "Neltuma juliflora": julifloraImg,
    "Senna spectabilis": spectabilisImg,
    "Solanum mauritianum": mauritianumImg,
    "Ulex europaeus": europaeusImg,
};

// Converting TopoJSON to GeoJSON. Note that 1108696349 is the object code for
// the Nilgiris.
// File from https://github.com/whosonfirst-data/whosonfirst-data-admin-in/blob/master/data/110/869/634/9/1108696349.geojson
let departments = topojson.feature(nilgiris, nilgiris.objects[1108696349]).features;
// Extracting borders
let borders = topojson.mesh(nilgiris, nilgiris.objects[1108696349]);

// Map dimensions
const width = 400;
const height = 400;

const projection = geoMercator();

// fitSize() automatically sets scale and transform properties
// to fit the GeoJSON object in the bounding box.
// https://d3js.org/d3-geo/projection#projection_fitSize
projection.fitSize([width, height], {
    type: "FeatureCollection",
    features: departments
});

// Initialising path generator
const geoPathGenerator = geoPath()
    .projection(projection);

const nilgirisSvg = select('#map-nilgiris')
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`);

// appending border-outline paths
nilgirisSvg
    .selectAll(".department")
    .data(departments)
    .join("path")
    .attr("class", "department")
    .attr("d", d => geoPathGenerator(d))
    .style("fill", "#F5F5DC")
    .attr("stroke", "#09131b")
    .attr("stroke-opacity", 0.4);

// loading images for selected species
// key-value dictionary approach used as there were conflicts with ParcelJS
function updateSpeciesImage(speciesName) {
    const imageContainer = document.getElementById('species-image');
    imageContainer.innerHTML = '';
    console.log(speciesName);

    const imgSrc = speciesImages[speciesName];
    console.log(imgSrc);
    if (!imgSrc) {
        console.warn(`No image mapping for species: "${speciesName}"`);
        imageContainer.innerHTML = '<p class="image-missing">No image available</p>';
        return;
    }

    const img = document.createElement('img');
    img.src = imgSrc;
    img.alt = speciesName;
    imageContainer.appendChild(img);
}

export const drawNilgirisMap = (speciesName) => {
    // loading species image 
    updateSpeciesImage(speciesName);

    // filter out observations for selected species
    const selectedObservations = (speciesName === "allspecies"
        ? observations
        : observations.filter(o => o.scientific_name === speciesName));
    
    // plot observations as translucent circles
    nilgirisSvg
        .selectAll(".observations")
        .data(selectedObservations)
        .join("circle")
        .attr("class", "observations")
        .attr("cx", d => projection([d.obs_longitude, d.obs_latitude])[0])
        .attr("cy", d => projection([d.obs_longitude, d.obs_latitude])[1])
        .attr("r", 3)
        .attr("fill", (d) => {
            switch (d.habit) {
                case "herb":
                    return "#7CFC00";
                case "subshrub":
                    return "#4CBB17";
                case "shrub":
                    return "#043927";
                case "vine":
                    return "#008000";
                case "tree":
                    return "#808000";
                default:
                    return "#097969";
            }
        })
        .attr("fill-opacity", 0.6);

};
