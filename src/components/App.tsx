import React from 'react';

import Header from './Header';
import InfoBox from './InfoBox';
import Map from './Map';

import './App.scss';

const App = function init(): React.ReactElement {
    return (
        <main>
            <Header />
            <Map />
            <InfoBox />
        </main>
    );
};

export default App;
