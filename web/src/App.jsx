import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { SmoothScrollProvider } from './context/SmoothScrollContext.jsx';
import { AppRouter } from './routes/AppRouter.jsx';

export function App() {
  return (
    <BrowserRouter>
      <SmoothScrollProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </SmoothScrollProvider>
    </BrowserRouter>
  );
}

export default App;
