import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { initPwa } from './pwa';
import reportWebVitals from './reportWebVitals';

initPwa();

// Ask for every font weight the cards use straight away. Fonts otherwise load
// the first time a weight is drawn — often mid-duel — and each late font makes
// every card on screen re-measure its text.
if (document.fonts?.load) {
  for (const font of ["400 1em Geist", "500 1em Geist", "600 1em Geist", "700 1em Geist", "500 1em Unbounded", "600 1em Unbounded", "700 1em Unbounded", "800 1em Unbounded"]) {
    document.fonts.load(font, "Aa1−").catch(() => {});
  }
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
