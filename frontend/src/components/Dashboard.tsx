import { useEffect, useState } from "react";
import { getDashboard } from "../api-client";
import type { DashboardData } from "../types";

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboard()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (!data) {
    return <div className="empty-state">Failed to load dashboard data</div>;
  }

  // Calculate bar heights (max height 314px for the chart area)
  const maxBarValue = Math.max(...data.bar_chart.data.map((d) => d.value));
  const barMaxHeight = 314;

  // Y-axis labels for bar chart
  const barYLabels = ["$80,000", "$70,000", "$60,000", "$50,000", "$40,000", "$30,000"];

  // Y-axis labels for line chart
  const lineYLabels = ["$50,000", "$45,000", "$40,000", "$35,000", "$30,000", "$25,000"];

  // Calculate line chart path
  const lineChartWidth = 638;
  const lineChartHeight = 285;
  const lineMinValue = 25000;
  const lineMaxValue = 50000;
  const lineDataPoints = data.line_chart.data;

  const getLineX = (index: number) => {
    return (index / (lineDataPoints.length - 1)) * lineChartWidth;
  };

  const getLineY = (value: number) => {
    const normalized = (value - lineMinValue) / (lineMaxValue - lineMinValue);
    return lineChartHeight - normalized * lineChartHeight;
  };

  const linePath = lineDataPoints
    .map((point, index) => {
      const x = getLineX(index);
      const y = getLineY(point.value);
      return `${index === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");

  const lastPoint = lineDataPoints[lineDataPoints.length - 1];
  const lastX = getLineX(lineDataPoints.length - 1);
  const lastY = getLineY(lastPoint.value);

  return (
    <div className="main-content">
      {/* Metrics Cards */}
      <div className="cards-grid">
        {data.metrics.map((metric) => (
          <div key={metric.id} className="card">
            <div className="card__title">{metric.title}</div>
            <div className="card__value">{metric.value}</div>
            <div className="card__change">{metric.change}</div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="charts-grid">
        {/* Line Chart */}
        <div className="chart-card">
          <div className="chart-card__title">{data.line_chart.title}</div>
          <div className="chart-container">
            <div className="line-chart">
              <div className="line-chart__content">
                <div className="line-chart__y-axis">
                  {lineYLabels.map((label) => (
                    <div key={label} className="line-chart__y-label">
                      {label}
                    </div>
                  ))}
                </div>
                <div className="line-chart__grid">
                  <div className="line-chart__lines">
                    {lineYLabels.map((_, i) => (
                      <div key={i} className="line-chart__line-bg" />
                    ))}
                  </div>
                  <div className="line-chart__canvas">
                    <svg
                      className="line-chart__svg"
                      viewBox={`0 0 ${lineChartWidth} ${lineChartHeight}`}
                      preserveAspectRatio="none"
                    >
                      <path className="line-chart__path" d={linePath} />
                      <circle
                        className="line-chart__glow"
                        cx={lastX}
                        cy={lastY}
                        r="24"
                      />
                      <circle
                        className="line-chart__dot"
                        cx={lastX}
                        cy={lastY}
                        r="6"
                      />
                    </svg>
                  </div>
                </div>
              </div>
              <div className="line-chart__x-axis">
                {data.line_chart.data.map((point) => (
                  <div key={point.label} className="line-chart__x-label">
                    {point.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* People List */}
        <div className="people-list">
          <div className="people-list__title">Title</div>
          <div className="people-list__items">
            {data.people.map((person) => (
              <div key={person.id} className="people-list__item">
                <div className="people-list__avatar" />
                <div className="people-list__info">
                  <div className="people-list__name">{person.name}</div>
                  <div className="people-list__email">
                    email@figmasfakedomain.net
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="bottom-grid">
        {/* Source List */}
        <div className="source-list">
          <div className="source-list__header">
            <div className="source-list__title">Title</div>
          </div>
          <div className="source-list__columns">
            <div className="source-list__column source-list__column--source">
              Source
            </div>
            <div className="source-list__column source-list__column--sessions">
              Sessions
            </div>
            <div className="source-list__column source-list__column--change">
              Change
            </div>
          </div>
          <div className="source-list__items">
            {data.sources.map((source) => (
              <div key={source.id} className="source-list__item">
                <div className="source-list__item-source">{source.source}</div>
                <div className="source-list__item-sessions">
                  {source.sessions}
                </div>
                <div className="source-list__item-change">{source.change}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Bar Chart */}
        <div className="chart-card">
          <div className="chart-card__title">{data.bar_chart.title}</div>
          <div className="chart-container">
            <div className="bar-chart">
              <div className="bar-chart__content">
                <div className="bar-chart__y-axis">
                  {barYLabels.map((label) => (
                    <div key={label} className="bar-chart__y-label">
                      {label}
                    </div>
                  ))}
                </div>
                <div className="bar-chart__grid">
                  <div className="bar-chart__lines">
                    {barYLabels.map((_, i) => (
                      <div key={i} className="bar-chart__line" />
                    ))}
                  </div>
                  <div className="bar-chart__bars">
                    {data.bar_chart.data.map((point) => (
                      <div
                        key={point.label}
                        className="bar-chart__bar"
                        style={{
                          height: `${(point.value / maxBarValue) * barMaxHeight}px`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div className="bar-chart__x-axis">
                {data.bar_chart.data.map((point) => (
                  <div key={point.label} className="bar-chart__x-label">
                    {point.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
