import bbox from '@turf/bbox';
import {
    BBox, FeatureCollection, Geometry, Point,
} from 'geojson';
import mapbox, {
    AnySourceImpl, GeoJSONSource, LngLatBoundsLike, LngLatLike, Popup,
} from 'mapbox-gl';
import React from 'react';
import 'mapbox-gl/dist/mapbox-gl.css';
import './Map.scss';

import { constants } from '../constants';
import { Coordinates } from '../data/coordinates';
import { EstimateRequest } from '../data/estimate';
import {
    AverageValueProperties,
    DepartmentProperties,
    MapBoxProperties,
    SectionProperties,
    SelectedFeature,
    TownProperties,
} from '../data/featureProperties';
import { FeaturesData } from '../data/featuresData';
import { PlaceProperties } from '../data/placeProperties';
import { PlaceType } from '../data/placeType';
import { CadastreService } from '../services/cadastreService';
import { EstimateService } from '../services/estimateService';
import { PlaceService } from '../services/placeService';
import { formatDate } from '../utils/date.utils';

mapbox.accessToken = constants.MapboxPublicToken;

interface MapProps {
    handleSelectedFeatureChange: (selectedFeatures: SelectedFeature) => void;
    setLoading: (isLoading: boolean) => void;
}

interface MapState extends SelectedFeature {
    regionsBounds: LngLatBoundsLike;
    departmentsBounds: LngLatBoundsLike | null;
    townsBounds: LngLatBoundsLike | null;
    propertySalePopup: Popup | null;
    hoveredFeatureIds: {
        [sourceId: string]: number | null;
    };
}

type MapMouseEvent = mapbox.MapMouseEvent & {
    features?: mapbox.MapboxGeoJSONFeature[] | undefined;
} & mapbox.EventData;

export default class Map extends React.Component<MapProps, MapState> {
    private numberFormat = new Intl.NumberFormat('fr-FR', {
        maximumFractionDigits: 0,
    });

    private map: mapbox.Map | null = null;
    private readonly mapElement: React.RefObject<HTMLDivElement>;
    private readonly cadastreService: CadastreService;
    private readonly placeService: PlaceService;
    private readonly estimateService: EstimateService;

    public constructor(props: MapProps) {
        super(props);
        this.state = {
            country: null,
            region: null,
            department: null,
            town: null,
            section: null,

            regionsBounds: [[-5.92, 40.88], [10.91, 52.0]],
            departmentsBounds: null,
            townsBounds: null,
            propertySalePopup: null,
            hoveredFeatureIds: {},
        };

        this.mapElement = React.createRef();
        this.cadastreService = new CadastreService();
        this.placeService = new PlaceService();
        this.estimateService = new EstimateService();
    }

    public componentDidMount(): void {
        if (!this.mapElement.current) {
            return;
        }

        const { regionsBounds } = this.state;

        this.map = new mapbox.Map({
            container: this.mapElement.current,
            style: 'mapbox://styles/jamiemh/ckzd02xxi005414p975hwdbkh',
            bounds: regionsBounds,
        });

        this.map.on('load', (event: mapbox.MapboxEvent) => {
            this.registerLayerEvents();

            this.map?.loadImage(
                'img/marker-house.png',
                (error, image) => {
                    if (!image) {
                        return;
                    }

                    this.map?.addImage('marker-house', image);
                },
            );

            this.map?.loadImage(
                'img/marker-apartment.png',
                (error, image) => {
                    if (!image) {
                        return;
                    }

                    this.map?.addImage('marker-apartment', image);
                },
            );

            event.target.resize();

            (async (): Promise<void> => {
                const { setLoading } = this.props;
                setLoading(true);
                await this.loadRegions();
                setLoading(false);
            })().catch((err) => {
                // eslint-disable-next-line no-console
                console.log(err);
            });
        });
    }

