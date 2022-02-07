import React from 'react';

import './HelpBox.scss';

interface HelpBoxProps {

}

interface HelpBoxState {
    shouldNotShow: boolean;
}

export default class HelpBox extends React.Component<HelpBoxProps, HelpBoxState> {
    public constructor(props: HelpBoxProps) {
        super(props);
        this.state = {
            shouldNotShow: window.localStorage.getItem('helpBoxDismissed') !== null,
        };
    }

    public render(): React.ReactElement | null {
        const { shouldNotShow } = this.state;

        if (shouldNotShow) {
            return null;
        }

        return (
            <div id="help-box">
                <h2>Bienvenue sur Estimmo</h2>
                <p>
                    Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent tincidunt mattis enim in aliquam.
                    Duis porttitor augue dui, ac convallis ligula ultricies ut.
                </p>
                <p>
                    Sed iaculis dui congue massa faucibus sodales nec at lectus. Fusce consequat lacinia sapien quis
                    accumsan. Curabitur ornare tellus eget justo iaculis. Donec in dui non lorem ultrices hendrerit sed
                    sit amet ex.
                </p>
                <button type="button" className="button right" onClick={(): void => { this.dismiss(); }}>
                    <span className="material-icons">close</span>
                    Ne plus afficher
                </button>
            </div>
        );
    }

    private dismiss(): void {
        window.localStorage.setItem('helpBoxDismissed', '1');
        this.setState({
            shouldNotShow: true,
        });
    }
}
