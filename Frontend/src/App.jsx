import { Navigate, Route, Routes } from "react-router-dom";
import SiteLayout from "./components/SiteLayout.jsx";
import { RequireAuth, RequireRole } from "./components/RequireAuth.jsx";
import HomePage from "./pages/HomePage.jsx";
import ExplorePage from "./pages/ExplorePage.jsx";
import PropertyPage from "./pages/PropertyPage.jsx";
import CheckoutPage from "./pages/CheckoutPage.jsx";
import TripsPage from "./pages/TripsPage.jsx";
import TripDetailPage from "./pages/TripDetailPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import BecomeHostPage from "./pages/BecomeHostPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import HostLayout from "./pages/host/HostLayout.jsx";
import HostOverview from "./pages/host/HostOverview.jsx";
import HostProperties from "./pages/host/HostProperties.jsx";
import HostPropertyForm from "./pages/host/HostPropertyForm.jsx";
import HostBookings from "./pages/host/HostBookings.jsx";
import HostBookingDetail from "./pages/host/HostBookingDetail.jsx";
import HostProfile from "./pages/host/HostProfile.jsx";
import AdminLayout from "./pages/admin/AdminLayout.jsx";
import AdminOverview from "./pages/admin/AdminOverview.jsx";
import AdminUsers from "./pages/admin/AdminUsers.jsx";
import AdminProperties from "./pages/admin/AdminProperties.jsx";
import AdminBookings from "./pages/admin/AdminBookings.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="explore" element={<ExplorePage />} />
        <Route path="stays/:id" element={<PropertyPage />} />
        <Route
          path="stays/:id/checkout"
          element={
            <RequireAuth>
              <CheckoutPage />
            </RequireAuth>
          }
        />
        <Route
          path="trips"
          element={
            <RequireAuth>
              <TripsPage />
            </RequireAuth>
          }
        />
        <Route
          path="trips/:id"
          element={
            <RequireAuth>
              <TripDetailPage />
            </RequireAuth>
          }
        />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="become-a-host" element={<BecomeHostPage />} />
      </Route>

      <Route
        path="host"
        element={
          <RequireRole role="host">
            <HostLayout />
          </RequireRole>
        }
      >
        <Route index element={<HostOverview />} />
        <Route path="properties" element={<HostProperties />} />
        <Route path="properties/new" element={<HostPropertyForm />} />
        <Route path="properties/:id/edit" element={<HostPropertyForm />} />
        <Route path="bookings" element={<HostBookings />} />
        <Route path="bookings/:id" element={<HostBookingDetail />} />
        <Route path="profile" element={<HostProfile />} />
      </Route>

      <Route
        path="admin"
        element={
          <RequireRole role="admin">
            <AdminLayout />
          </RequireRole>
        }
      >
        <Route index element={<AdminOverview />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="properties" element={<AdminProperties />} />
        <Route path="bookings" element={<AdminBookings />} />
      </Route>

      <Route path="/home" element={<Navigate to="/" replace />} />
      <Route path="*" element={<SiteLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
