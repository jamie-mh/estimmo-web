import { BBox } from 'geojson';
import mapbox, { AnySourceImpl, GeoJSONSource, MapboxEvent } from 'mapbox-gl';
import React from 'react';
import 'mapbox-gl/dist/mapbox-gl.css';
import './Map.css';

import { constants } from './constants';
import {
    RegionProperties,
    DepartmentProperties,
    TownProperties,
    SectionProperties,
    ParcelProperties,
} from './data/featureProperties';
import { CadastreService } from './services/cadastreService';

mapbox.accessToken = constants.MapboxPublicToken;

interface MapProps { }

interface MapState {
    longitude: number;
    latitude: number;
    zoom: number;
    regionId: string | null;
    departmentId: string | null;
    townId: string | null;
    sectionId: string | null;
    parcelId: string | null;
}

export default class Map extends React.Component<MapProps, MapState> {
    private readonly mapElement: React.RefObject<HTMLDivElement>;
    private readonly cadastreService: CadastreService;

    public constructor(props: MapProps) {
        super(props);
        this.state = {
            latitude: 46.71109,
            longitude: 1.7191036,
            zoom: 5,
            regionId: null,
            departmentId: null,
            townId: null,
            sectionId: null,
            parcelId: null,
        };

        this.mapElement = React.createRef();
        this.cadastreService = new CadastreService();
    }

    public componentDidMount(): void {
        const { longitude, latitude, zoom } = this.state;

        if (!this.mapElement.current) {
            return;
        }

        const map = new mapbox.Map({
            container: this.mapElement.current,
            style: 'mapbox://styles/mapbox/streets-v11',
            center: [longitude, latitude],
            zoom,
        });

        map.on('load', (event: mapbox.MapboxEvent) => {
            (async (): Promise<void> => {
                await this.onMapLoaded(event);
            })().catch((err) => {
                console.log(err);
            });
        });
    }

    public render(): React.ReactElement {
        return (
            <div>
                <div ref={this.mapElement} className="map" />
            </div>
        );
    }

    private addOutlinedLayer(map: mapbox.Map, id: string, colour: string): void {
        map.addLayer({
            id,
            type: 'fill',
            source: id,
            layout: {},
            paint: {
                'fill-color': colour,
                'fill-opacity': 0.2,
            },
        });

        map.addLayer({
            id: `${id}-outline`,
            type: 'line',
            source: id,
            layout: {},
            paint: {
                'line-color': '#000000',
                'line-width': 1,
            },
        });
    }

    private clearLayerAndSource(map: mapbox.Map, id: string): void {
        const outlineId = `${id}-outline`;
        map.removeLayer(outlineId);
        map.removeLayer(id);

        const source = map.getSource(id) as AnySourceImpl | undefined;

        if (source) {
            map.removeSource(id);
        }
    }

    private enablePointerOnLayerHover(map: mapbox.Map, layerId: string): void {
        map.on('mouseenter', layerId, (e) => {
            e.target.getCanvas().style.cursor = 'pointer';
        });

        map.on('mouseleave', layerId, (e) => {
            e.target.getCanvas().style.cursor = '';
        });
    }

    private fitToBoundingBox(map: mapbox.Map, bbox: BBox): void {
        const [lat1, lon1, lat2, lon2] = bbox;

        map.fitBounds([
            [lat1, lon1],
            [lat2, lon2],
        ]);
    }

    private async loadDepartments(map: mapbox.Map, regionId: string): Promise<void> {
        const existingSource = map.getSource('departments') as GeoJSONSource | undefined;
        const departments = await this.cadastreService.getDepartments(regionId);

        if (existingSource) {
            existingSource.setData(departments);
            return;
        }

        map.addSource('departments', {
            type: 'geojson',
            data: departments,
        });

        this.addOutlinedLayer(map, 'departments', '#00ff00');

        map.on('click', 'departments', (e) => {
            if (!e.features || e.features.length === 0) {
                return;
            }

            const feature = e.features[0];
            const properties = feature.properties as DepartmentProperties;
            const { departmentId } = this.state;

            if (departmentId === properties.id) {
                return;
            }

            this.setState({
                departmentId: properties.id,
            });

            const departmentFeature = departments.features.find((f) => f.properties?.id === properties.id);

            if (departmentFeature?.bbox) {
                this.fitToBoundingBox(map, departmentFeature.bbox);
            }

            (async (): Promise<void> => {
                await this.loadTowns(map, properties.id);
            })().catch((err) => {
                console.log(err);
            });
        });

        this.enablePointerOnLayerHover(map, 'departments');
    }