    private registerLayerEvents(): void {
        if (!this.map) {
            return;
        }

        this.map.on('click', 'regions-clickable', this.onRegionClick.bind(this));
        this.map.on('click', 'departments-clickable', this.onDepartmentClick.bind(this));
        this.map.on('click', 'towns-clickable', this.onTownClick.bind(this));
        this.map.on('click', 'sections-clickable', this.onSectionClick.bind(this));

        this.map.on('mousemove', 'regions-clickable', (e) => { this.onClickableLayerHover(e, 'regions'); });
        this.map.on('mouseleave', 'regions-clickable', (e) => { this.onClickableLayerHoverOff(e, 'regions'); });

        this.map.on('mousemove', 'departments-clickable', (e) => { this.onClickableLayerHover(e, 'departments'); });
        this.map.on('mouseleave', 'departments-clickable', (e) => { this.onClickableLayerHoverOff(e, 'departments'); });

        this.map.on('mousemove', 'towns-clickable', (e) => { this.onClickableLayerHover(e, 'towns'); });
        this.map.on('mouseleave', 'towns-clickable', (e) => { this.onClickableLayerHoverOff(e, 'towns'); });

        this.map.on('mousemove', 'sections-clickable', (e) => { this.onClickableLayerHover(e, 'sections'); });
        this.map.on('mouseleave', 'sections-clickable', (e) => { this.onClickableLayerHoverOff(e, 'sections'); });

        this.map.on('click', 'property-sales', (e) => {
            this.displaySalePopup(e);
        });

        this.map.on('mouseenter', 'property-sales', (e) => {
            this.displaySalePopup(e);
        });

        this.map.on('mouseleave', 'property-sales', () => {
            if (!this.map) {
                return;
            }

            const { propertySalePopup } = this.state;
            propertySalePopup?.remove();
            this.setState({ propertySalePopup: null });

            this.map.getCanvas().style.cursor = '';
        });
    }

    public render(): React.ReactElement {
        return (
            <div ref={this.mapElement} id="map" />
        );
    }

