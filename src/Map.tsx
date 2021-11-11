import React from "react";
import mapbox, {GeoJSONSource, MapboxEvent} from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import "./Map.css";

import {constants} from "./constants";
import {getDepartments, getRegions} from "./services/cadastreService";
import {RegionProperties, DepartmentProperties} from "./data/featureProperties";
import {BBox} from "geojson";

mapbox.accessToken = constants.MapboxPublicToken;

type MapProps = {};

type MapState = {
    longitude: number,
    latitude: number,
    zoom: number
};

export default class Map extends React.Component<MapProps, MapState> {
    private readonly mapElement: React.RefObject<HTMLDivElement>;

    constructor(props: MapProps) {
        super(props);
        this.state = {
            latitude: 46.71109,
            longitude: 1.7191036,
            zoom: 5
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

    async loadRegions(map: mapbox.Map) {
        let regions = await getRegions();

        map.addSource("regions", {
            type: "geojson",
            data: regions
        });

        map.addLayer({
            id: "regions",
            type: "fill",
            source: "regions",
            layout: {},
            paint: {
                "fill-color": "#ff0000",
                "fill-opacity": 0.2
            }
        });

        map.addLayer({
            id: "regions-outline",
            type: "line",
            source: "regions",
            layout: {},
            paint: {
                "line-color": "#000000",
                "line-width": 1
            }
        });

        map.on("click", "regions", async (e) => {
            let feature = e.features![0];
            let properties = feature.properties as RegionProperties;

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

        map.addLayer({
            id: "departments",
            type: "fill",
            source: "departments",
            layout: {},
            paint: {
                "fill-color": "#00ff00",
                "fill-opacity": 0.2
            }
        });

        map.addLayer({
            id: "departments-outline",
            type: "line",
            source: "departments",
            layout: {},
            paint: {
                "line-color": "#000000",
                "line-width": 1
            }
        });

        map.on("click", "departments", async (e) => {
            let feature = e.features![0];
            let properties = feature.properties as DepartmentProperties;

            new mapbox.Popup()
                .setLngLat(e.lngLat)
                .setText(properties.name)
                .addTo(map);
        });

        this.enablePointerOnLayerHover(map, "departments");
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
