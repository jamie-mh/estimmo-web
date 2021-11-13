import { BBox } from 'geojson';
import mapbox, { AnySourceImpl, GeoJSONSource } from 'mapbox-gl';
import React from 'react';
import 'mapbox-gl/dist/mapbox-gl.css';
import './Map.css';

import { constants } from './constants';
import {
    DepartmentProperties,
    ParcelProperties,
    RegionProperties,
    SectionProperties,
    TownProperties,
} from './data/featureProperties';
import { PropertyType } from './data/propertyType';
import { PropertyValues } from './data/propertyValues';
import { CadastreService } from './services/cadastreService';
import { PropertyValuesService } from './services/propertyValuesService';

mapbox.accessToken = constants.MapboxPublicToken;

interface MapProps { }

interface MapState {
    propertyType: PropertyType;
    regionId: string | null;
    departmentId: string | null;
    townId: string | null;
    sectionId: string | null;
    parcelId: string | null;
}

export default class Map extends React.Component<MapProps, MapState> {
    private readonly cadastreService: CadastreService;
    private readonly mapElement: React.RefObject<HTMLDivElement>;
    private readonly propertyValuesService: PropertyValuesService;

    public constructor(props: MapProps) {
        super(props);
        this.state = {
            propertyType: PropertyType.HOUSE,
            regionId: null,
            departmentId: null,
            townId: null,
            sectionId: null,
            parcelId: null,
        };

        this.cadastreService = new CadastreService();
        this.mapElement = React.createRef();
        this.propertyValuesService = new PropertyValuesService();
    }

    public componentDidMount(): void {
        if (!this.mapElement.current) {
            return;
        }

        const map = new mapbox.Map({
            container: this.mapElement.current,
            style: 'mapbox://styles/mapbox/streets-v11',
            center: [1.7191036, 46.71109],
            zoom: 5,
        });

        map.on('load', (event: mapbox.MapboxEvent) => {
            (async (): Promise<void> => {
                await this.loadRegions(event.target);
            })().catch((err) => {
                console.log(err);
            });
        });

        map.on('zoom', (event) => {
            this.onMapZoom(event.target);
        });
    }

    public onMapZoom(map: mapbox.Map): void {
        const zoom = map.getZoom();
        const {
            regionId,
            departmentId,
            townId,
            sectionId,
        } = this.state;

        let showRegions = false;
        let showDepartments = false;
        let showTowns = false;
        let showSections = false;
        let showParcels = false;

        if (zoom >= 14) {
            showParcels = true;
        } else if (zoom >= 11) {
            showSections = true;
        } else if (zoom >= 8) {
            showTowns = true;
        } else if (zoom >= 7) {
            showDepartments = true;
        } else {
            showRegions = true;
        }

        this.setLayerVisibility(map, 'regions', showRegions);
        this.setLayerVisibility(map, 'regions-outline', showRegions);

        if (regionId !== null) {
            this.setLayerVisibility(map, 'departments', showDepartments);
            this.setLayerVisibility(map, 'departments-outline', showDepartments);
        }

        if (departmentId !== null) {
            this.setLayerVisibility(map, 'towns', showTowns);
        }

        if (townId !== null) {
            this.setLayerVisibility(map, 'sections', showSections);
            this.setLayerVisibility(map, 'sections-outline', showSections);
        }

        if (sectionId !== null) {
            this.setLayerVisibility(map, 'parcels-outline', showParcels);
        }
    }

    public render(): React.ReactElement {
        return (
            <div>
                <div ref={this.mapElement} className="map" />
            </div>
        );
    }

