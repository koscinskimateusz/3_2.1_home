const { useState, useEffect } = React;

const NOAA_API_BASE = 'https://www.ncei.noaa.gov/cdo-web/api/v2';
const ITEMS_PER_PAGE = 25;

const ENDPOINTS = [
    {
        name: 'Datasets',
        path: '/datasets',
        description: 'Dostępne zestawy danych klimatycznych',
        filters: ['datasetid', 'datatypeid', 'locationid', 'stationid', 'startdate', 'enddate', 'sortfield', 'sortorder'],
        required: []
    },
    {
        name: 'Data Categories',
        path: '/datacategories',
        description: 'Kategorie typów danych',
        filters: ['datasetid', 'locationid', 'stationid', 'startdate', 'enddate', 'sortfield'],
        required: []
    },
    {
        name: 'Data Types',
        path: '/datatypes',
        description: 'Specificzne typy danych',
        filters: ['datasetid', 'locationid', 'stationid', 'datacategoryid', 'startdate', 'enddate', 'sortfield'],
        required: []
    },
    {
        name: 'Location Categories',
        path: '/locationcategories',
        description: 'Kategorie lokalizacji',
        filters: ['datasetid', 'startdate', 'enddate', 'sortfield'],
        required: []
    },
    {
        name: 'Locations',
        path: '/locations',
        description: 'Dostępne lokalizacje geograficzne',
        filters: ['datasetid', 'locationcategoryid', 'datacategoryid', 'startdate', 'enddate', 'sortfield'],
        required: []
    },
    {
        name: 'Stations',
        path: '/stations',
        description: 'Stacje pomiarowe',
        filters: ['datasetid', 'locationid', 'datacategoryid', 'datatypeid', 'extent', 'startdate', 'enddate', 'sortfield'],
        required: []
    },
    {
        name: 'Data',
        path: '/data',
        description: 'Rzeczywiste dane klimatyczne',
        filters: ['datasetid', 'datatypeid', 'locationid', 'stationid', 'startdate', 'enddate', 'units', 'sortfield'],
        required: ['datasetid', 'startdate', 'enddate']
    }
];

// LoginForm Component
const LoginForm = ({ onLogin, isLoading, error }) => {
    const [token, setToken] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (token.trim()) {
            onLogin(token.trim());
        }
    };

    return (
        <div className="login-container">
            <div className="login-card">
                <h1 className="login-title">NOAA API Explorer</h1>
                <p className="login-subtitle">Uniwersalny klient do eksploracji danych klimatycznych NOAA</p>

                {error && <ErrorMessage message={error} />}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="token" className="form-label">API Token</label>
                        <input
                            id="token"
                            type="text"
                            className="form-input"
                            placeholder="Wprowadź swój token API NOAA"
                            value={token}
                            onChange={(e) => setToken(e.target.value)}
                            disabled={isLoading}
                        />
                        <p className="form-hint">
                            Pobierz token z{' '}
                            <a href="https://www.ncdc.noaa.gov/cdo-web/token" target="_blank" rel="noopener noreferrer">
                                ncdc.noaa.gov/cdo-web/token
                            </a>
                        </p>
                    </div>

                    <button type="submit" className="btn" disabled={isLoading || !token.trim()}>
                        {isLoading ? 'Logowanie...' : 'Zaloguj się'}
                    </button>
                </form>
            </div>
        </div>
    );
};

// ErrorMessage Component
const ErrorMessage = ({ message }) => {
    return (
        <div className="error-message">
            {message}
        </div>
    );
};

// LoadingSpinner Component
const LoadingSpinner = () => {
    return (
        <div className="loading-container">
            <div className="spinner"></div>
        </div>
    );
};

// EndpointSelector Component
const EndpointSelector = ({ selectedEndpoint, onEndpointChange, onFetch, isLoading }) => {
    return (
        <div className="endpoint-selector">
            <div className="form-group">
                <label htmlFor="endpoint" className="form-label">Wybierz Endpoint</label>
                <select
                    id="endpoint"
                    className="form-input"
                    value={selectedEndpoint}
                    onChange={(e) => onEndpointChange(e.target.value)}
                    disabled={isLoading}
                >
                    {ENDPOINTS.map(ep => (
                        <option key={ep.path} value={ep.path}>{ep.name} - {ep.description}</option>
                    ))}
                </select>
            </div>
            <button className="btn" onClick={onFetch} disabled={isLoading}>
                {isLoading ? 'Pobieranie...' : 'Pobierz dane'}
            </button>
        </div>
    );
};

