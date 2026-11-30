import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { TranslatorProvider } from './context/TranslatorContext';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <TranslatorProvider>
      <App />
    </TranslatorProvider>
  </React.StrictMode>
);

