"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { request } from "@/services/api";
import { useAuth } from "@/components/AuthProvider";
import { toast } from "react-hot-toast";
import { Plus, X } from "lucide-react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";

export default function BookingsPage() {
  const queryClient = useQueryClient();
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<any | null>(null);

  // Form states
  const [assetId, setAssetId] = useState("");
  const [title, setTitle] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  // Queries
  const { data: bookings = [], isLoading } = useQuery<any[]>({
    queryKey: ["bookings"],
    queryFn: () => request("/bookings"),
  });

  const { data: assets = [] } = useQuery<any[]>({
    queryKey: ["assets"],
    queryFn: () => request("/assets"),
  });

  // Filter shared assets (Rooms, Vehicles, Equipment)
  const sharedResources = assets.filter((a: any) => a.is_shared_resource);

  // Map bookings to FullCalendar events format
  const events = bookings.map((b: any) => ({
    id: b.id.toString(),
    title: `${b.asset.name}: ${b.title}`,
    start: b.start_time,
    end: b.end_time,
    backgroundColor: b.status === "Cancelled" ? "#ef4444" : "#4f46e5",
    borderColor: b.status === "Cancelled" ? "#ef4444" : "#4f46e5",
    extendedProps: { ...b }
  }));

  const createBookingMutation = useMutation({
    mutationFn: (newBooking: any) => request("/bookings", {
      method: "POST",
      body: JSON.stringify(newBooking),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Booking confirmed");
      setShowAddModal(false);
      setTitle("");
      setStartTime("");
      setEndTime("");
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to make booking. Check overlaps.");
    }
  });

  const cancelBookingMutation = useMutation({
    mutationFn: (id: number) => request(`/bookings/${id}/cancel`, {
      method: "POST",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Booking cancelled");
      setSelectedEvent(null);
    },
    onError: (err: any) => toast.error(err.message || "Failed to cancel booking"),
  });

  const handleEventClick = (info: any) => {
    setSelectedEvent(info.event.extendedProps);
  };

  const handleDateSelect = (selectInfo: any) => {
    setStartTime(selectInfo.startStr.substring(0, 16));
    setEndTime(selectInfo.endStr.substring(0, 16));
    setShowAddModal(true);
  };

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar title="Shared Resource Booking" />
        <main className="flex-1 overflow-y-auto p-8 space-y-6">

          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold text-white">Calendar Schedule</h2>
              <p className="text-xs text-zinc-400 mt-1">Select dates on the calendar or click the button to book a meeting room, vehicle, or equipment.</p>
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition"
            >
              <Plus size={18} /> Book Resource
            </button>
          </div>

          {/* FullCalendar Component wrapper */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 shadow-xl text-zinc-200">
            {isLoading ? (
              <div className="h-[600px] flex items-center justify-center">
                <span className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></span>
              </div>
            ) : (
              <div className="fc-theme-dark">
                <FullCalendar
                  plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                  initialView="dayGridMonth"
                  headerToolbar={{
                    left: "prev,next today",
                    center: "title",
                    right: "dayGridMonth,timeGridWeek,timeGridDay"
                  }}
                  events={events}
                  selectable={true}
                  select={handleDateSelect}
                  eventClick={handleEventClick}
                  height={650}
                  aspectRatio={1.5}
                />
              </div>
            )}
          </div>

          {/* Book Modal */}
          {showAddModal && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-xl shadow-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-4">Book Shared Resource</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Select Resource *</label>
                    <select
                      value={assetId}
                      onChange={(e) => setAssetId(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="">Select resource</option>
                      {sharedResources.map((a: any) => (
                        <option key={a.id} value={a.id}>{a.name} ({a.category.name})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">Purpose / Title *</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                      placeholder="e.g. Weekly Sync, Project Review"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 mb-1">Start Time *</label>
                      <input
                        type="datetime-local"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 mb-1">End Time *</label>
                      <input
                        type="datetime-local"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-200 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex space-x-3 pt-4">
                    <button
                      onClick={() => setShowAddModal(false)}
                      className="w-1/2 bg-zinc-800 hover:bg-zinc-700 text-zinc-350 font-medium py-2 rounded-lg transition"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => createBookingMutation.mutate({
                        asset_id: parseInt(assetId),
                        title,
                        start_time: new Date(startTime).toISOString(),
                        end_time: new Date(endTime).toISOString()
                      })}
                      className="w-1/2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-2 rounded-lg transition"
                    >
                      Confirm Booking
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Details Modal */}
          {selectedEvent && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-xl shadow-2xl p-6">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-bold text-white">Booking Details</h3>
                  <button onClick={() => setSelectedEvent(null)} className="text-zinc-500 hover:text-zinc-350">
                    <X size={18} />
                  </button>
                </div>
                <div className="space-y-4">
                  <div>
                    <div className="text-xs text-zinc-500 font-semibold uppercase">Resource</div>
                    <div className="text-zinc-200 font-medium">{selectedEvent.asset.name}</div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500 font-semibold uppercase">Purpose</div>
                    <div className="text-zinc-200">{selectedEvent.title}</div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500 font-semibold uppercase">Booked By</div>
                    <div className="text-zinc-200">{selectedEvent.booked_by.name}</div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs text-zinc-500 font-semibold uppercase">From</div>
                      <div className="text-zinc-200 text-xs">{new Date(selectedEvent.start_time).toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-xs text-zinc-500 font-semibold uppercase">To</div>
                      <div className="text-zinc-200 text-xs">{new Date(selectedEvent.end_time).toLocaleString()}</div>
                    </div>
                  </div>
                  {selectedEvent.status !== "Cancelled" && (
                    <button
                      onClick={() => cancelBookingMutation.mutate(selectedEvent.id)}
                      className="mt-4 w-full bg-red-650 hover:bg-red-500 text-white font-medium py-2 rounded-lg transition"
                    >
                      Cancel Booking
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}
