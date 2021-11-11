import React from "react";
import mapbox, {GeoJSONSource, MapboxEvent} from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import "./Map.css";

import {constants} from "./constants";
import {getDepartments, getRegions, getTowns} from "./services/cadastreService";
import {RegionProperties, DepartmentProperties, TownProperties} from "./data/featureProperties";
import {BBox} from "geojson";

mapbox.accessToken = constants.MapboxPublicToken;

type MapProps = {};

type MapState = {
    longitude: number,
    latitude: number,
    zoom: number,
    regionId: string | null,
    departmentId: string | null,
    townId: string | null
};

export default class Map extends React.Component<MapProps, MapState> {
    private readonly mapElement: React.RefObject<HTMLDivElement>;

    constructor(props: MapProps) {
        super(props);
        this.state = {
            latitude: 46.71109,
            longitude: 1.7191036,
            zoom: 5,
            regionId: null,
            departmentId: null,
            townId: null
        };
        this.mapElement = React.createRef();
    }

    async componentDidMount() {
        const { longitude, latitude, zoom } = this.state;
        let map = new mapbox.Map({
            container: this.mapElement.current!,
            style: "mapbox://styles/mapbox/streets-v11",
            center: [longitude, latitude],
            zoom: zoom
        });

        map.on("load", async (event: mapbox.MapboxEvent) => {
            await this.onMapLoaded(event);
        });
    }

    async onMapLoaded(event: MapboxEvent) {
        await this.loadRegions(event.target);
    }

    fitToBoundingBox(map: mapbox.Map, bbox: BBox) {
        let [lat1, lon1, lat2, lon2] = bbox;

        map.fitBounds([
            [lat1, lon1],
            [lat2, lon2]
        ]);
    }

    addOutlinedLayer(map: mapbox.Map, id: string, colour: string) {
        map.addLayer({
            id: id,
            type: "fill",
            source: id,
            layout: {},
            paint: {
                "fill-color": colour,
                "fill-opacity": 0.2
            }
        });

        map.addLayer({
            id: id + "-outline",
            type: "line",
            source: id,
            layout: {},
            paint: {
                "line-color": "#000000",
                "line-width": 1
            }
        });
    }

    clearLayerAndSource(map: mapbox.Map, id: string) {
        let outlineId = id + "-outline";

        if (map.getLayer(outlineId)) {
            map.removeLayer(outlineId);
        }

        if (map.getLayer(id)) {
            map.removeLayer(id);
        }

        if (map.getSource(id)) {
            map.removeSource(id);
        }
    }

    async loadRegions(map: mapbox.Map) {
        let regions = await getRegions();

        map.addSource("regions", {
            type: "geojson",
            data: regions
        });

        this.addOutlinedLayer(map, "regions", "#ff0000");

        map.on("click", "regions", async (e) => {
            let feature = e.features![0];
            let properties = feature.properties as RegionProperties;

            if (this.state.regionId === properties.id) {
                return;
            }

            this.setState({
                regionId: properties.id
            });

            this.clearLayerAndSource(map, "departments");
            this.clearLayerAndSource(map, "towns");

            // The event feature doesn't have the bbox property, so find it in the source
            let regionFeature = regions.features.find(f => f.properties!.id === properties.id);

            if (regionFeature) {
                this.fitToBoundingBox(map, regionFeature.bbox!)
            }

            await this.loadDepartments(map, properties.id);
        });

        this.enablePointerOnLayerHover(map, "regions");
    }

    async loadDepartments(map: mapbox.Map, regionId: string) {
        let existingSource = map.getSource("departments") as GeoJSONSource;
        let departments = await getDepartments(regionId);

        if (existingSource) {
            existingSource.setData(departments);
            return;
        }

        map.addSource("departments", {
            type: "geojson",
            data: departments
        });

        this.addOutlinedLayer(map, "departments", "#00ff00");

        map.on("click", "departments", async (e) => {
            let feature = e.features![0];
            let properties = feature.properties as DepartmentProperties;

            if (this.state.departmentId === properties.id) {
                return;
            }

            this.setState({
                departmentId: properties.id
            });

            let departmentFeature = departments.features.find(f => f.properties!.id === properties.id);

            if (departmentFeature) {
                this.fitToBoundingBox(map, departmentFeature.bbox!)
            }

            await this.loadTowns(map, properties.id);
        });

        this.enablePointerOnLayerHover(map, "departments");
    }

    async loadTowns(map: mapbox.Map, departmentId: string) {
        let existingSource = map.getSource("towns") as GeoJSONSource;
        let towns = await getTowns(departmentId);

        if (existingSource) {
            existingSource.setData(towns);
            return;
        }

        map.addSource("towns", {
            type: "geojson",
            data: towns
        });

        map.addLayer({
            id: "towns",
            type: "circle",
            source: "towns",
            layout: {},
            paint: {
                "circle-color": "#0000ff",
                "circle-radius": 8
            }
        });

        map.on("click", "towns", async (e) => {
            let feature = e.features![0];
            let properties = feature.properties as TownProperties;

            if (this.state.townId === properties.id) {
                return;
            }

            this.setState({
                townId: properties.id
            });

            new mapbox.Popup()
                .setLngLat(e.lngLat)
                .setText(properties.name)
                .addTo(map);
        });

        this.enablePointerOnLayerHover(map, "towns");
    }

    enablePointerOnLayerHover(map: mapbox.Map, layerId: string) {
        map.on("mouseenter", layerId, () => {
            map.getCanvas().style.cursor = "pointer";
        });

        map.on("mouseleave", layerId, () => {
            map.getCanvas().style.cursor = "";
        });
    }

    render() {
        return (
            <div>
                <div ref={this.mapElement} className="map" />
            </div>
        );
    }
}
