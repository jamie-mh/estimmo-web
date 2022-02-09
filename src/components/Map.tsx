import { BBox, FeatureCollection, Geometry } from 'geojson';
import mapbox, { AnySourceImpl, GeoJSONSource } from 'mapbox-gl';
import React from 'react';
import 'mapbox-gl/dist/mapbox-gl.css';
import './Map.scss';

import { constants } from '../constants';
import {
    AverageValueProperties,
    MapBoxProperties,
    SelectedFeature,
} from '../data/featureProperties';
import { CadastreService } from '../services/cadastreService';

mapbox.accessToken = constants.MapboxPublicToken;

interface MapProps {
    handleSelectedFeatureChange: (selectedFeatures: SelectedFeature) => void;
}

export default class Map extends React.Component<MapProps, SelectedFeature> {
    private readonly mapElement: React.RefObject<HTMLDivElement>;
    private readonly cadastreService: CadastreService;

    public constructor(props: MapProps) {
        super(props);
        this.state = {
            country: null,
            region: null,
            department: null,
            town: null,
            section: null,
        };

        this.mapElement = React.createRef();
        this.cadastreService = new CadastreService();
    }

    public componentDidMount(): void {
        if (!this.mapElement.current) {
            return;
        }

        const map = new mapbox.Map({
            container: this.mapElement.current,
            style: 'mapbox://styles/jamiemh/ckzd02xxi005414p975hwdbkh',
            center: [1.7191036, 46.71109],
            zoom: 5,
        });

        map.on('load', (event: mapbox.MapboxEvent) => {
            event.target.resize();

            (async (): Promise<void> => {
                await this.loadRegions(event.target);
            })().catch((err) => {
                // eslint-disable-next-line no-console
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
            region,
            department,
            town,
            section,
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
        const showRegions = maybeShowRegions || !region?.id;
        const showDepartments = maybeShowDepartments || (!maybeShowRegions && !department?.id);
        const showTowns = maybeShowTowns || (!maybeShowRegions && !maybeShowDepartments && !town?.id);
        const showSections = maybeShowSections || (!maybeShowRegions && !maybeShowDepartments && !maybeShowTowns);

        this.setLayerVisibility(map, 'regions', showRegions);
        this.setLayerVisibility(map, 'regions-outline', showRegions);

        if (region?.id) {
            this.setLayerVisibility(map, 'departments', showDepartments);
            this.setLayerVisibility(map, 'departments-outline', showDepartments);
        }

        if (department?.id) {
            this.setLayerVisibility(map, 'towns', showTowns);
            this.setLayerVisibility(map, 'towns-outline', showTowns);
        }

        if (town?.id) {
            this.setLayerVisibility(map, 'sections', showSections);
            this.setLayerVisibility(map, 'sections-outline', showSections);
        }

        let newState = {};

        if (showRegions && region?.id) {
            newState = {
                region: null,
                department: null,
                town: null,
                section: null,
            };
        }

        if (showDepartments && department?.id) {
            newState = {
                department: null,
                town: null,
                section: null,
            };
        }

        if (showTowns && town?.id) {
            newState = {
                town: null,
                section: null,
            };
        }

        if (showSections && section?.id && zoom <= 14) {
            newState = {
                section: null,
            };
        }

        if (Object.keys(newState).length) {
            this.setState(newState);
            const { handleSelectedFeatureChange } = this.props;
            handleSelectedFeatureChange(this.state);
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
                'line-opacity': 0.6,
                'line-width': 2,
            },
        });
    }

    private addPropertyValuesLayer(map: mapbox.Map, id: string, min: number, max: number, avg: number): void {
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
                        'case',
                        ['has', '1', ['get', 'averageValues']],
                        ['get', '1', ['get', 'averageValues']],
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
                'fill-opacity': 0.4,
            },
        });
    }

    private getMinMaxAveragePropertyValues(
        collection: FeatureCollection<Geometry, AverageValueProperties>,
        type: string = '1',
    ): [number, number, number] {
        let min = -1;
        let max = -1;
        let sum = 0;
        let count = 0;

        for (const feature of collection.features) {
            if (!feature.properties.averageValues || !feature.properties.averageValues[type]) {
                continue;
            }

            const value = feature.properties.averageValues[type];

            count += 1;
            sum += value;

            if (min === -1 || value < min) {
                min = value;
            }

            if (value > max) {
                max = value;
            }
        }

        const average = sum / count;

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

    private getPropertiesFromFeatures(features: mapbox.MapboxGeoJSONFeature[] | undefined): MapBoxProperties | null {
        if (!features || features.length === 0) {
            return null;
        }

        return features[0]?.properties as MapBoxProperties;
    }

    private async loadDepartments(map: mapbox.Map, regionId: string): Promise<void> {
        const departments = await this.cadastreService.getDepartments(regionId);
        const existingSource = map.getSource('departments') as GeoJSONSource | undefined;

        if (existingSource) {
            this.clearLayerAndSource(map, 'departments');
        }

        map.addSource('departments', {
            type: 'geojson',
            data: departments,
        });

        const houseMinMaxAverage = this.getMinMaxAveragePropertyValues(departments, '1');
        const appartmentMinMaxAverage = this.getMinMaxAveragePropertyValues(departments, '2');

        const { region } = this.state;

        if (region?.id) {
            this.setState({
                region: {
                    ...region,
                    averageValues: {
                        1: houseMinMaxAverage[2],
                        2: appartmentMinMaxAverage[2],
                    },
                    minValues: {
                        1: houseMinMaxAverage[0],
                        2: appartmentMinMaxAverage[0],
                    },
                    maxValues: {
                        1: houseMinMaxAverage[1],
                        2: appartmentMinMaxAverage[1],
                    },
                },
            });
        }

        this.addPropertyValuesLayer(map, 'departments', houseMinMaxAverage[0], houseMinMaxAverage[1], houseMinMaxAverage[2]);
        this.addOutlineLayer(map, 'departments');

        map.on('click', 'departments', (e) => {
            const properties = this.getPropertiesFromFeatures(e.features);

            if (!properties) {
                return;
            }

            const { department } = this.state;

            if (department?.id === properties.id) {
                return;
            }

            const departmentFeature = departments.features.find((f) => f.properties.id === properties.id);

            if (departmentFeature?.bbox) {
                this.fitToBoundingBox(map, departmentFeature.bbox);
            }

            (async (): Promise<void> => {
                this.setState({
                    department: {
                        ...department,
                        ...properties,
                        averageValues: JSON.parse(properties.averageValues) as AverageValueProperties['averageValues'],
                        minValues: region?.minValues || null,
                        maxValues: region?.maxValues || null,
                    },
                });

                await this.loadTowns(map, properties.id);

                const { handleSelectedFeatureChange } = this.props;
                handleSelectedFeatureChange(this.state);
            })().catch((err) => {
                // eslint-disable-next-line no-console
                console.log(err);
            });
        });

        this.enablePointerOnLayerHover(map, 'departments');
    }

    private async loadRegions(map: mapbox.Map): Promise<void> {
        const regions = await this.cadastreService.getRegions();

        map.addSource('regions', {
            type: 'geojson',
            data: regions,
        });

        const houseMinMaxAverage = this.getMinMaxAveragePropertyValues(regions, '1');
        const appartmentMinMaxAverage = this.getMinMaxAveragePropertyValues(regions, '2');
        const { country } = this.state;

        this.setState({
            country: {
                ...country,
                averageValues: {
                    1: houseMinMaxAverage[2],
                    2: appartmentMinMaxAverage[2],
                },
                minValues: {
                    1: houseMinMaxAverage[0],
                    2: appartmentMinMaxAverage[0],
                },
                maxValues: {
                    1: houseMinMaxAverage[1],
                    2: appartmentMinMaxAverage[1],
                },
                name: 'France',
            },
        });

        this.addPropertyValuesLayer(map, 'regions', houseMinMaxAverage[0], houseMinMaxAverage[1], houseMinMaxAverage[2]);
        this.addOutlineLayer(map, 'regions');

        const { handleSelectedFeatureChange } = this.props;
        handleSelectedFeatureChange(this.state);

        map.on('click', 'regions', (e) => {
            const properties = this.getPropertiesFromFeatures(e.features);

            if (!properties) {
                return;
            }

            this.clearLayerAndSource(map, 'departments');
            this.clearLayerAndSource(map, 'towns');

            // The event feature doesn't have the bbox property, so find it in the source
            const regionFeature = regions.features.find((f) => f.properties.id === properties.id);

            if (regionFeature?.bbox) {
                this.fitToBoundingBox(map, regionFeature.bbox);
            }

            (async (): Promise<void> => {
                const { region } = this.state;

                this.setState({
                    region: {
                        ...region,
                        ...properties,
                        averageValues: JSON.parse(properties.averageValues) as AverageValueProperties['averageValues'],
                        minValues: region?.minValues || null,
                        maxValues: region?.maxValues || null,
                    },
                });

                await this.loadDepartments(map, properties.id);

                handleSelectedFeatureChange(this.state);
            })().catch((err) => {
                // eslint-disable-next-line no-console
                console.log(err);
            });
        });

        this.enablePointerOnLayerHover(map, 'regions');
    }

    private async loadSections(map: mapbox.Map, townId: string): Promise<void> {
        const sections = await this.cadastreService.getSections(townId);
        const existingSource = map.getSource('sections') as GeoJSONSource | undefined;

        if (existingSource) {
            this.clearLayerAndSource(map, 'sections');
        }

        map.addSource('sections', {
            type: 'geojson',
            data: sections,
        });

        const houseMinMaxAverage = this.getMinMaxAveragePropertyValues(sections, '1');
        const appartmentMinMaxAverage = this.getMinMaxAveragePropertyValues(sections, '2');

        const { town } = this.state;

        if (town?.id) {
            this.setState({
                town: {
                    ...town,
                    averageValues: {
                        1: houseMinMaxAverage[2],
                        2: appartmentMinMaxAverage[2],
                    },
                    minValues: {
                        1: houseMinMaxAverage[0],
                        2: appartmentMinMaxAverage[0],
                    },
                    maxValues: {
                        1: houseMinMaxAverage[1],
                        2: appartmentMinMaxAverage[1],
                    },
                },
            });
        }

        this.addPropertyValuesLayer(map, 'sections', houseMinMaxAverage[0], houseMinMaxAverage[1], houseMinMaxAverage[2]);
        this.addOutlineLayer(map, 'sections');

        map.on('click', 'sections', (e) => {
            const properties = this.getPropertiesFromFeatures(e.features);

            if (!properties) {
                return;
            }

            const sectionFeature = sections.features.find((f) => f.properties.id === properties.id);

            if (sectionFeature?.bbox) {
                this.fitToBoundingBox(map, sectionFeature.bbox);
            }

            this.setState({
                section: {
                    ...properties,
                    averageValues: JSON.parse(properties.averageValues) as AverageValueProperties['averageValues'],
                    minValues: null,
                    maxValues: null,
                },
            });

            const { handleSelectedFeatureChange } = this.props;
            handleSelectedFeatureChange(this.state);
        });

        this.enablePointerOnLayerHover(map, 'sections');
    }

    private async loadTowns(map: mapbox.Map, departmentId: string): Promise<void> {
        const towns = await this.cadastreService.getTowns(departmentId);
        const existingSource = map.getSource('towns') as GeoJSONSource | undefined;

        if (existingSource) {
            this.clearLayerAndSource(map, 'towns');
        }

        map.addSource('towns', {
            type: 'geojson',
            data: towns,
        });

        const houseMinMaxAverage = this.getMinMaxAveragePropertyValues(towns, '1');
        const appartmentMinMaxAverage = this.getMinMaxAveragePropertyValues(towns, '2');
        const { department } = this.state;

        if (department?.id) {
            this.setState({
                department: {
                    ...department,
                    averageValues: {
                        1: houseMinMaxAverage[2],
                        2: appartmentMinMaxAverage[2],
                    },
                    minValues: {
                        1: houseMinMaxAverage[0],
                        2: appartmentMinMaxAverage[0],
                    },
                    maxValues: {
                        1: houseMinMaxAverage[1],
                        2: appartmentMinMaxAverage[1],
                    },
                },
            });
        }

        this.addPropertyValuesLayer(map, 'towns', houseMinMaxAverage[0], houseMinMaxAverage[1], houseMinMaxAverage[2]);
        this.addOutlineLayer(map, 'towns');

        map.on('click', 'towns', (e) => {
            const properties = this.getPropertiesFromFeatures(e.features);

            if (!properties) {
                return;
            }

            const townFeature = towns.features.find((f) => f.properties.id === properties.id);

            if (townFeature?.bbox) {
                this.fitToBoundingBox(map, townFeature.bbox);
            }

            (async (): Promise<void> => {
                const { town } = this.state;

                this.setState({
                    town: {
                        ...town,
                        ...properties,
                        averageValues: JSON.parse(properties.averageValues) as AverageValueProperties['averageValues'],
                        minValues: town?.minValues || null,
                        maxValues: town?.maxValues || null,
                        postCode: properties.postCode || '',
                    },
                });

                await this.loadSections(map, properties.id);

                const { handleSelectedFeatureChange } = this.props;
                handleSelectedFeatureChange(this.state);
            })().catch((err) => {
                // eslint-disable-next-line no-console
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