// FilterPanel Component
const FilterPanel = ({ endpoint, filters, onFilterChange }) => {
    const endpointConfig = ENDPOINTS.find(ep => ep.path === endpoint);
    if (!endpointConfig) return null;

    return (
        <div className="filter-panel">
            <h3 className="filter-title">Filtry i Parametry</h3>
            <div className="filter-grid">
                {endpointConfig.filters.map(filterName => (
                    <div key={filterName} className="form-group">
                        <label htmlFor={filterName} className="form-label">
                            {filterName}
                            {endpointConfig.required.includes(filterName) && <span className="required"> *</span>}
                        </label>
                        <input
                            id={filterName}
                            type="text"
                            className="form-input"
                            placeholder={filterName.includes('date') ? 'YYYY-MM-DD' : `Wprowadź ${filterName}`}
                            value={filters[filterName] || ''}
                            onChange={(e) => onFilterChange(filterName, e.target.value)}
                        />
                    </div>
                ))}
                <div className="form-group">
                    <label htmlFor="limit" className="form-label">Limit (stronicowanie)</label>
                    <input
                        id="limit"
                        type="number"
                        className="form-input"
                        placeholder="25"
                        value={filters.limit || ''}
                        onChange={(e) => onFilterChange('limit', e.target.value)}
                    />
                </div>
                <div className="form-group">
                    <label htmlFor="offset" className="form-label">Offset (stronicowanie)</label>
                    <input
                        id="offset"
                        type="number"
                        className="form-input"
                        placeholder="0"
                        value={filters.offset || ''}
                        onChange={(e) => onFilterChange('offset', e.target.value)}
                    />
                </div>
            </div>
        </div>
    );
};

