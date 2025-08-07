import { stackServerApp } from "@/stack";
import { redirect } from 'next/navigation';

export default async function ProtectedPage() {
  const user = await stackServerApp.getUser({ or: "redirect" });

  return (
    <div className="container mx-auto p-8">
      <h1 className="text-3xl font-bold mb-4">Protected Page</h1>
      <p className="text-lg mb-4">
        Welcome, {user.displayName || user.primaryEmail}!
      </p>
      <div className="bg-gray-100 p-4 rounded-lg">
        <h2 className="text-xl font-semibold mb-2">User Details:</h2>
        <pre className="text-sm overflow-auto">
          {JSON.stringify({
            id: user.id,
            email: user.primaryEmail,
            displayName: user.displayName,
            clientMetadata: user.clientMetadata,
            serverMetadata: user.serverMetadata,
          }, null, 2)}
        </pre>
      </div>
    </div>
  );
}