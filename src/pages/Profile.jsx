
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API_URL from "../config";

function Profile() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    bio: "",
    skills: "",
    education: "",
    resumeUrl: "",
    photoURL: "",
    headline: "",
    experience: "",
    projects: "",
    certifications: "",
    linkedinUrl: "",
    githubUrl: "",
    portfolioUrl: "",
    graduationYear: "",
    profileVisibility: false,
    companyName: "",
    companyWebsite: "",
    companyDescription: "",
    industry: "",
    companyLocation: "",
  });

  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Delete account states
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteEmail, setDeleteEmail] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);

  const token = localStorage.getItem("token");

  // LOAD PROFILE
  useEffect(() => {
    const loadProfile = async () => {
      if (!token) {
        navigate("/login");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load profile");
        }

        const user = data.user;
        setRole(user.role);

        setProfile({
          name: user.name || "",
          email: user.email || "",
          phone: user.phone || "",
          location: user.location || "",
          bio: user.bio || "",
          skills: user.skills || "",
          education: user.education || "",
          resumeUrl: user.resumeUrl || "",
          photoURL: user.photoURL || "",
          headline: user.headline || "",
          experience: user.experience || "",
          projects: user.projects || "",
          certifications: user.certifications || "",
          linkedinUrl: user.linkedinUrl || "",
          githubUrl: user.githubUrl || "",
          portfolioUrl: user.portfolioUrl || "",
          graduationYear: user.graduationYear ?? "",
          profileVisibility: user.profileVisibility ?? false,
          companyName: user.companyName || "",
          companyWebsite: user.companyWebsite || "",
          companyDescription: user.companyDescription || "",
          industry: user.industry || "",
          companyLocation: user.companyLocation || "",
        });
      } catch (err) {
        console.error("Error loading profile:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [navigate, token]);

  // VALIDATE NAME
  const validateName = (name) => {
    const cleanName = name.trim();

    if (!cleanName) return "Full name is required.";

    if (cleanName.length < 2 || cleanName.length > 80) {
      return "Name must contain 2 to 80 characters.";
    }

    if (!/^[A-Za-z]+(?:[A-Za-z\s.'-]*[A-Za-z])?$/.test(cleanName)) {
      return "Enter a valid name.";
    }

    return "";
  };

  // HANDLE INPUT
  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "name") {
      setProfile((prev) => ({
        ...prev,
        name: value.replace(/[^A-Za-z\s.'-]/g, "").slice(0, 80),
      }));
      return;
    }

    if (name === "phone") {
      setProfile((prev) => ({
        ...prev,
        phone: value.replace(/[^0-9]/g, "").slice(0, 10),
      }));
      return;
    }

    setProfile((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // HANDLE PROFILE PHOTO UPLOAD
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Profile picture must be smaller than 2 MB.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onloadend = () => {
      setProfile((prev) => ({
        ...prev,
        photoURL: reader.result,
      }));
      setError("");
    };

    reader.onerror = () => {
      setError("Unable to read the selected image.");
    };

    reader.readAsDataURL(file);
  };

  // SAVE PROFILE
  const handleSave = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    const nameError = validateName(profile.name);

    if (nameError) {
      setError(nameError);
      return;
    }

    if (!/^[6-9][0-9]{9}$/.test(profile.phone.trim())) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (role === "employer" && !profile.companyName.trim()) {
      setError("Company name is required.");
      return;
    }

    if (role === "jobSeeker" && profile.graduationYear) {
      const year = Number(profile.graduationYear);

      if (
        !Number.isInteger(year) ||
        year < 1900 ||
        year > new Date().getFullYear() + 10
      ) {
        setError("Enter a valid graduation year.");
        return;
      }
    }

    const profileData = {
      name: profile.name.trim(),
      phone: profile.phone.trim(),
      location: profile.location.trim(),
      bio: profile.bio.trim(),
      photoURL: profile.photoURL,
    };

    if (role === "jobSeeker") {
      Object.assign(profileData, {
        skills: profile.skills,
        education: profile.education,
        resumeUrl: profile.resumeUrl,
        headline: profile.headline,
        experience: profile.experience,
        projects: profile.projects,
        certifications: profile.certifications,
        linkedinUrl: profile.linkedinUrl,
        githubUrl: profile.githubUrl,
        portfolioUrl: profile.portfolioUrl,
        graduationYear: profile.graduationYear
          ? Number(profile.graduationYear)
          : null,
        profileVisibility: profile.profileVisibility,
      });
    } else if (role === "employer") {
      Object.assign(profileData, {
        companyName: profile.companyName.trim(),
        companyWebsite: profile.companyWebsite.trim(),
        companyDescription: profile.companyDescription.trim(),
        industry: profile.industry.trim(),
        companyLocation: profile.companyLocation.trim(),
      });
    }

    try {
      setSaving(true);

      const response = await fetch(`${API_URL}/api/auth/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profileData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update profile");
      }

      const updatedUser = data.user;

      setProfile((prev) => ({
        ...prev,
        ...updatedUser,
        graduationYear: updatedUser.graduationYear ?? "",
      }));

      localStorage.setItem("user", JSON.stringify(updatedUser));

      setMessage("Profile updated successfully!");
    } catch (err) {
      console.error("Error updating profile:", err);
      setError(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  // DELETE ACCOUNT
  const handleDeleteAccount = async (e) => {
    e.preventDefault();

    setError("");

    if (deleteEmail.trim().toLowerCase() !== profile.email.toLowerCase()) {
      setError("The email address does not match your account.");
      return;
    }

    if (deleteConfirmation !== "DELETE") {
      setError('Please type "DELETE" exactly to confirm.');
      return;
    }

    try {
      setDeleting(true);

      const response = await fetch(
        `${API_URL}/api/auth/delete-account`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            email: deleteEmail,
            confirmation: deleteConfirmation,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete account.");
      }

      localStorage.removeItem("token");
      localStorage.removeItem("user");

      navigate("/login", {
        replace: true,
        state: {
          message: "Your JobHub account has been permanently deleted.",
        },
      });
    } catch (err) {
      console.error("Delete account error:", err);
      setError(err.message || "Unable to delete account.");
    } finally {
      setDeleting(false);
    }
  };

  // BACK TO DASHBOARD
  const handleBack = () => {
    navigate(role === "employer" ? "/employer" : "/job-seeker");
  };

  // PROFILE COMPLETION
  const profileFields =
    role === "jobSeeker"
      ? [
          profile.name,
          profile.phone,
          profile.location,
          profile.bio,
          profile.skills,
          profile.education,
          profile.resumeUrl,
          profile.photoURL,
          profile.headline,
          profile.experience,
          profile.projects,
          profile.certifications,
          profile.linkedinUrl,
          profile.githubUrl,
          profile.portfolioUrl,
          profile.graduationYear,
        ]
      : [
          profile.name,
          profile.phone,
          profile.location,
          profile.bio,
          profile.companyName,
          profile.companyWebsite,
          profile.companyDescription,
          profile.photoURL,
          profile.industry,
          profile.companyLocation,
        ];

  const completedFields = profileFields.filter(
    (field) => String(field ?? "").trim() !== ""
  ).length;

  const profileCompletion = profileFields.length
    ? Math.round((completedFields / profileFields.length) * 100)
    : 0;

  const roleLabel = role === "employer" ? "Employer" : "Job Seeker";

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-slate-500">Loading profile...</p>
      </div>
    );
  }

  const inputClass =
    "w-full px-4 py-3 border border-slate-300 rounded-lg outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  const labelClass = "block text-sm font-medium text-slate-700 mb-2";

  return (
    <div className="min-h-screen bg-slate-50">
      {/* NAVBAR */}
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <button
            onClick={handleBack}
            className="text-2xl font-bold text-blue-600"
          >
            JobHub
          </button>

          <button
            onClick={handleBack}
            className="text-sm font-medium text-slate-600 hover:text-blue-600"
          >
            ← Back to Dashboard
          </button>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-10">
        {/* HEADING */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">My Profile</h1>
          <p className="text-slate-500 mt-2">
            Manage your personal and professional information.
          </p>
        </div>

        {/* MESSAGES */}
        {message && (
          <div className="mb-6 p-4 rounded-lg bg-green-50 border border-green-200 text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* PROFILE HEADER */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-500 px-8 py-8">
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="w-28 h-28 rounded-full bg-white flex items-center justify-center overflow-hidden border-4 border-white/50 shrink-0">
                {profile.photoURL ? (
                  <img
                    src={profile.photoURL}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-3xl font-bold text-blue-600">
                    {profile.name
                      ? profile.name.charAt(0).toUpperCase()
                      : "U"}
                  </span>
                )}
              </div>

              <div className="text-white text-center sm:text-left">
                <h2 className="text-2xl font-bold">
                  {profile.name || "Your Name"}
                </h2>

                <p className="text-blue-100 mt-1">{profile.email}</p>

                <p className="text-blue-100 text-sm mt-1">{roleLabel}</p>

                {role === "jobSeeker" && profile.headline && (
                  <p className="text-blue-100 text-sm mt-2">
                    {profile.headline}
                  </p>
                )}

                <label className="inline-block mt-3 px-4 py-2 bg-white text-blue-600 text-sm font-semibold rounded-lg cursor-pointer hover:bg-blue-50 transition">
                  Upload Profile Picture
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handlePhotoUpload}
                  />
                </label>

                <p className="text-xs text-blue-100 mt-2">
                  Maximum image size: 2 MB
                </p>
              </div>
            </div>
          </div>

          {/* PROFILE COMPLETION */}
          <div className="px-8 pt-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-slate-700">
                Profile Completion
              </p>

              <p className="text-sm font-semibold text-blue-600">
                {profileCompletion}%
              </p>
            </div>

            <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all duration-300"
                style={{ width: `${profileCompletion}%` }}
              />
            </div>
          </div>

          {/* PROFILE FORM */}
          <form onSubmit={handleSave} className="p-8 space-y-8">
            <section>
              <h3 className="text-lg font-semibold text-slate-900 mb-4">
                Basic Information
              </h3>

              <div className="grid md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>Full Name</label>
                  <input
                    type="text"
                    name="name"
                    value={profile.name}
                    onChange={handleChange}
                    maxLength={80}
                    required
                    className={inputClass}
                    placeholder="Enter your full name"
                  />
                </div>

                <div>
                  <label className={labelClass}>Email</label>
                  <input
                    type="email"
                    value={profile.email}
                    disabled
                    className={`${inputClass} bg-slate-100 text-slate-500 cursor-not-allowed`}
                  />
                </div>

                <div>
                  <label className={labelClass}>Phone Number</label>
                  <input
                    type="tel"
                    name="phone"
                    value={profile.phone}
                    onChange={handleChange}
                    inputMode="numeric"
                    maxLength={10}
                    required
                    className={inputClass}
                    placeholder="9876543210"
                  />
                </div>

                <div>
                  <label className={labelClass}>Location</label>
                  <input
                    type="text"
                    name="location"
                    value={profile.location}
                    onChange={handleChange}
                    className={inputClass}
                    placeholder="e.g. Chennai, India"
                  />
                </div>
              </div>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-slate-900 mb-4">
                About
              </h3>

              <textarea
                name="bio"
                value={profile.bio}
                onChange={handleChange}
                rows="4"
                maxLength={500}
                className={`${inputClass} resize-none`}
                placeholder="Tell us about yourself..."
              />
            </section>

            {/* JOB SEEKER FIELDS */}
            {role === "jobSeeker" && (
              <>
                <section>
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">
                    Education and Skills
                  </h3>

                  <div className="space-y-5">
                    <div>
                      <label className={labelClass}>Skills</label>
                      <input
                        type="text"
                        name="skills"
                        value={profile.skills}
                        onChange={handleChange}
                        className={inputClass}
                        placeholder="Java, React, Python, AWS"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Education</label>
                      <input
                        type="text"
                        name="education"
                        value={profile.education}
                        onChange={handleChange}
                        className={inputClass}
                        placeholder="B.Tech Computer Science"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Graduation Year</label>
                      <input
                        type="number"
                        name="graduationYear"
                        value={profile.graduationYear}
                        onChange={handleChange}
                        min="1900"
                        max={new Date().getFullYear() + 10}
                        className={inputClass}
                        placeholder="e.g. 2028"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Resume Link</label>
                      <input
                        type="url"
                        name="resumeUrl"
                        value={profile.resumeUrl}
                        onChange={handleChange}
                        className={inputClass}
                        placeholder="https://..."
                      />
                    </div>
                  </div>
                </section>

                <section>
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">
                    Professional Details
                  </h3>

                  <div className="space-y-5">
                    <div>
                      <label className={labelClass}>
                        Professional Headline
                      </label>
                      <input
                        type="text"
                        name="headline"
                        value={profile.headline}
                        onChange={handleChange}
                        maxLength={150}
                        className={inputClass}
                        placeholder="e.g. Full Stack Developer | React | Node.js"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Experience</label>
                      <textarea
                        name="experience"
                        value={profile.experience}
                        onChange={handleChange}
                        rows="4"
                        className={inputClass}
                        placeholder="Describe your internships or work experience"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Projects</label>
                      <textarea
                        name="projects"
                        value={profile.projects}
                        onChange={handleChange}
                        rows="4"
                        className={inputClass}
                        placeholder="Describe your projects and contributions"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Certifications</label>
                      <textarea
                        name="certifications"
                        value={profile.certifications}
                        onChange={handleChange}
                        rows="3"
                        className={inputClass}
                        placeholder="List your certifications"
                      />
                    </div>
                  </div>
                </section>

                <section>
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">
                    Professional Links
                  </h3>

                  <div className="space-y-5">
                    <div>
                      <label className={labelClass}>LinkedIn URL</label>
                      <input
                        type="url"
                        name="linkedinUrl"
                        value={profile.linkedinUrl}
                        onChange={handleChange}
                        className={inputClass}
                        placeholder="https://linkedin.com/in/your-profile"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>GitHub URL</label>
                      <input
                        type="url"
                        name="githubUrl"
                        value={profile.githubUrl}
                        onChange={handleChange}
                        className={inputClass}
                        placeholder="https://github.com/your-username"
                      />
                    </div>

                    <div>
                      <label className={labelClass}>Portfolio URL</label>
                      <input
                        type="url"
                        name="portfolioUrl"
                        value={profile.portfolioUrl}
                        onChange={handleChange}
                        className={inputClass}
                        placeholder="https://your-portfolio.com"
                      />
                    </div>
                  </div>
                </section>

                <section className="rounded-xl border border-blue-200 bg-blue-50 p-5">
                  <h3 className="text-lg font-semibold text-slate-900">
                    Public Profile Visibility
                  </h3>

                  <p className="text-sm text-slate-600 mt-2 mb-4">
                    Allow employers on JobHub to discover and view your
                    professional profile.
                  </p>

                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={profile.profileVisibility}
                      onChange={(e) =>
                        setProfile((prev) => ({
                          ...prev,
                          profileVisibility: e.target.checked,
                        }))
                      }
                      className="w-5 h-5 accent-blue-600"
                    />

                    <span className="font-medium text-slate-800">
                      Make my profile visible to employers
                    </span>
                  </label>

                  <p className="text-xs text-slate-500 mt-3">
                    When enabled, employers can find your profile through
                    Find Candidates. Your email and phone number are not
                    included in the candidate profile API.
                  </p>
                </section>
              </>
            )}

            {/* EMPLOYER FIELDS */}
            {role === "employer" && (
              <section>
                <h3 className="text-lg font-semibold text-slate-900 mb-4">
                  Company Information
                </h3>

                <div className="space-y-5">
                  <div>
                    <label className={labelClass}>Company Name</label>
                    <input
                      type="text"
                      name="companyName"
                      value={profile.companyName}
                      onChange={handleChange}
                      maxLength={100}
                      required
                      className={inputClass}
                      placeholder="Company name"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Industry</label>
                    <input
                      type="text"
                      name="industry"
                      value={profile.industry}
                      onChange={handleChange}
                      className={inputClass}
                      placeholder="e.g. Information Technology"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Company Location</label>
                    <input
                      type="text"
                      name="companyLocation"
                      value={profile.companyLocation}
                      onChange={handleChange}
                      className={inputClass}
                      placeholder="e.g. Hyderabad, India"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Company Website</label>
                    <input
                      type="url"
                      name="companyWebsite"
                      value={profile.companyWebsite}
                      onChange={handleChange}
                      className={inputClass}
                      placeholder="https://example.com"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Company Description</label>
                    <textarea
                      name="companyDescription"
                      value={profile.companyDescription}
                      onChange={handleChange}
                      rows="5"
                      maxLength={1000}
                      className={inputClass}
                      placeholder="Tell candidates about your company..."
                    />
                  </div>
                </div>
              </section>
            )}

            {/* SAVE PROFILE */}
            <div className="pt-4 border-t border-slate-200">
              <button
                type="submit"
                disabled={saving}
                className="w-full md:w-auto px-8 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold rounded-lg transition"
              >
                {saving ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>

          {/* DANGER ZONE */}
          <div className="mx-8 mb-8 border-t border-red-200 pt-6">
            <h3 className="text-lg font-semibold text-red-700">
              Danger Zone
            </h3>

            <p className="text-sm text-slate-600 mt-2 mb-4">
              Permanently delete your JobHub account and associated database
              records. This action cannot be undone.
            </p>

            <button
              type="button"
              onClick={() => {
                setError("");
                setDeleteEmail("");
                setDeleteConfirmation("");
                setShowDeleteDialog(true);
              }}
              className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition"
            >
              Delete Account
            </button>
          </div>
        </div>
      </main>

      {/* DELETE CONFIRMATION DIALOG */}
      {showDeleteDialog && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center px-4 py-6">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl p-6">
            <h2 className="text-xl font-bold text-red-700">
              Delete your account?
            </h2>

            <p className="text-sm text-slate-600 mt-3">
              This permanently deletes your account. Your saved jobs,
              notifications and related applications will also be deleted.
            </p>

            {role === "employer" && (
              <p className="text-sm text-red-700 font-medium mt-3">
                Your posted jobs and applications associated with those jobs
                will also be deleted.
              </p>
            )}

            <form onSubmit={handleDeleteAccount} className="mt-5 space-y-4">
              <div>
                <label className={labelClass}>
                  Enter your registered email
                </label>

                <input
                  type="email"
                  value={deleteEmail}
                  onChange={(e) => setDeleteEmail(e.target.value)}
                  className={inputClass}
                  placeholder={profile.email}
                  required
                  disabled={deleting}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Type DELETE to confirm
                </label>

                <input
                  type="text"
                  value={deleteConfirmation}
                  onChange={(e) => setDeleteConfirmation(e.target.value)}
                  className={inputClass}
                  placeholder="DELETE"
                  required
                  disabled={deleting}
                />
              </div>

              {error && (
                <p className="text-sm text-red-600">{error}</p>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteDialog(false);
                    setError("");
                  }}
                  disabled={deleting}
                  className="flex-1 px-4 py-3 border border-slate-300 text-slate-700 font-semibold rounded-lg hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    deleting ||
                    deleteConfirmation !== "DELETE" ||
                    deleteEmail.trim().toLowerCase() !==
                      profile.email.toLowerCase()
                  }
                  className="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg disabled:bg-red-300"
                >
                  {deleting ? "Deleting..." : "Permanently Delete"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Profile;
