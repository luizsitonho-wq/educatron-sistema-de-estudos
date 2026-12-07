import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ThemeProvider } from './context/ThemeContext';

const nativeFetch = window.fetch.bind(window);
window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
  const isBetronApi = url.includes('/api/betron');
  if (!isBetronApi) {
    return nativeFetch(input, init);
  }

  let lastResponse: Response | null = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await nativeFetch(input, init);
      if ((response.status === 503 || response.status === 429) && attempt < 3 && !init?.signal?.aborted) {
        lastResponse = response;
        await new Promise((resolve) => setTimeout(resolve, attempt * 2500));
        continue;
      }
      return response;
    } catch (err) {
      if (attempt >= 3 || init?.signal?.aborted) throw err;
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
  return lastResponse!;
};

createRoot(document.getElementById('root')!).render(
  <ThemeProvider>
    <App />
  </ThemeProvider>
);
