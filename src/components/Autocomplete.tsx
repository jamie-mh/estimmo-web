import React, { ChangeEvent } from 'react';
import { debounce } from 'ts-debounce';

import { AutocompleteSuggestion } from '../data/autocompleteSuggestion';
import './Autocomplete.scss';

interface AutocompleteProps {
    placeholder: string;
    suggestions: AutocompleteSuggestion[];
    disabled?: boolean;
    onSearchUpdate: (search: string) => void;
    onSuggestionClick: (suggestionValue: string | number) => void;
}

interface AutocompleteState {
    search: string;
}

export default class Autocomplete extends React.Component<AutocompleteProps, AutocompleteState> {
    public constructor(props: AutocompleteProps) {
        super(props);
        this.state = {
            search: '',
        };
    }

    public render(): React.ReactElement {
        const {
            placeholder,
            suggestions,
            disabled,
        } = this.props;
        const { search } = this.state;

        const suggestionItems = suggestions.map(
            (suggestion): React.ReactElement => (
                <div
                    className="item"
                    role="button"
                    tabIndex={0}
                    key={suggestion.value}
                    onClick={(): void => { this.onSuggestionClick(suggestion); }}
                    onKeyDown={(event): void => { if (event.key === 'Enter') { this.onSuggestionClick(suggestion); } }}
                >
                    {suggestion.label}
                    {suggestion.subLabel && <small className="sub-label">{suggestion.subLabel}</small>}
                </div>
            ),
        );

        return (
            <div className="autocomplete">
                <input
                    id="estimate-address"
                    type="text"
                    placeholder={placeholder}
                    value={search}
                    className={suggestions.length > 0 ? 'has-suggestions' : ''}
                    disabled={disabled}
                    onChange={async (event): Promise<void> => this.onSearchChanged(event)}
                />
                <div className="suggestions">
                    {suggestionItems}
                </div>
            </div>
        );
    }

    private debounceSearch = debounce((): void => {
        const { search } = this.state;

        if (search === '') {
            return;
        }

        const { onSearchUpdate } = this.props;
        onSearchUpdate(search);
    }, 500);

    private async onSearchChanged(event: ChangeEvent<HTMLInputElement>): Promise<void> {
        this.setState({
            search: event.target.value,
        });

        await this.debounceSearch();
    }

    private onSuggestionClick(suggestion: AutocompleteSuggestion): void {
        this.setState({
            search: suggestion.label,
        });

        const { onSuggestionClick } = this.props;
        onSuggestionClick(suggestion.value);
    }
}
