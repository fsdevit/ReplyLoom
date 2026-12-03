"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button, Input, Select } from "@/components/ui";
import type { ReviewInsights } from "@/lib/reviews/insights";

type Props = {
  locations: { id: string; name: string }[];
  locationId: string;
  startDate: string;
  endDate: string;
  insights: ReviewInsights;
};

function languageName(code: string) {
  if (code === "und") return "Unknown";
  return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
}

export function InsightsDashboard({ locations, locationId, startDate, endDate, insights }: Props) {
  const [showData, setShowData] = useState(false);
  const pdfUrl = `/api/insights/report?${new URLSearchParams({
    ...(locationId ? { locationId } : {}),
    startDate,
    endDate,
  })}`;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <p className="text-sm font-semibold text-primary-dark dark:text-amber-300">Review trends</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Insights</h1>
        <p className="mt-2 text-muted">See how ratings, replies, and review topics change over time.</p>
      </header>

      <form className="grid gap-3 rounded-card border border-border bg-background p-4 shadow-soft sm:grid-cols-4 sm:items-end" method="get">
        <div className="space-y-2"><label className="text-sm font-medium" htmlFor="insights-location">Location</label><Select id="insights-location" name="locationId" defaultValue={locationId}><option value="">All locations</option>{locations.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}</Select></div>
        <div className="space-y-2"><label className="text-sm font-medium" htmlFor="insights-start">From</label><Input defaultValue={startDate} id="insights-start" name="startDate" required type="date" /></div>
        <div className="space-y-2"><label className="text-sm font-medium" htmlFor="insights-end">To</label><Input defaultValue={endDate} id="insights-end" name="endDate" required type="date" /></div>
        <Button type="submit">Update insights</Button>
      </form>

      {insights.reviewCount === 0 ? (
        <section className="rounded-card border border-dashed border-border bg-background px-6 py-12 text-center">
          <h2 className="font-display text-xl font-semibold">No reviews in this date range</h2>
          <p className="mt-2 text-sm text-muted">Choose another range or add reviews in your inbox to see trends here.</p>
        </section>
      ) : (
        <>
          <section aria-label="Review summary" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard label="Reviews" value={String(insights.reviewCount)} />
            <MetricCard label="Average rating" value={insights.averageRating === null ? "—" : `${insights.averageRating} / 5`} />
            <MetricCard label="Response rate" value={`${Math.round(insights.responseRate * 100)}%`} />
            <MetricCard label="Average response time" value={insights.averageResponseHours === null ? "—" : `${insights.averageResponseHours} h`} />
          </section>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-card border border-border bg-background p-4 shadow-soft sm:p-5">
              <h2 className="font-display text-lg font-semibold">Average rating trend</h2>
              <p className="mt-1 text-sm text-muted">Average stars per day, or per month for longer date ranges.</p>
              <div aria-label={`Line chart of average rating across ${insights.ratingTrend.length} time periods`} className="mt-4 h-64" role="img">
                <ResponsiveContainer height="100%" width="100%">
                  <LineChart data={insights.ratingTrend} margin={{ top: 8, right: 12, bottom: 8, left: -18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="date" tick={{ fill: "var(--muted)", fontSize: 11 }} />
                    <YAxis domain={[0, 5]} tick={{ fill: "var(--muted)", fontSize: 11 }} />
                    <Tooltip />
                    <Line dataKey="averageRating" name="Average rating" stroke="#B45309" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="sr-only">{insights.ratingTrend.map((point) => `${point.date}: ${point.averageRating} stars from ${point.reviewCount} reviews`).join("; ")}</p>
            </section>

            <TopicCard title="Top praised topics" topics={insights.praisedTopics} />
            <TopicCard title="Top complaint topics" topics={insights.complaintTopics} />

            <section className="rounded-card border border-border bg-background p-4 shadow-soft sm:p-5">
              <h2 className="font-display text-lg font-semibold">Review languages</h2>
              <p className="mt-1 text-sm text-muted">Language detected for reviews in this date range.</p>
              <div aria-label={`Bar chart of ${insights.languages.length} review languages`} className="mt-4 h-64" role="img">
                <ResponsiveContainer height="100%" width="100%">
                  <BarChart data={insights.languages.map((item) => ({ ...item, label: languageName(item.language) }))} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" tick={{ fill: "var(--muted)", fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fill: "var(--muted)", fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Reviews" fill="#B45309" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <ul className="sr-only">{insights.languages.map((item) => <li key={item.language}>{languageName(item.language)}: {item.count} reviews</li>)}</ul>
            </section>
          </div>

          <section className="rounded-card border border-border bg-background p-5 shadow-soft">
            <h2 className="font-display text-lg font-semibold">What to look at</h2>
            {insights.whatToLookAt.length ? <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6">{insights.whatToLookAt.map((item) => <li key={item}>{item}</li>)}</ul> : <p className="mt-2 text-sm text-muted">There are no recurring complaint themes in this date range.</p>}
          </section>

          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setShowData((current) => !current)} type="button" variant="outline">{showData ? "Hide data table" : "Show data table"}</Button>
            <a className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 text-sm font-semibold text-ink hover:bg-primary-dark hover:text-white" href={pdfUrl}>Download PDF report</a>
          </div>

          {showData && (
            <section aria-label="Insights data tables" className="space-y-5 rounded-card border border-border bg-background p-5">
              <DataTable caption="Average rating trend" headers={["Date", "Average rating", "Reviews"]} rows={insights.ratingTrend.map((item) => [item.date, `${item.averageRating} / 5`, String(item.reviewCount)])} />
              <DataTable caption="Topic sentiment" headers={["Praised topic", "Reviews", "Complaint topic", "Reviews"]} rows={Array.from({ length: Math.max(insights.praisedTopics.length, insights.complaintTopics.length) }, (_, index) => [
                insights.praisedTopics[index]?.topic ?? "—",
                insights.praisedTopics[index] ? String(insights.praisedTopics[index].count) : "—",
                insights.complaintTopics[index]?.topic ?? "—",
                insights.complaintTopics[index] ? String(insights.complaintTopics[index].count) : "—",
              ])} />
              <DataTable caption="Review languages" headers={["Language", "Reviews"]} rows={insights.languages.map((item) => [languageName(item.language), String(item.count)])} />
            </section>
          )}
        </>
      )}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return <article className="rounded-card border border-border bg-background p-5 shadow-soft"><p className="text-sm text-muted">{label}</p><p className="mt-2 font-display text-2xl font-semibold">{value}</p></article>;
}

function TopicCard({ title, topics }: { title: string; topics: { topic: string; count: number }[] }) {
  return (
    <section className="rounded-card border border-border bg-background p-4 shadow-soft sm:p-5">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {topics.length ? (
        <div aria-label={`${title} by review count`} className="mt-4 h-48" role="img">
          <ResponsiveContainer height="100%" width="100%">
            <BarChart data={topics} layout="vertical" margin={{ top: 4, right: 20, bottom: 4, left: 12 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis allowDecimals={false} type="number" tick={{ fill: "var(--muted)", fontSize: 11 }} />
              <YAxis dataKey="topic" type="category" width={95} tick={{ fill: "var(--muted)", fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" name="Reviews" fill="#B45309" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <ul className="sr-only">{topics.map((item) => <li key={item.topic}>{item.topic}: {item.count} reviews</li>)}</ul>
        </div>
      ) : <p className="mt-3 text-sm text-muted">No analyzed topics in this date range.</p>}
    </section>
  );
}

function DataTable({ caption, headers, rows }: { caption: string; headers: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] text-left text-sm">
        <caption className="pb-2 text-left font-semibold">{caption}</caption>
        <thead><tr>{headers.map((header) => <th className="border-b border-border p-2 text-muted" key={header} scope="col">{header}</th>)}</tr></thead>
        <tbody>{rows.length ? rows.map((row, index) => <tr className="border-b border-border last:border-0" key={`${caption}-${index}`}>{row.map((cell, cellIndex) => <td className="p-2" key={`${cellIndex}-${cell}`}>{cell}</td>)}</tr>) : <tr><td className="p-2 text-muted" colSpan={headers.length}>No data available.</td></tr>}</tbody>
      </table>
    </div>
  );
}
