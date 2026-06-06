import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from '@/components/Layout/MainLayout';
import LoginPage from '@/pages/LoginPage';
import Dashboard from '@/pages/Dashboard';
import SpecimenList from '@/pages/SpecimenList';
import SpecimenDetail from '@/pages/SpecimenDetail';
import CollaborationCenter from '@/pages/CollaborationCenter';
import FileManager from '@/pages/FileManager';
import UserManagement from '@/pages/UserManagement';
import Profile from '@/pages/Profile';
import useAuthStore from '@/store/authStore';
import socketService from '@/services/socket';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { accessToken } = useAuthStore();
  
  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdmin } = useAuthStore();
  
  if (!isAdmin()) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return <>{children}</>;
};

const AppRouter: React.FC = () => {
  const { accessToken, user } = useAuthStore();
  
  useEffect(() => {
    if (accessToken && !socketService.isConnected()) {
      socketService.connect(accessToken).catch((err) => {
        console.warn('Auto connect socket failed:', err);
      });
    }
    
    return () => {
    };
  }, [accessToken]);

  return (
    <BrowserRouter>
      <Routes>
        <Route 
          path="/login" 
          element={
            accessToken ? <Navigate to="/dashboard" replace /> : <LoginPage />
          } 
        />
        
        <Route 
          path="/" 
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="specimens" element={<SpecimenList />} />
          <Route path="specimens/:id" element={<SpecimenDetail />} />
          <Route path="collaboration" element={<CollaborationCenter />} />
          <Route path="files" element={<FileManager />} />
          <Route 
            path="users" 
            element={
              <AdminRoute>
                <UserManagement />
              </AdminRoute>
            } 
          />
          <Route path="profile" element={<Profile />} />
        </Route>
        
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRouter;
