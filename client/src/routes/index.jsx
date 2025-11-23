import { createBrowserRouter, Navigate } from 'react-router-dom';
import Layout from '../components/Layout';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import CatalogPage from '../pages/CatalogPage';
import DesignDetailPage from '../pages/DesignDetailPage';
import EditDesignPage from '../pages/EditDesignPage';
import HistoryPage from '../pages/HistoryPage';
import HistoryDetailPage from '../pages/HistoryDetailPage';
import ProfilePage from '../pages/ProfilePage';
import AchievementsPage from '../pages/AchievementsPage';
import NotificationsPage from '../pages/NotificationsPage';
import ProtectedRoute from '../components/ProtectedRoute';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        index: true,
        element: <Navigate to="/catalog" replace />,
      },
      {
        path: 'login',
        element: <LoginPage />,
      },
      {
        path: 'register',
        element: <RegisterPage />,
      },
      {
        path: 'catalog',
        element: <CatalogPage />,
      },
      {
        path: 'designs/:id',
        element: <DesignDetailPage />,
      },
      {
        path: 'designs/:id/edit',
        element: (
          <ProtectedRoute>
            <EditDesignPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'history',
        element: (
          <ProtectedRoute>
            <HistoryPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'history/:id',
        element: (
          <ProtectedRoute>
            <HistoryDetailPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile',
        element: (
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'achievements',
        element: (
          <ProtectedRoute>
            <AchievementsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'notifications',
        element: (
          <ProtectedRoute>
            <NotificationsPage />
          </ProtectedRoute>
        ),
      },
    ],
  },
]);

