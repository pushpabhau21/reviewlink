"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { api } from "@/lib/client-api";
import { Button, ConfirmDialog, useToast } from "./ui";

export function DeleteBusiness({ id, name }: { id: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter(); const toast = useToast();
  async function remove() {
    setLoading(true);
    try { await api(`/api/admin/businesses/${id}`, { method: "DELETE" }); toast("Business deleted. Its cards are now unassigned."); router.push("/admin"); router.refresh(); }
    catch (error) { toast(error instanceof Error ? error.message : "Please try again.", true); setLoading(false); }
  }
  return <div className="mt-9 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#f1e5e9] bg-[#fffafb] px-5 py-4"><div><h3 className="text-[11px] font-semibold text-[#9c7687]">Time to part ways?</h3><p className="mt-1 text-[10px] leading-5 text-[#b49aa7]">Deleting a business also removes its page and statistics.</p></div><Button variant="danger" className="!text-[10px]" onClick={() => setOpen(true)}><Trash2 size={13}/>Delete business</Button><ConfirmDialog open={open} onClose={() => setOpen(false)} onConfirm={remove} loading={loading} destructive title={`Delete ${name}?`} description="This permanently deletes the business, its public page, and all of its statistics. Printed business QR codes and NFC links will stop working. Assigned dynamic cards will become unassigned. This cannot be undone." confirmLabel="Delete business"/></div>;
}
