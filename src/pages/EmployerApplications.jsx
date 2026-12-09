
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000";

function EmployerApplications() {
  const { jobId } = useParams();
  const navigate = useNavigate();

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [expandedApplication, setExpandedApplication] = useState(null);
  const [updatingApplication, setUpdatingApplication] = useState(null);
  const [openingResume, setOpeningResume] = useState(null);

  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");

  // ==========================================
  // FETCH APPLICATIONS
  // ==========================================

  const fetchApplications = async () => {
    const token = localStorage.getItem("token");

    try {
      setLoading(true);
      setError("");

      if (!token) {
        navigate("/login");
        return;
      }

      if (!jobId) {
        setError("Job ID is missing.");
        return;
      }

      const response = await fetch(
        `${API_URL}/api/job-applications/job/${jobId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load applications."
        );
      }

      const applicationList = Array.isArray(data)
        ? data
        : data.applications || data.data || [];

      setApplications(applicationList);
    } catch (err) {
      console.error("Error fetching applications:", err);
      setError(err.message || "Unable to load applications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [jobId]);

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
      alert("Resume download link is not available.");
      return;
    }

    // Open a blank tab immediately from the click.
    // This avoids browser popup blockers after fetch().
    const newTab = window.open("about:blank", "_blank");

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

      if (response.status === 401) {
        if (newTab) newTab.close();

        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
        return;
      }

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));

        throw new Error(
          data.message || "Unable to open applicant resume."
        );
      }

      const blob = await response.blob();
      const fileUrl = URL.createObjectURL(blob);

      if (newTab) {
        newTab.location.href = fileUrl;
      } else {
        // Fallback if the browser blocks opening a new tab.
        const link = document.createElement("a");

        link.href = fileUrl;
        link.download = application.resumeName || "applicant-resume";

        document.body.appendChild(link);
        link.click();
        link.remove();
      }

      setTimeout(() => {
        URL.revokeObjectURL(fileUrl);
      }, 60000);

    } catch (err) {
      console.error("Error opening resume:", err);

      if (newTab) newTab.close();

      alert(err.message || "Unable to open resume.");
    } finally {
      setOpeningResume(null);
    }
  };

  // ==========================================
  // VIEW CANDIDATE PROFILE
  // ==========================================

  const handleViewProfile = async (application) => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    const applicantId = application.applicantId;

    if (!applicantId) {
      setProfileError(
        "Applicant ID is missing from the application response."
      );
      return;
    }

    try {
      setLoadingProfile(true);
      setProfileError("");
      setSelectedCandidate(null);

      const response = await fetch(
        `${API_URL}/api/profile/candidates/${applicantId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load candidate profile."
        );
      }

      const candidate =
        data.candidate || data.profile || data.user || data;

      setSelectedCandidate(candidate);

    } catch (err) {
      console.error("Error loading candidate profile:", err);
      setProfileError(
        err.message || "Unable to load candidate profile."
      );
    } finally {
      setLoadingProfile(false);
    }
  };

  // ==========================================
  // UPDATE APPLICATION STATUS
  // ==========================================

  const updateApplicationStatus = async (
    applicationId,
    status
  ) => {
    const token = localStorage.getItem("token");

    try {
      setError("");
      setUpdatingApplication(applicationId);

      const response = await fetch(
        `${API_URL}/api/job-applications/${applicationId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update application status."
        );
      }

      setApplications((previous) =>
        previous.map((application) =>
          application.id === applicationId
            ? { ...application, status }
            : application
        )
      );

    } catch (err) {
      console.error("Error updating application:", err);
      setError(
        err.message || "Unable to update application status."
      );
    } finally {
      setUpdatingApplication(null);
    }
  };

  // ==========================================
  // FORMAT DATE
  // ==========================================

  const formatDate = (dateValue) => {
    if (!dateValue) return "Recently";

    const date = new Date(dateValue);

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
        return "bg-green-100 text-green-700";

      case "rejected":
        return "bg-red-100 text-red-700";

      case "interview":
        return "bg-blue-100 text-blue-700";

      case "pending":
      case "applied":
      default:
        return "bg-yellow-100 text-yellow-700";
    }
  };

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
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full mx-auto" />

          <p className="text-slate-500 mt-4">
            Loading applications...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="min-h-screen bg-slate-50">

      {/* NAVBAR */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <button
            onClick={() => navigate("/employer")}
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            ← Back to Dashboard
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">

        {/* PAGE HEADER */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">
            Applications
          </h1>

          <p className="text-slate-500 mt-2">
            Review candidates who applied for this job.
          </p>

          <div className="mt-4 inline-flex items-center px-4 py-2 rounded-lg bg-blue-50 text-blue-700 font-medium">
            {applications.length}{" "}
            {applications.length === 1
              ? "Application"
              : "Applications"}
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
            {error}
          </div>
        )}

        {/* NO APPLICATIONS */}
        {applications.length === 0 && !error && (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <div className="text-5xl mb-4">📭</div>

            <h2 className="text-xl font-semibold text-slate-800">
              No applications yet
            </h2>

            <p className="text-slate-500 mt-2">
              Applications from job seekers will appear here.
            </p>
          </div>
        )}

        {/* APPLICATION CARDS */}
        <div className="space-y-6">

          {applications.map((application) => {
            const isExpanded =
              expandedApplication === application.id;

            const isUpdating =
              updatingApplication === application.id;

            const isOpening =
              openingResume === application.id;

            return (
              <div
                key={application.id}
                className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"
              >

                {/* APPLICANT SUMMARY */}
                <div className="p-6">

                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-5">

                    <div>
                      <h2 className="text-xl font-bold text-slate-900">
                        {application.applicantName || "Applicant"}
                      </h2>

                      <p className="text-slate-500 mt-1">
                        {application.email || "Email not provided"}
                      </p>

                      {application.phone && (
                        <p className="text-sm text-slate-500 mt-2">
                          📞 {application.phone}
                        </p>
                      )}

                      <p className="text-sm text-slate-500 mt-3">
                        Applied for:
                        <span className="font-medium text-slate-700 ml-1">
                          {application.jobTitle || "Job"}
                        </span>
                      </p>

                      <p className="text-xs text-slate-400 mt-2">
                        Applied on{" "}
                        {formatDate(
                          application.appliedAt ||
                          application.createdAt
                        )}
                      </p>
                    </div>

                    <span
                      className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${getStatusStyle(
                        application.status
                      )}`}
                    >
                      {getStatusText(application.status)}
                    </span>

                  </div>

                  {/* ACTION BUTTONS */}
                  <div className="flex flex-wrap gap-3 mt-5">

                    <button
                      onClick={() =>
                        setExpandedApplication(
                          isExpanded ? null : application.id
                        )
                      }
                      className="text-blue-600 hover:text-blue-700 font-semibold"
                    >
                      {isExpanded
                        ? "Hide Application Details ↑"
                        : "View Application Details ↓"}
                    </button>

                    <button
                      onClick={() => handleViewProfile(application)}
                      className="text-purple-600 hover:text-purple-700 font-semibold"
                    >
                      View Candidate Profile →
                    </button>

                    {application.resumeDownloadUrl && (
                      <button
                        onClick={() => handleViewResume(application)}
                        disabled={isOpening}
                        className="text-green-600 hover:text-green-700 disabled:text-green-300 font-semibold"
                      >
                        {isOpening
                          ? "Opening Resume..."
                          : "📄 View Resume"}
                      </button>
                    )}

                  </div>

                  {!application.resumeDownloadUrl && (
                    <p className="text-xs text-slate-400 mt-3">
                      Resume download is not available in the application response.
                    </p>
                  )}

                </div>

                {/* APPLICATION DETAILS */}
                {isExpanded && (
                  <div className="border-t border-slate-200 bg-slate-50 p-6">

                    <div className="grid md:grid-cols-2 gap-5">

                      <div className="bg-white rounded-xl border border-slate-200 p-5">
                        <p className="text-sm font-medium text-slate-500">
                          Education
                        </p>

                        <p className="text-slate-800 mt-2 whitespace-pre-wrap">
                          {application.education || "Not provided"}
                        </p>
                      </div>

                      <div className="bg-white rounded-xl border border-slate-200 p-5">
                        <p className="text-sm font-medium text-slate-500">
                          Phone
                        </p>

                        <p className="text-slate-800 mt-2">
                          {application.phone || "Not provided"}
                        </p>
                      </div>

                      <div className="bg-white rounded-xl border border-slate-200 p-5 md:col-span-2">
                        <p className="text-sm font-medium text-slate-500">
                          Skills
                        </p>

                        <p className="text-slate-800 mt-2 whitespace-pre-wrap">
                          {application.skills || "Not provided"}
                        </p>
                      </div>

                      <div className="bg-white rounded-xl border border-slate-200 p-5 md:col-span-2">
                        <p className="text-sm font-medium text-slate-500">
                          Experience
                        </p>

                        <p className="text-slate-800 mt-2 whitespace-pre-wrap">
                          {application.experience || "Not provided"}
                        </p>
                      </div>

                      <div className="bg-white rounded-xl border border-slate-200 p-5 md:col-span-2">
                        <p className="text-sm font-medium text-slate-500">
                          Cover Letter
                        </p>

                        <p className="text-slate-800 mt-2 whitespace-pre-wrap leading-relaxed">
                          {application.coverLetter ||
                            "No cover letter provided."}
                        </p>
                      </div>

                      <div className="bg-white rounded-xl border border-slate-200 p-5 md:col-span-2">
                        <p className="text-sm font-medium text-slate-500">
                          Resume
                        </p>

                        {application.resumeName ? (
                          <>
                            <p className="font-medium text-slate-800 mt-2">
                              📄 {application.resumeName}
                            </p>

                            <p className="text-xs text-slate-400 mt-1">
                              {application.resumeType || "File"} •{" "}
                              {application.resumeSize
                                ? `${(
                                    application.resumeSize /
                                    1024 /
                                    1024
                                  ).toFixed(2)} MB`
                                : "Size unavailable"}
                            </p>
                          </>
                        ) : (
                          <p className="text-slate-500 mt-2">
                            Resume information not available.
                          </p>
                        )}

                        {application.resumeDownloadUrl && (
                          <button
                            onClick={() => handleViewResume(application)}
                            disabled={isOpening}
                            className="mt-4 bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white px-5 py-2.5 rounded-lg font-semibold transition"
                          >
                            {isOpening
                              ? "Opening..."
                              : "📄 Open / Download Resume"}
                          </button>
                        )}
                      </div>

                    </div>

                    {/* APPLICATION DECISION */}
                    {application.status?.toLowerCase() === "pending" && (
                      <div className="mt-6 pt-6 border-t border-slate-200">

                        <p className="text-sm font-medium text-slate-600 mb-3">
                          Application Decision
                        </p>

                        <div className="flex flex-col sm:flex-row gap-3">

                          <button
                            onClick={() =>
                              updateApplicationStatus(
                                application.id,
                                "selected"
                              )
                            }
                            disabled={isUpdating}
                            className="bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white font-semibold px-6 py-3 rounded-lg transition"
                          >
                            {isUpdating
                              ? "Updating..."
                              : "✓ Select Candidate"}
                          </button>

                          <button
                            onClick={() =>
                              updateApplicationStatus(
                                application.id,
                                "rejected"
                              )
                            }
                            disabled={isUpdating}
                            className="bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white font-semibold px-6 py-3 rounded-lg transition"
                          >
                            {isUpdating
                              ? "Updating..."
                              : "✕ Reject Candidate"}
                          </button>

                        </div>
                      </div>
                    )}

                    {application.status?.toLowerCase() === "selected" && (
                      <div className="mt-6 p-4 rounded-xl bg-green-50 border border-green-200">
                        <p className="text-green-700 font-semibold">
                          ✓ Candidate selected
                        </p>
                      </div>
                    )}

                    {application.status?.toLowerCase() === "rejected" && (
                      <div className="mt-6 p-4 rounded-xl bg-red-50 border border-red-200">
                        <p className="text-red-700 font-semibold">
                          ✕ Candidate rejected
                        </p>
                      </div>
                    )}

                  </div>
                )}
              </div>
            );
          })}

        </div>

        {/* PROFILE ERROR */}
        {profileError && (
          <div className="mt-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
            {profileError}
          </div>
        )}

        {/* LOADING PROFILE */}
        {loadingProfile && (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-8 text-center">
            <div className="animate-spin w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full mx-auto" />

            <p className="text-slate-500 mt-3">
              Loading candidate profile...
            </p>
          </div>
        )}

        {/* CANDIDATE PROFILE */}
        {selectedCandidate && (
          <div className="mt-8 bg-white border border-purple-200 rounded-2xl shadow-sm overflow-hidden">

            <div className="bg-purple-50 p-6 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Candidate Profile
                </h2>

                <p className="text-purple-700 text-sm mt-1">
                  Applicant professional information
                </p>
              </div>

              <button
                onClick={() => setSelectedCandidate(null)}
                className="text-slate-500 hover:text-red-600 text-xl"
                aria-label="Close candidate profile"
              >
                ✕
              </button>
            </div>

            <div className="p-6 grid md:grid-cols-2 gap-5">

              <div className="md:col-span-2">
                <h3 className="text-xl font-bold text-slate-900">
                  {selectedCandidate.name || "Candidate"}
                </h3>

                <p className="text-blue-600 mt-1">
                  {selectedCandidate.headline || "Professional Profile"}
                </p>

                <p className="text-slate-500 text-sm mt-2">
                  {selectedCandidate.location || "Location not provided"}
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm text-slate-500 font-medium">
                  Education
                </p>

                <p className="mt-2 text-slate-800 whitespace-pre-wrap">
                  {selectedCandidate.education || "Not provided"}
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-sm text-slate-500 font-medium">
                  Graduation Year
                </p>

                <p className="mt-2 text-slate-800">
                  {selectedCandidate.graduationYear || "Not provided"}
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 md:col-span-2">
                <p className="text-sm text-slate-500 font-medium">
                  Skills
                </p>

                <p className="mt-2 text-slate-800 whitespace-pre-wrap">
                  {selectedCandidate.skills || "Not provided"}
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 md:col-span-2">
                <p className="text-sm text-slate-500 font-medium">
                  Experience
                </p>

                <p className="mt-2 text-slate-800 whitespace-pre-wrap">
                  {selectedCandidate.experience || "Not provided"}
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 md:col-span-2">
                <p className="text-sm text-slate-500 font-medium">
                  Bio
                </p>

                <p className="mt-2 text-slate-800 whitespace-pre-wrap">
                  {selectedCandidate.bio || "Not provided"}
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 md:col-span-2">
                <p className="text-sm text-slate-500 font-medium">
                  Projects
                </p>

                <p className="mt-2 text-slate-800 whitespace-pre-wrap">
                  {selectedCandidate.projects || "Not provided"}
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 md:col-span-2">
                <p className="text-sm text-slate-500 font-medium">
                  Certifications
                </p>

                <p className="mt-2 text-slate-800 whitespace-pre-wrap">
                  {selectedCandidate.certifications || "Not provided"}
                </p>
              </div>

              {/* PROFESSIONAL LINKS */}
              <div className="md:col-span-2 flex flex-wrap gap-4">

                {selectedCandidate.linkedinUrl && (
                  <a
                    href={selectedCandidate.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 font-semibold hover:underline"
                  >
                    LinkedIn Profile ↗
                  </a>
                )}

                {selectedCandidate.githubUrl && (
                  <a
                    href={selectedCandidate.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-800 font-semibold hover:underline"
                  >
                    GitHub ↗
                  </a>
                )}

                {selectedCandidate.portfolioUrl && (
                  <a
                    href={selectedCandidate.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-purple-600 font-semibold hover:underline"
                  >
                    Portfolio ↗
                  </a>
                )}

              </div>

            </div>
          </div>
        )}

      </main>
    </div>
  );
}

export default EmployerApplications;
