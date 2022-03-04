import React from 'react';

import { MapFilter } from '../data/mapFilter';
import { PropertyType } from '../data/propertyType';

import './Filter.scss';

interface FilterProps {
    onChange: (filter: MapFilter) => void;
}

interface FilterState {
    filter: MapFilter;
}

export default class Filter extends React.Component<FilterProps, FilterState> {
    public constructor(props: FilterProps) {
        super(props);

        this.state = {
            filter: {
                type: null,
                year: null,
            },
        };
    }

    public render(): React.ReactElement | null {
        const { filter } = this.state;
        const { onChange } = this.props;

        return (
            <div id="filter">
                <form className="row">
                    <div className="sm-col6">
                        <select
                            value={filter.type ?? ''}
                            onChange={(e): void => {
                                switch (e.target.value) {
                                case '1': filter.type = PropertyType.HOUSE; break;
                                case '2': filter.type = PropertyType.APARTMENT; break;
                                default: filter.type = null; break;
                                }

                                this.setState({ filter });
                                onChange(filter);
                            }}
                        >
                            <option value="">Tous les types</option>
                            <option value="1">Maisons</option>
                            <option value="2">Appartements</option>
                        </select>
                    </div>
                    <div className="sm-col6">
                        <select
                            value={filter.year ?? ''}
                            onChange={(e): void => {
                                if (e.target.value === '') {
                                    filter.year = null;
                                } else {
                                    filter.year = parseInt(e.target.value, 10);
                                }

                                this.setState({ filter });
                                onChange(filter);
                            }}
                        >
                            <option value="">Toutes les années</option>
                            <option value="2016">2016</option>
                            <option value="2017">2017</option>
                            <option value="2018">2018</option>
                            <option value="2019">2019</option>
                            <option value="2020">2020</option>
                            <option value="2021">2021</option>
                        </select>
                    </div>
                </form>
            </div>
        );
    }
}
