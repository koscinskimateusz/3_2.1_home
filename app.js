const { useState, useEffect } = React;

const NOAA_API_BASE = 'https://www.ncei.noaa.gov/cdo-web/api/v2';
const ITEMS_PER_PAGE = 50;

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
        <h1 className="login-title">NOAA Climate Stations</h1>
        <p className="login-subtitle">Enter your API token to access station data</p>
        
        {error && <ErrorMessage message={error} />}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="token" className="form-label">API Token</label>
            <input
              id="token"
              type="text"
              className="form-input"
              placeholder="Enter your NOAA API token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              disabled={isLoading}
            />
            <p className="form-hint">
              Get your token from{' '}
              <a href="https://www.ncdc.noaa.gov/cdo-web/token" target="_blank" rel="noopener noreferrer">
                https://www.ncdc.noaa.gov/cdo-web/token
              </a>
            </p>
          </div>
          
          <button type="submit" className="btn" disabled={isLoading || !token.trim()}>
            {isLoading ? 'Signing In...' : 'Sign In'}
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

// SearchBar Component
const SearchBar = ({ searchTerm, onSearchChange }) => {
  return (
    <div className="search-bar">
      <input
        type="text"
        className="search-input"
        placeholder="Search by Station ID or Name..."
        value={searchTerm}
        onChange={(e) => onSearchChange(e.target.value)}
      />
    </div>
  );
};

// StationsTable Component
const StationsTable = ({ stations, sortConfig, onSort }) => {
  const getSortIndicator = (column) => {
    if (sortConfig.column !== column) {
      return <span className="sort-indicator">⇅</span>;
    }
    return sortConfig.direction === 'asc' 
      ? <span className="sort-indicator">↑</span> 
      : <span className="sort-indicator">↓</span>;
  };

  if (stations.length === 0) {
    return (
      <div className="table-container">
        <div className="no-results">No stations found matching your search.</div>
      </div>
    );
  }

  return (
    <div className="table-container">
      <div className="table-wrapper">
        <table className="stations-table">
          <thead>
            <tr>
              <th onClick={() => onSort('id')}>
                Station ID {getSortIndicator('id')}
              </th>
              <th onClick={() => onSort('name')}>
                Name {getSortIndicator('name')}
              </th>
              <th onClick={() => onSort('latitude')}>
                Latitude {getSortIndicator('latitude')}
              </th>
              <th onClick={() => onSort('longitude')}>
                Longitude {getSortIndicator('longitude')}
              </th>
            </tr>
          </thead>
          <tbody>
            {stations.map((station, index) => (
              <tr key={station.id + index}>
                <td>{station.id}</td>
                <td>{station.name}</td>
                <td>{station.latitude ? station.latitude.toFixed(4) : 'N/A'}</td>
                <td>{station.longitude ? station.longitude.toFixed(4) : 'N/A'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Pagination Component
const Pagination = ({ currentPage, totalItems, itemsPerPage, onPageChange }) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  return (
    <div className="pagination">
      <div className="pagination-info">
        Showing {startItem}-{endItem} of {totalItems} stations
      </div>
      <div className="pagination-controls">
        <button
          className="pagination-btn"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
        >
          Previous
        </button>
        <button
          className="pagination-btn"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
        >
          Next
        </button>
      </div>
    </div>
  );
};

// Main App Component
const App = () => {
  const [token, setToken] = useState(null);
  const [stations, setStations] = useState([]);
  const [filteredStations, setFilteredStations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState({ column: 'id', direction: 'asc' });

  // Fetch stations from NOAA API
  const fetchStations = async (apiToken) => {
    setIsLoading(true);
    setError(null);

    try {
      // Fetch multiple pages to get more stations
      const limit = 1000;
      const response = await fetch(`${NOAA_API_BASE}/stations?limit=${limit}`, {
        headers: {
          'token': apiToken
        }
      });

      if (!response.ok) {
        if (response.status === 400) {
          throw new Error('Invalid API token. Please check your token and try again.');
        } else if (response.status === 401) {
          throw new Error('Unauthorized. Please check your API token.');
        } else {
          throw new Error(`API error: ${response.status}. Please try again.`);
        }
      }

      const data = await response.json();
      
      if (data.results && data.results.length > 0) {
        setStations(data.results);
        setFilteredStations(data.results);
      } else {
        throw new Error('No stations data available.');
      }
    } catch (err) {
      if (err.message.includes('Failed to fetch')) {
        setError('Network error: Unable to connect to NOAA API. This may be due to CORS policy. Please ensure your token is valid.');
      } else {
        setError(err.message);
      }
      setStations([]);
      setFilteredStations([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle login
  const handleLogin = async (apiToken) => {
    setToken(apiToken);
    await fetchStations(apiToken);
  };

  // Handle logout
  const handleLogout = () => {
    setToken(null);
    setStations([]);
    setFilteredStations([]);
    setError(null);
    setSearchTerm('');
    setCurrentPage(1);
  };

  // Handle search
  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredStations(stations);
    } else {
      const filtered = stations.filter(station => 
        station.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        station.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredStations(filtered);
    }
    setCurrentPage(1);
  }, [searchTerm, stations]);

  // Handle sorting
  const handleSort = (column) => {
    let direction = 'asc';
    if (sortConfig.column === column && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    
    const sorted = [...filteredStations].sort((a, b) => {
      let aVal = a[column];
      let bVal = b[column];
      
      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }
      
      if (aVal < bVal) return direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return direction === 'asc' ? 1 : -1;
      return 0;
    });
    
    setFilteredStations(sorted);
    setSortConfig({ column, direction });
  };

  // Pagination logic
  const indexOfLastStation = currentPage * ITEMS_PER_PAGE;
  const indexOfFirstStation = indexOfLastStation - ITEMS_PER_PAGE;
  const currentStations = filteredStations.slice(indexOfFirstStation, indexOfLastStation);

  // If not logged in, show login form
  if (!token) {
    return <LoginForm onLogin={handleLogin} isLoading={isLoading} error={error} />;
  }

  // If logged in, show main app
  return (
    <div className="app-container">
      <div className="header">
        <div className="header-left">
          <h1>NOAA Climate Stations</h1>
          <p>{filteredStations.length} stations available</p>
        </div>
        <div className="header-right">
          <button className="btn btn-small btn-secondary" onClick={() => fetchStations(token)} disabled={isLoading}>
            Refresh Data
          </button>
          <button className="btn btn-small" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </div>

      {error && <ErrorMessage message={error} />}

      {isLoading ? (
        <LoadingSpinner />
      ) : (
        <>
          <SearchBar searchTerm={searchTerm} onSearchChange={setSearchTerm} />
          
          <StationsTable 
            stations={currentStations} 
            sortConfig={sortConfig}
            onSort={handleSort}
          />
          
          {filteredStations.length > 0 && (
            <Pagination
              currentPage={currentPage}
              totalItems={filteredStations.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setCurrentPage}
            />
          )}
        </>
      )}
    </div>
  );
};

// Render the app
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);