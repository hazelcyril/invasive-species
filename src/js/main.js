import { drawWorldMap } from "./map-world";
import { drawNilgirisMap } from "./map-nilgiris";
import { autoType, csv } from "d3";

import invasives from "../data/invasive_species.json";
import world from "../data/world.json";

drawWorldMap(invasives, world);

// plot distibution of all invasive species on pageload
drawNilgirisMap("allspecies");

