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
    }

    public render(): React.ReactElement {
        const { isAboutModalOpen, selectedFeatures } = this.state;

        return (
            <main>
                <Header onEstimateClick={(): void => { }} onAboutClick={(): void => { this.openAboutModal(); }} onContactClick={(): void => { }} />
                <Map handleSelectedFeatureChange={(sf: SelectedFeature): void => { this.parentHandleSelectedFeatureChange(sf); }} />
                <InfoBox selectedFeatures={selectedFeatures} />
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
}