    private addOutlineLayer(id: string): void {
        if (!this.map) {
            return;
        }

        this.map.addLayer({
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

    private addClickableLayer(id: string): void {
        if (!this.map) {
            return;
        }

        const clickableId = `${id}-clickable`;

        this.map.addLayer({
            id: clickableId,
            type: 'fill',
            source: id,
            layout: {},
            paint: {
                'fill-color': '#171717',
                'fill-opacity': [
                    'case',
                    ['boolean', ['feature-state', 'hover'], false],
                    0.2,
                    0.0,
                ],
            },
        });
    }

    private onClickableLayerHover(event: MapMouseEvent, sourceId: string): void {
        const canvas = event.target.getCanvas();
        canvas.style.cursor = 'pointer';

        const hoveredFeatureId = event.features?.[0].id;

        if (!hoveredFeatureId) {
            return;
        }

        const { hoveredFeatureIds } = this.state;
        const currentHoveredFeatureId = hoveredFeatureIds[sourceId];

        if (currentHoveredFeatureId) {
            event.target.setFeatureState({
                source: sourceId,
                id: currentHoveredFeatureId,
            }, {
                hover: false,
            });
        }

        event.target.setFeatureState({
            source: sourceId,
            id: hoveredFeatureId,
        }, {
            hover: true,
        });

        hoveredFeatureIds[sourceId] = hoveredFeatureId as number | null;
        this.setState({ hoveredFeatureIds });
    }

    private onClickableLayerHoverOff(event: MapMouseEvent, sourceId: string): void {
        const canvas = event.target.getCanvas();
        canvas.style.cursor = '';

        const { hoveredFeatureIds } = this.state;
        const currentHoveredFeatureId = hoveredFeatureIds[sourceId];

        if (!currentHoveredFeatureId) {
            return;
        }

        event.target.setFeatureState({
            source: sourceId,
            id: currentHoveredFeatureId,
        }, {
            hover: false,
        });

        hoveredFeatureIds[sourceId] = null;
        this.setState({ hoveredFeatureIds });
    }

    private addPropertyValuesLayer(id: string, min: number, max: number, avg: number): void {
        if (!this.map) {
            return;
        }

        this.map.addLayer({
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
                    'rgba(0, 0, 0, .1)',
                    min,
                    'rgba(0, 255, 0, .4)',
                    avg,
                    'rgba(255, 127, 0, .4)',
                    max,
                    'rgba(255, 0, 0, .4)',
                ],
            },
        });
    }

    private getMinMaxPropertyValues(
        collection: FeatureCollection<Geometry, AverageValueProperties>,
        type: string = '1',
    ): [number, number] {
        let min = -1;
        let max = -1;
        let count = 0;

        for (const feature of collection.features) {
            if (!feature.properties.averageValues || !feature.properties.averageValues[type]) {
                continue;
            }

            const value = feature.properties.averageValues[type];

            count += 1;

            if (min === -1 || value < min) {
                min = value;
            }

            if (value > max) {
                max = value;
            }
        }

        if (count === 0) {
            return [0, 0];
        }

        return [min, max];
    }

    private clearLayerAndSource(id: string): void {
        if (!this.map) {
            return;
        }

        const clickableId = `${id}-clickable`;
        const outlineId = `${id}-outline`;

        if (this.map.getLayer(clickableId) as mapbox.AnyLayer | undefined) {
            this.map.removeLayer(clickableId);
        }

        if (this.map.getLayer(outlineId) as mapbox.AnyLayer | undefined) {
            this.map.removeLayer(outlineId);
        }

        if (this.map.getLayer(id) as mapbox.AnyLayer | undefined) {
            this.map.removeLayer(id);
        }

        const source = this.map.getSource(id) as AnySourceImpl | undefined;

        if (source) {
            this.map.removeSource(id);
        }
    }

    private boundingBoxToLatLngBounds(boundingBox: BBox): mapbox.LngLatBoundsLike {
        const [lat1, lon1, lat2, lon2] = boundingBox;

        return [
            [lat1, lon1],
            [lat2, lon2],
        ];
    }

    private fitToBoundingBox(boundingBox: BBox): void {
        if (!this.map) {
            return;
        }

        const latLngBbox = this.boundingBoxToLatLngBounds(boundingBox);
        const windowWidth = window.innerWidth;

        this.map.fitBounds(latLngBbox, {
            padding: {
                top: 20,
                right: (windowWidth >= 1000 ? 400 : 20),
                bottom: (windowWidth < 1000 ? 250 : 20),
                left: 20,
            },
        });
    }

    private async loadRegions(): Promise<void> {
        if (!this.map) {
            return;
        }

        const regionsData = await this.cadastreService.getRegions();

        this.map.addSource('regions', {
            type: 'geojson',
            data: regionsData.geojson,
        });

        const houseMinMax = this.getMinMaxPropertyValues(regionsData.geojson, '1');
        const appartmentMinMax = this.getMinMaxPropertyValues(regionsData.geojson, '2');
        const { country } = this.state;

        this.setState({
            country: {
                ...country,
                averageValues: regionsData.averageValues,
                minValues: {
                    1: houseMinMax[0],
                    2: appartmentMinMax[0],
                },
                maxValues: {
                    1: houseMinMax[1],
                    2: appartmentMinMax[1],
                },
                name: 'France',
            },
        });

        this.addOutlineLayer('regions');
        this.addClickableLayer('regions');
        this.addPropertyValuesLayer('regions', houseMinMax[0], houseMinMax[1], regionsData.averageValues[1]);

        const { handleSelectedFeatureChange } = this.props;
        handleSelectedFeatureChange(this.state);
    }

    private onRegionClick(event: MapMouseEvent): void {
        if (!this.map) {
            return;
        }

        const feature = event.features?.[0];

        if (!feature) {
            return;
        }

        this.fitToBoundingBox(bbox(feature.geometry));

        const properties = feature.properties as MapBoxProperties;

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
                department: null,
                town: null,
                section: null,
            });

            this.map?.setFilter('regions-clickable', ['!=', 'id', properties.id]);
            this.map?.setFilter('regions-outline', ['!=', 'id', properties.id]);

            const { setLoading } = this.props;
            setLoading(true);
            await this.loadDepartments(properties.id);
            setLoading(false);

            this.setLayerVisibility('regions', false);
            this.clearLayerAndSource('property-sales');
            this.clearLayerAndSource('sections');
            this.clearLayerAndSource('towns');

