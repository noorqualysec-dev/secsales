import { useGoogleIntegration } from "../hooks/useGoogleIntegration";

export const IntegrationStatusBadge = () => {
  const { connected, loading } = useGoogleIntegration();

  if (loading) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
        Checking...
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        connected
          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
          : "bg-rose-50 text-rose-700 border border-rose-200"
      }`}
    >
      {connected ? "Google Connected" : "Google Not Connected"}
    </span>
  );
};