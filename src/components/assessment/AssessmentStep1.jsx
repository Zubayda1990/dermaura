import React from "react";
import { User, Phone } from "lucide-react";

export default function AssessmentStep1({ data, update }) {
  return (
    <div>
      <h2 className="font-heading text-xl font-semibold mb-1">Basic Info</h2>
      <p className="text-sm text-[#001A4D]/60 mb-6">
        Let's start with a few details so we can reach you.
      </p>

      <label className="block text-sm font-medium mb-2">Full Name</label>
      <div className="relative mb-5">
        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#001A4D]/40" />
        <input
          value={data.name}
          onChange={(e) => update({ name: e.target.value })}
          placeholder="Your name"
          className="w-full bg-white border border-[#001A4D]/15 rounded-xl pl-10 pr-4 py-3 text-[#001A4D] placeholder:text-[#001A4D]/30 focus:outline-none focus:border-[#001A4D] focus:ring-2 focus:ring-[#001A4D]/10 transition"
        />
      </div>

      <label className="block text-sm font-medium mb-2">WhatsApp Number</label>
      <div className="relative">
        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#001A4D]/40" />
        <input
          value={data.whatsapp}
          onChange={(e) => update({ whatsapp: e.target.value })}
          placeholder="+971 50 123 4567"
          inputMode="tel"
          className="w-full bg-white border border-[#001A4D]/15 rounded-xl pl-10 pr-4 py-3 text-[#001A4D] placeholder:text-[#001A4D]/30 focus:outline-none focus:border-[#001A4D] focus:ring-2 focus:ring-[#001A4D]/10 transition"
        />
      </div>
    </div>
  );
}