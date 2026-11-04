import React, { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useRequireAdmin } from "@/contexts/AdminAuthContext";
import { adminApi } from "@/services/adminApi";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";

export default function AdminSettings() {
  // Check whether the current user is authenticated as an admin.
  const { isLoading, isAuthenticated } = useRequireAdmin();
  // Store the values entered into the password-change form.
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Control whether each password field displays visible text.
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Track form submission and display feedback to the admin.
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Track whether the new password field has been left by the user.
  const [newPasswordTouched, setNewPasswordTouched] = useState(false);

  // Track whether password confirmation needs validation feedback.
  const [confirmPasswordTouched, setConfirmPasswordTouched] = useState(false);

  // Handle the admin password-change form submission.
  const handleChangePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Clear previous feedback messages.
    setError("");
    setSuccess("");

    // Require the administrator to enter their current password.
    if (!oldPassword.trim()) {
      setError("Please enter your current password.");
      return;
    }

    // Prevent submission and display the error under the New Password field.
    if (newPassword.length < 8) {
      setNewPasswordTouched(true);
      return;
    }

    // Prevent submission and show the mismatch under Confirm New Password.
    if (newPassword !== confirmPassword) {
      setConfirmPasswordTouched(true);
      return;
    }

    // Prevent submitting the same password as the current one.
    if (oldPassword === newPassword) {
      setError("New password must be different from the current password.");
      return;
    }

    setIsSubmitting(true);

    try {
      // Send the current and new passwords to the authenticated backend API.
      await adminApi.changePassword(oldPassword, newPassword);

      // Clear sensitive form values after a successful password change.
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");

      // Reset field validation after a successful password change.
      setNewPasswordTouched(false);
      setConfirmPasswordTouched(false);

      // Display confirmation to the admin.
      setSuccess("Password changed successfully.");
    } catch (err) {
      // Display the backend error, such as an incorrect current password.
      setError(
        err instanceof Error
          ? err.message
          : (err as { message?: string })?.message ||
              "Failed to change password.",
      );
    } finally {
      // Re-enable the form after the request finishes.
      setIsSubmitting(false);
    }
  };

  // Do not display admin settings while authentication
  // is loading or if the user is not authenticated.
  if (isLoading || !isAuthenticated) {
    return null;
  }

  return (
    // Use the existing admin layout for consistent styling.
    <AdminLayout>
      <div className="space-y-6">
        {/* Page heading */}
        <div>
          <h1 className="text-3xl font-bold text-white">Admin Settings</h1>

          <p className="mt-2 text-gray-400">
            Manage your account security and administrator access.
          </p>
        </div>

        {/* Change Password section */}
        <div className="w-full max-w-lg rounded-lg border border-purple-900/30 bg-[#190F31] p-6">
          <h2 className="text-xl font-semibold text-white">Change Password</h2>

          <p className="mt-2 mb-6 text-sm text-gray-400">
            Update your administrator account password.
          </p>

          {/* Submit the password-change request using our existing handler. */}
          {/* Use our custom validation messages instead of browser popups. */}
          <form
            onSubmit={handleChangePassword}
            noValidate
            className="max-w-md space-y-4"
          >
            {/* Current password field */}
            <div>
              <label
                htmlFor="oldPassword"
                className="block text-sm font-medium text-gray-300 mb-2"
              >
                Current Password
              </label>

              {/* Position the visibility button inside the password field. */}
              <div className="relative">
                <input
                  id="oldPassword"
                  name="oldPassword"
                  type={showOldPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="appearance-none relative block w-full px-3 py-3 pr-12 border border-purple-900/30 placeholder-gray-500 text-white bg-[#0E0A1B] rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent sm:text-sm"
                  placeholder="Enter your current password"
                />

                {/* Toggle visibility without submitting the form. */}
                <button
                  type="button"
                  onClick={() => setShowOldPassword(!showOldPassword)}
                  aria-label={
                    showOldPassword
                      ? "Hide current password"
                      : "Show current password"
                  }
                  aria-pressed={showOldPassword}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-white"
                >
                  {showOldPassword ? (
                    <EyeSlashIcon className="h-5 w-5" />
                  ) : (
                    <EyeIcon className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* New password field */}
            <div>
              <label
                htmlFor="newPassword"
                className="block text-sm font-medium text-gray-300 mb-2"
              >
                New Password
              </label>

              {/* Position the visibility button inside the password field. */}
              <div className="relative">
                <input
                  id="newPassword"
                  name="newPassword"
                  type={showNewPassword ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  onBlur={() => setNewPasswordTouched(true)}
                  className="appearance-none relative block w-full px-3 py-3 pr-12 border border-purple-900/30 placeholder-gray-500 text-white bg-[#0E0A1B] rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent sm:text-sm"
                  placeholder="Enter your new password"
                />

                {/* Toggle visibility without submitting the form. */}
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  aria-label={
                    showNewPassword ? "Hide new password" : "Show new password"
                  }
                  aria-pressed={showNewPassword}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-white"
                >
                  {showNewPassword ? (
                    <EyeSlashIcon className="h-5 w-5" />
                  ) : (
                    <EyeIcon className="h-5 w-5" />
                  )}
                </button>
              </div>
              {/* Show the minimum-length error after leaving the field or attempting submission. */}
              {newPasswordTouched && newPassword.length < 8 && (
                <p role="alert" className="mt-2 text-xs text-red-400">
                  New password must be at least 8 characters long.
                </p>
              )}
              {/* Explain the current password requirements to the administrator. */}
              <p className="mt-2 text-xs text-purple-300">
                Password must be at least 8 characters long.
              </p>
              <p className="mt-2 text-xs text-purple-300">
                No specific letters, numbers, or symbols are prohibited.
              </p>
            </div>

            {/* Confirm new password field */}
            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-gray-300 mb-2"
              >
                Confirm New Password
              </label>

              {/* Position the visibility button inside the password field. */}
              <div className="relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="appearance-none relative block w-full px-3 py-3 pr-12 border border-purple-900/30 placeholder-gray-500 text-white bg-[#0E0A1B] rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent sm:text-sm"
                  placeholder="Confirm your new password"
                />

                {/* Toggle visibility without submitting the form. */}
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirmed password"
                      : "Show confirmed password"
                  }
                  aria-pressed={showConfirmPassword}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-white"
                >
                  {showConfirmPassword ? (
                    <EyeSlashIcon className="h-5 w-5" />
                  ) : (
                    <EyeIcon className="h-5 w-5" />
                  )}
                </button>
              </div>
              {/* Show an incorrect character immediately, or a missing/incomplete confirmation after submission. */}
              {(!newPassword.startsWith(confirmPassword) ||
                (confirmPasswordTouched &&
                  newPassword !== confirmPassword)) && (
                <p role="alert" className="mt-2 text-xs text-red-400">
                  New passwords do not match.
                </p>
              )}
            </div>

            {/* Display password-change errors. */}
            {error && (
              <div
                role="alert"
                className="rounded-md bg-red-900/30 border border-red-500/50 p-4"
              >
                <p className="text-sm text-red-200">{error}</p>
              </div>
            )}

            {/* Display confirmation when the password is changed successfully. */}
            {success && (
              <div
                role="status"
                className="rounded-md bg-green-900/30 border border-green-500/50 p-4"
              >
                <p className="text-sm text-green-200">{success}</p>
              </div>
            )}

            {/* Disable the button while the password-change request is processing. */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? "Updating Password..." : "Change Password"}
            </button>
          </form>
        </div>

        {/* Two-Factor Authentication section will be added here. */}

        {/* Admin Member Management section will be added here. */}
      </div>
    </AdminLayout>
  );
}
