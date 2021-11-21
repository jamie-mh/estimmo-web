import React from 'react';

import './InfoBox.scss';

interface InfoBoxProps {

}

interface InfoBoxState {

}

export default class InfoBox extends React.Component<InfoBoxProps, InfoBoxState> {
    public constructor(props: InfoBoxProps) {
        super(props);
    }

    public render(): React.ReactElement {
        return (
            <div id="info-box">
                <h1>
                    Brest
                    <small>(29600)</small>
                </h1>

                <div className="breadcrumbs mb2">
                    <a href="/bretagne">Bretagne</a>
                    <a href="/finistere">Finistère</a>
                </div>

                <div className="row mb2">
                    <div className="sm-col6 value">
                        <span className="material-icons mb">house</span>
                        <div>
                            1 928 € m
                            <sup>2</sup>
                        </div>
                    </div>
                    <div className="sm-col6 value">
                        <span className="material-icons mb">apartment</span>
                        <div>
                            2 774 € m
                            <sup>2</sup>
                        </div>
                    </div>
                </div>

                <div className="scale mb" />
                <span className="left">
                    1200 € m
                    <sup>2</sup>
                </span>
                <span className="right">
                    3800 € m
                    <sup>2</sup>
                </span>
            </div>
        );
    }
}
