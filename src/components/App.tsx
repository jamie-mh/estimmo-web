import React from 'react';

import { SelectedFeature } from '../data/featureProperties';
import AboutModal from './AboutModal';
import Header from './Header';
import InfoBox from './InfoBox';
import Map from './Map';

import './App.scss';

interface AppProps {

}

interface AppState {
    isAboutModalOpen: boolean;
    selectedFeatures: SelectedFeature;
}

export default class App extends React.Component<AppProps, AppState> {
    private mapRef: React.RefObject<Map>;

    public constructor(props: AppProps) {
        super(props);
        this.state = {
            isAboutModalOpen: false,
            selectedFeatures: {
                country: null,
                region: null,
                department: null,
                town: null,
                section: null,
            },
        };
        this.mapRef = React.createRef();
    }

    public render(): React.ReactElement {
        const { isAboutModalOpen, selectedFeatures } = this.state;

        return (
            <main>
                <Header onEstimateClick={(): void => { }} onAboutClick={(): void => { this.openAboutModal(); }} onContactClick={(): void => { }} />
                <Map ref={this.mapRef} handleSelectedFeatureChange={(sf: SelectedFeature): void => { this.parentHandleSelectedFeatureChange(sf); }} />
                <InfoBox
                    zoomToParentCollection={(level: number): void => { this.parentZoomToParentCollection(level); }}
                    selectedFeatures={selectedFeatures}
                />
                { isAboutModalOpen && <AboutModal onClose={(): void => { this.closeAboutModal(); }} />}
            </main>
        );
    }

    private openAboutModal(): void {
        this.setState({
            isAboutModalOpen: true,
        });
    }

    private closeAboutModal(): void {
        this.setState({
            isAboutModalOpen: false,
        });
    }

    private parentHandleSelectedFeatureChange(selectedFeatures: SelectedFeature): void {
        this.setState({
            selectedFeatures,
        });
    }

    private parentZoomToParentCollection(level: number): void {
        this.mapRef.current?.zoomToParentCollection(level);
    }
}
