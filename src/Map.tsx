import React from "react";
import mapbox from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import "./Map.css";

import {constants} from "./constants";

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
            latitude: 48.4071408,
            longitude: -4.49554327,
            zoom: 12
        };
        this.mapElement = React.createRef();
    }

    componentDidMount() {
        const { longitude, latitude, zoom } = this.state;
        new mapbox.Map({
            container: this.mapElement.current!,
            style: "mapbox://styles/mapbox/streets-v11",
            center: [longitude, latitude],
            zoom: zoom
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
