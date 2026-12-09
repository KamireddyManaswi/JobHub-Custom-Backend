import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Register from "./pages/Register";
import Login from "./pages/Login";
import JobSeekerDashboard from "./pages/JobSeekerDashboard";
import EmployerDashboard from "./pages/EmployerDashboard";
import PostJob from "./pages/PostJob";
import JobList from "./pages/JobList";
import JobDetails from "./pages/JobDetails";
import EmployerApplications from "./pages/EmployerApplications";
import Profile from "./pages/Profile";
import ForgotPassword from "./pages/ForgotPassword";
import MyApplications from "./pages/MyApplications";
import EditJob from "./pages/EditJob";
import JobApplication from "./pages/JobApplication";
import SavedJobs from "./pages/SavedJobs";
import ResetPassword from "./pages/ResetPassword";
import VerifyOTP from "./pages/VerifyOTP";
function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route
          path="/"
          element={<Navigate to="/register" />}
        />
<Route path="/saved-jobs" element={<SavedJobs />} />
        <Route
          path="/register"
          element={<Register />}
        />
         <Route
  path="/login"
  element={<Login />}
           />
           
           <Route
  path="/job-seeker"
  element={<JobSeekerDashboard />}
/>

<Route
  path="/employer"
  element={<EmployerDashboard />}
/>
<Route
  path="/post-job"
  element={<PostJob />}
/>
<Route path="/jobs" element={<JobList />} />

<Route path="/jobs/:jobId" element={<JobDetails />} />

<Route
  path="/job/:jobId"
  element={<JobDetails />}
/>
<Route
  path="/employer/applications/:jobId"
  element={<EmployerApplications />}
/>
<Route
  path="/profile"
  element={<Profile />}
/>
<Route path="/forgot-password" 
element={<ForgotPassword />} />
<Route
  path="/my-applications"
  element={<MyApplications />}
/>
<Route
  path="/edit-job/:jobId"
  element={<EditJob />}
/>
<Route
  path="/job-application/:jobId"
  element={<JobApplication />}
/>
<Route path="/reset-password" element={<ResetPassword />} />
<Route path="/verify-otp" element={<VerifyOTP />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;