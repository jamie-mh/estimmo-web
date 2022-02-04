import React from 'react';

import './Header.scss';

interface HeaderProps {
    onEstimateClick: () => void;
    onAboutClick: () => void;
    onContactClick: () => void;
}

interface HeaderState {
    isNavOpen: boolean;
}

export default class Header extends React.Component<HeaderProps, HeaderState> {
    public constructor(props: HeaderProps) {
        super(props);
        this.state = {
            isNavOpen: false,
        };
    }

    private toggleNav(): void {
        this.setState((prev) => ({
            isNavOpen: !prev.isNavOpen,
        }));
    }

    public render(): React.ReactElement {
        const { isNavOpen } = this.state;
        const {
            onEstimateClick,
            onAboutClick,
            onContactClick,
        } = this.props;

        return (
            <header id="head" className="sm-pr md-pl3 md-pr3">
                <button type="button" onClick={this.toggleNav.bind(this)} id="open-nav">
                    <span className="material-icons">menu</span>
                </button>

                <div id="logo" className="sm-mr2 md-mr3">
                    <img src="img/logo.svg" alt="Estimmo" />
                </div>

                <div id="search" className="md-mr2">
                    <input type="text" placeholder="&#xe8b6;&nbsp;&nbsp;Rechercher par adresse, départment ou commune..." />
                </div>

                <nav id="nav" className={isNavOpen ? 'visible' : ''}>
                    <button type="button" onClick={this.toggleNav.bind(this)} id="close-nav">Fermer</button>

                    <ul>
                        <li><a href="#about" onClick={(): void => { onAboutClick(); }}>À Propos</a></li>
                        <li><a href="#contact" onClick={(): void => { onContactClick(); }}>Nous Contacter</a></li>
                    </ul>

                    <button type="button" className="button primary sm-ml sm-mt md-mr2" onClick={(): void => { onEstimateClick(); }}>
                        Estimer mon bien
                    </button>
                </nav>
            </header>
        );
    }
}
