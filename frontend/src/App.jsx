import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import ProblemList from './pages/ProblemList';
import ProblemDetail from './pages/ProblemDetail';
import CreateProblem from './pages/CreateProblem';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import Verification from './pages/Verification';

export default function App() {
    return (
        <ThemeProvider>
            <AuthProvider>
                <Navbar />
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route
                        path="/"
                        element={
                            <ProtectedRoute>
                                <ProblemList />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/problem/:id"
                        element={
                            <ProtectedRoute>
                                <ProblemDetail />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/admin/create-problem"
                        element={
                            <ProtectedRoute>
                                <CreateProblem />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/admin/edit-problem/:id"
                        element={
                            <ProtectedRoute>
                                <CreateProblem />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/admin"
                        element={
                            <ProtectedRoute>
                                <AdminDashboard />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/dashboard"
                        element={
                            <ProtectedRoute>
                                <Dashboard />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/verification"
                        element={
                            <ProtectedRoute>
                                <Verification />
                            </ProtectedRoute>
                        }
                    />
                </Routes>
            </AuthProvider>
        </ThemeProvider>
    );
}
