import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import { missingConfigKeys } from './services/firebaseConfig';
import ConfigError from './components/ConfigError';

const root = ReactDOM.createRoot(document.getElementById('root'));

if (missingConfigKeys.length > 0) {
  // Show a setup message instead of a blank screen when .env is incomplete.
  root.render(<ConfigError missingKeys={missingConfigKeys} />);
} else {
  // Load the app (and Firebase) only once the config is known to be present.
  import('./App.jsx').then(({ default: App }) => {
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    );
  });
}