// DataTable Component - Dynamic table for any endpoint
const DataTable = ({ data, metadata }) => {
    if (!data || data.length === 0) {
        return (
            <div className="table-container">
                <div className="no-results">Brak wyników. Wybierz endpoint i kliknij "Pobierz dane".</div>
            </div>
        );
    }

    const columns = Object.keys(data[0]);

    return (
        <div className="table-container">
            {metadata && (
                <div className="metadata">
                    <span>Wyniki: {metadata.resultset?.count || data.length}</span>
                    {metadata.resultset?.limit && <span>Limit: {metadata.resultset.limit}</span>}
                    {metadata.resultset?.offset !== undefined && <span>Offset: {metadata.resultset.offset}</span>}
                </div>
            )}
            <div className="table-wrapper">
                <table className="stations-table">
                    <thead>
                        <tr>
                            {columns.map(col => (
                                <th key={col}>{col}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((row, index) => (
                            <tr key={index}>
                                {columns.map(col => (
                                    <td key={col}>{typeof row[col] === 'object' ? JSON.stringify(row[col]) : (row[col] || 'N/A')}</td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// RawJSON Component
const RawJSON = ({ data, url }) => {
    const [showJSON, setShowJSON] = useState(false);
    const [copied, setCopied] = useState(false);
    const [urlCopied, setUrlCopied] = useState(false);

    const copyJSON = () => {
        navigator.clipboard.writeText(JSON.stringify(data, null, 2));
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const copyURL = () => {
        navigator.clipboard.writeText(url);
        setUrlCopied(true);
        setTimeout(() => setUrlCopied(false), 2000);
    };

    if (!data) return null;

    return (
        <div className="json-viewer">
            <div className="json-header">
                <button className="btn btn-small btn-secondary" onClick={() => setShowJSON(!showJSON)}>
                    {showJSON ? 'Ukryj JSON' : 'Pokaż JSON'}
                </button>
                <button className="btn btn-small btn-secondary" onClick={copyJSON}>
                    {copied ? '✓ Skopiowano JSON' : 'Kopiuj JSON'}
                </button>
                <button className="btn btn-small btn-secondary" onClick={copyURL}>
                    {urlCopied ? '✓ Skopiowano URL' : 'Kopiuj URL'}
                </button>
            </div>
            {showJSON && (
                <pre className="json-content">{JSON.stringify(data, null, 2)}</pre>
            )}
        </div>
    );
};

// RequestCounter Component
const RequestCounter = ({ count }) => {
    return (
        <div className="request-counter">
            <span>Żądania: {count} / 10000 dziennie</span>
            <span className="counter-hint">Limit: 5 req/s, 10000/dzień</span>
        </div>
    );
};

// Main App Component
const App = () => {
    const [token, setToken] = useState(null);
    const [selectedEndpoint, setSelectedEndpoint] = useState('/datasets');
    const [filters, setFilters] = useState({});
    const [data, setData] = useState(null);
    const [metadata, setMetadata] = useState(null);
    const [rawResponse, setRawResponse] = useState(null);
    const [requestUrl, setRequestUrl] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [requestCount, setRequestCount] = useState(0);

    // Build URL with filters
    const buildURL = (endpoint, filterParams) => {
        const params = new URLSearchParams();

        Object.keys(filterParams).forEach(key => {
            if (filterParams[key]) {
                params.append(key, filterParams[key]);
            }
        });

        const url = `${NOAA_API_BASE}${endpoint}${params.toString() ? '?' + params.toString() : ''}`;
        return url;
    };

    // Validate required fields
    const validateFilters = (endpoint, filterParams) => {
        const endpointConfig = ENDPOINTS.find(ep => ep.path === endpoint);
        if (!endpointConfig) return { valid: true };

        const missing = [];
        endpointConfig.required.forEach(field => {
            if (!filterParams[field]) {
                missing.push(field);
            }
        });

        if (missing.length > 0) {
            return { valid: false, message: `Wymagane pola: ${missing.join(', ')}` };
        }

        return { valid: true };
    };

    // Fetch data from NOAA API
    const fetchData = async () => {
        setIsLoading(true);
        setError(null);

        // Validate required fields
        const validation = validateFilters(selectedEndpoint, filters);
        if (!validation.valid) {
            setError(validation.message);
            setIsLoading(false);
            return;
        }

        try {
            const url = buildURL(selectedEndpoint, filters);
            setRequestUrl(url);

            const response = await fetch(url, {
                headers: {
                    'token': token
                }
            });

            setRequestCount(prev => prev + 1);

            if (!response.ok) {
                if (response.status === 400) {
                    throw new Error('Nieprawidłowe parametry żądania. Sprawdź filtry.');
                } else if (response.status === 401) {
                    throw new Error('Nieautoryzowany. Sprawdź swój token API.');
                } else if (response.status === 429) {
                    throw new Error('Przekroczono limit żądań (5 req/s lub 10000/dzień).');
                } else {
                    throw new Error(`Błąd API: ${response.status}`);
                }
            }

            const responseData = await response.json();
            setRawResponse(responseData);

            if (responseData.results && responseData.results.length > 0) {
                setData(responseData.results);
                setMetadata(responseData.metadata || responseData);
            } else if (responseData.results && responseData.results.length === 0) {
                setData([]);
                setMetadata(responseData.metadata || responseData);
                setError('Brak wyników dla podanych filtrów.');
            } else {
                // Single object response
                setData([responseData]);
                setMetadata(null);
            }
        } catch (err) {
            if (err.message.includes('Failed to fetch')) {
                setError('Błąd sieci: Nie można połączyć się z API NOAA. Może to być spowodowane polityką CORS. Spróbuj użyć proxy CORS lub rozszerzenia przeglądarki.');
            } else {
                setError(err.message);
            }
            setData([]);
            setMetadata(null);
        } finally {
            setIsLoading(false);
        }
    };

    // Handle login
    const handleLogin = (apiToken) => {
        setToken(apiToken);
        setError(null);
    };

    // Handle logout
    const handleLogout = () => {
        setToken(null);
        setData(null);
        setMetadata(null);
        setRawResponse(null);
        setError(null);
        setFilters({});
        setRequestCount(0);
    };

    // Handle endpoint change
    const handleEndpointChange = (endpoint) => {
        setSelectedEndpoint(endpoint);
        setFilters({});
        setData(null);
        setMetadata(null);
        setRawResponse(null);
        setError(null);
    };

    // Handle filter change
    const handleFilterChange = (filterName, value) => {
        setFilters(prev => ({
            ...prev,
            [filterName]: value
        }));
    };

    // If not logged in, show login form
    if (!token) {
        return <LoginForm onLogin={handleLogin} isLoading={isLoading} error={error} />;
    }

    // If logged in, show main app
    return (
        <div className="app-container">
            <div className="header">
                <div className="header-left">
                    <h1>NOAA API Explorer</h1>
                    <p>Uniwersalny klient do eksploracji danych klimatycznych</p>
                </div>
                <div className="header-right">
                    <RequestCounter count={requestCount} />
                    <button className="btn btn-small" onClick={handleLogout}>
                        Wyloguj się
                    </button>
                </div>
            </div>

            <div className="main-content">
                <EndpointSelector
                    selectedEndpoint={selectedEndpoint}
                    onEndpointChange={handleEndpointChange}
                    onFetch={fetchData}
                    isLoading={isLoading}
                />

                <FilterPanel
                    endpoint={selectedEndpoint}
                    filters={filters}
                    onFilterChange={handleFilterChange}
                />

                {error && <ErrorMessage message={error} />}

                {isLoading ? (
                    <LoadingSpinner />
                ) : (
                    <>
                        {rawResponse && (
                            <RawJSON data={rawResponse} url={requestUrl} />
                        )}

                        <DataTable data={data} metadata={metadata} />
                    </>
                )}
            </div>

            <div className="footer">
                <p>
                    Dokumentacja API:{' '}
                    <a href="https://www.ncei.noaa.gov/cdo-web/webservices/v2" target="_blank" rel="noopener noreferrer">
                        ncei.noaa.gov/cdo-web/webservices/v2
                    </a>
                </p>
            </div>
        </div>
    );
};

// Render the app
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);