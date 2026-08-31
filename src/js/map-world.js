import { min, max } from "d3-array";
import { axisBottom } from "d3-axis";
import { brushX } from "d3-brush";
import { format } from "d3-format";
import { geoPath, geoMercator, geoCentroid } from 'd3-geo';
import { scaleLinear } from "d3-scale";
import { select, selectAll } from 'd3-selection';
import { line } from "d3-shape";
import { transition } from "d3-transition";
import { zoom, zoomIdentity } from "d3-zoom";
import { drawNilgirisMap } from "./map-nilgiris";

export const drawWorldMap = (invasives, world) => {

    // #region Constants and data
    const primaryColour = "#00755E";

    const width = 800;  // world map dimensions
    const height = 640;

    const tlWidth = 960; // timeline dimensions
    const tlHeight = 60;
    const tlMargin = { top: 0, right: 10, bottom: 0, left: 0 };
    const tlInnerWidth = tlWidth - tlMargin.right - tlMargin.left;
    
    const nilgiris = [76.7, 11.4];

    // adding an invasive species array to every country    
    world.features.forEach(country => {
        const props = country.properties;
        props.invasives = invasives.filter(invasive =>
            invasive.native_country === props.name);
    });

    // minimum and maximum of introduction year for scale 
    // and brush functionality
    const minYear = min(invasives, d => d.introduction_year);
    const maxYear = max(invasives, d => d.introduction_year);
    let brushMin = minYear;
    let brushMax = maxYear;

    // #endregion

    // #region Plotting world map
    // create svg without border
    const worldSvg = select("#map")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`);

    // setting up the Mercator projection - widely used
    // in Indian schools and media
    const projection = geoMercator()
        .translate([width / 2, 0.65 * height])
        .scale(125);

    const geoPathGenerator = geoPath()
        .projection(projection);

    // mapping destination - Nilgiris on the projection
    const destination = projection(nilgiris);

    // plotting base world map 
    worldSvg
        .selectAll(".country-path")
        .data(world.features)
        .join("path")
        .attr("class", "country-path")
        .attr("d", geoPathGenerator)
        .attr("fill", "#F5F5DC")
        .attr("stroke", "white")
        .attr("stroke-opacity", 1);
    //#endregion

    // #region Name and details of selected species
    // hide species names on page load
    select('#scientific-name')
        .text("allspecies")
        .transition()
        .style("opacity", 0);

    select('#common-name')
        .text("allspecies")
        .transition()
        .style("opacity", 0);

    // function to display species names and images
    // called on hover over arcs on maps
    // might need to be moved into map-nilgiris.js
    const showSpeciesInfo = (d) => {
        select('#scientific-name')
            .text(d.scientific_name)
            .transition()
            .style("opacity", 1);

        select('#species-image')
            .text(d.scientific_name)
            .transition()
            .style("opacity", 1);

        select('#common-name')
            .text(d.common_name)
            .transition()
            .style("opacity", 1);
    };
    // #endregion

    // #region Plot origins and destinations of introduced species
    const updateCountryFills = () => {

        // data for years of introduction selected using brush
        const selectedData = JSON.parse(JSON.stringify(world.features));

        selectedData.forEach(d => {
            if (d.properties.invasives) {
                d.properties.invasives = d.properties.invasives
                    .filter(i => i.introduction_year >= brushMin &&
                        i.introduction_year <= brushMax);
            }
        });

        // apply highlight colour to origin countries 
        selectAll(".country-path")
            .data(selectedData)
            .attr("fill", d => d.properties.invasives.length > 0
                ? primaryColour
                : "#F5F5DC");

        // plot destination
        worldSvg
            .selectAll(".nilgiris-destination")
            .data([destination])
            .join("circle")
            .attr("class", "nilgiris-destination")
            .attr("cx", d => d[0])
            .attr("cy", d => d[1])
            .attr("r", 3)
            .attr("fill", "#D4AF37");

        /* Currently, the exact native range of the introduced species has not
         been included in the dataset. 
         In case of species that are native of multiple countries, a single representative
         country has been selected, solely based on the order of its listing on POWO
         The geocentroids of countries are used - regular centroid of the US was rendered 
         near Canada because of its geographic spread across Alaska and Hawaii.
         Resources: https://d3js.org/d3-geo/math
        */
        const nativeCountries = selectedData.filter(i => i.properties.invasives.length > 0);

        worldSvg.selectAll('.centroid')
            .data(nativeCountries, d => d.properties.name)
            .join('circle')
            .attr("class", "centroid")
            .attr('transform', function (d) {
                const centroidLoc = projection(geoCentroid(d));
                return `translate( ${centroidLoc[0]}, ${centroidLoc[1]} )`;
            })
            .attr('r', "2")
            .attr("fill", "#D4AF37");

        const selectedInvasives = invasives.filter(i => i.introduction_year >= brushMin &&
            i.introduction_year <= brushMax);
        
        /* Plot connections between origins and destination using Bezier curves.
        More at https://developer.mozilla.org/en-US/docs/Web/SVG/Tutorials/SVG_from_scratch/Paths.
        Required values are x, y coordinates of geocentroids, distance between them
        and radius of the arc.
        i+0.5 is introduced to add spacing between each curve. This needs to be improved. 

        Interaction: On hover over any connection, the species image and Nilgiris 
        distribution map are displayed. They remain on screen until the next hover.

        Pending functionality: Reset to origin view.
        */
        worldSvg.selectAll(".connections")
            .data(selectedInvasives, d => d.species_name)
            .join("path")
            .attr("class", "connections")
            .attr("d", (d, i) => {
                const countryGeom = world.features.filter(country => country.properties.name === d.native_country)[0];
                const centroidLoc = projection(geoCentroid(countryGeom));
                var dx = centroidLoc[0] - destination[0],
                    dy = centroidLoc[1] - destination[1],
                    dr = Math.sqrt((i + 0.5) * dx * dx + (i + 0.5) * dy * dy);
                return "M" + destination[0] + "," + destination[1] + "A" + dr + "," + dr +
                    " 0 0,1 " + centroidLoc[0] + "," + centroidLoc[1];
            })
            .attr("fill", "none")
            .attr("stroke", "#D4AF37")
            .attr("stroke-width", "0.8px")
            .attr("stroke-opacity", "0.8")
            .style("cursor", "pointer")
            .on("mouseenter", function (e, d) {
                select(this)
                    .attr("fill", "none")
                    .attr("stroke", "darkred")
                    .attr("stroke-width", "1px")
                    .attr("stroke-opacity", "0.8");

                showSpeciesInfo(d);
                drawNilgirisMap(d.scientific_name);

            })
            .on("mouseleave", function (e, d) {
                select(this)
                    .attr("fill", "none")
                    .attr("stroke", "#D4AF37")
                    .attr("stroke-width", "1px")
                    .attr("stroke-opacity", "0.8");
            })
            .transition();
    };
    // #endregion

    // #region Zoom functionality
    const zoomHandler = zoom()
        .scaleExtent([1, 5])
        .translateExtent([[-width / 2, -height / 2], [3 * width / 2, 3 * height / 2]])
        .on("zoom", (e) => {
            worldSvg
                .attr("transform", e.transform);

            if (select("#map-reset").classed("hidden")) {
                select("#map-reset")
                    .classed("hidden", false);
            }

            if (e.transform.k === 1 &&
                e.transform.x === 0 &&
                e.transform.y === 0) {
                select("#map-reset")
                    .classed("hidden", true);
            }
        });

    select(".map-container")
        .call(zoomHandler);

    select("#map-reset")
        .attr("class", "hidden")
        .on("click", () => {
            select(".map-container")
                .transition()
                .call(zoomHandler.transform, zoomIdentity)
        });
    //#endregion

    // #region Brush functionality
    const xScale = scaleLinear()
        .domain([minYear, maxYear + 10])
        .range([0, tlInnerWidth]);

    const yearsSelector = select("#years-selector")
        .append("svg")
        .attr("viewBox", `0 0 ${tlWidth} ${tlHeight}`);

    const xAxisGenerator = axisBottom(xScale)
        .tickFormat(d => format("d")(d) + "s")
        .tickSizeOuter(0);

    const xAxis = yearsSelector
        .append("g")
        .attr("class", "x-axis")
        .attr("transform", "translate(0, 30)")
        .call(xAxisGenerator)
        .attr("text-anchor", "start");

    // Marking Indian Independence on timeline
    const timelineAnnotation = xAxis
        .append("g")
        .attr("class", "ind-annotation")
        .attr("transform", `translate(${xScale(1947)}, -10)`);

    timelineAnnotation
        .append("text")
        .text("Indian Independence in 1947")
        .attr("fill", "#D4AF37");

    // // Marking enforcement of CITES
    // const timelineAnnotation = xAxis
    //     .append("g")
    //     .attr("class", "ind-annotation")
    //     .attr("transform", `translate(${xScale(1976)}, -10)`);

    // timelineAnnotation
    //     .append("text")
    //     .text("CITES enforced")
    //     .attr("fill", "#D4AF37");

    xAxis
        .append("line")
        .attr("x1", xScale(1947))
        .attr("x2", xScale(1947))
        .attr("y1", 0)
        .attr("y2", -8)
        .attr("stroke", "#D4AF37")
        .attr("stroke-width", 0.5);


    const handleBrush = (e) => {
        brushMin = Math.round(xScale.invert(e.selection[0]));
        brushMax = Math.round(xScale.invert(e.selection[1]));

        updateCountryFills();
    };

    const brushHandler = brushX()
        .extent([[0, 0], [tlInnerWidth, tlHeight]])
        .on("brush", handleBrush);

    yearsSelector
        .call(brushHandler)
        .call(brushHandler.move, [xScale(minYear), xScale(maxYear)]);

    // #endregion
};
