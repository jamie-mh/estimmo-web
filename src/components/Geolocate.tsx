import React from 'react';

import { Coordinates } from '../data/coordinates';

import './Geolocate.scss';

interface GeolocateProps {
    onGeolocate: (coords: Coordinates) => void;
}

interface GeolocateState {
}

export default class Geolocate extends React.Component<GeolocateProps, GeolocateState> {
    public constructor(props: GeolocateProps) {
        super(props);
    }

    private async geolocate(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition((position) => {
                const { onGeolocate } = this.props;
                onGeolocate(position.coords as Coordinates);
                resolve();
            }, (error) => {
                // toast
                reject(error);
            }, {
                enableHighAccuracy: true,
                timeout: 6000,
            });
        });
    }

    public render(): React.ReactElement | null {
        return (
            <div id="geolocate">
                <button onClick={(): Promise<void> => this.geolocate()} type="button"><span className="material-icons">gps_fixed</span></button>
            </div>
        );
    }
}
