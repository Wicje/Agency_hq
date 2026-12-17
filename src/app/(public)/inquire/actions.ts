"use server";

import { headers } from "next/headers";
import { ZodError } from "zod";
import { captureLeadAndDraftProposal } from "@/lib/workflows";

export type LeadFormState = {
  ok?: boolean;
  error?: string;
  projectName?: string;
  leadName?: string;
};

export async function submitLeadInquiryAction(
  _prevState: LeadFormState,
  formData: FormData,
): Promise<LeadFormState> {
  try {
    const hdrs = await headers();
    const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
    const proto = hdrs.get("x-forwarded-proto") || "http";
    const origin = host ? `${proto}://${host}` : undefined;

    const input = {
      name: String(formData.get("name") || ""),
      email: String(formData.get("email") || ""),
      company: String(formData.get("company") || ""),
      projectName: String(formData.get("projectName") || ""),
      budgetRange: String(formData.get("budgetRange") || ""),
      timeline: String(formData.get("timeline") || ""),
      brief: String(formData.get("brief") || ""),
    };

    await captureLeadAndDraftProposal(input, origin);

    return {
      ok: true,
      projectName: input.projectName.trim(),
      leadName: input.name.trim(),
    };
  } catch (err) {
    if (err instanceof ZodError) {
      return {
        ok: false,
        error: err.issues[0]?.message || "Please check the required fields and try again.",
      };
    }
    console.error("[inquire] Failed to capture lead:", err);
    return {
      ok: false,
      error: "Something went wrong while submitting your inquiry. Please try again.",
    };
  }
}
