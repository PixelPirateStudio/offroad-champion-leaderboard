import React, { useState } from "react";
import { useRouter } from "next/router";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { ShieldCheckIcon } from "@heroicons/react/24/solid";

export default function Verify2FAPage() {
  const router = useRouter();

  const {
    verifyTotp,
    verifyEmail,
    verifySms,
    verifyRecoveryCode,
    challengeToken,
    verificationMethod,
    isLoading,
    error,
  } = useAdminAuth();

  const [method, setMethod] = useState<"primary" | "recovery">("primary");
  const [code, setCode] = useState("");

  const isPrimary = method === "primary";
  const isEmail = verificationMethod === "email";
  const isSms = verificationMethod === "sms";

  const handleVerify = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!challengeToken || !verificationMethod) {
      return;
    }

    if (isPrimary && !/^\d{6}$/.test(code)) {
      return;
    }

    if (!isPrimary && !code.trim()) {
      return;
    }

    try {
      if (method === "recovery") {
        await verifyRecoveryCode(code.trim());
      } else if (verificationMethod === "sms") {
        await verifySms(code);
      } else if (verificationMethod === "email") {
        await verifyEmail(code);
      } else {
        await verifyTotp(code);
      }
    } catch {
      // Errors are displayed through the authentication context.
    }
  };

  const switchMethod = () => {
    setMethod((current) => (current === "primary" ? "recovery" : "primary"));
    setCode("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0E0A1B] to-[#190F31] flex items-center justify-center px-4 sm:px-6 lg:px-8">
      <div className="max-w-xl w-full space-y-10">
        <div>
          <div className="flex justify-center">
            <ShieldCheckIcon className="h-24 w-24 text-purple-500" />
          </div>

          <h1 className="mt-6 text-center text-3xl sm:text-4xl font-extrabold text-white">
            Two-Factor Authentication
          </h1>

          <p className="mt-3 text-center text-base text-gray-400">
            {method === "recovery"
              ? "Enter one of your unused recovery codes."
              : isSms
                ? "Enter the 6-digit verification code sent to your phone."
                : isEmail
                  ? "Enter the 6-digit verification code sent to your email."
                  : "Enter the 6-digit code from your authenticator app."}
          </p>
        </div>

        {!challengeToken || !verificationMethod ? (
          <div className="mt-6 text-center space-y-4">
            <div className="rounded-md bg-red-900/30 border border-red-500/50 p-4">
              <p className="text-sm text-red-200">
                Verification session expired. Please log in again.
              </p>
            </div>

            <button
              type="button"
              onClick={() => router.push("/admin/login")}
              className="text-sm text-purple-400 hover:text-purple-300 hover:underline"
            >
              Return to Login
            </button>
          </div>
        ) : (
          <>
            <form onSubmit={handleVerify} className="mt-8 space-y-6">
              <input
                type="text"
                inputMode={isPrimary ? "numeric" : "text"}
                autoComplete={isPrimary ? "one-time-code" : "off"}
                maxLength={isPrimary ? 6 : 128}
                value={code}
                onChange={(e) =>
                  setCode(
                    isPrimary
                      ? e.target.value.replace(/\D/g, "")
                      : e.target.value,
                  )
                }
                placeholder={isPrimary ? "000000" : "Enter recovery code"}
                aria-label={
                  method === "recovery"
                    ? "Recovery code"
                    : isSms
                      ? "Six-digit SMS verification code"
                      : isEmail
                        ? "Six-digit email verification code"
                        : "Six-digit authenticator code"
                }
                className={`appearance-none block w-full px-4 py-4 border border-purple-900/30 placeholder-gray-500 text-white bg-[#0E0A1B] rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-center ${
                  isPrimary ? "text-2xl tracking-widest" : "text-base font-mono"
                }`}
                required
              />

              {error && (
                <div
                  role="alert"
                  className="rounded-md bg-red-900/30 border border-red-500/50 p-4"
                >
                  <p className="text-sm text-red-200">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  isLoading || (isPrimary ? code.length !== 6 : !code.trim())
                }
                className="group relative w-full flex justify-center py-4 px-4 border border-transparent text-base font-medium rounded-lg text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? "Verifying..." : "Verify"}
              </button>
            </form>

            <button
              type="button"
              onClick={switchMethod}
              disabled={isLoading}
              className="w-full text-center text-base text-purple-400 hover:text-purple-300 hover:underline disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {method === "primary"
                ? "Use a recovery code instead"
                : isSms
                  ? "Use an SMS verification code instead"
                  : isEmail
                    ? "Use an email verification code instead"
                    : "Use an authenticator app instead"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