    private addOutlineLayer(map: mapbox.Map, id: string): void {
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

    private addPropertyValuesLayer(map: mapbox.Map, id: string, values: PropertyValues): void {
        const { propertyType } = this.state;
        const [min, max] = this.getMinMaxPropertyValues(values, propertyType);

        map.addLayer({
            id,
            type: 'fill',
            source: id,
            layout: {},
            paint: {
                'fill-color': [
                    'interpolate',
                    ['linear'],
                    [
                        'get',
                        propertyType.toString(),
                        [
                            'get',
                            ['get', 'id'],
                            ['literal', values],
                        ],
                    ],
                    min,
                    '#00ff00',
                    max,
                    '#ff0000',
                ],
                'fill-opacity': 0.2,
            },
        });
    }

    private getMinMaxPropertyValues(valuesResult: PropertyValues, propertyType: PropertyType): [number, number] {
        let min = -1;
        let max = -1;

        for (const [, values] of Object.entries(valuesResult)) {
            const value = values[propertyType];

            if (!value) {
                continue;
            }

            if (min === -1 || value < min) {
                min = value;
            }

            if (value > max) {
                max = value;
            }
        }

        if (min === max) {
            return [0, max];
        }

        return [min, max];
    }

    private clearLayerAndSource(map: mapbox.Map, id: string): void {
        const outlineId = `${id}-outline`;

        if (map.getLayer(outlineId) as mapbox.AnyLayer | undefined) {
            map.removeLayer(outlineId);
        }

        if (map.getLayer(id) as mapbox.AnyLayer | undefined) {
            map.removeLayer(id);
        }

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

        const propertyValues = await this.propertyValuesService.getForDepartments(regionId);

        map.addSource('departments', {
            type: 'geojson',
            data: departments,
        });

        this.addPropertyValuesLayer(map, 'departments', propertyValues);
        this.addOutlineLayer(map, 'departments');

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

            const departmentFeature = departments.features.find((f) => f.properties?.id === properties.id);

            if (departmentFeature?.bbox) {
                this.fitToBoundingBox(map, departmentFeature.bbox);
            }

            (async (): Promise<void> => {
                await this.loadTowns(map, properties.id);

                this.setState({
                    departmentId: properties.id,
                });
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

        this.addOutlineLayer(map, 'parcels');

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
        const propertyValues = await this.propertyValuesService.getForRegions();

        map.addSource('regions', {
            type: 'geojson',
            data: regions,
        });

        this.addPropertyValuesLayer(map, 'regions', propertyValues);
        this.addOutlineLayer(map, 'regions');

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

            this.clearLayerAndSource(map, 'departments');
            this.clearLayerAndSource(map, 'towns');

            // The event feature doesn't have the bbox property, so find it in the source
            const regionFeature = regions.features.find((f) => f.properties?.id === properties.id);

            if (regionFeature?.bbox) {
                this.fitToBoundingBox(map, regionFeature.bbox);
            }

            (async (): Promise<void> => {
                await this.loadDepartments(map, properties.id);

                this.setState({
                    regionId: properties.id,
                });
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

        const propertyValues = await this.propertyValuesService.getForSections(townId);

        map.addSource('sections', {
            type: 'geojson',
            data: sections,
        });

        this.addPropertyValuesLayer(map, 'sections', propertyValues);
        this.addOutlineLayer(map, 'sections');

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

            const sectionFeature = sections.features.find((f) => f.properties?.id === properties.id);

            if (sectionFeature?.bbox) {
                this.fitToBoundingBox(map, sectionFeature.bbox);
            }

            (async (): Promise<void> => {
                await this.loadParcels(map, properties.id);

                this.setState({
                    sectionId: properties.id,
                });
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

        const propertyValues = await this.propertyValuesService.getForTowns(departmentId);
        const { propertyType } = this.state;
        const [min, max] = this.getMinMaxPropertyValues(propertyValues, propertyType);

        map.addLayer({
            id: 'towns',
            type: 'circle',
            source: 'towns',
            layout: {},
            paint: {
                'circle-color': [
                    'interpolate',
                    ['linear'],
                    [
                        'get',
                        propertyType.toString(),
                        [
                            'get',
                            ['get', 'id'],
                            ['literal', propertyValues],
                        ],
                    ],
                    min,
                    '#00ff00',
                    max,
                    '#ff0000',
                ],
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

            (async (): Promise<void> => {
                const town = await this.cadastreService.getTown(properties.id);

                if (town.bbox) {
                    this.fitToBoundingBox(map, town.bbox);
                }

                await this.loadSections(map, properties.id);

                this.setState({
                    townId: properties.id,
                });
            })().catch((err) => {
                console.log(err);
            });
        });

        this.enablePointerOnLayerHover(map, 'towns');
    }

    private setLayerVisibility(map: mapbox.Map, id: string, isVisible: boolean): void {
        map.setLayoutProperty(id, 'visibility', isVisible ? 'visible' : 'none');
    }
}
