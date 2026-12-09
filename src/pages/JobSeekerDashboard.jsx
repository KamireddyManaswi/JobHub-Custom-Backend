
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000";

function JobSeekerDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [savedJobIds, setSavedJobIds] = useState([]);
  const [applicationCount, setApplicationCount] = useState(0);
  const [profileCompletion, setProfileCompletion] = useState(0);
  const [savingJobId, setSavingJobId] = useState(null);

  // Notifications
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  const token = localStorage.getItem("token");

  // Calculate profile completion
  const calculateProfileCompletion = (userData) => {
    if (!userData) return 0;

    const profileFields = [
      userData.name,
      userData.phone,
      userData.location,
      userData.bio,
      userData.skills,
      userData.education,
      userData.resumeUrl || userData.resume,
      userData.photoURL || userData.profilePhoto,
    ];

    const completedFields = profileFields.filter((field) => {
      if (Array.isArray(field)) return field.length > 0;
      if (field === null || field === undefined) return false;
      return String(field).trim() !== "";
    }).length;

    return Math.round(
      (completedFields / profileFields.length) * 100
    );
  };

  // Check login and load user profile
  useEffect(() => {
    const loadUser = async () => {
      if (!token) {
        navigate("/login");
        setAuthLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Authentication failed");
        }

        const currentUser = data.user || data;

        if (currentUser.role !== "jobSeeker") {
          navigate("/employer");
          return;
        }

        setUser(currentUser);
        localStorage.setItem("user", JSON.stringify(currentUser));

        setProfileCompletion(
          calculateProfileCompletion(currentUser)
        );

        // Saved jobs are temporarily stored in this browser.
        const savedKey = `savedJobs_${currentUser.id}`;
        const savedJobs = JSON.parse(
          localStorage.getItem(savedKey) || "[]"
        );

        setSavedJobIds(savedJobs);
      } catch (error) {
        console.error("Error loading user:", error);
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
      } finally {
        setAuthLoading(false);
      }
    };

    loadUser();
  }, [navigate, token]);

  // Load jobs from Express backend
  useEffect(() => {
    const loadJobs = async () => {
      try {
        setJobsLoading(true);

        const response = await fetch(`${API_URL}/api/jobs`);
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load jobs");
        }

        const jobsList = Array.isArray(data)
          ? data
          : data.jobs || data.data || [];

        setJobs(jobsList);
      } catch (error) {
        console.error("Error loading jobs:", error);
        setJobs([]);
      } finally {
        setJobsLoading(false);
      }
    };

    loadJobs();
  }, []);

  // Load application count from backend
  useEffect(() => {
    const loadApplications = async () => {
      if (!token) return;

      try {
        const response = await fetch(
          `${API_URL}/api/job-applications/mine`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load applications"
          );
        }

        const applications = Array.isArray(data)
          ? data
          : data.applications || data.data || [];

        setApplicationCount(applications.length);
      } catch (error) {
        console.error("Error loading application count:", error);
        setApplicationCount(0);
      }
    };

    loadApplications();
  }, [token]);

  // Load notifications from backend
  useEffect(() => {
    const loadNotifications = async () => {
      if (!token) return;

      try {
        const response = await fetch(`${API_URL}/api/notifications`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load notifications"
          );
        }

        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      } catch (error) {
        console.error("Error loading notifications:", error);
      }
    };

    loadNotifications();
  }, [token]);

  // Save or unsave a job
  const handleSaveJob = (jobId) => {
    if (!user || !jobId || savingJobId === jobId) return;

    try {
      setSavingJobId(jobId);

      const savedKey = `savedJobs_${user.id}`;
      const alreadySaved = savedJobIds.includes(jobId);

      const updatedSavedJobs = alreadySaved
        ? savedJobIds.filter((id) => id !== jobId)
        : [...savedJobIds, jobId];

      setSavedJobIds(updatedSavedJobs);

      localStorage.setItem(
        savedKey,
        JSON.stringify(updatedSavedJobs)
      );
    } catch (error) {
      console.error("Error saving job:", error);
      alert("Unable to update saved job.");
    } finally {
      setSavingJobId(null);
    }
  };

  // Toggle notification dropdown
  const handleNotificationBell = () => {
    setShowNotifications((previous) => !previous);
  };

  // Mark individual notification as read
  const handleNotificationClick = async (notification) => {
    try {
      if (!notification.isRead) {
        const response = await fetch(
          `${API_URL}/api/notifications/${notification.id}/read`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Unable to mark notification as read");
        }

        setNotifications((previous) =>
          previous.map((item) =>
            item.id === notification.id
              ? { ...item, isRead: true }
              : item
          )
        );

        setUnreadCount((previous) => Math.max(0, previous - 1));
      }

      setShowNotifications(false);
      navigate(notification.link || "/my-applications");
    } catch (error) {
      console.error("Notification update error:", error);
      alert("Unable to open notification. Please try again.");
    }
  };

  // Mark all notifications as read
  const handleMarkAllRead = async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/notifications/read-all`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Unable to update notifications");
      }

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true,
        }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Mark all as read error:", error);
      alert("Unable to mark notifications as read.");
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // Search jobs
  const filteredJobs = jobs.filter((job) => {
    const searchText = search.toLowerCase().trim();

    return (
      (job.title || "").toLowerCase().includes(searchText) ||
      (job.company || "").toLowerCase().includes(searchText) ||
      (job.location || "").toLowerCase().includes(searchText)
    );
  });

  // Loading screen
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-slate-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Navbar */}
      <nav className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">

          <button
            onClick={() => navigate("/jobseeker")}
            className="text-2xl font-bold text-blue-600"
          >
            JobHub
          </button>

          <div className="flex flex-wrap items-center gap-3">

            <button
              onClick={() => navigate("/saved-jobs")}
              className="px-4 py-2 rounded-lg text-slate-700 hover:bg-slate-100"
            >
              Saved Jobs ({savedJobIds.length})
            </button>

            <button
              onClick={() => navigate("/my-applications")}
              className="px-4 py-2 rounded-lg text-slate-700 hover:bg-slate-100"
            >
              My Applications ({applicationCount})
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={handleNotificationBell}
                className="relative p-2 rounded-lg text-slate-700 hover:bg-slate-100"
                aria-label="Notifications"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-6 h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 00-4-5.65V5a2 2 0 10-4 0v.35A6 6 0 006 11v3.2a2 2 0 01-.6 1.4L4 17h5m6 0a3 3 0 01-6 0"
                  />
                </svg>

                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs min-w-5 h-5 px-1 rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 top-12 z-50 w-80 sm:w-96 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden">

                  <div className="flex items-center justify-between px-4 py-3 border-b">
                    <h3 className="font-semibold text-slate-800">
                      Notifications
                    </h3>

                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-sm text-blue-600 hover:underline"
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-center text-sm text-slate-500">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.slice(0, 10).map((notification) => (
                        <button
                          key={notification.id}
                          onClick={() =>
                            handleNotificationClick(notification)
                          }
                          className={`w-full text-left px-4 py-3 border-b hover:bg-slate-50 ${
                            notification.isRead
                              ? "bg-white"
                              : "bg-blue-50"
                          }`}
                        >
                          <div className="flex items-start gap-2">

                            {!notification.isRead && (
                              <span className="w-2 h-2 mt-2 rounded-full bg-blue-600 flex-shrink-0" />
                            )}

                            <div className="flex-1">
                              <p className="font-medium text-sm text-slate-800">
                                {notification.title}
                              </p>

                              <p className="text-sm text-slate-600 mt-1">
                                {notification.message}
                              </p>

                              <p className="text-xs text-slate-400 mt-2">
                                {new Date(
                                  notification.createdAt
                                ).toLocaleString()}
                              </p>
                            </div>

                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => navigate("/profile")}
              className="px-4 py-2 rounded-lg text-slate-700 hover:bg-slate-100"
            >
              Profile
            </button>

            <button
              onClick={handleLogout}
              className="px-4 py-2 rounded-lg bg-red-500 text-white hover:bg-red-600"
            >
              Logout
            </button>

          </div>
        </div>
      </nav>

      {/* Dashboard Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800">
            Welcome, {user?.name || "Job Seeker"}!
          </h1>

          <p className="text-slate-500 mt-2">
            Find opportunities and manage your job applications.
          </p>
        </div>

        {/* Dashboard Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">

          <div className="bg-white p-6 rounded-xl shadow-sm border">
            <p className="text-sm text-slate-500">Available Jobs</p>
            <h2 className="text-3xl font-bold text-blue-600 mt-2">
              {jobs.length}
            </h2>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border">
            <p className="text-sm text-slate-500">My Applications</p>
            <h2 className="text-3xl font-bold text-green-600 mt-2">
              {applicationCount}
            </h2>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border">
            <p className="text-sm text-slate-500">Profile Completion</p>
            <h2 className="text-3xl font-bold text-purple-600 mt-2">
              {profileCompletion}%
            </h2>

            <div className="w-full bg-slate-200 rounded-full h-2 mt-3">
              <div
                className="bg-purple-600 h-2 rounded-full"
                style={{ width: `${profileCompletion}%` }}
              />
            </div>
          </div>

        </div>

        {/* Search Jobs */}
        <div className="bg-white p-5 rounded-xl shadow-sm border mb-6">
          <h2 className="text-xl font-semibold text-slate-800 mb-4">
            Find Jobs
          </h2>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by job title, company, or location..."
            className="w-full border border-slate-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Jobs List */}
        <div>
          <h2 className="text-2xl font-bold text-slate-800 mb-5">
            Latest Jobs
          </h2>

          {jobsLoading ? (
            <p className="text-slate-500">Loading jobs...</p>
          ) : filteredJobs.length === 0 ? (
            <div className="bg-white p-8 rounded-xl text-center border">
              <p className="text-slate-500">
                No jobs found matching your search.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              {filteredJobs.map((job) => (
                <div
                  key={job.id}
                  className="bg-white p-6 rounded-xl shadow-sm border flex flex-col"
                >

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-800">
                        {job.title}
                      </h3>

                      <p className="text-blue-600 mt-1">
                        {job.company}
                      </p>
                    </div>

                    <button
                      onClick={() => handleSaveJob(job.id)}
                      disabled={savingJobId === job.id}
                      className={`px-3 py-2 rounded-lg text-sm ${
                        savedJobIds.includes(job.id)
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {savedJobIds.includes(job.id)
                        ? "Saved"
                        : "Save Job"}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-3 text-sm text-slate-500 mt-4">
                    <span>{job.location}</span>
                    <span>{job.jobType}</span>
                    {job.salary && <span>{job.salary}</span>}
                  </div>

                  <p className="text-slate-600 mt-4">
                    {job.description}
                  </p>

                  {/* View Details Button */}
                  <button
                    onClick={() => navigate(`/jobs/${job.id}`)}
                    className="mt-5 w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 font-semibold"
                  >
                    View Details
                  </button>

                </div>
              ))}

            </div>
          )}
        </div>

      </main>
    </div>
  );
}

export default JobSeekerDashboard;
