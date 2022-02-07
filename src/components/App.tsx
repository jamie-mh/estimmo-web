import React from 'react';

import AboutModal from './AboutModal';
import ContactModal from './ContactModal';
import EstimateModal from './EstimateModal';
import Header from './Header';
import HelpBox from './HelpBox';
import InfoBox from './InfoBox';
import Map from './Map';

import './App.scss';

interface AppProps {

}

interface AppState {
    isEstimateModalOpen: boolean;
    isAboutModalOpen: boolean;
    isContactModalOpen: boolean;
}

export default class App extends React.Component<AppProps, AppState> {
    public constructor(props: AppProps) {
        super(props);
        this.state = {
            isEstimateModalOpen: false,
            isAboutModalOpen: false,
            isContactModalOpen: false,
        };
    }

    public render(): React.ReactElement {
        const { isEstimateModalOpen, isAboutModalOpen, isContactModalOpen } = this.state;

        return (
            <main>
                <Header
                    onEstimateClick={(): void => { this.setEstimateModalOpen(true); }}
                    onAboutClick={(): void => { this.setAboutModalOpen(true); }}
                    onContactClick={(): void => { this.setContactModalOpen(true); }}
                />
                <Map />
                <InfoBox />
                <HelpBox />
                { isEstimateModalOpen && <EstimateModal onClose={(): void => { this.setEstimateModalOpen(false); }} />}
                { isAboutModalOpen && <AboutModal onClose={(): void => { this.setAboutModalOpen(false); }} />}
                { isContactModalOpen && <ContactModal onClose={(): void => { this.setContactModalOpen(false); }} />}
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

    private setContactModalOpen(isOpen: boolean): void {
        this.setState({
            isContactModalOpen: isOpen,
        });
    }
}
