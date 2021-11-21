import { BBox } from 'geojson';
import mapbox, { AnySourceImpl, GeoJSONSource } from 'mapbox-gl';
import React from 'react';
import 'mapbox-gl/dist/mapbox-gl.css';
import './Map.scss';

import { constants } from '../constants';
import {
    DepartmentProperties,
    RegionProperties,
    SectionProperties,
    TownProperties,
} from '../data/featureProperties';
import { PropertyType } from '../data/propertyType';
import { PropertyValues } from '../data/propertyValues';
import { CadastreService } from '../services/cadastreService';
import { PropertyValuesService } from '../services/propertyValuesService';

mapbox.accessToken = constants.MapboxPublicToken;

interface MapProps { }

interface MapState {
    propertyType: PropertyType;
    regionId: string | null;
    departmentId: string | null;
    townId: string | null;
}

export default class Map extends React.Component<MapProps, MapState> {
    private readonly mapElement: React.RefObject<HTMLDivElement>;
    private readonly cadastreService: CadastreService;
    private readonly propertyValuesService: PropertyValuesService;

    public constructor(props: MapProps) {
        super(props);
        this.state = {
            propertyType: PropertyType.HOUSE,
            regionId: null,
            departmentId: null,
            townId: null,
        };

        this.mapElement = React.createRef();
        this.cadastreService = new CadastreService();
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
            event.target.resize();

            (async (): Promise<void> => {
                await this.loadRegions(event.target);
            })().catch((err) => {
                console.log(err);
            });
        });

        map.on('zoomend', (event) => {
            this.onMapZoom(event.target);
        });
    }

    public onMapZoom(map: mapbox.Map): void {
        const zoom = map.getZoom();
        const {
            regionId,
            departmentId,
            townId,
        } = this.state;

        // Determine which layers can be shown based on zoom level
        let maybeShowRegions = false;
        let maybeShowDepartments = false;
        let maybeShowTowns = false;
        let maybeShowSections = false;

        if (zoom > 12 && zoom <= 22) {
            maybeShowSections = true;
        }

        if (zoom > 8.5 && zoom <= 12) {
            maybeShowTowns = true;
        }

        if (zoom > 6 && zoom <= 8.5) {
            maybeShowDepartments = true;
        }

        if (zoom >= 0 && zoom <= 6) {
            maybeShowRegions = true;
        }

        // Figure out which layers will actually be shown
        const showRegions = maybeShowRegions || regionId === null;
        const showDepartments = maybeShowDepartments || (!maybeShowRegions && departmentId === null);
        const showTowns = maybeShowTowns || (!maybeShowRegions && !maybeShowDepartments && townId === null);
        const showSections = maybeShowSections || (!maybeShowRegions && !maybeShowDepartments && !maybeShowTowns);

        this.setLayerVisibility(map, 'regions', showRegions);
        this.setLayerVisibility(map, 'regions-outline', showRegions);

        if (regionId !== null) {
            this.setLayerVisibility(map, 'departments', showDepartments);
            this.setLayerVisibility(map, 'departments-outline', showDepartments);
        }

        if (departmentId !== null) {
            this.setLayerVisibility(map, 'towns', showTowns);
            this.setLayerVisibility(map, 'towns-outline', showTowns);
        }

        if (townId !== null) {
            this.setLayerVisibility(map, 'sections', showSections);
            this.setLayerVisibility(map, 'sections-outline', showSections);
        }
    }

    public render(): React.ReactElement {
        return (
            <div ref={this.mapElement} id="map" />
        );
    }

    private addOutlineLayer(map: mapbox.Map, id: string): void {
        map.addLayer({
            id: `${id}-outline`,
            type: 'line',
            source: id,
            layout: {},
            paint: {
                'line-color': '#171717',
                'line-width': 2,
            },
        });
    }

    private addPropertyValuesLayer(map: mapbox.Map, id: string, values: PropertyValues): void {
        const [min, max, avg] = this.getMinMaxAveragePropertyValues(values);

        map.addLayer({
            id,
            type: 'fill',
            source: id,
            layout: {},
            paint: {
                'fill-color': [
                    'let',
                    'hasValues',
                    ['has', ['get', 'id'], ['literal', values]],
                    [
                        'interpolate',
                        ['linear'],
                        [
                            'case',
                            ['var', 'hasValues'],
                            ['get', ['get', 'id'], ['literal', values]],
                            -1,
                        ],
                        -1,
                        '#000000',
                        min,
                        '#00ff00',
                        avg,
                        '#ff7f00',
                        max,
                        '#ff0000',
                    ],
                ],
                'fill-opacity': 0.4,
            },
        });
    }

    private getMinMaxAveragePropertyValues(values: PropertyValues): [number, number, number] {
        let min = -1;
        let max = -1;
        let sum = 0;

        for (const [, value] of Object.entries(values)) {
            sum += value;

            if (min === -1 || value < min) {
                min = value;
            }

            if (value > max) {
                max = value;
            }
        }

        const average = sum / Object.entries(values).length;

        if (min === max) {
            return [0, max, average];
        }

        return [min, max, average];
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

    private getPropertiesFromFeatures<T>(features: mapbox.MapboxGeoJSONFeature[] | undefined): T | null {
        if (!features || features.length === 0) {
            return null;
        }

        return features[0]?.properties as T;
    }

    private async loadDepartments(map: mapbox.Map, regionId: string): Promise<void> {
        const departments = await this.cadastreService.getDepartments(regionId);

        const { propertyType } = this.state;
        const propertyValues = await this.propertyValuesService.getForDepartments(regionId, propertyType);

        const existingSource = map.getSource('departments') as GeoJSONSource | undefined;

        if (existingSource) {
            this.clearLayerAndSource(map, 'departments');
        }

        map.addSource('departments', {
            type: 'geojson',
            data: departments,
        });

        this.addPropertyValuesLayer(map, 'departments', propertyValues);
        this.addOutlineLayer(map, 'departments');

        map.on('click', 'departments', (e) => {
            const properties = this.getPropertiesFromFeatures<DepartmentProperties>(e.features);

            if (!properties) {
                return;
            }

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

    private async loadRegions(map: mapbox.Map): Promise<void> {
        const regions = await this.cadastreService.getRegions();

        const { propertyType } = this.state;
        const propertyValues = await this.propertyValuesService.getForRegions(propertyType);

        map.addSource('regions', {
            type: 'geojson',
            data: regions,
        });

        this.addPropertyValuesLayer(map, 'regions', propertyValues);
        this.addOutlineLayer(map, 'regions');

        map.on('click', 'regions', (e) => {
            const properties = this.getPropertiesFromFeatures<RegionProperties>(e.features);

            if (!properties) {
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
        const sections = await this.cadastreService.getSections(townId);

        const { propertyType } = this.state;
        const propertyValues = await this.propertyValuesService.getForSections(townId, propertyType);

        const existingSource = map.getSource('sections') as GeoJSONSource | undefined;

        if (existingSource) {
            this.clearLayerAndSource(map, 'sections');
        }

        map.addSource('sections', {
            type: 'geojson',
            data: sections,
        });

        this.addPropertyValuesLayer(map, 'sections', propertyValues);
        this.addOutlineLayer(map, 'sections');

        map.on('click', 'sections', (e) => {
            const properties = this.getPropertiesFromFeatures<SectionProperties>(e.features);

            if (!properties) {
                return;
            }

            const sectionFeature = sections.features.find((f) => f.properties?.id === properties.id);

            if (sectionFeature?.bbox) {
                this.fitToBoundingBox(map, sectionFeature.bbox);
            }
        });

        this.enablePointerOnLayerHover(map, 'sections');
    }

    private async loadTowns(map: mapbox.Map, departmentId: string): Promise<void> {
        const towns = await this.cadastreService.getTowns(departmentId);

        const { propertyType } = this.state;
        const propertyValues = await this.propertyValuesService.getForTowns(departmentId, propertyType);

        const existingSource = map.getSource('towns') as GeoJSONSource | undefined;

        if (existingSource) {
            this.clearLayerAndSource(map, 'towns');
        }

        map.addSource('towns', {
            type: 'geojson',
            data: towns,
        });

        this.addPropertyValuesLayer(map, 'towns', propertyValues);
        this.addOutlineLayer(map, 'towns');

        map.on('click', 'towns', (e) => {
            const properties = this.getPropertiesFromFeatures<TownProperties>(e.features);

            if (!properties) {
                return;
            }

            const townFeature = towns.features.find((f) => f.properties?.id === properties.id);

            if (townFeature?.bbox) {
                this.fitToBoundingBox(map, townFeature.bbox);
            }

            (async (): Promise<void> => {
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
        if (map.getLayer(id) as mapbox.AnyLayer | undefined) {
            map.setLayoutProperty(id, 'visibility', isVisible ? 'visible' : 'none');
        }
    }
}
