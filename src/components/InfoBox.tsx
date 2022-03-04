import React from 'react';

import { SelectedFeature } from '../data/featureProperties';
import { MapFilter } from '../data/mapFilter';
import { PropertyType } from '../data/propertyType';
import './InfoBox.scss';

interface InfoBoxProps {
    selectedFeatures: SelectedFeature;
    zoomToParentCollection: (level: number) => Promise<void>;
    filter: MapFilter;
}

interface InfoBoxState {

}

export default class InfoBox extends React.Component<InfoBoxProps, InfoBoxState> {
    private numberFormat = new Intl.NumberFormat('fr-FR');

    public constructor(props: InfoBoxProps) {
        super(props);
    }

    private async handleZoomToParentCollectionClick(level: number): Promise<void> {
        const { zoomToParentCollection } = this.props;
        await zoomToParentCollection(level);
    }

    public render(): React.ReactElement | null {
        const { selectedFeatures } = this.props;
        const currentFeature = selectedFeatures.town
            || selectedFeatures.department
            || selectedFeatures.region
            || selectedFeatures.country;

        if (!currentFeature) {
            return null;
        }

        let currentAverageValues = currentFeature.averageValues || null;
        let currentValueStats = currentFeature.valueStats || null;

        if (selectedFeatures.section) {
            currentAverageValues = selectedFeatures.section.averageValues || null;
            currentValueStats = selectedFeatures.town?.valueStats || null;
        }

        return (
            <div id="info-box">
                <div className="name">
                    {selectedFeatures.section ? selectedFeatures.town?.name : currentFeature.name}
                    {selectedFeatures.section?.id || selectedFeatures.town?.id || selectedFeatures.department?.id ? (
                        <small>
                            (
                            {selectedFeatures.section?.id || selectedFeatures.town?.postCode || selectedFeatures.department?.id}
                            )
                        </small>
                    ) : ''}
                </div>

                <div className="breadcrumbs">
                    {selectedFeatures.region
                        ? (
                            <button
                                type="button"
                                className="link"
                                onClick={async (): Promise<void> => { await this.handleZoomToParentCollectionClick(0); }}
                            >
                                France
                            </button>
                        ) : ''}
                    {selectedFeatures.department
                        ? (
                            <button
                                type="button"
                                className="link"
                                onClick={async (): Promise<void> => { await this.handleZoomToParentCollectionClick(1); }}
                            >
                                {selectedFeatures.region?.name}
                            </button>
                        ) : ''}
                    {selectedFeatures.town
                        ? (
                            <button
                                type="button"
                                className="link"
                                onClick={async (): Promise<void> => { await this.handleZoomToParentCollectionClick(2); }}
                            >
                                {selectedFeatures.department?.name}
                            </button>
                        ) : ''}
                </div>

                <div className="row mt mb md-mt2 md-mb2">
                    {currentAverageValues && currentAverageValues['1']
                        ? (
                            <div className="sm-col6 value">
                                <span className="material-icons mb">house</span>
                                <div>
                                    {(this.numberFormat.format(Math.round(currentAverageValues['1'])))}
                                    € m
                                    <sup>2</sup>
                                </div>
                            </div>
                        )
                        : ''}
                    {currentAverageValues && currentAverageValues['2']
                        ? (
                            <div className="sm-col6 value">
                                <span className="material-icons mb">apartment</span>
                                <div>
                                    {(this.numberFormat.format(Math.round(currentAverageValues['2'])))}
                                    € m
                                    <sup>2</sup>
                                </div>
                            </div>
                        )
                        : ''}
                </div>

                <div className="scale mb" />
                <span className="left">
                    {
                        (currentValueStats
                        && currentValueStats[PropertyType.HOUSE][0]
                            ? this.numberFormat.format(Math.round(currentValueStats[PropertyType.HOUSE][0])) : 0)
                    }
                    € m
                    <sup>2</sup>
                </span>
                <span className="right">
                    {
                        (currentValueStats
                        && currentValueStats[PropertyType.HOUSE][1]
                            ? this.numberFormat.format(Math.round(currentValueStats[PropertyType.HOUSE][1])) : 0)
                    }
                    € m
                    <sup>2</sup>
                </span>
            </div>
        );
    }
}
