import React from 'react';

import Header from './Header';
import Map from './Map';

import './App.scss';

const App = function init(): React.ReactElement {
    return (
        <main>
            <Header />
            <Map />
        </main>
    );
};

export default App;
