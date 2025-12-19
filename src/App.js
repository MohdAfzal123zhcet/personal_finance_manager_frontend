import React from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import PersonalFinanceApp from './components/PersonalFinanceApp';
import RegisterPage from './components/RegisterPage';
import LoginPage from './components/LoginPage';
import ErrorBoundary from './components/ErrorBoundary';

function App() {
  return (
    <ErrorBoundary>
      <HashRouter>
        <AuthProvider>
          <Routes>
            <Route path="/register" element={
              <ErrorBoundary>
                <RegisterPage />
              </ErrorBoundary>
            } />
            <Route path="/login" element={
              <ErrorBoundary>
                <LoginPage />
              </ErrorBoundary>
            } />
            <Route path="/" element={
              <PrivateRoute>
                <ErrorBoundary>
                  <PersonalFinanceApp />
                </ErrorBoundary>
              </PrivateRoute>
            } />
          </Routes>
        </AuthProvider>
      </HashRouter>
    </ErrorBoundary>
  );
}

export default App;