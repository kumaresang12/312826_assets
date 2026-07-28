import { useState, useEffect, useCallback } from "react";
import MetricsCards from "../components/MetricsCards";
import RatingDistributionChart from "../components/RatingDistributionChart";
import TrendsChart from "../components/TrendsChart";
import SubmissionVolumeChart from "../components/SubmissionVolumeChart";
import Filters from "../components/Filters";
import FeedbackList from "../components/FeedbackList";
import {
  getAnalyticsSummary,
  getRatingDistribution,
  getTrends,
} from "../api-client";
import type {
  AnalyticsSummary,
  RatingDistributionItem,
  TrendDataPoint,
} from "../types";

export default function DashboardPage() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [distribution, setDistribution] = useState<RatingDistributionItem[]>([]);
  const [trends, setTrends] = useState<TrendDataPoint[]>([]);
  const [period, setPeriod] = useState<"day" | "week" | "month">("day");
  
  const [isLoadingSummary, setIsLoadingSummary] = useState(true);
  const [isLoadingDistribution, setIsLoadingDistribution] = useState(true);
  const [isLoadingTrends, setIsLoadingTrends] = useState(true);

  // Filters
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [ratings, setRatings] = useState<number[]>([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const loadSummary = useCallback(async () => {
    setIsLoadingSummary(true);
    try {
      const data = await getAnalyticsSummary(
        startDate ? new Date(startDate).toISOString() : undefined,
        endDate ? new Date(endDate).toISOString() : undefined
      );
      setSummary(data);
    } catch (error) {
      console.error("Failed to load summary:", error);
    } finally {
      setIsLoadingSummary(false);
    }
  }, [startDate, endDate]);

  const loadDistribution = useCallback(async () => {
    setIsLoadingDistribution(true);
    try {
      const data = await getRatingDistribution(
        startDate ? new Date(startDate).toISOString() : undefined,
        endDate ? new Date(endDate).toISOString() : undefined
      );
      setDistribution(data.distribution);
    } catch (error) {
      console.error("Failed to load distribution:", error);
    } finally {
      setIsLoadingDistribution(false);
    }
  }, [startDate, endDate]);

  const loadTrends = useCallback(async () => {
    setIsLoadingTrends(true);
    try {
      const data = await getTrends(
        period,
        startDate ? new Date(startDate).toISOString() : undefined,
        endDate ? new Date(endDate).toISOString() : undefined
      );
      setTrends(data.data);
    } catch (error) {
      console.error("Failed to load trends:", error);
    } finally {
      setIsLoadingTrends(false);
    }
  }, [period, startDate, endDate]);

  useEffect(() => {
    loadSummary();
    loadDistribution();
  }, [loadSummary, loadDistribution]);

  useEffect(() => {
    loadTrends();
  }, [loadTrends]);

  const handleClearFilters = () => {
    setStartDate("");
    setEndDate("");
    setRatings([]);
    setRefreshTrigger((t) => t + 1);
  };

  const handlePeriodChange = (newPeriod: "day" | "week" | "month") => {
    setPeriod(newPeriod);
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Analytics Dashboard</h1>
        <p className="page-description">
          Monitor feedback metrics, analyze trends, and gain insights from customer responses.
        </p>
      </div>

      <Filters
        startDate={startDate}
        endDate={endDate}
        ratings={ratings}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onRatingsChange={setRatings}
        onClearFilters={handleClearFilters}
      />

      <MetricsCards summary={summary} isLoading={isLoadingSummary} />

      <div className="charts-grid">
        <RatingDistributionChart data={distribution} isLoading={isLoadingDistribution} />
        <TrendsChart
          data={trends}
          period={period}
          isLoading={isLoadingTrends}
          onPeriodChange={handlePeriodChange}
        />
      </div>

      <div style={{ marginBottom: "var(--spacing-8)" }}>
        <SubmissionVolumeChart data={trends} period={period} isLoading={isLoadingTrends} />
      </div>

      <FeedbackList
        filters={{ startDate, endDate, ratings }}
        refreshTrigger={refreshTrigger}
      />
    </>
  );
}
