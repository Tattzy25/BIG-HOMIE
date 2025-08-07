"use client";
import { useUser } from "@stackframe/stack";

export function UserInfo() {
  const user = useUser();

  return (
    <div className="p-4 border rounded-lg">
      {user ? (
        <div>
          <p className="text-lg font-semibold">
            Welcome, {user.displayName || user.primaryEmail}!
          </p>
          <p className="text-sm text-gray-600">
            Logged in as: {user.primaryEmail}
          </p>
        </div>
      ) : (
        <p>Please sign in to access your account.</p>
      )}
    </div>
  );
}