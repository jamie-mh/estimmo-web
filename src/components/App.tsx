import React from 'react';

import AboutModal from './AboutModal';
import Header from './Header';
import InfoBox from './InfoBox';
import Map from './Map';

import './App.scss';

interface AppProps {

}

interface AppState {
    isAboutModalOpen: boolean;
}

export default class App extends React.Component<AppProps, AppState> {
    public constructor(props: AppProps) {
        super(props);
        this.state = {
            isAboutModalOpen: false,
        };
    }

    public render(): React.ReactElement {
        const { isAboutModalOpen } = this.state;

        return (
            <main>
                <Header onEstimateClick={(): void => { }} onAboutClick={(): void => { this.openAboutModal(); }} onContactClick={(): void => { }} />
                <Map />
                <InfoBox />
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
}
