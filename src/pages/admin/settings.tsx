import React, { useEffect, useState } from "react";
import QRCode from "react-qr-code";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useRequireAdmin, useAdminAuth } from "@/contexts/AdminAuthContext";
import { AdminMembers } from "@/components/admin/AdminMembers";
import { adminApi } from "@/services/adminApi";
import {
  EyeIcon,
  EyeSlashIcon,
  ClipboardDocumentIcon,
  CheckIcon,
} from "@heroicons/react/24/outline";

export default function AdminSettings() {
  // Check whether the current user is authenticated as an admin.
  const { isLoading, isAuthenticated } = useRequireAdmin();
  const { user } = useAdminAuth();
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

  // Authenticator-app enrollment
  const [showTotpSetup, setShowTotpSetup] = useState(false);
  const [totpSecret, setTotpSecret] = useState("");
  const [totpUrl, setTotpUrl] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [isTotpLoading, setIsTotpLoading] = useState(false);
  const [totpError, setTotpError] = useState("");
  const [totpSuccess, setTotpSuccess] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [recoveryCodesCopied, setRecoveryCodesCopied] = useState(false);
  const [recoveryCopyError, setRecoveryCopyError] = useState("");

  useEffect(() => {
    setRecoveryCodesCopied(false);
    setRecoveryCopyError("");
  }, [recoveryCodes]);

  // Email 2FA enrollment
  const [showEmailSetup, setShowEmailSetup] = useState(false);
  const [emailCode, setEmailCode] = useState("");
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [emailSuccess, setEmailSuccess] = useState("");

  // Switching from authenticator app to email
  const [showEmailSwitch, setShowEmailSwitch] = useState(false);
  const [switchStep, setSwitchStep] = useState<"totp" | "email">("totp");
  const [switchTotpCode, setSwitchTotpCode] = useState("");
  const [switchEmailCode, setSwitchEmailCode] = useState("");
  const [isSwitchLoading, setIsSwitchLoading] = useState(false);
  const [switchError, setSwitchError] = useState("");

  // SMS 2FA enrollment and switching
  const [showSmsSetup, setShowSmsSetup] = useState(false);
  const [smsStep, setSmsStep] = useState<"phone" | "verify">("phone");
  const [smsPhoneNumber, setSmsPhoneNumber] = useState("");
  const [smsCode, setSmsCode] = useState("");
  const [smsTotpCode, setSmsTotpCode] = useState("");
  const [isSmsLoading, setIsSmsLoading] = useState(false);
  const [smsError, setSmsError] = useState("");
  const [smsSuccess, setSmsSuccess] = useState("");

  // Current administrator's 2FA status
  const [twoFactorStatus, setTwoFactorStatus] = useState<{
    enabled: boolean;
    method: string | null;
  } | null>(null);

  const [isTwoFactorStatusLoading, setIsTwoFactorStatusLoading] =
    useState(true);

  const [twoFactorStatusError, setTwoFactorStatusError] = useState("");

  useEffect(() => {
    if (!isAuthenticated || isLoading) return;

    let cancelled = false;

    const loadStatus = async () => {
      try {
        const status = await adminApi.getTwoFactorStatus();

        if (!cancelled) {
          setTwoFactorStatus(status);
          setTwoFactorStatusError("");
        }
      } catch (err) {
        if (!cancelled) {
          setTwoFactorStatusError(
            err instanceof Error
              ? err.message
              : "Unable to load two-factor authentication status.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsTwoFactorStatusLoading(false);
        }
      }
    };

    void loadStatus();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isLoading]);

  const handleStartTotpEnrollment = async () => {
    setIsTotpLoading(true);
    setTotpError("");
    setTotpSuccess("");
    setRecoveryCodes([]);

    try {
      const setup = await adminApi.startTotpEnrollment();

      if (!setup.secret || !setup.otpauthUrl) {
        throw new Error("Incomplete authenticator setup response.");
      }

      setTotpSecret(setup.secret);
      setTotpUrl(setup.otpauthUrl);
      setTotpCode("");
      setShowTotpSetup(true);
    } catch (err) {
      setTotpError(
        err instanceof Error ? err.message : "Unable to start setup.",
      );
    } finally {
      setIsTotpLoading(false);
    }
  };

  const handleConfirmTotpEnrollment = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(totpCode)) {
      setTotpError("Enter a valid six-digit code.");
      return;
    }

    setIsTotpLoading(true);
    setTotpError("");

    try {
      const result = await adminApi.confirmTotpEnrollment(totpCode);

      if (result.enrolled !== true) {
        throw new Error("Enrollment was not confirmed.");
      }

      setTwoFactorStatus({ enabled: true, method: "totp" });
      setRecoveryCodes(result.recoveryCodes);
      setTotpSecret("");
      setTotpUrl("");
      setTotpCode("");
      setShowTotpSetup(false);
      setTotpSuccess("Authenticator app enabled successfully.");
    } catch (err) {
      setTotpError(err instanceof Error ? err.message : "Enrollment failed.");
    } finally {
      setIsTotpLoading(false);
    }
  };

  // Start email 2FA enrollment when 2FA is disabled.
  const handleStartEmailEnrollment = async () => {
    setIsEmailLoading(true);
    setEmailError("");
    setEmailSuccess("");
    setRecoveryCodes([]);

    try {
      await adminApi.startEmailEnrollment();
      setEmailCode("");
      setShowEmailSetup(true);
    } catch (err) {
      setEmailError(
        err instanceof Error ? err.message : "Unable to start email setup.",
      );
    } finally {
      setIsEmailLoading(false);
    }
  };

  // Confirm email enrollment using the emailed code.
  const handleConfirmEmailEnrollment = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(emailCode)) {
      setEmailError("Enter a valid six-digit code.");
      return;
    }

    setIsEmailLoading(true);
    setEmailError("");

    try {
      const result = await adminApi.confirmEmailEnrollment(emailCode);

      if (result.enrolled !== true) {
        throw new Error("Email enrollment was not confirmed.");
      }

      setTwoFactorStatus({ enabled: true, method: "email" });
      setRecoveryCodes(result.recoveryCodes);
      setShowEmailSetup(false);
      setEmailCode("");
      setEmailSuccess("Email verification enabled successfully.");
    } catch (err) {
      setEmailError(
        err instanceof Error ? err.message : "Email enrollment failed.",
      );
    } finally {
      setIsEmailLoading(false);
    }
  };

  // Verify the existing authenticator before requesting an email switch.
  const handleStartEmailSwitch = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(switchTotpCode)) {
      setSwitchError("Enter a valid six-digit authenticator code.");
      return;
    }

    setIsSwitchLoading(true);
    setSwitchError("");

    try {
      await adminApi.startTotpToEmailSwitch(switchTotpCode);
      setSwitchStep("email");
      setSwitchTotpCode("");
      setSwitchEmailCode("");
    } catch (err) {
      setSwitchError(
        (err as { message?: string })?.message ||
          "Unable to start email switch.",
      );
    } finally {
      setIsSwitchLoading(false);
    }
  };

  // Complete the switch using the email verification code.
  const handleConfirmEmailSwitch = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(switchEmailCode)) {
      setSwitchError("Enter a valid six-digit email code.");
      return;
    }

    setIsSwitchLoading(true);
    setSwitchError("");

    try {
      const result = await adminApi.confirmTotpToEmailSwitch(switchEmailCode);

      if (
        !Array.isArray(result.recoveryCodes) ||
        result.recoveryCodes.length === 0
      ) {
        throw new Error("Switch response did not include recovery codes.");
      }

      setTwoFactorStatus({ enabled: true, method: "email" });
      setRecoveryCodes(result.recoveryCodes);
      setShowEmailSwitch(false);
      setSwitchStep("totp");
      setSwitchTotpCode("");
      setSwitchEmailCode("");
      setEmailSuccess("Email verification is now your active 2FA method.");
    } catch (err) {
      setSwitchError(
        (err as { message?: string })?.message ||
          "Unable to confirm email switch.",
      );
    } finally {
      setIsSwitchLoading(false);
    }
  };

  // Reset the SMS setup form.
  const resetSmsSetup = () => {
    setShowSmsSetup(false);
    setSmsStep("phone");
    setSmsPhoneNumber("");
    setSmsCode("");
    setSmsTotpCode("");
    setSmsError("");
  };

  // Start SMS enrollment or switch from the authenticator app.
  const handleStartSmsSetup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSmsError("");
    setSmsSuccess("");

    const phoneNumber = smsPhoneNumber.trim();

    if (!/^\+[1-9]\d{7,14}$/.test(phoneNumber)) {
      setSmsError(
        "Enter a valid phone number with its country code, such as +16021234567.",
      );
      return;
    }

    const isSwitching =
      twoFactorStatus?.enabled && twoFactorStatus.method === "totp";

    if (isSwitching && !/^\d{6}$/.test(smsTotpCode)) {
      setSmsError("Enter a valid six-digit authenticator code.");
      return;
    }

    setIsSmsLoading(true);

    try {
      if (isSwitching) {
        await adminApi.startTotpToSmsSwitch(smsTotpCode, phoneNumber);
      } else if (twoFactorStatus?.enabled === false) {
        await adminApi.startSmsEnrollment(phoneNumber);
      } else {
        throw new Error("SMS setup is not available.");
      }

      setSmsTotpCode("");
      setSmsCode("");
      setSmsStep("verify");
    } catch (err) {
      setSmsError(
        (err as { message?: string })?.message ||
          "Unable to send SMS verification code.",
      );
    } finally {
      setIsSmsLoading(false);
    }
  };

  // Confirm SMS enrollment or complete the method switch.
  const handleConfirmSmsSetup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSmsError("");

    if (!/^\d{6}$/.test(smsCode)) {
      setSmsError("Enter a valid six-digit SMS verification code.");
      return;
    }

    setIsSmsLoading(true);

    try {
      const isSwitching =
        twoFactorStatus?.enabled && twoFactorStatus.method === "totp";

      let codes: string[];

      if (isSwitching) {
        const result = await adminApi.confirmTotpToSmsSwitch(smsCode);

        codes = result.recoveryCodes;
      } else if (twoFactorStatus?.enabled === false) {
        const result = await adminApi.confirmSmsEnrollment(smsCode);

        if (result.enrolled !== true) {
          throw new Error("SMS enrollment was not confirmed.");
        }

        codes = result.recoveryCodes;
      } else {
        throw new Error("SMS setup is not available.");
      }

      if (!Array.isArray(codes) || codes.length === 0) {
        throw new Error("No recovery codes were returned.");
      }

      setTwoFactorStatus({
        enabled: true,
        method: "sms",
      });

      setRecoveryCodes(codes);
      resetSmsSetup();

      setSmsSuccess(
        isSwitching
          ? "SMS verification is now your active 2FA method."
          : "SMS verification enabled successfully.",
      );
    } catch (err) {
      setSmsError(
        (err as { message?: string })?.message || "SMS verification failed.",
      );
    } finally {
      setIsSmsLoading(false);
    }
  };

  // Copy all recovery codes to the administrator's clipboard.
  const handleCopyRecoveryCodes = async () => {
    setRecoveryCopyError("");
    setRecoveryCodesCopied(false);

    try {
      await navigator.clipboard.writeText(recoveryCodes.join("\n"));
      setRecoveryCodesCopied(true);
    } catch {
      setRecoveryCopyError(
        "Unable to copy recovery codes. Please copy them manually.",
      );
    }
  };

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

        {/* Administrator member management — account owner only */}
        {user?.adminRole === "owner" &&
          user.twoFactorEnabled === true &&
          user.twoFactorVerified === true && <AdminMembers />}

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

        {/* Two-Factor Authentication section */}
        <div className="w-full max-w-lg rounded-lg border border-purple-900/30 bg-[#190F31] p-6">
          <h2 className="text-xl font-semibold text-white">
            Two-Factor Authentication (2FA)
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Add an extra layer of security to your administrator account.
            Two-factor authentication is currently optional.
          </p>

          <div className="mt-5">
            {isTwoFactorStatusLoading ? (
              <p className="text-sm text-gray-400">Loading 2FA status...</p>
            ) : twoFactorStatusError ? (
              <p role="alert" className="text-sm text-red-400">
                {twoFactorStatusError}
              </p>
            ) : (
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    twoFactorStatus?.enabled ? "bg-green-400" : "bg-gray-500"
                  }`}
                />
                <span className="text-sm text-gray-200">
                  {twoFactorStatus?.enabled
                    ? "Two-factor authentication is enabled"
                    : "Two-factor authentication is not enabled"}
                </span>
              </div>
            )}
          </div>

          {totpError && (
            <p role="alert" className="mt-4 text-sm text-red-400">
              {totpError}
            </p>
          )}

          {totpSuccess && (
            <p role="status" className="mt-4 text-sm text-green-400">
              {totpSuccess}
            </p>
          )}

          <div className="mt-6 space-y-4">
            <div className="rounded-lg border border-purple-900/30 bg-[#0E0A1B] p-4">
              <h3 className="font-medium text-white">Authenticator App</h3>

              <p className="mt-2 text-sm text-gray-400">
                Use Google Authenticator, Microsoft Authenticator, or Duo Mobile
                to generate verification codes.
              </p>

              {twoFactorStatus?.enabled ? (
                <p className="mt-4 text-sm text-green-400">
                  {twoFactorStatus.method === "totp"
                    ? "Authenticator app is active."
                    : `Active method: ${twoFactorStatus.method || "Unknown"}`}
                </p>
              ) : (
                <>
                  {!showTotpSetup && (
                    <button
                      type="button"
                      onClick={handleStartTotpEnrollment}
                      disabled={
                        isTotpLoading ||
                        isSmsLoading ||
                        showSmsSetup ||
                        isTwoFactorStatusLoading ||
                        !!twoFactorStatusError ||
                        !twoFactorStatus
                      }
                      className="mt-4 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50"
                    >
                      {isTotpLoading
                        ? "Preparing..."
                        : "Set Up Authenticator App"}
                    </button>
                  )}

                  {showTotpSetup && totpUrl && (
                    <div className="mt-5 space-y-4">
                      <p className="text-sm text-gray-300">
                        Scan this QR code using your authenticator app.
                      </p>

                      <div className="inline-block rounded-lg bg-white p-4">
                        <QRCode value={totpUrl} size={180} />
                      </div>

                      <div>
                        <p className="text-sm text-gray-300">
                          Can&apos;t scan the QR code? Enter this setup key manually:
                        </p>
                        <p className="mt-2 break-all rounded-md bg-[#190F31] p-3 font-mono text-sm text-purple-200">
                          {totpSecret}
                        </p>
                      </div>

                      <form
                        onSubmit={handleConfirmTotpEnrollment}
                        className="space-y-3"
                      >
                        <label
                          htmlFor="totpEnrollmentCode"
                          className="block text-sm text-gray-300"
                        >
                          Six-digit verification code
                        </label>

                        <input
                          id="totpEnrollmentCode"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          value={totpCode}
                          onChange={(e) =>
                            setTotpCode(e.target.value.replace(/\D/g, ""))
                          }
                          placeholder="000000"
                          className="w-full rounded-lg border border-purple-900/30 bg-[#190F31] p-3 text-center text-lg tracking-widest text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />

                        <button
                          type="submit"
                          disabled={isTotpLoading || totpCode.length !== 6}
                          className="w-full rounded-lg bg-purple-600 p-3 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50"
                        >
                          {isTotpLoading
                            ? "Verifying..."
                            : "Verify and Enable 2FA"}
                        </button>
                      </form>

                      <button
                        type="button"
                        onClick={() => {
                          setShowTotpSetup(false);
                          setTotpSecret("");
                          setTotpUrl("");
                          setTotpCode("");
                          setTotpError("");
                        }}
                        className="text-sm text-gray-400 hover:text-white"
                      >
                        Cancel setup
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="rounded-lg border border-purple-900/30 bg-[#0E0A1B] p-4">
              <h3 className="font-medium text-white">Email Verification</h3>

              <p className="mt-2 text-sm text-gray-400">
                Receive a six-digit verification code through your email.
              </p>

              {twoFactorStatus?.enabled &&
                twoFactorStatus.method === "email" && (
                  <p className="mt-4 text-sm text-green-400">
                    Email verification is active.
                  </p>
                )}

              {emailError && (
                <p role="alert" className="mt-4 text-sm text-red-400">
                  {emailError}
                </p>
              )}

              {emailSuccess && (
                <p role="status" className="mt-4 text-sm text-green-400">
                  {emailSuccess}
                </p>
              )}

              {!twoFactorStatus?.enabled &&
                !showEmailSetup &&
                !isTwoFactorStatusLoading &&
                !twoFactorStatusError && (
                  <button
                    type="button"
                    onClick={handleStartEmailEnrollment}
                    disabled={
                      isEmailLoading ||
                      isSmsLoading ||
                      showSmsSetup ||
                      !twoFactorStatus
                    }
                    className="mt-4 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50"
                  >
                    {isEmailLoading
                      ? "Preparing..."
                      : "Set Up Email Verification"}
                  </button>
                )}

              {showEmailSetup && (
                <form
                  onSubmit={handleConfirmEmailEnrollment}
                  className="mt-4 space-y-3"
                >
                  <label
                    htmlFor="emailEnrollmentCode"
                    className="block text-sm text-gray-300"
                  >
                    Enter the six-digit code sent to your email
                  </label>

                  <input
                    id="emailEnrollmentCode"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={emailCode}
                    onChange={(e) =>
                      setEmailCode(e.target.value.replace(/\D/g, ""))
                    }
                    placeholder="000000"
                    className="w-full rounded-lg border border-purple-900/30 bg-[#190F31] p-3 text-center text-lg text-white"
                  />

                  <button
                    type="submit"
                    disabled={isEmailLoading || emailCode.length !== 6}
                    className="w-full rounded-lg bg-purple-600 p-3 text-sm font-medium text-white disabled:opacity-50"
                  >
                    {isEmailLoading
                      ? "Verifying..."
                      : "Verify and Enable Email 2FA"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowEmailSetup(false);
                      setEmailCode("");
                      setEmailError("");
                    }}
                    disabled={isEmailLoading}
                    className="block text-sm text-gray-400 hover:text-white"
                  >
                    Cancel setup
                  </button>
                </form>
              )}

              {twoFactorStatus?.enabled &&
                twoFactorStatus.method === "totp" &&
                !showEmailSwitch && (
                  <button
                    type="button"
                    disabled={isSmsLoading || showSmsSetup}
                    onClick={() => {
                      setShowEmailSwitch(true);
                      setSwitchStep("totp");
                      setSwitchTotpCode("");
                      setSwitchEmailCode("");
                      setSwitchError("");
                    }}
                    className="mt-4 rounded-lg border border-purple-500 px-4 py-2 text-sm text-white hover:bg-purple-900/30"
                  >
                    Switch from Authenticator App to Email
                  </button>
                )}

              {showEmailSwitch && twoFactorStatus?.method === "totp" && (
                <div className="mt-4 space-y-3">
                  {switchError && (
                    <p role="alert" className="text-sm text-red-400">
                      {switchError}
                    </p>
                  )}

                  {switchStep === "totp" ? (
                    <form
                      onSubmit={handleStartEmailSwitch}
                      className="space-y-3"
                    >
                      <p className="text-sm text-gray-300">
                        First, verify your current authenticator app. Your
                        existing 2FA method will remain active until the email
                        verification step succeeds.
                      </p>

                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        aria-label="Current authenticator code"
                        value={switchTotpCode}
                        onChange={(e) =>
                          setSwitchTotpCode(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder="Authenticator code"
                        className="w-full rounded-lg border border-purple-900/30 bg-[#190F31] p-3 text-center text-white"
                      />

                      <button
                        type="submit"
                        disabled={
                          isSwitchLoading || switchTotpCode.length !== 6
                        }
                        className="w-full rounded-lg bg-purple-600 p-3 text-sm text-white disabled:opacity-50"
                      >
                        {isSwitchLoading
                          ? "Verifying..."
                          : "Verify Authenticator"}
                      </button>
                    </form>
                  ) : (
                    <form
                      onSubmit={handleConfirmEmailSwitch}
                      className="space-y-3"
                    >
                      <p className="text-sm text-gray-300">
                        Enter the code sent to your email to complete the
                        switch. Your previous recovery codes will be replaced.
                      </p>

                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        aria-label="Email switch verification code"
                        value={switchEmailCode}
                        onChange={(e) =>
                          setSwitchEmailCode(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder="Email verification code"
                        className="w-full rounded-lg border border-purple-900/30 bg-[#190F31] p-3 text-center text-white"
                      />

                      <button
                        type="submit"
                        disabled={
                          isSwitchLoading || switchEmailCode.length !== 6
                        }
                        className="w-full rounded-lg bg-purple-600 p-3 text-sm text-white disabled:opacity-50"
                      >
                        {isSwitchLoading
                          ? "Switching..."
                          : "Confirm Switch to Email"}
                      </button>
                    </form>
                  )}

                  <button
                    type="button"
                    disabled={isSwitchLoading}
                    onClick={() => {
                      setShowEmailSwitch(false);
                      setSwitchStep("totp");
                      setSwitchTotpCode("");
                      setSwitchEmailCode("");
                      setSwitchError("");
                    }}
                    className="text-sm text-gray-400 hover:text-white"
                  >
                    Cancel switch
                  </button>
                </div>
              )}
            </div>

            {/* SMS Verification */}
            <div className="rounded-lg border border-purple-900/30 bg-[#0E0A1B] p-4">
              <h3 className="font-medium text-white">SMS Verification</h3>

              <p className="mt-2 text-sm text-gray-400">
                Receive a six-digit verification code through your phone.
              </p>

              {twoFactorStatus?.enabled && twoFactorStatus.method === "sms" && (
                <p className="mt-4 text-sm text-green-400">
                  SMS verification is active.
                </p>
              )}

              {smsError && (
                <p role="alert" className="mt-4 text-sm text-red-400">
                  {smsError}
                </p>
              )}

              {smsSuccess && (
                <p role="status" className="mt-4 text-sm text-green-400">
                  {smsSuccess}
                </p>
              )}

              {!isTwoFactorStatusLoading &&
                !twoFactorStatusError &&
                twoFactorStatus &&
                !showSmsSetup &&
                (!twoFactorStatus.enabled ||
                  twoFactorStatus.method === "totp") && (
                  <button
                    type="button"
                    onClick={() => {
                      resetSmsSetup();
                      setSmsSuccess("");
                      setShowSmsSetup(true);
                    }}
                    disabled={
                      isSmsLoading ||
                      isTotpLoading ||
                      isEmailLoading ||
                      isSwitchLoading ||
                      showTotpSetup ||
                      showEmailSetup ||
                      showEmailSwitch
                    }
                    className="mt-4 rounded-lg border border-purple-500 px-4 py-2 text-sm text-white hover:bg-purple-900/30"
                  >
                    {twoFactorStatus.enabled
                      ? "Switch from Authenticator App to SMS"
                      : "Set Up SMS Verification"}
                  </button>
                )}

              {showSmsSetup &&
                twoFactorStatus &&
                (!twoFactorStatus.enabled ||
                  twoFactorStatus.method === "totp") && (
                  <div className="mt-4 space-y-4">
                    {smsStep === "phone" ? (
                      <form
                        onSubmit={handleStartSmsSetup}
                        className="space-y-3"
                      >
                        {twoFactorStatus.enabled &&
                          twoFactorStatus.method === "totp" && (
                            <>
                              <p className="text-sm text-gray-300">
                                Verify your current authenticator app before
                                switching to SMS. Your existing authentication
                                method will remain active until SMS verification
                                succeeds.
                              </p>

                              <label
                                htmlFor="smsTotpCode"
                                className="block text-sm text-gray-300"
                              >
                                Current authenticator code
                              </label>

                              <input
                                id="smsTotpCode"
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                maxLength={6}
                                value={smsTotpCode}
                                onChange={(e) =>
                                  setSmsTotpCode(
                                    e.target.value.replace(/\D/g, ""),
                                  )
                                }
                                placeholder="000000"
                                className="w-full rounded-lg border border-purple-900/30 bg-[#190F31] p-3 text-center text-white"
                                required
                              />
                            </>
                          )}

                        <label
                          htmlFor="smsPhoneNumber"
                          className="block text-sm text-gray-300"
                        >
                          Phone number
                        </label>

                        <input
                          id="smsPhoneNumber"
                          type="tel"
                          autoComplete="tel"
                          value={smsPhoneNumber}
                          onChange={(e) => setSmsPhoneNumber(e.target.value)}
                          placeholder="+16021234567"
                          className="w-full rounded-lg border border-purple-900/30 bg-[#190F31] p-3 text-white"
                          required
                        />

                        <p className="text-xs text-purple-300">
                          Include your international country code, such as +1
                          for the United States.
                        </p>

                        <button
                          type="submit"
                          disabled={
                            isSmsLoading ||
                            !smsPhoneNumber.trim() ||
                            (twoFactorStatus.enabled &&
                              smsTotpCode.length !== 6)
                          }
                          className="w-full rounded-lg bg-purple-600 p-3 text-sm font-medium text-white disabled:opacity-50"
                        >
                          {isSmsLoading
                            ? "Sending..."
                            : "Send Verification Code"}
                        </button>
                      </form>
                    ) : (
                      <form
                        onSubmit={handleConfirmSmsSetup}
                        className="space-y-3"
                      >
                        <p className="text-sm text-gray-300">
                          Enter the six-digit verification code sent to your
                          phone.
                        </p>

                        {twoFactorStatus.enabled && (
                          <p className="text-xs text-yellow-200">
                            Your previous recovery codes will be replaced after
                            switching successfully.
                          </p>
                        )}

                        <label
                          htmlFor="smsVerificationCode"
                          className="block text-sm text-gray-300"
                        >
                          SMS verification code
                        </label>

                        <input
                          id="smsVerificationCode"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          value={smsCode}
                          onChange={(e) =>
                            setSmsCode(e.target.value.replace(/\D/g, ""))
                          }
                          placeholder="000000"
                          className="w-full rounded-lg border border-purple-900/30 bg-[#190F31] p-3 text-center text-lg text-white"
                          required
                        />

                        <button
                          type="submit"
                          disabled={isSmsLoading || smsCode.length !== 6}
                          className="w-full rounded-lg bg-purple-600 p-3 text-sm font-medium text-white disabled:opacity-50"
                        >
                          {isSmsLoading
                            ? "Verifying..."
                            : twoFactorStatus.enabled
                              ? "Confirm Switch to SMS"
                              : "Verify and Enable SMS 2FA"}
                        </button>
                      </form>
                    )}

                    <button
                      type="button"
                      disabled={isSmsLoading}
                      onClick={resetSmsSetup}
                      className="text-sm text-gray-400 hover:text-white disabled:opacity-50"
                    >
                      {twoFactorStatus.enabled
                        ? "Cancel switch"
                        : "Cancel setup"}
                    </button>
                  </div>
                )}
            </div>

            {recoveryCodes.length > 0 && (
              <div className="rounded-lg border border-yellow-600/50 bg-[#0E0A1B] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-semibold text-white">
                    Save Your Recovery Codes
                  </h3>

                  <button
                    type="button"
                    onClick={handleCopyRecoveryCodes}
                    aria-label="Copy all recovery codes"
                    title="Copy all recovery codes"
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                      recoveryCodesCopied
                        ? "border-green-500/50 text-green-400"
                        : "border-purple-500 text-purple-300 hover:bg-purple-900/30"
                    }`}
                  >
                    {recoveryCodesCopied ? (
                      <>
                        <CheckIcon className="h-4 w-4" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <ClipboardDocumentIcon className="h-4 w-4" />
                        Copy All
                      </>
                    )}
                  </button>
                </div>

                <p className="mt-2 text-sm text-yellow-200">
                  These codes can help you regain access if you lose access to
                  your two-factor authentication method. Each code can only be
                  used once. Save them somewhere secure before leaving this
                  page.
                </p>

                {recoveryCodesCopied && (
                  <p role="status" className="mt-2 text-xs text-green-400">
                    All recovery codes copied to clipboard.
                  </p>
                )}

                {recoveryCopyError && (
                  <p role="alert" className="mt-2 text-xs text-red-400">
                    {recoveryCopyError}
                  </p>
                )}

                <div className="mt-4 grid grid-cols-1 gap-2">
                  {recoveryCodes.map((code, index) => (
                    <code
                      key={index}
                      className="min-w-0 break-all rounded bg-[#190F31] p-3 text-center font-mono text-sm text-white"
                    >
                      {code}
                    </code>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setRecoveryCodes([]);
                  }}
                  className="mt-4 rounded-lg border border-purple-500 px-4 py-2 text-sm text-white hover:bg-purple-900/30"
                >
                  I&apos;ve Saved My Recovery Codes
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Admin Member Management section will be added here. */}
      </div>
    </AdminLayout>
  );
}
