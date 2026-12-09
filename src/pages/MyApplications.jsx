
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000";

function MyApplications() {
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openingResume, setOpeningResume] = useState(null);

  // ==========================================
  // LOAD APPLICATIONS
  // ==========================================

  useEffect(() => {
    const loadApplications = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        // Verify logged-in user
        const userResponse = await fetch(`${API_URL}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const userData = await userResponse.json();

        if (!userResponse.ok) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
          return;
        }

        const currentUser = userData.user || userData;

        if (currentUser.role !== "jobSeeker") {
          setError("Only job seekers can view their applications.");
          return;
        }

        // Fetch applications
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
          if (response.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            navigate("/login");
            return;
          }

          throw new Error(
            data.message || "Unable to load your applications."
          );
        }

        const applicationList = Array.isArray(data)
          ? data
          : data.applications || data.data || [];

        // Newest applications first
        applicationList.sort((a, b) => {
          return (
            new Date(b.appliedAt || 0).getTime() -
            new Date(a.appliedAt || 0).getTime()
          );
        });

        setApplications(applicationList);
      } catch (error) {
        console.error("Error loading applications:", error);
        setError(error.message || "Unable to load your applications.");
      } finally {
        setLoading(false);
      }
    };

    loadApplications();
  }, [navigate]);

  // ==========================================
  // VIEW / DOWNLOAD RESUME
  // ==========================================

  const handleViewResume = async (application) => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    if (!application.resumeDownloadUrl) {
      alert("Resume is not available for this application.");
      return;
    }

    try {
      setOpeningResume(application.id);

      const response = await fetch(
        `${API_URL}${application.resumeDownloadUrl}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));

        throw new Error(
          data.message || "Unable to open resume."
        );
      }

      const blob = await response.blob();
      const fileUrl = URL.createObjectURL(blob);

      // Open resume in a new tab
      const newTab = window.open(fileUrl, "_blank");

      // If browser blocks the new tab, download the file
      if (!newTab) {
        const link = document.createElement("a");

        link.href = fileUrl;
        link.download = application.resumeName || "resume";

        document.body.appendChild(link);
        link.click();
        link.remove();
      }

      setTimeout(() => {
        URL.revokeObjectURL(fileUrl);
      }, 60000);

    } catch (error) {
      console.error("Resume error:", error);
      alert(error.message || "Unable to open resume.");
    } finally {
      setOpeningResume(null);
    }
  };

  // ==========================================
  // FORMAT DATE
  // ==========================================

  const formatDate = (timestamp) => {
    if (!timestamp) return "Recently";

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
      return "Recently";
    }

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // ==========================================
  // STATUS STYLE
  // ==========================================

  const getStatusStyle = (status) => {
    switch (status?.toLowerCase()) {
      case "selected":
      case "offer":
        return "bg-green-50 text-green-700 border-green-200";

      case "rejected":
        return "bg-red-50 text-red-700 border-red-200";

      case "interview":
        return "bg-blue-50 text-blue-700 border-blue-200";

      case "pending":
      case "applied":
      default:
        return "bg-yellow-50 text-yellow-700 border-yellow-200";
    }
  };

  // ==========================================
  // STATUS TEXT
  // ==========================================

  const getStatusText = (status) => {
    switch (status?.toLowerCase()) {
      case "selected":
      case "offer":
        return "Selected";

      case "rejected":
        return "Rejected";

      case "interview":
        return "Interview";

      case "pending":
      case "applied":
      default:
        return "Pending";
    }
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">

            {/* Logo */}
            <button
              onClick={() => navigate("/job-seeker")}
              className="text-2xl font-bold text-blue-600"
            >
              JobHub
            </button>

            {/* Navigation */}
            <div className="flex items-center gap-3">

              <button
                onClick={() => navigate("/job-seeker")}
                className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 transition"
              >
                Jobs
              </button>

              <button
                className="px-4 py-2 rounded-lg bg-blue-50 text-blue-600 font-medium"
              >
                My Applications
              </button>

              <button
                onClick={() => navigate("/profile")}
                className="px-4 py-2 rounded-lg text-slate-600 hover:bg-slate-100 transition"
              >
                Profile
              </button>

            </div>
          </div>
        </div>
      </nav>

      {/* Main */}
      <main className="max-w-5xl mx-auto px-6 py-10">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">
            My Applications
          </h1>

          <p className="text-slate-500 mt-2">
            Track the jobs you have applied for and view your submitted resumes.
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full mx-auto" />

            <p className="text-slate-500 mt-4">
              Loading your applications...
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-red-700">
            {error}
          </div>
        )}

        {/* No Applications */}
        {!loading && !error && applications.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">

            <div className="text-5xl mb-4">
              📄
            </div>

            <h2 className="text-xl font-semibold text-slate-800">
              No applications yet
            </h2>

            <p className="text-slate-500 mt-2">
              Start applying for jobs to see your applications here.
            </p>

            <button
              onClick={() => navigate("/job-seeker")}
              className="mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg transition"
            >
              Browse Jobs
            </button>

          </div>
        )}

        {/* Applications */}
        {!loading && !error && applications.length > 0 && (
          <div className="space-y-5">

            {applications.map((application) => (

              <div
                key={application.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition"
              >

                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">

                  {/* Job Information */}
                  <div className="flex-1">

                    <h2 className="text-xl font-bold text-slate-900">
                      {application.jobTitle ||
                        application.job?.title ||
                        "Job"}
                    </h2>

                    <p className="text-blue-600 font-medium mt-1">
                      {application.company ||
                        application.job?.company ||
                        application.job?.companyName ||
                        "Company"}
                    </p>

                    {(application.location ||
                      application.job?.location) && (
                      <p className="text-sm text-slate-500 mt-2">
                        📍{" "}
                        {application.location ||
                          application.job?.location}
                      </p>
                    )}

                    <p className="text-sm text-slate-400 mt-3">
                      Applied on {formatDate(application.appliedAt)}
                    </p>

                    {/* Resume Name */}
                    {application.resumeName && (
                      <p className="text-sm text-slate-500 mt-2">
                        📎 Resume: {application.resumeName}
                      </p>
                    )}

                  </div>

                  {/* Status and Actions */}
                  <div className="flex flex-col items-start md:items-end gap-3">

                    <span
                      className={`px-3 py-1.5 rounded-full border text-sm font-medium ${getStatusStyle(
                        application.status
                      )}`}
                    >
                      {getStatusText(application.status)}
                    </span>

                    {/* View Resume */}
                    {application.resumeDownloadUrl && (
                      <button
                        onClick={() => handleViewResume(application)}
                        disabled={openingResume === application.id}
                        className="bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white font-semibold px-4 py-2 rounded-lg transition"
                      >
                        {openingResume === application.id
                          ? "Opening..."
                          : "📄 View Resume"}
                      </button>
                    )}

                    {/* View Job */}
                    {application.jobId && (
                      <button
                        onClick={() =>
                          navigate(`/job/${application.jobId}`)
                        }
                        className="text-blue-600 font-semibold hover:text-blue-700"
                      >
                        View Job →
                      </button>
                    )}

                  </div>

                </div>
              </div>

            ))}

          </div>
        )}

      </main>
    </div>
  );
}

export default MyApplications;
