import React, { useEffect, useState } from "react";
import {
  adminApi,
  type AdminMember,
  type CreateAdminMemberData,
} from "@/services/adminApi";

const emptyForm: CreateAdminMemberData = {
  username: "",
  name: "",
  email: "",
  password: "",
};

const inputClass =
  "w-full rounded-lg border border-purple-900/30 bg-[#0E0A1B] px-3 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500";

const primaryButton =
  "rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed";

const secondaryButton =
  "rounded-lg border border-purple-500/50 px-4 py-2 text-sm font-medium text-purple-300 hover:bg-purple-900/30 disabled:opacity-50 disabled:cursor-not-allowed";

export function AdminMembers() {
  const [members, setMembers] = useState<AdminMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] =
    useState<CreateAdminMemberData>({ ...emptyForm });

  const [editingMember, setEditingMember] =
    useState<AdminMember | null>(null);
  const [editedName, setEditedName] = useState("");

  const [statusMember, setStatusMember] =
    useState<AdminMember | null>(null);

  const [showPassword, setShowPassword] = useState(false);

  const loadMembers = async () => {
    setIsLoading(true);
    setError("");

    try {
      const result = await adminApi.getAdminMembers();
      setMembers(result.members);
    } catch (err) {
      setError(
        (err as { message?: string })?.message ||
          "Unable to load administrator accounts.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadMembers();
  }, []);

  const resetForms = () => {
    setShowAddForm(false);
    setForm({ ...emptyForm });
    setShowPassword(false);
    setEditingMember(null);
    setEditedName("");
    setStatusMember(null);
    setError("");
    setSuccess("");
  };

  const handleCreateMember = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.username.trim().length < 4) {
      setError("Username must contain at least 4 characters.");
      return;
    }

    if (!form.name.trim() || !form.email.trim()) {
      setError("Name and email are required.");
      return;
    }

    if (form.password.length < 12) {
      setError("Password must contain at least 12 characters.");
      return;
    }

    if (new TextEncoder().encode(form.password).length > 72) {
      setError("Password must not exceed 72 bytes.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await adminApi.createAdminMember({
        username: form.username.trim(),
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      setMembers((previous) => [...previous, result.member]);
      resetForms();
      setSuccess(result.message);
    } catch (err) {
      setError(
        (err as { message?: string })?.message ||
          "Unable to create administrator member.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditMember = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();

    if (!editingMember) return;

    setError("");
    setSuccess("");

    if (!editedName.trim()) {
      setError("Member name is required.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await adminApi.updateAdminMember(
        editingMember.id,
        { name: editedName.trim() },
      );

      setMembers((previous) =>
        previous.map((member) =>
          member.id === result.member.id
            ? result.member
            : member,
        ),
      );

      resetForms();
      setSuccess(result.message);
    } catch (err) {
      setError(
        (err as { message?: string })?.message ||
          "Unable to update administrator member.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangeStatus = async () => {
    if (!statusMember) return;

    setError("");
    setSuccess("");
    setIsSubmitting(true);

    try {
      const result = await adminApi.updateAdminMemberStatus(
        statusMember.id,
        !statusMember.isActive,
      );

      setMembers((previous) =>
        previous.map((member) =>
          member.id === result.member.id
            ? result.member
            : member,
        ),
      );

      resetForms();
      setSuccess(result.message);
    } catch (err) {
      setError(
        (err as { message?: string })?.message ||
          "Unable to update account status.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTwoFactorLabel = (member: AdminMember) => {
    if (!member.twoFactorEnabled) return "Disabled";

    switch (member.twoFactorMethod) {
      case "totp":
        return "Authenticator";
      case "email":
        return "Email";
      case "sms":
        return "SMS";
      default:
        return "Enabled";
    }
  };

  return (
    <section className="w-full rounded-lg border border-purple-900/30 bg-[#190F31] p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">
            Administrator Members
          </h2>

          <p className="mt-2 text-sm text-gray-400">
            Manage administrator accounts and access permissions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={secondaryButton}
            disabled={isLoading || isSubmitting}
            onClick={() => void loadMembers()}
          >
            Refresh
          </button>

          <button
            type="button"
            className={primaryButton}
            disabled={isLoading || isSubmitting}
            onClick={() => {
              resetForms();
              setShowAddForm(true);
            }}
          >
            + Add Member
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-md border border-red-500/50 bg-red-900/30 p-4 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mt-4 rounded-md border border-green-500/50 bg-green-900/30 p-4 text-sm text-green-200"
        >
          {success}
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleCreateMember}
          className="mt-6 max-w-lg space-y-4 rounded-lg border border-purple-900/30 bg-[#0E0A1B] p-5"
        >
          <h3 className="text-lg font-semibold text-white">
            Add Administrator Member
          </h3>

          <div>
            <label
              htmlFor="memberName"
              className="mb-2 block text-sm text-gray-300"
            >
              Full Name
            </label>

            <input
              id="memberName"
              className={inputClass}
              value={form.name}
              maxLength={100}
              required
              disabled={isSubmitting}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
              placeholder="Enter full name"
            />
          </div>

          <div>
            <label
              htmlFor="memberUsername"
              className="mb-2 block text-sm text-gray-300"
            >
              Username
            </label>

            <input
              id="memberUsername"
              className={inputClass}
              value={form.username}
              minLength={4}
              maxLength={50}
              autoComplete="off"
              required
              disabled={isSubmitting}
              onChange={(e) =>
                setForm({ ...form, username: e.target.value })
              }
              placeholder="Enter username"
            />
          </div>

          <div>
            <label
              htmlFor="memberEmail"
              className="mb-2 block text-sm text-gray-300"
            >
              Email Address
            </label>

            <input
              id="memberEmail"
              type="email"
              className={inputClass}
              value={form.email}
              maxLength={254}
              required
              disabled={isSubmitting}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
              placeholder="Enter email address"
            />
          </div>

          <div>
            <label
              htmlFor="memberPassword"
              className="mb-2 block text-sm text-gray-300"
            >
              Initial Password
            </label>

            <div className="relative">
              <input
                id="memberPassword"
                type={showPassword ? "text" : "password"}
                className={`${inputClass} pr-16`}
                value={form.password}
                minLength={12}
                maxLength={72}
                autoComplete="new-password"
                required
                disabled={isSubmitting}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
                placeholder="Enter initial password"
              />

              <button
                type="button"
                className="absolute inset-y-0 right-3 text-xs text-purple-300"
                aria-pressed={showPassword}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <p className="mt-2 text-xs text-purple-300">
              Password must contain at least 12 characters.
            </p>
          </div>

          <p className="text-xs text-gray-400">
            New members can configure their own two-factor
            authentication from the Settings page.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className={primaryButton}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Creating..." : "Create Member"}
            </button>

            <button
              type="button"
              className={secondaryButton}
              disabled={isSubmitting}
              onClick={resetForms}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {editingMember && (
        <form
          onSubmit={handleEditMember}
          className="mt-6 max-w-lg space-y-4 rounded-lg border border-purple-900/30 bg-[#0E0A1B] p-5"
        >
          <h3 className="text-lg font-semibold text-white">
            Edit Administrator Member
          </h3>

          <p className="text-sm text-gray-400">
            Username: {editingMember.username}
          </p>

          <div>
            <label
              htmlFor="editedMemberName"
              className="mb-2 block text-sm text-gray-300"
            >
              Full Name
            </label>

            <input
              id="editedMemberName"
              className={inputClass}
              value={editedName}
              maxLength={100}
              required
              disabled={isSubmitting}
              onChange={(e) => setEditedName(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className={primaryButton}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Saving..." : "Save Changes"}
            </button>

            <button
              type="button"
              className={secondaryButton}
              disabled={isSubmitting}
              onClick={resetForms}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {statusMember && (
        <div className="mt-6 max-w-lg space-y-4 rounded-lg border border-purple-900/30 bg-[#0E0A1B] p-5">
          <h3 className="text-lg font-semibold text-white">
            {statusMember.isActive
              ? "Deactivate Member"
              : "Activate Member"}
          </h3>

          <p className="text-sm text-gray-300">
            Are you sure you want to{" "}
            {statusMember.isActive ? "deactivate" : "activate"}{" "}
            {statusMember.name || statusMember.username}?
          </p>

          <p className="text-sm text-gray-400">
            {statusMember.isActive
              ? "This member will lose administrator access, and their existing login sessions will be invalidated."
              : "This member will regain administrator access and must log in again."}
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleChangeStatus()}
              className={`rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-50 ${
                statusMember.isActive
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-green-600 hover:bg-green-700"
              }`}
            >
              {isSubmitting
                ? "Updating..."
                : statusMember.isActive
                  ? "Confirm Deactivation"
                  : "Confirm Activation"}
            </button>

            <button
              type="button"
              className={secondaryButton}
              disabled={isSubmitting}
              onClick={resetForms}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="mt-6 overflow-x-auto">
        {isLoading ? (
          <p className="text-sm text-gray-400">
            Loading administrator accounts...
          </p>
        ) : members.length === 0 ? (
          <p className="text-sm text-gray-400">
            {error
              ? "Administrator accounts could not be loaded."
              : "No administrator accounts found."}
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-purple-900/30 text-gray-400">
              <tr>
                {[
                  "Name",
                  "Username",
                  "Email",
                  "Role",
                  "Status",
                  "2FA",
                  "Actions",
                ].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 font-medium"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {members.map((member) => (
                <tr
                  key={member.id}
                  className="border-b border-purple-900/20 text-gray-300"
                >
                  <td className="px-3 py-4 font-medium text-white">
                    {member.name || "—"}
                  </td>

                  <td className="px-3 py-4">
                    {member.username}
                  </td>

                  <td className="px-3 py-4">
                    {member.email || "—"}
                  </td>

                  <td className="px-3 py-4">
                    <span className="whitespace-nowrap rounded-full bg-purple-900/40 px-3 py-1 text-xs text-purple-300">
                      {member.adminRole === "owner"
                        ? "Owner"
                        : "Member"}
                    </span>
                  </td>

                  <td className="px-3 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs ${
                        member.isActive
                          ? "bg-green-900/40 text-green-300"
                          : "bg-red-900/40 text-red-300"
                      }`}
                    >
                      {member.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td className="px-3 py-4">
                    <span
                      className={
                        member.twoFactorEnabled
                          ? "text-green-300"
                          : "text-gray-400"
                      }
                    >
                      {getTwoFactorLabel(member)}
                    </span>
                  </td>

                  <td className="px-3 py-4">
                    {member.adminRole === "member" ? (
                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          disabled={isSubmitting}
                          className="text-purple-300 hover:text-purple-200 disabled:opacity-50"
                          onClick={() => {
                            resetForms();
                            setEditingMember(member);
                            setEditedName(member.name || "");
                          }}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={isSubmitting}
                          className={`disabled:opacity-50 ${
                            member.isActive
                              ? "text-red-400 hover:text-red-300"
                              : "text-green-400 hover:text-green-300"
                          }`}
                          onClick={() => {
                            resetForms();
                            setStatusMember(member);
                          }}
                        >
                          {member.isActive
                            ? "Deactivate"
                            : "Activate"}
                        </button>
                      </div>
                    ) : (
                      <span className="whitespace-nowrap text-xs text-gray-500">
                        Protected account
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