    private async loadParcels(map: mapbox.Map, sectionId: string): Promise<void> {
        const existingSource = map.getSource('parcels') as GeoJSONSource | undefined;
        const parcels = await this.cadastreService.getParcels(sectionId);

        if (existingSource) {
            existingSource.setData(parcels);
            return;
        }

        map.addSource('parcels', {
            type: 'geojson',
            data: parcels,
        });

        this.addOutlinedLayer(map, 'parcels', '#00ffff');

        map.on('click', 'parcels', (e) => {
            if (!e.features || e.features.length === 0) {
                return;
            }

            const feature = e.features[0];
            const properties = feature.properties as ParcelProperties;
            const { parcelId } = this.state;

            if (parcelId === properties.id) {
                return;
            }

            this.setState({
                parcelId: properties.id,
            });

            new mapbox.Popup()
                .setLngLat(e.lngLat)
                .setText(properties.id)
                .addTo(map);
        });

        this.enablePointerOnLayerHover(map, 'parcels');
    }

    private async loadRegions(map: mapbox.Map): Promise<void> {
        const regions = await this.cadastreService.getRegions();

        map.addSource('regions', {
            type: 'geojson',
            data: regions,
        });

        this.addOutlinedLayer(map, 'regions', '#ff0000');

        map.on('click', 'regions', (e) => {
            if (!e.features || e.features.length === 0) {
                return;
            }

            const feature = e.features[0];
            const properties = feature.properties as RegionProperties;
            const { regionId } = this.state;

            if (regionId === properties.id) {
                return;
            }

            this.setState({
                regionId: properties.id,
            });

            this.clearLayerAndSource(map, 'departments');
            this.clearLayerAndSource(map, 'towns');

            // The event feature doesn't have the bbox property, so find it in the source
            const regionFeature = regions.features.find((f) => f.properties?.id === properties.id);

            if (regionFeature?.bbox) {
                this.fitToBoundingBox(map, regionFeature.bbox);
            }

            (async (): Promise<void> => {
                await this.loadDepartments(map, properties.id);
            })().catch((err) => {
                console.log(err);
            });
        });

        this.enablePointerOnLayerHover(map, 'regions');
    }

    private async loadSections(map: mapbox.Map, townId: string): Promise<void> {
        const existingSource = map.getSource('sections') as GeoJSONSource | undefined;
        const sections = await this.cadastreService.getSections(townId);

        if (existingSource) {
            existingSource.setData(sections);
            return;
        }

        map.addSource('sections', {
            type: 'geojson',
            data: sections,
        });

        this.addOutlinedLayer(map, 'sections', '#ffff00');

        map.on('click', 'sections', (e) => {
            if (!e.features || e.features.length === 0) {
                return;
            }

            const feature = e.features[0];
            const properties = feature.properties as SectionProperties;
            const { sectionId } = this.state;

            if (sectionId === properties.id) {
                return;
            }

            this.setState({
                sectionId: properties.id,
            });

            const sectionFeature = sections.features.find((f) => f.properties?.id === properties.id);

            if (sectionFeature?.bbox) {
                this.fitToBoundingBox(map, sectionFeature.bbox);
            }

            (async (): Promise<void> => {
                await this.loadParcels(map, properties.id);
            })().catch((err) => {
                console.log(err);
            });
        });

        this.enablePointerOnLayerHover(map, 'sections');
    }

    private async loadTowns(map: mapbox.Map, departmentId: string): Promise<void> {
        const existingSource = map.getSource('towns') as GeoJSONSource | undefined;
        const towns = await this.cadastreService.getTowns(departmentId);

        if (existingSource) {
            existingSource.setData(towns);
            return;
        }

        map.addSource('towns', {
            type: 'geojson',
            data: towns,
        });

        map.addLayer({
            id: 'towns',
            type: 'circle',
            source: 'towns',
            layout: {},
            paint: {
                'circle-color': '#0000ff',
                'circle-radius': 8,
            },
        });

        map.on('click', 'towns', (e) => {
            if (!e.features || e.features.length === 0) {
                return;
            }

            const feature = e.features[0];
            const properties = feature.properties as TownProperties;
            const { townId } = this.state;

            if (townId === properties.id) {
                return;
            }

            this.setState({
                townId: properties.id,
            });

            (async (): Promise<void> => {
                const town = await this.cadastreService.getTown(properties.id);

                if (town.bbox) {
                    this.fitToBoundingBox(map, town.bbox);
                }

                await this.loadSections(map, properties.id);
            })().catch((err) => {
                console.log(err);
            });
        });

        this.enablePointerOnLayerHover(map, 'towns');
    }

    private async onMapLoaded(event: MapboxEvent): Promise<void> {
        await this.loadRegions(event.target);
    }
}
