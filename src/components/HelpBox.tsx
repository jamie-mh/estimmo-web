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
                    Grâce à notre site, vous pouvez estimer votre bien en complétant les informations du bien à
                    estimer sur le bouton bleu se nommant &quot;Estimer mon bien&quot;.
                </p>

                <p>
                    Vous pouvez rechercher une région, département, commune ou adresse dans la barre de recherche située en haut.
                    De plus, pour tout renseignement ou question, n&apos;hésitez pas nous contacter via l&apos;onglet
                    &quot;Nous Contacter&quot; présent en haut à droite du site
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
