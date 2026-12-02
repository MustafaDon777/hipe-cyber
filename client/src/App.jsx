import './App.css'
import { useUser } from "@clerk/clerk-react";
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import SignInPage from './pages/SignInPage';
import SignUpPage from './pages/SignUpPage';
import NewsPage from './pages/NewsPage';
import RoadmapsPage from './pages/RoadmapsPage';
import Tos from './pages/Tos';
import ProfilePage from './pages/ProfilePage';
import EventsPage from './pages/EventsPage';
import OpportunitiesPage from './pages/OpportunitiesPage';
import ForumPage from './pages/ForumPage';
import LearnPage from './pages/LearnPage';
import ITResourcePage from './pages/ITResourcesPage';
import NetworkResourcePage from './pages/NetworkResourcePage';
import OsResourcePage from './pages/OsResourcesPage';
import SecurityResourcePage from './pages/SecurityResources';
import CloudResourcePage from './pages/CloudResourcesPage';
import AdminDashboard from './pages/AdminDashboard';

const ProtectedRoute = ({ children }) => {
    const { isSignedIn, isLoaded } = useUser();

    if (!isLoaded) {
        return <div className="min-h-screen bg-[#09090B]" />;
    }

    if (!isSignedIn) {
        return <Navigate to="/sign-in" replace />;
    }

    return children;
};

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/sign-in" element={<SignInPage />} />
                <Route path="/sign-up" element={<SignUpPage />} />
                <Route path="/events" element={<EventsPage />} />
                <Route path="/opportunities" element={<OpportunitiesPage />} />
                <Route path="/news" element={<NewsPage />} />
                <Route path="/roadmaps" element={<RoadmapsPage />} />
                <Route path="/current-events" element={<Navigate to="/news" replace />} />
                <Route path="/forum" element={<ForumPage />} />
                <Route path="/learn" element={<LearnPage />} />
                <Route path="/IT-Resources" element={<ITResourcePage />} />
                <Route path="/Network-Resources" element={<NetworkResourcePage />} />
                <Route path="/OS-Resources" element={<OsResourcePage />} />
                <Route path="/Security-Resources" element={<SecurityResourcePage />} />
                <Route path="/Cloud-Resources" element={<CloudResourcePage />} />
                <Route path="/tos" element={<Tos />} />
                <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
                <Route path="/under-construction" element={<Navigate to="/" replace />} />
                <Route path="/get-involved" element={<Navigate to="/" replace />} />
                <Route path="/eventform" element={<Navigate to="/events" replace />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
