import './App.css'
import { useUser } from "@clerk/clerk-react";
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import SignInPage from './pages/SignInPage';
import SignUpPage from './pages/SignUpPage';
import NewsPage from './pages/NewsPage';
import RoadmapsPage from './pages/RoadmapsPage';
import CunyPage from './pages/CunyPage';
import Tos from './pages/Tos';
import ProfilePage from './pages/ProfilePage';
import EventsPage from './pages/EventsPage';
import OpportunitiesPage from './pages/OpportunitiesPage';
import ForumPage from './pages/ForumPage';
import LearnPage from './pages/LearnPage';
import LearnTrackPage from './pages/LearnTrackPage';
import AdminDashboard from './pages/AdminDashboard';
import WelcomePage from './pages/WelcomePage';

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
                <Route path="/cuny" element={<CunyPage />} />
                <Route path="/current-events" element={<Navigate to="/news" replace />} />
                <Route path="/forum" element={<ForumPage />} />
                <Route path="/learn" element={<LearnPage />} />
                <Route path="/IT-Resources" element={<LearnTrackPage trackId="it" />} />
                <Route path="/Network-Resources" element={<LearnTrackPage trackId="network" />} />
                <Route path="/OS-Resources" element={<LearnTrackPage trackId="os" />} />
                <Route path="/Security-Resources" element={<LearnTrackPage trackId="security" />} />
                <Route path="/Cloud-Resources" element={<LearnTrackPage trackId="cloud" />} />
                <Route path="/tos" element={<Tos />} />
                <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                <Route path="/welcome" element={<ProtectedRoute><WelcomePage /></ProtectedRoute>} />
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
