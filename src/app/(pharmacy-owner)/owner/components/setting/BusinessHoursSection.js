"use client";

import { Clock3 } from "lucide-react";
import { BusinessHourGroup } from "./BussinessHourGroupSetting";

const WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday"];
const WEEKEND = ["saturday", "sunday"];

// BusinessHoursSection is the "Business Hours" card of the owner settings: one row for Mon-Fri
// and one for the weekend. setBusinessHours is the page's state setter.
export function BusinessHoursSection({ businessHours, setBusinessHours, onSave, saving }) {
  // Sets one field on every day of a group.
  const updateGroup = (days) => (field, value) => {
    setBusinessHours((prev) =>
      prev.map((item) => (days.includes(item.day_of_week) ? { ...item, [field]: value } : item)),
    );
  };

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-center gap-3">
        <div className="rounded-full bg-pink-100 p-2 text-pink-500">
          <Clock3 size={16} />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-gray-800">Business Hours</h2>
          <p className="text-xs text-gray-400">Set weekday and weekend opening hours</p>
        </div>
      </div>

      <div className="space-y-5">
        <BusinessHourGroup
          label="Mon - Fri"
          data={businessHours.filter((d) => WEEKDAYS.includes(d.day_of_week))}
          onUpdate={updateGroup(WEEKDAYS)}
        />

        <BusinessHourGroup
          label="Weekend"
          data={businessHours.filter((d) => WEEKEND.includes(d.day_of_week))}
          onUpdate={updateGroup(WEEKEND)}
        />
      </div>

      <button onClick={onSave} disabled={saving} className="rounded-xl bg-pink-500 px-6 py-3 text-white disabled:opacity-50">
        {saving ? "Saving..." : "Save Business Hours"}
      </button>
    </div>
  );
}