            const { handleSelectedFeatureChange } = this.props;
            handleSelectedFeatureChange(this.state);
        })().catch((err) => {
            // eslint-disable-next-line no-console
            console.log(err);
        });
    }

    private async loadDepartments(regionId: string, departments: FeaturesData<DepartmentProperties> | null = null): Promise<void> {
        if (!this.map) {
            return;
        }

        let loadedDepartments;

        if (!departments) {
            loadedDepartments = await this.cadastreService.getDepartments(regionId);
        } else {
            loadedDepartments = departments;
        }

        const existingSource = this.map.getSource('departments') as GeoJSONSource | undefined;

        if (existingSource) {
            this.clearLayerAndSource('departments');
        }

        this.map.addSource('departments', {
            type: 'geojson',
            data: loadedDepartments.geojson,
        });

        const houseMinMax = this.getMinMaxPropertyValues(loadedDepartments.geojson, '1');
        const appartmentMinMax = this.getMinMaxPropertyValues(loadedDepartments.geojson, '2');

        const { region } = this.state;

        if (region?.id) {
            this.setState({
                region: {
                    ...region,
                    averageValues: loadedDepartments.averageValues,
                    minValues: {
                        1: houseMinMax[0],
                        2: appartmentMinMax[0],
                    },
                    maxValues: {
                        1: houseMinMax[1],
                        2: appartmentMinMax[1],
                    },
                },
                departmentsBounds: loadedDepartments.geojson.bbox ? this.boundingBoxToLatLngBounds(loadedDepartments.geojson.bbox) : null,
            });
        }

        this.addOutlineLayer('departments');
        this.addClickableLayer('departments');
        this.addPropertyValuesLayer('departments', houseMinMax[0], houseMinMax[1], loadedDepartments.averageValues[1]);
    }

    private onDepartmentClick(event: MapMouseEvent): void {
        if (!this.map) {
            return;
        }

        const feature = event.features?.[0];

        if (!feature) {
            return;
        }

        const { department } = this.state;
        const properties = feature.properties as MapBoxProperties;

        if (department?.id === properties.id) {
            return;
        }

        this.fitToBoundingBox(bbox(feature));

        (async (): Promise<void> => {
            if (!this.map) {
                return;
            }

            const { region } = this.state;

            this.setState({
                department: {
                    ...department,
                    ...properties,
                    averageValues: JSON.parse(properties.averageValues) as AverageValueProperties['averageValues'],
                    minValues: region?.minValues || null,
                    maxValues: region?.maxValues || null,
                },
                town: null,
                section: null,
            });

            this.map.setFilter('departments-clickable', ['!=', 'id', properties.id]);
            this.map.setFilter('departments-outline', ['!=', 'id', properties.id]);

            const { setLoading } = this.props;
            setLoading(true);
            await this.loadTowns(properties.id);
            setLoading(false);

            this.setLayerVisibility('departments', false);
            this.clearLayerAndSource('property-sales');
            this.clearLayerAndSource('sections');

            const { handleSelectedFeatureChange } = this.props;
            handleSelectedFeatureChange(this.state);
        })().catch((err) => {
            // eslint-disable-next-line no-console
            console.log(err);
        });
    }

    private async loadTowns(departmentId: string, towns: FeaturesData<TownProperties> | null = null): Promise<void> {
        if (!this.map) {
            return;
        }

        let loadedTowns;

        if (!towns) {
            loadedTowns = await this.cadastreService.getTowns(departmentId);
        } else {
            loadedTowns = towns;
        }

        const existingSource = this.map.getSource('towns') as GeoJSONSource | undefined;

        if (existingSource) {
            this.clearLayerAndSource('towns');
        }

        this.map.addSource('towns', {
            type: 'geojson',
            data: loadedTowns.geojson,
        });

        const houseMinMax = this.getMinMaxPropertyValues(loadedTowns.geojson, '1');
        const appartmentMinMax = this.getMinMaxPropertyValues(loadedTowns.geojson, '2');

        const { department } = this.state;

        if (department?.id) {
            this.setState({
                department: {
                    ...department,
                    averageValues: loadedTowns.averageValues,
                    minValues: {
                        1: houseMinMax[0],
                        2: appartmentMinMax[0],
                    },
                    maxValues: {
                        1: houseMinMax[1],
                        2: appartmentMinMax[1],
                    },
                },
                townsBounds: loadedTowns.geojson.bbox ? this.boundingBoxToLatLngBounds(loadedTowns.geojson.bbox) : null,
            });
        }

        this.addOutlineLayer('towns');
        this.addClickableLayer('towns');
        this.addPropertyValuesLayer('towns', houseMinMax[0], houseMinMax[1], loadedTowns.averageValues[1]);
    }

    private onTownClick(event: MapMouseEvent): void {
        if (!this.map) {
            return;
        }

        const feature = event.features?.[0];

        if (!feature) {
            return;
        }

        this.fitToBoundingBox(bbox(feature.geometry));
        const properties = feature.properties as MapBoxProperties;

        (async (): Promise<void> => {
            if (!this.map) {
                return;
            }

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
                section: null,
            });

            this.map.setFilter('towns-clickable', ['!=', 'id', properties.id]);
            this.map.setFilter('towns-outline', ['!=', 'id', properties.id]);

            const { setLoading } = this.props;
            setLoading(true);
            await this.loadSections(properties.id);
            setLoading(false);

            this.setLayerVisibility('towns', false);
            this.clearLayerAndSource('property-sales');

            const { handleSelectedFeatureChange } = this.props;
            handleSelectedFeatureChange(this.state);
        })().catch((err) => {
            // eslint-disable-next-line no-console
            console.log(err);
        });
    }

    private async loadSections(townId: string, sections: FeaturesData<SectionProperties> | null = null): Promise<void> {
        if (!this.map) {
            return;
        }

        let loadedSections;

        if (!sections) {
            loadedSections = await this.cadastreService.getSections(townId);
        } else {
            loadedSections = sections;
        }

        const existingSource = this.map.getSource('sections') as GeoJSONSource | undefined;

        if (existingSource) {
            this.clearLayerAndSource('sections');
        }

        this.clearLayerAndSource('property-sales');

        this.map.addSource('sections', {
            type: 'geojson',
            data: loadedSections.geojson,
        });

        const houseMinMax = this.getMinMaxPropertyValues(loadedSections.geojson, '1');
        const appartmentMinMax = this.getMinMaxPropertyValues(loadedSections.geojson, '2');

        const { town } = this.state;

        if (town?.id) {
            this.setState({
                town: {
                    ...town,
                    averageValues: loadedSections.averageValues,
                    minValues: {
                        1: houseMinMax[0],
                        2: appartmentMinMax[0],
                    },
                    maxValues: {
                        1: houseMinMax[1],
                        2: appartmentMinMax[1],
                    },
                },
            });
        }

        this.addOutlineLayer('sections');
        this.addClickableLayer('sections');
        this.addPropertyValuesLayer('sections', houseMinMax[0], houseMinMax[1], loadedSections.averageValues[1]);
    }

    private onSectionClick(event: MapMouseEvent): void {
        if (!this.map) {
            return;
        }

        const feature = event.features?.[0];

        if (!feature) {
            return;
        }

        this.fitToBoundingBox(bbox(feature.geometry));
        const properties = feature.properties as MapBoxProperties;

        this.setState({
            section: {
                ...properties,
                averageValues: JSON.parse(properties.averageValues) as AverageValueProperties['averageValues'],
                minValues: null,
                maxValues: null,
            },
        });

        const filter = ['!=', 'id', properties.id];
        this.map.setFilter('sections', filter);
        this.map.setFilter('sections-clickable', filter);

        this.clearLayerAndSource('property-sales');

        (async (): Promise<void> => {
            const { setLoading } = this.props;
            setLoading(true);
            await this.loadSales(properties.id);
            setLoading(false);

            const { handleSelectedFeatureChange } = this.props;
            handleSelectedFeatureChange(this.state);
        })().catch((err) => {
            // eslint-disable-next-line no-console
            console.log(err);
        });
    }

    private displaySalePopup(e: MapMouseEvent): void {
        if (!this.map || !e.features?.length || !e.features[0].properties) {
            return;
        }

        const { coordinates } = e.features[0].geometry as Point;
        const { properties } = e.features[0];

        this.map.getCanvas().style.cursor = 'pointer';

        const HTML = `
            <div class="sale-popup">
                <div class="heading">
                    <span>${properties.streetNumber} ${properties.streetName}</span>
                    <small>${properties.postCode}</small>
                </div>

                <div class="content">
                    <div class="property-values">
                        <div class="item">
                            <span class="material-icons">chair</span>
                            ${properties.roomCount} pièce(s)
                        </div>

                        <div class="item">
                            <span class="material-icons">square_foot</span>
                            <div>${properties.buildingSurfaceArea} m<sup>2</sup></div>
                        </div>

                        <div class="item">
                            <span class="material-icons">park</span>
                            <div>${properties.landSurfaceArea} m<sup>2</sup></div>
                        </div>
                    </div>

                    <div class="sale-values">
                        ${this.numberFormat.format(properties.value)} €
                        <small>${formatDate(new Date(properties.date))}</small>
                    </div>
                </div>
            </div>
        `;

        const { propertySalePopup } = this.state;
        propertySalePopup?.remove();

        const popup = new Popup({
            closeButton: false,
            closeOnClick: false,
            maxWidth: 'none',
            offset: 30,
        }).setLngLat(coordinates as LngLatLike)
            .setHTML(HTML)
            .addTo(this.map);

        this.setState({ propertySalePopup: popup });
    }

    private async loadSales(sectionId: string): Promise<void> {
        if (!this.map) {
            return;
        }

        const sales = await this.cadastreService.getSales(sectionId);

        this.map.addSource('property-sales', {
            type: 'geojson',
            data: sales,
        });

        this.map.addLayer({
            id: 'property-sales',
            type: 'symbol',
            source: 'property-sales',
            layout: {
                'icon-image': [
                    'match',
                    ['get', 'type'],
                    1,
                    'marker-house',
                    'marker-apartment',
                ],
            },
        });
    }

    private setLayerVisibility(id: string, isVisible: boolean): boolean {
        if (!this.map) {
            return false;
        }

        if (this.map.getLayer(id) as mapbox.AnyLayer | undefined) {
            this.map.setLayoutProperty(id, 'visibility', isVisible ? 'visible' : 'none');
            return true;
        }

        return false;
    }

    // eslint-disable-next-line react/no-unused-class-component-methods
    public async zoomToParentCollection(level: number): Promise<void> {
        if (!this.map) {
            return;
        }

        const {
            region, department, regionsBounds, departmentsBounds, townsBounds,
        } = this.state;
        const { handleSelectedFeatureChange } = this.props;

        if (level <= 2) {
            this.clearLayerAndSource('sections');
            this.clearLayerAndSource('property-sales');
        }

        if (level <= 1) {
            this.clearLayerAndSource('towns');
        }

        if (level === 0) {
            this.setState({
                region: null,
                department: null,
                town: null,
                section: null,
            });

            this.clearLayerAndSource('departments');

            if (this.setLayerVisibility('regions', true)) {
                this.map.setFilter('regions-clickable', null);
                this.map.setFilter('regions-outline', null);
            } else {
                await this.loadRegions();
            }

            this.map.fitBounds(regionsBounds);
        } else if (level === 1 && region?.id) {
            this.setState({
                department: null,
                town: null,
                section: null,
            });

            if (this.setLayerVisibility('departments', true)) {
                this.map.setFilter('departments-clickable', null);
                this.map.setFilter('departments-outline', null);
            } else {
                await this.loadDepartments(region.id);
            }

            if (departmentsBounds) {
                this.map.fitBounds(departmentsBounds);
            }
        } else if (level === 2 && department?.id) {
            this.setState({
                town: null,
                section: null,
            });

            if (this.setLayerVisibility('towns', true)) {
                this.map.setFilter('towns-clickable', null);
                this.map.setFilter('towns-outline', null);
            } else {
                await this.loadTowns(department.id);
            }

            if (townsBounds) {
                this.map.fitBounds(townsBounds);
            }
        }

        setTimeout(() => {
            handleSelectedFeatureChange(this.state);
        });
    }

    private async getPlaceFromCoordinates(coordinates: Coordinates): Promise<PlaceProperties | null> {
        const places = await this.placeService.getPlacesAtCoordinates(coordinates);

        if (places.length === 0) {
            return null;
        }

        places.sort((a, b) => ((a.type < b.type) ? 1 : -1));

        return places[0];
    }

    // eslint-disable-next-line react/no-unused-class-component-methods
    public async moveToPlace(place: PlaceProperties): Promise<void> {
        if (!this.map) {
            return;
        }

        const { setLoading } = this.props;
        setLoading(true);

        switch (place.type) {
        case PlaceType.REGION: {
            const departments = await this.cadastreService.getDepartments(place.id);

            if (departments.geojson.bbox) {
                this.setLayerVisibility('regions', false);
                this.clearLayerAndSource('sections');
                this.clearLayerAndSource('towns');

                this.fitToBoundingBox(departments.geojson.bbox);
                await this.loadDepartments(place.id, departments);

                this.map.setFilter('regions-clickable', ['!=', 'id', place.id]);

                const houseMinMax = this.getMinMaxPropertyValues(departments.geojson, '1');
                const appartmentMinMax = this.getMinMaxPropertyValues(departments.geojson, '2');

                this.setState({
                    region: {
                        id: place.id,
                        name: place.name,
                        averageValues: departments.averageValues,
                        minValues: {
                            1: houseMinMax[0],
                            2: appartmentMinMax[0],
                        },
                        maxValues: {
                            1: houseMinMax[1],
                            2: appartmentMinMax[1],
                        },
                    },
                    department: null,
                    town: null,
                    section: null,
                    departmentsBounds: this.boundingBoxToLatLngBounds(departments.geojson.bbox),
                });
            }
            break;
        }
        case PlaceType.DEPARTMENT: {
            const towns = await this.cadastreService.getTowns(place.id);

            if (towns.geojson.bbox) {
                const hierarchy = await this.placeService.getPlaceHierarchy(place.id, place.type);

                if (hierarchy.parent?.id) {
                    const departments = await this.cadastreService.getDepartments(hierarchy.parent.id);

                    this.setState({
                        region: {
                            id: hierarchy.parent.id,
                            name: hierarchy.parent.name,
                            averageValues: null,
                            minValues: null,
                            maxValues: null,
                        },
                        department: null,
                        town: null,
                        section: null,
                        departmentsBounds: departments.geojson.bbox ? this.boundingBoxToLatLngBounds(departments.geojson.bbox) : null,
                    });

                    await this.loadDepartments(hierarchy.parent.id, departments);
                }

                this.clearLayerAndSource('regions');
                this.setLayerVisibility('departments', false);
                this.clearLayerAndSource('sections');
                this.clearLayerAndSource('towns');

                this.fitToBoundingBox(towns.geojson.bbox);

                await this.loadTowns(place.id, towns);

                this.map.setFilter('departments-clickable', ['!=', 'id', place.id]);

                const houseMinMax = this.getMinMaxPropertyValues(towns.geojson, '1');
                const appartmentMinMax = this.getMinMaxPropertyValues(towns.geojson, '2');

                this.setState({
                    department: {
                        id: place.id,
                        name: place.name,
                        averageValues: towns.averageValues,
                        minValues: {
                            1: houseMinMax[0],
                            2: appartmentMinMax[0],
                        },
                        maxValues: {
                            1: houseMinMax[1],
                            2: appartmentMinMax[1],
                        },
                    },
                    town: null,
                    section: null,
                    townsBounds: this.boundingBoxToLatLngBounds(towns.geojson.bbox),
                });
            }
            break;
        }
        case PlaceType.TOWN: {
            const sections = await this.cadastreService.getSections(place.id);

            if (sections.geojson.bbox) {
                const hierarchy = await this.placeService.getPlaceHierarchy(place.id, place.type);

                if (hierarchy.parent?.parent?.id) {
                    const departments = await this.cadastreService.getDepartments(hierarchy.parent.parent.id);

                    this.setState({
                        region: {
                            id: hierarchy.parent.parent.id,
                            name: hierarchy.parent.parent.name,
                            averageValues: null,
                            minValues: null,
                            maxValues: null,
                        },
                        department: null,
                        town: null,
                        section: null,
                        departmentsBounds: departments.geojson.bbox ? this.boundingBoxToLatLngBounds(departments.geojson.bbox) : null,
                    });
                }

                if (hierarchy.parent?.id) {
                    const towns = await this.cadastreService.getTowns(hierarchy.parent.id);

                    this.setState({
                        department: {
                            id: hierarchy.parent.id,
                            name: hierarchy.parent.name,
                            averageValues: null,
                            minValues: null,
                            maxValues: null,
                        },
                        town: null,
                        section: null,
                        townsBounds: towns.geojson.bbox ? this.boundingBoxToLatLngBounds(towns.geojson.bbox) : null,
                    });

                    await this.loadTowns(hierarchy.parent.id, towns);
                }

                this.clearLayerAndSource('regions');
                this.clearLayerAndSource('departments');
                this.clearLayerAndSource('sections');
                this.setLayerVisibility('towns', false);

                this.fitToBoundingBox(sections.geojson.bbox);

                await this.loadSections(place.id, sections);

                this.map.setFilter('towns-clickable', ['!=', 'id', place.id]);

                const houseMinMax = this.getMinMaxPropertyValues(sections.geojson, '1');
                const appartmentMinMax = this.getMinMaxPropertyValues(sections.geojson, '2');

                this.setState({
                    town: {
                        id: place.id,
                        name: place.name,
                        postCode: place.postCode || '',
                        averageValues: sections.averageValues,
                        minValues: {
                            1: houseMinMax[0],
                            2: appartmentMinMax[0],
                        },
                        maxValues: {
                            1: houseMinMax[1],
                            2: appartmentMinMax[1],
                        },
                    },
                    section: null,
                });
            }
            break;
        }
        default:
            break;
        }

        setLoading(false);

        setTimeout(() => {
            const { handleSelectedFeatureChange } = this.props;
            handleSelectedFeatureChange(this.state);
        });
    }

    // eslint-disable-next-line react/no-unused-class-component-methods
    public async getEstimate(request: EstimateRequest): Promise<void> {
        if (!this.map) {
            return;
        }

        const { setLoading } = this.props;
        setLoading(true);

        const place = await this.getPlaceFromCoordinates(request.coordinates);

        if (!place) {
            return;
        }

        await this.moveToPlace(place);

        const result = await this.estimateService.getEstimate(request);

        const popup = new mapbox.Popup({
            offset: 30,
            closeButton: false,
            maxWidth: 'none',
        }).setHTML(`
            <div class="sale-popup">
                <div class="heading">Votre estimation</div>

                <div class="content">
                    <div class="property-values">
                        <div class="item">
                            <span class="material-icons">chair</span>
                            ${request.rooms} pièce(s)
                        </div>

                        <div class="item">
                            <span class="material-icons">square_foot</span>
                            <div>${request.buildingSurfaceArea} m<sup>2</sup></div>
                        </div>

                        <div class="item">
                            <span class="material-icons">park</span>
                            <div>${request.landSurfaceArea} m<sup>2</sup></div>
                        </div>
                    </div>

                    <div class="sale-values">
                        ${this.numberFormat.format(result.value)} €
                    </div>
                </div>
            </div>
        `);

        new mapbox.Marker({ color: '#32a0ff' })
            .setLngLat([request.coordinates.longitude, request.coordinates.latitude])
            .setPopup(popup)
            .addTo(this.map)
            .togglePopup();

        setLoading(false);
    }

    // eslint-disable-next-line react/no-unused-class-component-methods
    public async onGeolocate(coords: Coordinates): Promise<void> {
        if (!this.map) {
            return;
        }

        const { setLoading } = this.props;
        setLoading(true);

        const place = await this.getPlaceFromCoordinates(coords);

        if (!place) {
            return;
        }

        await this.moveToPlace(place);

        new mapbox.Marker({ color: '#32a0ff' })
            .setLngLat([coords.longitude, coords.latitude])
            .addTo(this.map);

        setLoading(false);
    }
}
