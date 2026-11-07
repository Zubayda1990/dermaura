import React from "react";
import { blockerFor, roleList } from "@/lib/submissionReadiness";

export default function SubmissionBlockersTable({ rows, isAr }) {
  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      <div className="px-4 pt-4">
        <h2 className="text-sm font-heading font-semibold">{isAr ? "عوائق التقديم" : "Submission blockers"}</h2>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {isAr
            ? "التقديم محظور على كل سجل مدرج هنا. لا يمكن اعتماد أي منها الآن."
            : "Submission is blocked on every record below. None can be approved now."}
        </p>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[760px] text-start text-[11px]">
          <thead className="bg-muted/50 text-muted-foreground">
            <tr>
              <th className="text-start font-medium px-3 py-2 whitespace-nowrap">{isAr ? "الادعاء" : "claim_id"}</th>
              <th className="text-start font-medium px-3 py-2">{isAr ? "العائق" : "blocker"}</th>
              <th className="text-start font-medium px-3 py-2">{isAr ? "الإجراء المطلوب" : "required action"}</th>
              <th className="text-start font-medium px-3 py-2 whitespace-nowrap">
                {isAr ? "التخصص المسؤول" : "responsible discipline"}
              </th>
              <th className="text-start font-medium px-3 py-2 whitespace-nowrap">
                {isAr ? "اعتماد الآن؟" : "can approve now?"}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const { blocker, action } = blockerFor(row, isAr);
              return (
                <tr key={row.id} className="border-t border-border align-top">
                  <td className="px-3 py-2.5 font-mono whitespace-nowrap">{row.id}</td>
                  <td className="px-3 py-2.5 leading-relaxed">{blocker}</td>
                  <td className="px-3 py-2.5 leading-relaxed">{action}</td>
                  <td className="px-3 py-2.5">{roleList(row.roles, isAr)}</td>
                  <td className="px-3 py-2.5">
                    <span className="inline-flex rounded-full border border-destructive/25 bg-destructive/10 px-2 py-0.5 font-medium text-destructive">
                      {isAr ? "لا" : "No"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}