import React from 'react';

import AboutModal from './AboutModal';
import EstimateModal from './EstimateModal';
import Header from './Header';
import InfoBox from './InfoBox';
import Map from './Map';

import './App.scss';

interface AppProps {

}

interface AppState {
    isEstimateModalOpen: boolean;
    isAboutModalOpen: boolean;
}

export default class App extends React.Component<AppProps, AppState> {
    public constructor(props: AppProps) {
        super(props);
        this.state = {
            isEstimateModalOpen: false,
            isAboutModalOpen: false,
        };
    }

    public render(): React.ReactElement {
        const { isEstimateModalOpen, isAboutModalOpen } = this.state;

        return (
            <main>
                <Header
                    onEstimateClick={(): void => { this.setEstimateModalOpen(true); }}
                    onAboutClick={(): void => { this.setAboutModalOpen(true); }}
                    onContactClick={(): void => { }}
                />
                <Map />
                <InfoBox />
                { isEstimateModalOpen && <EstimateModal onClose={(): void => { this.setEstimateModalOpen(false); }} />}
                { isAboutModalOpen && <AboutModal onClose={(): void => { this.setAboutModalOpen(false); }} />}
            </main>
        );
    }

    private setEstimateModalOpen(isOpen: boolean): void {
        this.setState({
            isEstimateModalOpen: isOpen,
        });
    }

    private setAboutModalOpen(isOpen: boolean): void {
        this.setState({
            isAboutModalOpen: isOpen,
        });
    }
}
