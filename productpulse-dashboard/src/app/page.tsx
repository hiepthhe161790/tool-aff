"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import DashboardOverview from "@/components/DashboardOverview";
import OpportunitiesList from "@/components/OpportunitiesList";
import WatchlistManager from "@/components/WatchlistManager";
import ProductDetailModal from "@/components/ProductDetailModal";
import HelpGuide from "@/components/HelpGuide";

const API_BASE_URL = "http://localhost:3000";

export default function Home() {
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedDate, setSelectedDate] = useState("2026-07-05"); // Default to active date with real data
  const [health, setHealth] = useState<{
    status: string;
    mongo: string;
    redis: string;
  } | null>(null);
  const [healthError, setHealthError] = useState(false);
  const [activeProductId, setActiveProductId] = useState<string | null>(null);

  const fetchHealth = async () => {
    try {
      setHealthError(false);
      const res = await fetch(`${API_BASE_URL}/health`);
      const data = await res.json();
      if (data.ok) {
        setHealth(data.data);
      } else {
        setHealthError(true);
      }
    } catch (err) {
      setHealthError(true);
    }
  };

  useEffect(() => {
    fetchHealth();
    // Poll API Health every 15 seconds
    const interval = setInterval(fetchHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex min-h-screen bg-slate-950 text-gray-150">
      {/* Sidebar navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        health={health}
        healthError={healthError}
      />

      {/* Main container */}
      <main className="flex-1 p-8 overflow-y-auto max-h-screen space-y-6">
        {activeTab === "overview" && (
          <DashboardOverview
            apiBaseUrl={API_BASE_URL}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            health={health}
            fetchHealth={fetchHealth}
          />
        )}

        {activeTab === "opportunities" && (
          <OpportunitiesList
            apiBaseUrl={API_BASE_URL}
            onViewDetails={(id) => setActiveProductId(id)}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
          />
        )}

        {activeTab === "watchlist" && (
          <WatchlistManager apiBaseUrl={API_BASE_URL} />
        )}

        {activeTab === "help" && <HelpGuide />}
      </main>

      {/* Detail Modal */}
      {activeProductId && (
        <ProductDetailModal
          productId={activeProductId}
          onClose={() => setActiveProductId(null)}
          apiBaseUrl={API_BASE_URL}
        />
      )}
    </div>
  );
}
