
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000";

function EmployerDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // API HELPER
  // ==========================================

  const apiRequest = async (endpoint, options = {}) => {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/login");
      throw new Error("Your session has expired. Please log in again.");
    }

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong.");
    }

    return data;
  };

  // ==========================================
  // LOAD EMPLOYER DATA
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        // Verify current user
        const userData = await apiRequest("/api/auth/me");

        const currentUser = userData.user || userData;

        if (currentUser.role !== "employer") {
          navigate("/login");
          return;
        }

        if (cancelled) return;

        setUser(currentUser);

        // Fetch jobs posted by this employer
        setLoadingJobs(true);

        const jobsData = await apiRequest("/api/jobs/mine");

        const jobsList = Array.isArray(jobsData)
          ? jobsData
          : jobsData.jobs || jobsData.data || [];

        if (cancelled) return;

        const normalizedJobs = jobsList.map((job) => ({
          ...job,
          status: job.status || "active",
        }));

        setJobs(normalizedJobs);

        // Fetch applications for each job
        const applicationResults = await Promise.all(
          normalizedJobs.map(async (job) => {
            try {
              const result = await apiRequest(
                `/api/job-applications/job/${encodeURIComponent(job.id)}`
              );

              return result.applications || [];
            } catch (err) {
              console.error(
                `Could not load applications for job ${job.id}:`,
                err
              );

              return [];
            }
          })
        );

        if (cancelled) return;

        setApplications(applicationResults.flat());

      } catch (err) {
        if (!cancelled) {
          console.error("Error loading employer dashboard:", err);
          setError(err.message || "Unable to load employer dashboard.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setLoadingJobs(false);
        }
      }
    };

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login");
  };

  // ==========================================
  // CLOSE / REOPEN JOB
  // ==========================================

  const handleToggleJobStatus = async (jobId, currentStatus) => {
    try {
      setError("");

      const newStatus =
        currentStatus === "closed" ? "active" : "closed";

      await apiRequest(`/api/jobs/${jobId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: newStatus,
        }),
      });

      // Update UI immediately
      setJobs((previousJobs) =>
        previousJobs.map((job) =>
          job.id === jobId
            ? { ...job, status: newStatus }
            : job
        )
      );

    } catch (err) {
      console.error("Error changing job status:", err);
      setError(err.message || "Unable to update job status.");
    }
  };

  // ==========================================
  // DELETE JOB
  // ==========================================

  const handleDeleteJob = async (jobId) => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this job?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await apiRequest(`/api/jobs/${jobId}`, {
        method: "DELETE",
      });

      // Remove job from UI
      setJobs((previousJobs) =>
        previousJobs.filter((job) => job.id !== jobId)
      );

      // Remove associated applications from UI
      setApplications((previousApplications) =>
        previousApplications.filter(
          (application) => application.jobId !== jobId
        )
      );

    } catch (err) {
      console.error("Error deleting job:", err);
      setError(err.message || "Unable to delete job.");
    }
  };

  // ==========================================
  // APPLICATION COUNT
  // ==========================================

  const getApplicationCount = (jobId) => {
    return applications.filter(
      (application) => application.jobId === jobId
    ).length;
  };

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-slate-500">
          Loading...
        </p>
      </div>
    );
  }

  // ==========================================
  // DASHBOARD
  // ==========================================

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 py-4">

          <div className="flex items-center justify-between">

            {/* Logo */}
            <button
              onClick={() => navigate("/employer")}
              className="text-2xl font-bold text-blue-600"
            >
              JobHub
            </button>

            {/* Right side */}
            <div className="flex items-center gap-3">

              {/* Profile */}
              <button
                onClick={() => navigate("/profile")}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-slate-700 hover:bg-slate-100 transition"
              >
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-semibold">
                  {user?.email?.charAt(0).toUpperCase()}
                </div>

                <span className="hidden sm:block font-medium">
                  Profile
                </span>
              </button>

              {/* Logout */}
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-lg bg-red-50 text-red-600 font-medium hover:bg-red-100 transition"
              >
                Logout
              </button>

            </div>
          </div>
        </div>
      </nav>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-6 py-10">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10">

          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Employer Dashboard
            </h1>

            <p className="text-slate-500 mt-2">
              Manage your job postings and candidates.
            </p>
          </div>

          {/* Post Job */}
          <button
            onClick={() => navigate("/post-job")}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-3 rounded-lg transition"
          >
            + Post a Job
          </button>

        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
            {error}
          </div>
        )}

        {/* Statistics */}
        <div className="grid sm:grid-cols-3 gap-5 mb-10">

          {/* Total Jobs */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <p className="text-sm text-slate-500">
              Total Jobs
            </p>

            <p className="text-3xl font-bold text-slate-900 mt-2">
              {jobs.length}
            </p>
          </div>

          {/* Active Jobs */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <p className="text-sm text-slate-500">
              Active Jobs
            </p>

            <p className="text-3xl font-bold text-green-600 mt-2">
              {jobs.filter((job) => job.status === "active").length}
            </p>
          </div>

          {/* Applications */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <p className="text-sm text-slate-500">
              Total Applications
            </p>

            <p className="text-3xl font-bold text-blue-600 mt-2">
              {applications.length}
            </p>
          </div>

        </div>

        {/* Jobs section */}
        <div>

          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                My Posted Jobs
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                Manage your job postings.
              </p>
            </div>
          </div>

          {/* Loading jobs */}
          {loadingJobs && (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <p className="text-slate-500">
                Loading your jobs...
              </p>
            </div>
          )}

          {/* No jobs */}
          {!loadingJobs && jobs.length === 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">

              <div className="text-4xl mb-4">
                💼
              </div>

              <h3 className="text-xl font-semibold text-slate-800">
                No jobs posted yet
              </h3>

              <p className="text-slate-500 mt-2">
                Create your first job posting to start finding candidates.
              </p>

              <button
                onClick={() => navigate("/post-job")}
                className="mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-3 rounded-lg"
              >
                Post Your First Job
              </button>

            </div>
          )}

          {/* Job cards */}
          {!loadingJobs && jobs.length > 0 && (
            <div className="space-y-5">

              {jobs.map((job) => {
                const applicationCount = getApplicationCount(job.id);
                const isClosed = job.status === "closed";

                return (
                  <div
                    key={job.id}
                    className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm"
                  >

                    {/* Top section */}
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">

                      {/* Job information */}
                      <div>

                        <div className="flex items-center gap-3 flex-wrap">
                          <h3 className="text-xl font-bold text-slate-900">
                            {job.title || "Untitled Job"}
                          </h3>

                          {/* Status */}
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              isClosed
                                ? "bg-red-100 text-red-700"
                                : "bg-green-100 text-green-700"
                            }`}
                          >
                            {isClosed ? "Closed" : "Active"}
                          </span>
                        </div>

                        <p className="text-blue-600 font-medium mt-2">
                          {job.company || "Company"}
                        </p>

                        {job.location && (
                          <p className="text-sm text-slate-500 mt-2">
                            📍 {job.location}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-3 mt-4">

                          <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-sm">
                            {job.type || "Full Time"}
                          </span>

                          {job.salary && (
                            <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-sm">
                              {job.salary}
                            </span>
                          )}

                        </div>
                      </div>

                      {/* Application count */}
                      <div className="bg-blue-50 rounded-xl px-5 py-4 min-w-[150px]">
                        <p className="text-sm text-slate-500">
                          Applications
                        </p>

                        <p className="text-3xl font-bold text-blue-600">
                          {applicationCount}
                        </p>
                      </div>

                    </div>

                    {/* Divider */}
                    <div className="border-t border-slate-100 my-6" />

                    {/* Actions */}
                    <div className="flex flex-wrap gap-3">

                      {/* View Applications */}
                      <button
                        onClick={() =>
                          navigate(`/employer/applications/${job.id}`)
                        }
                        className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 rounded-lg transition"
                      >
                        View Applications
                      </button>

                      {/* View Job */}
                      <button
                        onClick={() => navigate(`/job/${job.id}`)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-4 py-2.5 rounded-lg transition"
                      >
                        View Job
                      </button>

                      {/* Edit */}
                      <button
                        onClick={() => navigate(`/edit-job/${job.id}`)}
                        className="bg-amber-50 hover:bg-amber-100 text-amber-700 font-semibold px-4 py-2.5 rounded-lg transition"
                      >
                        Edit
                      </button>

                      {/* Close / Reopen */}
                      <button
                        onClick={() =>
                          handleToggleJobStatus(job.id, job.status)
                        }
                        className={
                          isClosed
                            ? "bg-green-50 hover:bg-green-100 text-green-700 font-semibold px-4 py-2.5 rounded-lg transition"
                            : "bg-orange-50 hover:bg-orange-100 text-orange-700 font-semibold px-4 py-2.5 rounded-lg transition"
                        }
                      >
                        {isClosed ? "Reopen Job" : "Close Job"}
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => handleDeleteJob(job.id)}
                        className="bg-red-50 hover:bg-red-100 text-red-600 font-semibold px-4 py-2.5 rounded-lg transition"
                      >
                        Delete
                      </button>

                    </div>
                  </div>
                );
              })}

            </div>
          )}

        </div>
      </main>
    </div>
  );
}

export default EmployerDashboard;
